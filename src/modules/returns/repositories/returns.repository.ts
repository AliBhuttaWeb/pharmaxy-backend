import { Injectable } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';
import { InvoiceStatus, ReturnStatus } from '@gen/prisma/enums';

import { BaseRepository } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { ReturnQueryDto } from '../dtos';

const RETURN_RELATIONS = {
    pharmacy: true,
    branch: true,
    customer: true,
    user: true,
    invoice: true,
    items: {
        include: {
            invoice_item: {
                include: {
                    product: true,
                    branch_product: true,
                },
            },
        },
    },
} satisfies Prisma.ReturnInclude;

type ReturnWithRelations = Prisma.ReturnGetPayload<{ include: typeof RETURN_RELATIONS }>;

@Injectable()
export class ReturnsRepository extends BaseRepository<
    ReturnWithRelations,
    Prisma.ReturnWhereInput,
    Prisma.ReturnCreateInput,
    Prisma.ReturnUpdateInput,
    Prisma.ReturnOrderByWithRelationInput,
    typeof RETURN_RELATIONS
> {
    constructor(prisma: PrismaService) {
        super(prisma, 'return', {
            defaultInclude: RETURN_RELATIONS,
            softDelete: false,
        });
    }

    findMany(branchId: string, query: ReturnQueryDto) {
        const { invoice_id, customer_id, user_id, page, limit } = query;

        const where: Prisma.ReturnWhereInput = {
            branch_id: branchId,
            ...(invoice_id && { invoice_id }),
            ...(customer_id && { customer_id }),
            ...(user_id && { user_id }),
        };

        return this.paginate({
            where,
            orderBy: { created_at: 'desc' },
            page,
            limit,
        });
    }

    findByIdForCancel(id: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).return.findUnique({
            where: { id },
            include: {
                items: { include: { invoice_item: true } },
            },
        });
    }

    findLatestReturn(branchId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).return.findFirst({
            where: { branch_id: branchId },
            orderBy: { created_at: 'desc' },
            select: { return_number: true },
        });
    }

    findInvoiceForReturn(invoiceId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).invoice.findUnique({
            where: { id: invoiceId },
            include: {
                customer: true,
                items: {
                    include: {
                        product: true,
                        branch_product: true,
                        return_items: {
                            where: {
                                return: { status: { not: ReturnStatus.CANCELLED } },
                            },
                        },
                    },
                },
            },
        });
    }

    updateInvoiceStatus(invoiceId: string, status: InvoiceStatus, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).invoice.update({
            where: { id: invoiceId },
            data: { status },
        });
    }

    findInvoiceItemBatches(invoiceItemId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).invoiceItemBatch.findMany({
            where: { invoice_item_id: invoiceItemId },
            orderBy: { created_at: 'asc' },
        });
    }

    cancel(id: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).return.update({
            where: { id },
            data: { status: ReturnStatus.CANCELLED },
        });
    }

    restoreBatchQuantity(batchId: string, quantity: number, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).branchProductBatch.update({
            where: { id: batchId },
            data: { quantity: { increment: quantity } },
        });
    }

    decreaseBatchQuantity(batchId: string, quantity: number, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).branchProductBatch.update({
            where: { id: batchId },
            data: { quantity: { decrement: quantity } },
        });
    }

    restoreBranchProductQuantity(
        branchProductId: string,
        quantity: number,
        tx?: Prisma.TransactionClient,
    ) {
        return this.prisma.getClient(tx).branchProduct.update({
            where: { id: branchProductId },
            data: { quantity: { increment: quantity } },
        });
    }

    decreaseBranchProductQuantity(
        branchProductId: string,
        quantity: number,
        tx?: Prisma.TransactionClient,
    ) {
        return this.prisma.getClient(tx).branchProduct.update({
            where: { id: branchProductId },
            data: { quantity: { decrement: quantity } },
        });
    }
}
