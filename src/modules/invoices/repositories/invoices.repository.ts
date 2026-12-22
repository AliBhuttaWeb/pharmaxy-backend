import { Injectable } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';

import { BaseRepository } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

const INVOICE_USER_SELECT = {
    id: true,
    first_name: true,
    last_name: true,
    email: true,
} as const;

const INVOICE_DETAIL_RELATIONS = {
    customer: true,
    branch: true,
    user: { select: INVOICE_USER_SELECT },
    items: {
        include: {
            product: true,
            branch_product: true,
            batches: { include: { branch_product_batch: true } },
        },
    },
    payments: { include: { pharmacy_payment_method: true } },
    returns: true,
} satisfies Prisma.InvoiceInclude;

const INVOICE_LIST_RELATIONS = {
    customer: true,
    branch: true,
    user: { select: INVOICE_USER_SELECT },
    items: { include: { product: true } },
    payments: { include: { pharmacy_payment_method: true } },
} satisfies Prisma.InvoiceInclude;

type InvoiceDetail = Prisma.InvoiceGetPayload<{ include: typeof INVOICE_DETAIL_RELATIONS }>;

@Injectable()
export class InvoicesRepository extends BaseRepository<
    InvoiceDetail,
    Prisma.InvoiceWhereInput,
    Prisma.InvoiceCreateInput,
    Prisma.InvoiceUpdateInput,
    Prisma.InvoiceOrderByWithRelationInput,
    typeof INVOICE_DETAIL_RELATIONS
> {
    constructor(prisma: PrismaService) {
        super(prisma, 'invoice', {
            defaultInclude: INVOICE_DETAIL_RELATIONS,
            softDelete: true,
        });
    }

    findLatestInvoice(branchId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).invoice.findFirst({
            where: { branch_id: branchId, deleted_at: null },
            orderBy: { created_at: 'desc' },
            select: { invoice_number: true },
        });
    }

    createInvoice(data: Prisma.InvoiceCreateInput, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).invoice.create({
            data,
            include: {
                items: { include: { batches: true } },
                payments: true,
            },
        });
    }

    findMany(
        where: Prisma.InvoiceWhereInput,
        pagination: { skip: number; take: number },
        orderBy?: Prisma.InvoiceOrderByWithRelationInput,
    ) {
        return this.prisma.invoice.findMany({
            where,
            skip: pagination.skip,
            take: pagination.take,
            orderBy: orderBy || { created_at: 'desc' },
            include: INVOICE_LIST_RELATIONS,
        });
    }
}
