import { Injectable } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';

import {
    BaseRepository,
    buildExcludeIdFilter,
    buildOrderBy,
    buildSearchFilter,
} from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { CreatePaymentMethodDto, PaymentMethodQueryDto, UpdatePaymentMethodDto } from '../dtos';

const PAYMENT_METHOD_RELATIONS = {
    provider: true,
} satisfies Prisma.PaymentMethodInclude;

type PaymentMethodWithRelations = Prisma.PaymentMethodGetPayload<{
    include: typeof PAYMENT_METHOD_RELATIONS;
}>;

@Injectable()
export class PaymentMethodsRepository extends BaseRepository<
    PaymentMethodWithRelations,
    Prisma.PaymentMethodWhereInput,
    CreatePaymentMethodDto,
    UpdatePaymentMethodDto,
    Prisma.PaymentMethodOrderByWithRelationInput,
    typeof PAYMENT_METHOD_RELATIONS
> {
    private static readonly SORTABLE_FIELDS = [
        'name',
        'code',
        'type',
        'display_order',
        'is_active',
        'created_at',
        'updated_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'paymentMethod', {
            defaultInclude: PAYMENT_METHOD_RELATIONS,
            softDelete: false,
        });
    }

    findMany(query: PaymentMethodQueryDto, tx?: Prisma.TransactionClient) {
        const { search, type, is_active, page, limit, sort_by, sort_order } = query;

        const where: Prisma.PaymentMethodWhereInput = {
            ...buildSearchFilter(search, ['name', 'code', 'description']),
            ...(type && { type }),
            ...(is_active !== undefined && { is_active }),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            PaymentMethodsRepository.SORTABLE_FIELDS,
            'display_order',
            'asc',
        );

        return this.paginate({ where, orderBy, page, limit, tx });
    }

    findByName(name: string, excludeId?: string, tx?: Prisma.TransactionClient) {
        return this.findFirst(
            {
                name: { equals: name, mode: 'insensitive' },
                ...buildExcludeIdFilter(excludeId),
            },
            tx,
        );
    }

    findByCode(code: string, excludeId?: string, tx?: Prisma.TransactionClient) {
        return this.findFirst(
            {
                code: { equals: code, mode: 'insensitive' },
                ...buildExcludeIdFilter(excludeId),
            },
            tx,
        );
    }
}
