import { Injectable } from '@nestjs/common';
import { PharmacyStatus, Prisma } from '@gen/prisma/client';

import {
    BaseRepository,
    buildOrderBy,
    buildSearchFilter,
    buildSoftDeleteFilter,
} from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { FindPharmaciesQueryDto } from '../dtos';

const PHARMACY_RELATIONS = {
    subscriptions: {
        orderBy: { created_at: 'desc' as const },
        take: 1,
        select: {
            id: true,
            status: true,
            started_at: true,
            expires_at: true,
            trial_started_at: true,
            trial_expires_at: true,
            auto_renew: true,
            plan: {
                select: {
                    id: true,
                    name: true,
                    billing_cycle: true,
                    price: true,
                    max_branches: true,
                    max_users_per_branch: true,
                },
            },
        },
    },
} satisfies Prisma.PharmacyInclude;

type PharmacyWithRelations = Prisma.PharmacyGetPayload<{ include: typeof PHARMACY_RELATIONS }>;

@Injectable()
export class PharmaciesRepository extends BaseRepository<
    PharmacyWithRelations,
    Prisma.PharmacyWhereInput,
    Prisma.PharmacyCreateInput,
    Prisma.PharmacyUpdateInput,
    Prisma.PharmacyOrderByWithRelationInput,
    typeof PHARMACY_RELATIONS
> {
    private static readonly SEARCH_FIELDS = [
        'name',
        'legal_name',
        'registration_number',
        'license_number',
        'tax_number',
        'email',
        'phone',
        'website',
    ] as const;

    private static readonly SORTABLE_FIELDS = [
        'name',
        'legal_name',
        'email',
        'phone',
        'status',
        'created_at',
        'updated_at',
        'deleted_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'pharmacy', {
            defaultInclude: PHARMACY_RELATIONS,
            softDelete: true,
        });
    }

    findMany(query: FindPharmaciesQueryDto, pharmacyId?: string) {
        const { search, status, is_deleted, page, limit, sort_by, sort_order } = query;

        const where: Prisma.PharmacyWhereInput = {
            ...(pharmacyId && { id: pharmacyId }),
            ...buildSoftDeleteFilter(is_deleted),
            ...buildSearchFilter(search, PharmaciesRepository.SEARCH_FIELDS),
            ...(status && { status }),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            PharmaciesRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findDeleted(query: FindPharmaciesQueryDto, pharmacyId?: string) {
        const { search, status, page, limit, sort_by, sort_order } = query;

        const where: Prisma.PharmacyWhereInput = {
            deleted_at: { not: null },
            ...(pharmacyId && { id: pharmacyId }),
            ...(status && { status }),
            ...buildSearchFilter(search, PharmaciesRepository.SEARCH_FIELDS),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            PharmaciesRepository.SORTABLE_FIELDS,
            'deleted_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findByName(name: string, tx?: Prisma.TransactionClient) {
        return this.findFirst({ name, deleted_at: null }, tx);
    }

    updateStatus(id: string, status: PharmacyStatus, tx?: Prisma.TransactionClient) {
        return super.update(id, { status }, tx);
    }
}
