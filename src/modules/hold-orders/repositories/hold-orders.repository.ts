import { Injectable } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';

import { BaseRepository } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { HoldOrderQueryDto } from '../dtos';

const HOLD_ORDER_RELATIONS = {
    customer: true,
    user: true,
    items: {
        include: {
            branch_product: {
                include: { product: true },
            },
        },
    },
} satisfies Prisma.HoldOrderInclude;

type HoldOrderWithRelations = Prisma.HoldOrderGetPayload<{ include: typeof HOLD_ORDER_RELATIONS }>;

@Injectable()
export class HoldOrdersRepository extends BaseRepository<
    HoldOrderWithRelations,
    Prisma.HoldOrderWhereInput,
    Prisma.HoldOrderCreateInput,
    Prisma.HoldOrderUpdateInput,
    Prisma.HoldOrderOrderByWithRelationInput,
    typeof HOLD_ORDER_RELATIONS
> {
    constructor(prisma: PrismaService) {
        super(prisma, 'holdOrder', {
            defaultInclude: HOLD_ORDER_RELATIONS,
            softDelete: false,
        });
    }

    findMany(branchId: string, query: HoldOrderQueryDto) {
        const { page, limit } = query;

        return this.paginate({
            where: { branch_id: branchId },
            orderBy: { created_at: 'desc' },
            page,
            limit,
        });
    }

    findLatest(branchId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).holdOrder.findFirst({
            where: { branch_id: branchId },
            orderBy: { created_at: 'desc' },
            select: { hold_number: true },
        });
    }

    async getActiveHeldQuantities(
        branchId: string,
        branchProductIds: string[],
        tx?: Prisma.TransactionClient,
    ): Promise<Record<string, number>> {
        if (!branchProductIds.length) {
            return {};
        }

        const now = new Date();
        const items = await this.prisma.getClient(tx).holdOrderItem.findMany({
            where: {
                branch_product_id: { in: branchProductIds },
                hold_order: {
                    branch_id: branchId,
                    OR: [{ expires_at: null }, { expires_at: { gt: now } }],
                },
            },
            select: {
                branch_product_id: true,
                quantity: true,
            },
        });

        const quantities: Record<string, number> = {};
        for (const item of items) {
            quantities[item.branch_product_id] =
                (quantities[item.branch_product_id] || 0) + item.quantity;
        }

        return quantities;
    }
}
