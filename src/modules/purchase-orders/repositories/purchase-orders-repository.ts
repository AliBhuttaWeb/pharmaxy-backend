import { Injectable } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';

import {
    BaseRepository,
    buildDateRangeFilter,
    buildExcludeIdFilter,
    buildOrderBy,
    buildSearchFilter,
    buildSoftDeleteFilter,
} from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { PurchaseOrderQueryDto } from '../dtos';

const PURCHASE_ORDER_RELATIONS = {
    pharmacy: true,
    branch: true,
    supplier: true,
    items: {
        include: {
            product: true,
            branch_product_batches: true,
        },
    },
} satisfies Prisma.PurchaseOrderInclude;

type PurchaseOrderWithRelations = Prisma.PurchaseOrderGetPayload<{
    include: typeof PURCHASE_ORDER_RELATIONS;
}>;

@Injectable()
export class PurchaseOrdersRepository extends BaseRepository<
    PurchaseOrderWithRelations,
    Prisma.PurchaseOrderWhereInput,
    Prisma.PurchaseOrderCreateInput,
    Prisma.PurchaseOrderUpdateInput,
    Prisma.PurchaseOrderOrderByWithRelationInput,
    typeof PURCHASE_ORDER_RELATIONS
> {
    private static readonly SORTABLE_FIELDS = [
        'purchase_order_number',
        'status',
        'order_date',
        'expected_delivery_date',
        'subtotal',
        'grand_total',
        'created_at',
        'updated_at',
    ] as const satisfies readonly (keyof Prisma.PurchaseOrderOrderByWithRelationInput)[];

    constructor(prisma: PrismaService) {
        super(prisma, 'purchaseOrder', {
            defaultInclude: PURCHASE_ORDER_RELATIONS,
            softDelete: true,
        });
    }

    findMany(query: PurchaseOrderQueryDto) {
        const {
            search,
            branch_id,
            pharmacy_id,
            supplier_id,
            status,
            from_date,
            to_date,
            is_deleted,
            page,
            limit,
            sort_by,
            sort_order,
        } = query;

        const orderDateFilter = buildDateRangeFilter(from_date, to_date);

        const where: Prisma.PurchaseOrderWhereInput = {
            ...(pharmacy_id && { pharmacy_id }),
            ...buildSoftDeleteFilter(is_deleted),
            ...buildSearchFilter(search, ['purchase_order_number', 'supplier.name']),
            ...(branch_id && { branch_id }),
            ...(supplier_id && { supplier_id }),
            ...(status && { status }),
            ...(orderDateFilter && { order_date: orderDateFilter }),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            PurchaseOrdersRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findLatestPurchaseOrder(branchId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).purchaseOrder.findFirst({
            where: { branch_id: branchId, deleted_at: null },
            orderBy: { created_at: 'desc' },
            select: { purchase_order_number: true },
        });
    }

    findByBranchAndNumber(
        branchId: string,
        purchaseOrderNumber: string,
        excludeId?: string,
        tx?: Prisma.TransactionClient,
    ) {
        return this.findFirst(
            {
                branch_id: branchId,
                purchase_order_number: purchaseOrderNumber,
                deleted_at: null,
                ...buildExcludeIdFilter(excludeId),
            },
            tx,
        );
    }

    findPurchaseOrderItemById(id: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).purchaseOrderItem.findUnique({
            where: { id },
            include: {
                product: true,
                purchase_order: true,
                branch_product_batches: true,
            },
        });
    }

    updatePurchaseOrderItem(
        id: string,
        data: Prisma.PurchaseOrderItemUpdateInput,
        tx?: Prisma.TransactionClient,
    ) {
        return this.prisma.getClient(tx).purchaseOrderItem.update({
            where: { id },
            data,
            include: {
                product: true,
                purchase_order: true,
                branch_product_batches: true,
            },
        });
    }
}
