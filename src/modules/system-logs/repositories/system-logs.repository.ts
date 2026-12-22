import { Injectable } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';

import { BaseRepository, buildSearchFilter } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { SystemLogQueryDto } from '../dtos';

const SYSTEM_LOG_RELATIONS = {
    user: {
        select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
        },
    },
    branch: {
        select: {
            id: true,
            name: true,
        },
    },
} satisfies Prisma.SystemLogInclude;

type SystemLogWithRelations = Prisma.SystemLogGetPayload<{
    include: typeof SYSTEM_LOG_RELATIONS;
}>;

@Injectable()
export class SystemLogsRepository extends BaseRepository<
    SystemLogWithRelations,
    Prisma.SystemLogWhereInput,
    Prisma.SystemLogCreateInput,
    Prisma.SystemLogUpdateInput,
    Prisma.SystemLogOrderByWithRelationInput,
    typeof SYSTEM_LOG_RELATIONS
> {
    constructor(prisma: PrismaService) {
        super(prisma, 'systemLog', {
            defaultInclude: SYSTEM_LOG_RELATIONS,
            softDelete: false,
        });
    }

    findMany(pharmacyId: string | undefined, query: SystemLogQueryDto) {
        const { page, limit, level, source, search } = query;

        const where: Prisma.SystemLogWhereInput = {
            ...(pharmacyId && { pharmacy_id: pharmacyId }),
            ...(level && { level }),
            ...(source && { source }),
            ...buildSearchFilter(search, ['event', 'message']),
        };

        return this.paginate({
            where,
            orderBy: { created_at: 'desc' },
            page,
            limit,
        });
    }
}
