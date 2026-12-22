import { Injectable } from '@nestjs/common';
import { Permission, PermissionEffect, Prisma, UserPermission } from '@gen/prisma/client';

import { BaseRepository, buildOrderBy, buildSearchFilter } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { FindPermissionsQueryDto } from '../dtos';

@Injectable()
export class PermissionsRepository extends BaseRepository<
    Permission,
    Prisma.PermissionWhereInput,
    Prisma.PermissionCreateInput,
    Prisma.PermissionUpdateInput,
    Prisma.PermissionOrderByWithRelationInput
> {
    private static readonly SORTABLE_FIELDS = [
        'name',
        'module',
        'created_at',
        'updated_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'permission', { softDelete: false });
    }

    async getRolePermissions(
        roleIds: string[],
        tx?: Prisma.TransactionClient,
    ): Promise<Set<string>> {
        if (!roleIds.length) return new Set();

        const rolePermissions = await this.prisma.getClient(tx).rolePermission.findMany({
            where: { role_id: { in: roleIds } },
            select: { permission_id: true },
        });

        return new Set(rolePermissions.map(({ permission_id }) => permission_id));
    }

    async getUserPermissionOverrides(
        userId: string,
        tx?: Prisma.TransactionClient,
    ): Promise<Map<string, UserPermission>> {
        const overrides = await this.prisma.getClient(tx).userPermission.findMany({
            where: { user_id: userId },
        });

        return new Map(overrides.map((override) => [override.permission_id, override]));
    }

    async deletePermissionOverrides(ids: string[], tx?: Prisma.TransactionClient): Promise<void> {
        if (!ids.length) return;

        await this.prisma.getClient(tx).userPermission.deleteMany({
            where: { id: { in: ids } },
        });
    }

    async updatePermissionOverride(
        id: string,
        effect: PermissionEffect,
        tx?: Prisma.TransactionClient,
    ): Promise<void> {
        await this.prisma.getClient(tx).userPermission.update({
            where: { id },
            data: { effect },
        });
    }

    async createPermissionOverride(
        userId: string,
        permissionId: string,
        effect: PermissionEffect,
        tx?: Prisma.TransactionClient,
    ): Promise<void> {
        await this.prisma.getClient(tx).userPermission.create({
            data: { user_id: userId, permission_id: permissionId, effect },
        });
    }

    findMany(query: FindPermissionsQueryDto) {
        const { search, module, page, limit, sort_by, sort_order } = query;

        const where: Prisma.PermissionWhereInput = {
            ...(module && { module }),
            ...buildSearchFilter(search, ['name', 'description']),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            PermissionsRepository.SORTABLE_FIELDS,
            'name',
            'asc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findManyForGrouping(query?: FindPermissionsQueryDto) {
        const where: Prisma.PermissionWhereInput = {
            ...buildSearchFilter(query?.search, ['name', 'description', 'module']),
            ...(query?.module && {
                module: { equals: query.module, mode: 'insensitive' },
            }),
        };

        return this.prisma.permission.findMany({
            where,
            select: {
                id: true,
                name: true,
                description: true,
                module: true,
            },
            orderBy: [{ module: 'asc' }, { name: 'asc' }],
        });
    }
}
