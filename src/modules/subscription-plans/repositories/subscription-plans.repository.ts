import { Injectable } from '@nestjs/common';
import { Prisma, SubscriptionPlan } from '@gen/prisma/client';

import {
    BaseRepository,
    buildExcludeIdFilter,
    buildOrderBy,
    buildSearchFilter,
} from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { SubscriptionPlanQueryDto } from '../dtos';

const SUBSCRIPTION_PLAN_RELATIONS = {
    subscriptions: false,
} satisfies Prisma.SubscriptionPlanInclude;

@Injectable()
export class SubscriptionPlansRepository extends BaseRepository<
    SubscriptionPlan,
    Prisma.SubscriptionPlanWhereInput,
    Prisma.SubscriptionPlanCreateInput,
    Prisma.SubscriptionPlanUpdateInput,
    Prisma.SubscriptionPlanOrderByWithRelationInput,
    typeof SUBSCRIPTION_PLAN_RELATIONS
> {
    private static readonly SORTABLE_FIELDS = [
        'name',
        'price',
        'billing_cycle',
        'is_active',
        'created_at',
        'updated_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'subscriptionPlan', {
            defaultInclude: SUBSCRIPTION_PLAN_RELATIONS,
            softDelete: false,
        });
    }

    findMany(query: SubscriptionPlanQueryDto) {
        const { search, billing_cycle, is_active, page, limit, sort_by, sort_order } = query;

        const where: Prisma.SubscriptionPlanWhereInput = {
            ...buildSearchFilter(search, ['name', 'description']),
            ...(billing_cycle && { billing_cycle }),
            ...(is_active !== undefined && { is_active }),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            SubscriptionPlansRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findByName(name: string, excludeId?: string, tx?: Prisma.TransactionClient) {
        return this.findFirst(
            {
                name,
                ...buildExcludeIdFilter(excludeId),
            },
            tx,
        );
    }

    updateStatus(id: string, is_active: boolean, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).subscriptionPlan.update({
            where: { id },
            data: { is_active },
        });
    }
}
