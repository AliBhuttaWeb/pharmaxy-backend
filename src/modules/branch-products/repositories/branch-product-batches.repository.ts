import { Injectable } from '@nestjs/common';
import { BatchSourceType, BranchProductBatch, Prisma } from '@gen/prisma/client';

import { BaseRepository, buildSoftDeleteFilter } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { ReceiveStockDto } from '../dtos';

const BRANCH_PRODUCT_BATCH_RELATIONS = {
    branch_product: true,
    purchase_order_item: true,
} satisfies Prisma.BranchProductBatchInclude;

@Injectable()
export class BranchProductBatchesRepository extends BaseRepository<
    BranchProductBatch,
    Prisma.BranchProductBatchWhereInput,
    Prisma.BranchProductBatchUncheckedCreateInput,
    Prisma.BranchProductBatchUncheckedUpdateInput,
    Prisma.BranchProductBatchOrderByWithRelationInput
> {
    constructor(prisma: PrismaService) {
        super(prisma, 'branchProductBatch', { softDelete: false });
    }

    override create(
        data: Prisma.BranchProductBatchUncheckedCreateInput,
        tx?: Prisma.TransactionClient,
    ) {
        return this.prisma.getClient(tx).branchProductBatch.create({
            data,
            include: BRANCH_PRODUCT_BATCH_RELATIONS,
        });
    }

    createBatch(branchProductId: string, data: ReceiveStockDto, tx?: Prisma.TransactionClient) {
        return super.create(
            {
                branch_product_id: branchProductId,
                batch_number: data.batch_number,
                manufacturing_date: data.manufacturing_date
                    ? new Date(data.manufacturing_date)
                    : undefined,
                expiry_date: data.expiry_date ? new Date(data.expiry_date) : undefined,
                purchase_price: data.purchase_price,
                mrp: data.mrp,
                quantity: data.quantity,
                source_type: BatchSourceType.PURCHASE_ORDER,
            },
            tx,
        );
    }

    findManyByBranchProduct(branchProductId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).branchProductBatch.findMany({
            where: { branch_product_id: branchProductId, deleted_at: null },
            orderBy: { expiry_date: 'asc' },
        });
    }

    findMany(
        branchProductId: string,
        page?: number,
        limit?: number,
        tx?: Prisma.TransactionClient,
        is_deleted?: boolean,
    ) {
        const where: Prisma.BranchProductBatchWhereInput = {
            branch_product_id: branchProductId,
            ...buildSoftDeleteFilter(is_deleted),
        };

        return this.paginate({
            where,
            orderBy: { expiry_date: 'asc' },
            page,
            limit,
            tx,
        });
    }

    findByBranchProductAndBatch(
        branchProductId: string,
        batchNumber: string,
        tx?: Prisma.TransactionClient,
    ) {
        return this.findFirst(
            { branch_product_id: branchProductId, batch_number: batchNumber, deleted_at: null },
            tx,
        );
    }

    findByBranchProductAndBatchNumber(
        branchProductId: string,
        batchNumber: string,
        tx?: Prisma.TransactionClient,
    ) {
        return this.findByBranchProductAndBatch(branchProductId, batchNumber, tx);
    }

    updateQuantity(id: string, quantity: number, tx?: Prisma.TransactionClient) {
        return super.update(id, { quantity }, tx);
    }

    incrementQuantity(id: string, quantity: number, tx?: Prisma.TransactionClient) {
        return super.update(id, { quantity: { increment: quantity } }, tx);
    }

    decrementQuantity(id: string, quantity: number, tx?: Prisma.TransactionClient) {
        return super.update(id, { quantity: { decrement: quantity } }, tx);
    }

    findAvailableForSale(branchProductId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).branchProductBatch.findMany({
            where: {
                branch_product_id: branchProductId,
                quantity: { gt: 0 },
                deleted_at: null,
            },
            orderBy: [{ expiry_date: 'asc' }, { created_at: 'asc' }],
        });
    }

    decreaseBatchQuantity(batchId: string, quantity: number, tx?: Prisma.TransactionClient) {
        return this.decrementQuantity(batchId, quantity, tx);
    }
}
