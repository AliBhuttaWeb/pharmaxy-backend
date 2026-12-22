# Service Patterns

## Rules

- All exceptions thrown here (`NotFoundException`, `ConflictException`, `ForbiddenException`, etc.).
- Call **own repositories** directly.
- Call **other modules' services** for cross-module work — never their repositories.
- No `this.prisma.*` in services (except `this.prisma.$transaction` when coordinating multi-repository atomic writes).
- Import `MESSAGES` from `'../constants'` — no inline strings.
- Keep service methods explicit (do not hide domain logic behind a generic CRUD base service); use shared helpers (`buildPaginatedResponse`, tenant helpers) to remove boilerplate.

---

## Standard CRUD service

```ts
import { buildPaginatedResponse } from '@/common/pagination';

@Injectable()
export class ProductsService {
    constructor(
        private readonly productsRepository: ProductsRepository,
        private readonly manufacturersService: ManufacturersService, // cross-module via service
    ) {}

    async findMany(query: ProductQueryDto) {
        const result = await this.productsRepository.findMany(query);
        return buildPaginatedResponse(result, query);
    }

    async findById(id: string) {
        const product = await this.productsRepository.findById(id);
        if (!product) throw new NotFoundException(MESSAGES.ERROR.NOT_FOUND);
        return { product };
    }

    async create(dto: CreateProductDto) {
        // validate relations via other modules' services
        await this.manufacturersService.findById(dto.manufacturer_id);

        const product = await this.productsRepository.create(dto);
        return { product, message: MESSAGES.SUCCESS.CREATED };
    }

    async update(id: string, dto: UpdateProductDto) {
        await this.findById(id); // reuse own findById for the not-found check
        const product = await this.productsRepository.update(id, dto);
        return { product, message: MESSAGES.SUCCESS.UPDATED };
    }

    async delete(id: string) {
        await this.findById(id);
        await this.productsRepository.delete(id);
        return { message: MESSAGES.SUCCESS.DELETED };
    }
}
```

---

## Transactions

Use `this.prisma.$transaction` only in the service when multiple write operations must be atomic.
Pass the `tx` client down to every repository method involved.

```ts
await this.prismaService.$transaction(async (tx) => {
    const user = await this.usersRepository.create(userData, tx);
    await this.userBranchesRepository.create({ user_id: user.id, branch_id }, tx);
});
```

---

## Pagination helper

Always use `buildPaginatedResponse` from `@/common/pagination` for list endpoints:

```ts
const result = await this.productsRepository.findMany(query);
return buildPaginatedResponse(result, query);
```

When mapping records before returning:

```ts
const { records, total } = await this.pharmaciesRepository.findMany(query, pharmacyId);
const mapped = records.map((item) => this.mapItem(item));
return buildPaginatedResponse({ records: mapped, total }, query);
```

If query has no `page`/`limit`, `buildPaginatedResponse` returns `{ records }` without pagination meta. When `page` and `limit` are present (including `total === 0`), it returns `{ records, pagination }`.
