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
    private static readonly SORTABLE_FIELDS = [
        'name',
        'generic_name',
        'strength',
        'pack_quantity',
        'is_active',
        'created_at',
        'updated_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'product', {
            defaultInclude: PRODUCT_RELATIONS,
            softDelete: true,
        });
    }

    findMany(query: ProductQueryDto) {
        const {
            search,
            manufacturer_id,
            category_id,
            dosage_form_id,
            requires_prescription,
            is_active,
            is_deleted,
            page,
            limit,
            sort_by,
            sort_order,
        } = query;

        const where: Prisma.ProductWhereInput = {
            ...buildSoftDeleteFilter(is_deleted),
            ...buildSearchFilter(search, ['name', 'generic_name', 'barcode']),
            ...(manufacturer_id && { manufacturer_id }),
            ...(category_id && { category_id }),
            ...(dosage_form_id && { dosage_form_id }),
            ...(requires_prescription !== undefined && { requires_prescription }),
            ...(is_active !== undefined && { is_active }),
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

    override findById(id: string, tx?: Prisma.TransactionClient): Promise<ProductWithRelations | null>;
    override findById(
        id: string,
        includeDeleted?: boolean,
        tx?: Prisma.TransactionClient,
    ): Promise<ProductWithRelations | null>;
    override findById(
        id: string,
        includeDeletedOrTx?: boolean | Prisma.TransactionClient,
        tx?: Prisma.TransactionClient,
    ) {
        if (typeof includeDeletedOrTx === 'boolean') {
            return includeDeletedOrTx
                ? super.findByIdIncludingDeleted(id, tx)
                : super.findById(id, tx);
        }

        return super.findById(id, includeDeletedOrTx);
    }

    findByBarcode(barcode: string, excludeId?: string, tx?: Prisma.TransactionClient) {
        return this.findFirst(
            {
                barcode,
                deleted_at: null,
                ...buildExcludeIdFilter(excludeId),
            },
            tx,
        );
    }

    findByNameAndGenericName(
        name: string,
        genericName: string,
        excludeId?: string,
        tx?: Prisma.TransactionClient,
    ) {
        return this.findFirst(
            {
                name: { equals: name, mode: 'insensitive' },
                generic_name: { equals: genericName, mode: 'insensitive' },
                deleted_at: null,
                ...buildExcludeIdFilter(excludeId),
            },
            tx,
        );
    }

    existsByDosageForm(dosageFormId: string): Promise<boolean> {
        return this.exists({ dosage_form_id: dosageFormId, deleted_at: null });
    }

    existsByCategory(categoryId: string): Promise<boolean> {
        return this.exists({ category_id: categoryId, deleted_at: null });
    }

    existsByManufacturer(manufacturerId: string): Promise<boolean> {
        return this.exists({ manufacturer_id: manufacturerId, deleted_at: null });
    }
}
