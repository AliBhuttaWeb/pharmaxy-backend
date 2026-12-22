import { Injectable } from '@nestjs/common';
import { Branch, Prisma } from '@gen/prisma/client';

import { isPharmacyAdmin } from '@/common/helpers';
import {
    BaseRepository,
    buildOrderBy,
    buildSearchFilter,
    buildSoftDeleteFilter,
} from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';
import { AuthenticatedUser } from '@/modules/auth/types';
import { DEFAULT_BRANCH_SETTINGS } from '@/modules/settings/constants';

import { CreateBranchDto, FindBranchesQueryDto } from '../dtos';

@Injectable()
export class BranchesRepository extends BaseRepository<
    Branch,
    Prisma.BranchWhereInput,
    CreateBranchDto,
    Prisma.BranchUpdateInput,
    Prisma.BranchOrderByWithRelationInput
> {
    private static readonly SORTABLE_FIELDS = [
        'name',
        'city',
        'country',
        'is_main',
        'is_active',
        'created_at',
        'updated_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'branch', { softDelete: true });
    }

    findMany(query: FindBranchesQueryDto) {
        const {
            search,
            pharmacy_id,
            is_active,
            is_main,
            is_deleted,
            page,
            limit,
            sort_by,
            sort_order,
        } = query;

        const where: Prisma.BranchWhereInput = {
            ...buildSoftDeleteFilter(is_deleted),
            ...buildSearchFilter(search, [
                'name',
                'address',
                'city',
                'state',
                'country',
                'postal_code',
                'email',
                'phone',
            ]),
            ...(pharmacy_id && { pharmacy_id }),
            ...(is_active !== undefined && { is_active: is_active === 'true' }),
            ...(is_main !== undefined && { is_main: is_main === 'true' }),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            BranchesRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findByName(pharmacyId: string, name: string, tx?: Prisma.TransactionClient) {
        return this.findFirst({ pharmacy_id: pharmacyId, name, deleted_at: null }, tx);
    }

    findMainBranch(pharmacyId: string, tx?: Prisma.TransactionClient) {
        return this.findFirst({ pharmacy_id: pharmacyId, is_main: true, deleted_at: null }, tx);
    }

    override create(dto: CreateBranchDto, tx?: Prisma.TransactionClient) {
        const { pharmacy_id, ...data } = dto;

        return this.prisma.getClient(tx).branch.create({
            data: {
                ...data,
                pharmacy: { connect: { id: pharmacy_id } },
                settings: { create: DEFAULT_BRANCH_SETTINGS },
            },
        });
    }

    updateStatus(id: string, isActive: boolean, tx?: Prisma.TransactionClient) {
        return super.update(id, { is_active: isActive }, tx);
    }

    countByPharmacyId(pharmacyId: string, tx?: Prisma.TransactionClient) {
        return this.count({ pharmacy_id: pharmacyId, deleted_at: null }, tx);
    }

    findAvailableForUser(userId: string) {
        return this.prisma.branch.findMany({
            where: {
                is_active: true,
                user_branches: { some: { user_id: userId } },
            },
            select: {
                id: true,
                pharmacy_id: true,
                name: true,
                address: true,
                is_main: true,
            },
            orderBy: [{ is_main: 'desc' }, { name: 'asc' }],
        });
    }

    findByPharmacyId(pharmacyId: string) {
        return this.prisma.branch.findMany({
            where: { pharmacy_id: pharmacyId, is_active: true },
            orderBy: [{ is_main: 'desc' }, { name: 'asc' }],
        });
    }

    findByUserId(userId: string) {
        return this.prisma.branch.findMany({
            where: {
                is_active: true,
                user_branches: { some: { user_id: userId } },
            },
            orderBy: [{ is_main: 'desc' }, { name: 'asc' }],
        });
    }

    findUserAccessibleBranch(user: AuthenticatedUser, branchId: string) {
        if (isPharmacyAdmin(user.roles)) {
            return this.findFirst({ id: branchId, pharmacy_id: user.pharmacy_id! });
        }

        return this.findFirst({
            id: branchId,
            user_branches: { some: { user_id: user.id } },
        });
    }
}
