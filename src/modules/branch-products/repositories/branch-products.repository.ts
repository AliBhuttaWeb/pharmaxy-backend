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

import { BranchProductFieldsDto, BranchProductQueryDto, UpdateBranchProductDto } from '../dtos';

const BRANCH_PRODUCT_RELATIONS = {
    branch: {
        select: {
            id: true,
            name: true,
            pharmacy_id: true,
        },
    },
    product: {
        select: {
            id: true,
            name: true,
            generic_name: true,
            strength: true,
            pack_quantity: true,
            dosage_form_id: true,
            category_id: true,
            is_active: true,
            manufacturer: { select: { name: true, description: true } },
            category: { select: { name: true, description: true } },
            dosage_form: { select: { name: true, description: true } },
        },
    },
} satisfies Prisma.BranchProductInclude;

type BranchProductWithRelations = Prisma.BranchProductGetPayload<{
    include: typeof BRANCH_PRODUCT_RELATIONS;
}>;

@Injectable()
export class BranchProductsRepository extends BaseRepository<
    BranchProductWithRelations,
    Prisma.BranchProductWhereInput,
    Prisma.BranchProductUncheckedCreateInput,
    UpdateBranchProductDto | Prisma.BranchProductUpdateInput,
    Prisma.BranchProductOrderByWithRelationInput,
    typeof BRANCH_PRODUCT_RELATIONS
> {
    private static readonly SORTABLE_FIELDS = [
        'quantity',
        'selling_price',
        'is_active',
        'is_controlled_drug',
        'created_at',
        'updated_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'branchProduct', {
            defaultInclude: BRANCH_PRODUCT_RELATIONS,
            softDelete: true,
        });
    }

    findMany(query: BranchProductQueryDto) {
        const {
            search,
            branch_id,
            product_id,
            is_controlled_drug,
            is_active,
            is_deleted,
            page,
            limit,
            sort_by,
            sort_order,
        } = query;

        const productSearch = buildSearchFilter(search, ['name', 'generic_name', 'barcode']);

        const where: Prisma.BranchProductWhereInput = {
            ...buildSoftDeleteFilter(is_deleted),
            ...('OR' in productSearch && { product: productSearch }),
            ...(branch_id && { branch_id }),
            ...(product_id && { product_id }),
            ...(is_controlled_drug !== undefined && { is_controlled_drug }),
            ...(is_active !== undefined && { is_active }),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            BranchProductsRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    override findById(id: string, tx?: Prisma.TransactionClient): Promise<BranchProductWithRelations | null>;
    override findById(
        id: string,
        branchId?: string,
        tx?: Prisma.TransactionClient,
    ): Promise<BranchProductWithRelations | null>;
    override findById(
        id: string,
        branchIdOrTx?: string | Prisma.TransactionClient,
        tx?: Prisma.TransactionClient,
    ) {
        if (typeof branchIdOrTx !== 'string') {
            return super.findById(id, branchIdOrTx);
        }

        return this.findFirst(
            { id, deleted_at: null, branch_id: branchIdOrTx },
            tx,
            { include: BRANCH_PRODUCT_RELATIONS },
        );
    }

    findByBranchAndProduct(
        branchId: string,
        productId: string,
        excludeId?: string,
        tx?: Prisma.TransactionClient,
    ) {
        return this.findFirst(
            {
                branch_id: branchId,
                product_id: productId,
                deleted_at: null,
                ...buildExcludeIdFilter(excludeId),
            },
            tx,
        );
    }

    override create(
        branchId: string,
        data: BranchProductFieldsDto & { quantity?: number },
        tx?: Prisma.TransactionClient,
    ): Promise<BranchProductWithRelations>;
    override create(
        data: Prisma.BranchProductUncheckedCreateInput,
        tx?: Prisma.TransactionClient,
    ): Promise<BranchProductWithRelations>;
    override create(
        branchIdOrData: string | Prisma.BranchProductUncheckedCreateInput,
        dataOrTx?: (BranchProductFieldsDto & { quantity?: number }) | Prisma.TransactionClient,
        tx?: Prisma.TransactionClient,
    ) {
        if (typeof branchIdOrData === 'string') {
            const payload = dataOrTx as BranchProductFieldsDto & { quantity?: number };
            return super.create({ ...payload, branch_id: branchIdOrData }, tx);
        }

        return super.create(branchIdOrData, dataOrTx as Prisma.TransactionClient | undefined);
    }

    updateQuantity(id: string, quantity: number, tx?: Prisma.TransactionClient) {
        return super.update(id, { quantity }, tx);
    }

    incrementQuantity(
        id: string,
        quantity: number,
        sellingPrice?: number,
        tx?: Prisma.TransactionClient,
    ) {
        return super.update(
            id,
            {
                quantity: { increment: quantity },
                ...(sellingPrice !== undefined && { selling_price: sellingPrice }),
            },
            tx,
        );
    }

    decrementQuantity(id: string, quantity: number, tx?: Prisma.TransactionClient) {
        return super.update(id, { quantity: { decrement: quantity } }, tx);
    }

    findByBranchAndProductOrFail(branchId: string, productId: string) {
        return this.prisma.branchProduct.findFirstOrThrow({
            where: {
                branch_id: branchId,
                product_id: productId,
                deleted_at: null,
            },
            include: BRANCH_PRODUCT_RELATIONS,
        });
    }

    findAlternatives(params: {
        branchId: string;
        excludeProductId: string;
        genericName: string;
        dosageFormId: string;
        search?: string;
        page?: number;
        limit?: number;
    }) {
        const { branchId, excludeProductId, genericName, dosageFormId, search, page, limit } =
            params;

        const where: Prisma.BranchProductWhereInput = {
            branch_id: branchId,
            deleted_at: null,
            is_active: true,
            quantity: { gt: 0 },
            product_id: { not: excludeProductId },
            product: {
                deleted_at: null,
                is_active: true,
                dosage_form_id: dosageFormId,
                generic_name: { equals: genericName, mode: 'insensitive' },
                ...buildSearchFilter(search, ['name', 'strength', 'barcode']),
            },
        };

        return this.paginate({
            where,
            orderBy: [{ quantity: 'desc' }, { selling_price: 'asc' }],
            page,
            limit,
        });
    }
}
