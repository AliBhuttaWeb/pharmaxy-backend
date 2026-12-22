import { Injectable } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';
import { InvoiceStatus, ReturnStatus } from '@gen/prisma/enums';

import {
    BaseRepository,
    buildExcludeIdFilter,
    buildOrderBy,
    buildSearchFilter,
    buildSoftDeleteFilter,
} from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { CustomerQueryDto } from '../dtos';

const CUSTOMER_RELATIONS = {
    pharmacy: true,
    invoices: {
        where: {
            deleted_at: null,
            status: {
                in: [
                    InvoiceStatus.COMPLETED,
                    InvoiceStatus.PARTIALLY_REFUNDED,
                    InvoiceStatus.REFUNDED,
                ],
            },
        },
        select: {
            id: true,
            status: true,
            grand_total: true,
            paid_amount: true,
            created_at: true,
            returns: {
                where: { status: ReturnStatus.COMPLETED },
                select: { id: true, refund_amount: true },
            },
        },
    },
} satisfies Prisma.CustomerInclude;

type CustomerWithRelations = Prisma.CustomerGetPayload<{ include: typeof CUSTOMER_RELATIONS }>;

@Injectable()
export class CustomersRepository extends BaseRepository<
    CustomerWithRelations,
    Prisma.CustomerWhereInput,
    Prisma.CustomerCreateInput,
    Prisma.CustomerUpdateInput,
    Prisma.CustomerOrderByWithRelationInput,
    typeof CUSTOMER_RELATIONS
> {
    private static readonly SORTABLE_FIELDS = [
        'first_name',
        'last_name',
        'phone',
        'email',
        'customer_code',
        'is_active',
        'created_at',
        'updated_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'customer', {
            defaultInclude: CUSTOMER_RELATIONS,
            softDelete: true,
        });
    }

    findMany(pharmacyId: string, query: CustomerQueryDto) {
        const { search, is_active, is_walk_in, is_deleted, page, limit, sort_by, sort_order } =
            query;

        const where: Prisma.CustomerWhereInput = {
            pharmacy_id: pharmacyId,
            ...buildSoftDeleteFilter(is_deleted),
            ...buildSearchFilter(search, [
                'first_name',
                'last_name',
                'phone',
                'email',
                'customer_code',
            ]),
            ...(is_active !== undefined && { is_active }),
            ...(is_walk_in !== undefined && { is_walk_in }),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            CustomersRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findByPhone(
        pharmacyId: string,
        phone: string,
        excludeId?: string,
        tx?: Prisma.TransactionClient,
    ) {
        return this.findFirst(
            {
                pharmacy_id: pharmacyId,
                phone,
                deleted_at: null,
                ...buildExcludeIdFilter(excludeId),
            },
            tx,
        );
    }

    findByEmail(
        pharmacyId: string,
        email: string,
        excludeId?: string,
        tx?: Prisma.TransactionClient,
    ) {
        return this.findFirst(
            {
                pharmacy_id: pharmacyId,
                email,
                deleted_at: null,
                ...buildExcludeIdFilter(excludeId),
            },
            tx,
        );
    }

    findLatestCustomer(pharmacyId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).customer.findFirst({
            where: { pharmacy_id: pharmacyId, deleted_at: null },
            orderBy: { created_at: 'desc' },
            select: { customer_code: true },
        });
    }

    findOrCreateWalkIn(pharmacyId: string) {
        return this.prisma.customer.upsert({
            where: {
                pharmacy_id_customer_code: {
                    pharmacy_id: pharmacyId,
                    customer_code: 'WALK-IN',
                },
            },
            update: {},
            create: {
                pharmacy_id: pharmacyId,
                customer_code: 'WALK-IN',
                first_name: 'Walk-in',
                last_name: 'Customer',
                is_walk_in: true,
            },
        });
    }
}
