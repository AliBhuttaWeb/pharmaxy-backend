import { Injectable } from '@nestjs/common';
import { Prisma, SubscriptionStatus } from '@gen/prisma/client';

import { BaseRepository, buildOrderBy } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { SubscriptionQueryDto } from '../dtos';

const SUBSCRIPTION_RELATIONS = {
    pharmacy: true,
    plan: true,
    payments: true,
} satisfies Prisma.SubscriptionInclude;

type SubscriptionWithRelations = Prisma.SubscriptionGetPayload<{
    include: typeof SUBSCRIPTION_RELATIONS;
}>;

@Injectable()
export class SubscriptionsRepository extends BaseRepository<
    SubscriptionWithRelations,
    Prisma.SubscriptionWhereInput,
    Prisma.SubscriptionCreateInput,
    Prisma.SubscriptionUpdateInput,
    Prisma.SubscriptionOrderByWithRelationInput,
    typeof SUBSCRIPTION_RELATIONS
> {
    private static readonly SORTABLE_FIELDS = [
        'status',
        'started_at',
        'expires_at',
        'created_at',
        'updated_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'subscription', {
            defaultInclude: SUBSCRIPTION_RELATIONS,
            softDelete: false,
        });
    }

    findMany(query: SubscriptionQueryDto) {
        const { pharmacy_id, status, page, limit, sort_by, sort_order } = query;

        const where: Prisma.SubscriptionWhereInput = {
            ...(pharmacy_id && { pharmacy_id }),
            ...(status && { status }),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            SubscriptionsRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findActiveByPharmacyId(pharmacyId: string, tx?: Prisma.TransactionClient) {
        return this.findFirst(
            {
                pharmacy_id: pharmacyId,
                status: { in: [SubscriptionStatus.TRIAL, SubscriptionStatus.ACTIVE] },
            },
            tx,
            { include: SUBSCRIPTION_RELATIONS, orderBy: { created_at: 'desc' } },
        );
    }

    findLatestByPharmacyId(pharmacyId: string, tx?: Prisma.TransactionClient) {
        return this.findFirst({ pharmacy_id: pharmacyId }, tx, {
            include: SUBSCRIPTION_RELATIONS,
            orderBy: { created_at: 'desc' },
        });
    }

    findActiveSubscriptionByPharmacyId(pharmacyId: string) {
        return this.prisma.subscription.findFirst({
            where: {
                pharmacy_id: pharmacyId,
                status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIAL] },
            },
            include: { plan: true },
            orderBy: { created_at: 'desc' },
        });
    }
}
