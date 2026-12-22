# Repository Patterns

## One repository per Prisma model

```
UsersRepository          → User model
ProductBatchesRepository → ProductBatch model
```

If a module has two models, it has two repositories.

---

## Extend `BaseRepository`

All standard CRUD/paginated repositories MUST extend `BaseRepository` from `@/common/repositories`.

### What `BaseRepository` provides out of the box

| Method | Behavior |
|--------|----------|
| `findById(id, tx?)` | Filters `deleted_at: null` when `softDelete: true`; applies `defaultInclude` |
| `findByIdIncludingDeleted(id, tx?)` | `findUnique` by `id` ignoring `deleted_at`; applies `defaultInclude` |
| `findFirst(where, tx?, options?)` | Lightweight single-record lookup (pass `{ include, select, orderBy }` when needed) |
| `paginate({ where, orderBy, page, limit, include, select, tx })` | Unpaginated `{ records }` or transactional `{ records, total }` (transaction-safe via `Promise.all` when `tx` is passed) |
| `create(data, tx?)` | Creates record with `defaultInclude` |
| `update(id, data, tx?)` | Updates record by `id` with `defaultInclude` |
| `delete(id, tx?)` | Sets `deleted_at: new Date()` when `softDelete: true`, otherwise hard deletes |
| `hardDelete(id, tx?)` | Explicitly hard deletes by `id` |
| `restore(id, tx?)` | Sets `deleted_at: null` with `defaultInclude` |
| `count(where?, tx?)` | Counts matching records |
| `exists(where, tx?)` | Returns `boolean` via `count(where, tx) > 0` |

### Reusable Query Helpers (`@/common/repositories`)

| Helper | Purpose |
|--------|---------|
| `buildSearchFilter(search, fields)` | Case-insensitive `OR` filter; supports dot-notation (`'supplier.name'`) |
| `buildSoftDeleteFilter(isDeleted, defaultActiveOnly?)` | Maps `is_deleted` (`true` / `false` / `undefined`) to `deleted_at` filter |
| `buildOrderBy(sortBy, sortOrder, allowedFields, defaultField, defaultOrder?)` | Allow-listed safe Prisma `orderBy` |
| `buildDateRangeFilter(fromDate, toDate)` | Builds `{ gte, lte }` range filter when at least one bound is present |
| `buildExcludeIdFilter(excludeId)` | Builds `{ NOT: { id: excludeId } }` for update uniqueness checks |

---

## Standard Structure

```ts
import { Injectable } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';

import {
    BaseRepository,
    buildExcludeIdFilter,
    buildOrderBy,
    buildSearchFilter,
    buildSoftDeleteFilter,
} from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { CreateProductDto, ProductQueryDto, UpdateProductDto } from '../dtos';

// Declare shared include once with `satisfies` so payload types stay exact
const PRODUCT_RELATIONS = {
    manufacturer: true,
    category: true,
    dosage_form: true,
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{ include: typeof PRODUCT_RELATIONS }>;

@Injectable()
export class ProductsRepository extends BaseRepository<
    ProductWithRelations,
    Prisma.ProductWhereInput,
    CreateProductDto,
    UpdateProductDto,
    Prisma.ProductOrderByWithRelationInput,
    typeof PRODUCT_RELATIONS
> {
    private static readonly SORTABLE_FIELDS = ['name', 'created_at', 'updated_at'] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'product', {
            defaultInclude: PRODUCT_RELATIONS,
            softDelete: true,
        });
    }

    findMany(query: ProductQueryDto) {
        const { search, is_deleted, page, limit, sort_by, sort_order } = query;

        const where: Prisma.ProductWhereInput = {
            ...buildSoftDeleteFilter(is_deleted),
            ...buildSearchFilter(search, ['name', 'generic_name', 'barcode']),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            ProductsRepository.SORTABLE_FIELDS,
            'name',
            'asc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findByBarcode(barcode: string, excludeId?: string, tx?: Prisma.TransactionClient) {
        return this.findFirst(
            { barcode, deleted_at: null, ...buildExcludeIdFilter(excludeId) },
            tx,
        );
    }

    existsByCategory(categoryId: string): Promise<boolean> {
        return this.exists({ category_id: categoryId, deleted_at: null });
    }
}
```

---

## Rules

- Always extend `BaseRepository` for model repositories unless the repository is purely an aggregation/analytics layer (e.g. `DashboardRepository`, `PosRepository`, `AuthRepository`).
- Set `{ softDelete: true }` for models with `deleted_at`, and `{ softDelete: false }` for models without `deleted_at`.
- Declare `const X_RELATIONS = { ... } satisfies Prisma.XInclude` at module top and pass it via `defaultInclude` — never duplicate the same `include` object across methods.
- Always validate `sort_by` through `buildOrderBy(..., SORTABLE_FIELDS, defaultField, defaultOrder)`.
- Pass `tx?` through to `BaseRepository` methods or `this.prisma.getClient(tx)` on custom writes.
- **Nested writes:** use the **checked** (`CreateInput`) form with `relation: { connect: { id } }`. Do not mix unchecked scalar IDs with nested `create`:

```ts
// ✅ Correct — checked form
const data: Prisma.SupportTicketCreateInput = {
    branch: { connect: { id: branchId } },
    creator: { connect: { id: userId } },
    messages: { create: { user: { connect: { id: userId } }, message: dto.message } },
};

// ❌ Wrong — mixing unchecked scalars with nested create
data = {
    branch_id: branchId,
    created_by: userId,
    messages: { create: { sender_id: userId, message: dto.message } },
};
```
