import { Injectable } from '@nestjs/common';
import { Prisma, Role } from '@gen/prisma/client';

import { BaseRepository, buildOrderBy, buildSearchFilter } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { FindRolesQueryDto } from '../dtos';

const ROLE_PERMISSIONS_INCLUDE = {
    role_permissions: {
        include: { permission: true },
    },
} satisfies Prisma.RoleInclude;

@Injectable()
export class RolesRepository extends BaseRepository<
    Role,
    Prisma.RoleWhereInput,
    Prisma.RoleCreateInput,
    Prisma.RoleUpdateInput,
    Prisma.RoleOrderByWithRelationInput
> {
    private static readonly SORTABLE_FIELDS = ['name', 'created_at', 'updated_at'] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'role', { softDelete: false });
    }

    findMany(
        query?: FindRolesQueryDto,
        allowedRoleIds?: string[],
        options?: { signupOnly?: boolean },
    ) {
        const { page, limit, search, signup_scope, parent_role_id, sort_by, sort_order } =
            query ?? {};

        const where: Prisma.RoleWhereInput = {
            ...(allowedRoleIds !== undefined && { id: { in: allowedRoleIds } }),
            ...(parent_role_id && { parent_id: parent_role_id }),
            ...(signup_scope
                ? { signup_scope }
                : options?.signupOnly
                  ? { signup_scope: { not: null } }
                  : {}),
        };

        const searchFilter = buildSearchFilter(search, ['name', 'description']);
        if ('OR' in searchFilter) {
            where.AND = [searchFilter];
        }

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            RolesRepository.SORTABLE_FIELDS,
            'name',
            'asc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findByName(name: string) {
        return this.prisma.role.findUnique({ where: { name } });
    }

    findByIdWithPermissions(id: string) {
        return this.prisma.role.findUnique({
            where: { id },
            include: ROLE_PERMISSIONS_INCLUDE,
        });
    }

    replacePermissions(roleId: string, permissionIds: string[]) {
        return this.prisma.role.update({
            where: { id: roleId },
            data: {
                role_permissions: {
                    deleteMany: {},
                    createMany: {
                        data: permissionIds.map((permissionId) => ({
                            permission_id: permissionId,
                        })),
                    },
                },
            },
            include: ROLE_PERMISSIONS_INCLUDE,
        });
    }

    async findRoleAndDescendantsWithPermissions(id: string) {
        const role = await this.findByIdWithPermissions(id);
        if (!role) return null;

        const childRoles: Array<
            NonNullable<Awaited<ReturnType<typeof this.findByIdWithPermissions>>>
        > = [];
        const visitedIds = new Set<string>([id]);
        let currentParentIds = [id];

        while (currentParentIds.length > 0) {
            const children = await this.prisma.role.findMany({
                where: { parent_id: { in: currentParentIds } },
                include: ROLE_PERMISSIONS_INCLUDE,
            });

            const unvisitedChildren = children.filter((child) => !visitedIds.has(child.id));
            if (unvisitedChildren.length === 0) break;

            for (const child of unvisitedChildren) {
                visitedIds.add(child.id);
            }

            childRoles.push(...unvisitedChildren);
            currentParentIds = unvisitedChildren.map((c) => c.id);
        }

        return { role, children: childRoles };
    }

    private async resolveRoleIds(roleOrUserRoleIds: string[]): Promise<string[]> {
        if (!roleOrUserRoleIds.length) return [];

        const userRoles = await this.prisma.userRole.findMany({
            where: { id: { in: roleOrUserRoleIds } },
            select: { role_id: true },
        });

        if (userRoles.length > 0) {
            return [...new Set([...roleOrUserRoleIds, ...userRoles.map((ur) => ur.role_id)])];
        }

        return roleOrUserRoleIds;
    }

    async isChildRole(
        parentRoleIds: string[],
        targetRole: { id: string; parent_id?: string | null },
    ): Promise<boolean> {
        if (!parentRoleIds.length || !targetRole) return false;

        const effectiveRoleIds = await this.resolveRoleIds(parentRoleIds);

        if (effectiveRoleIds.includes(targetRole.id)) return false;
        if (targetRole.parent_id && effectiveRoleIds.includes(targetRole.parent_id)) return true;
        if (!targetRole.parent_id) return false;

        const roles = await this.prisma.role.findMany({
            select: { id: true, parent_id: true },
        });

        const parentMap = new Map<string, string | null>(roles.map((r) => [r.id, r.parent_id]));
        const visited = new Set<string>([targetRole.id]);
        let currentParentId: string | null = targetRole.parent_id;

        while (currentParentId && !visited.has(currentParentId)) {
            if (effectiveRoleIds.includes(currentParentId)) return true;
            visited.add(currentParentId);
            currentParentId = parentMap.get(currentParentId) ?? null;
        }

        return false;
    }

    async findChildRoleIds(parentRoleIds: string[]): Promise<string[]> {
        if (!parentRoleIds.length) return [];

        const effectiveRoleIds = await this.resolveRoleIds(parentRoleIds);
        const roles = await this.prisma.role.findMany({
            select: { id: true, parent_id: true },
        });

        const childrenMap = new Map<string, string[]>();
        for (const role of roles) {
            if (role.parent_id) {
                const list = childrenMap.get(role.parent_id) ?? [];
                list.push(role.id);
                childrenMap.set(role.parent_id, list);
            }
        }

        const childRoleIds = new Set<string>();
        const queue = [...effectiveRoleIds];

        while (queue.length > 0) {
            const currentId = queue.shift()!;
            const children = childrenMap.get(currentId);
            if (children) {
                for (const childId of children) {
                    if (!childRoleIds.has(childId) && !effectiveRoleIds.includes(childId)) {
                        childRoleIds.add(childId);
                        queue.push(childId);
                    }
                }
            }
        }

        return Array.from(childRoleIds);
    }

    async isSelfOrChildRole(
        parentRoleIds: string[],
        targetRole: { id: string; parent_id?: string | null },
    ): Promise<boolean> {
        if (!parentRoleIds.length || !targetRole) return false;

        const effectiveRoleIds = await this.resolveRoleIds(parentRoleIds);
        if (effectiveRoleIds.includes(targetRole.id)) return true;

        return this.isChildRole(effectiveRoleIds, targetRole);
    }

    async getSelfAndChildRoleIds(parentRoleIds: string[]): Promise<string[]> {
        if (!parentRoleIds.length) return [];

        const effectiveRoleIds = await this.resolveRoleIds(parentRoleIds);
        const childRoleIds = await this.findChildRoleIds(effectiveRoleIds);
        return Array.from(new Set([...effectiveRoleIds, ...childRoleIds]));
    }
}
