import { Injectable } from '@nestjs/common';
import { Prisma, UserStatus } from '@gen/prisma/client';

import { BaseRepository, buildOrderBy, buildSearchFilter } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { FindUsersQueryDto } from '../dtos';

const USER_RELATIONS = {
    user_roles: {
        include: { role: true },
    },
    user_branches: {
        include: { branch: true },
    },
} satisfies Prisma.UserInclude;

type UserWithRelations = Prisma.UserGetPayload<{ include: typeof USER_RELATIONS }>;

@Injectable()
export class UsersRepository extends BaseRepository<
    UserWithRelations,
    Prisma.UserWhereInput,
    Prisma.UserUncheckedCreateInput,
    Prisma.UserUpdateInput,
    Prisma.UserOrderByWithRelationInput,
    typeof USER_RELATIONS
> {
    private static readonly SORTABLE_FIELDS = [
        'first_name',
        'last_name',
        'email',
        'phone',
        'status',
        'created_at',
        'updated_at',
        'last_login_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'user', {
            defaultInclude: USER_RELATIONS,
            softDelete: false,
        });
    }

    findMany(query: FindUsersQueryDto, pharmacyId?: string, excludeId?: string) {
        const { search, status, page, limit, sort_by, sort_order } = query;

        const andConditions: Prisma.UserWhereInput[] = [];

        if (excludeId) {
            andConditions.push({ NOT: { id: excludeId } });
        }

        if (pharmacyId) {
            andConditions.push({
                OR: [
                    { pharmacy_id: pharmacyId },
                    { user_branches: { some: { branch: { pharmacy_id: pharmacyId } } } },
                ],
            });
        }

        const searchFilter = buildSearchFilter(search, ['first_name', 'last_name', 'email', 'phone']);
        if ('OR' in searchFilter) {
            andConditions.push(searchFilter);
        }

        if (status) {
            andConditions.push({ status });
        }

        const where: Prisma.UserWhereInput =
            andConditions.length > 0 ? { AND: andConditions } : {};

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            UsersRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findByEmail(email: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).user.findUnique({ where: { email } });
    }

    findByPhone(phone: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).user.findUnique({ where: { phone } });
    }

    updateStatus(id: string, status: UserStatus, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).user.update({
            where: { id },
            data: { status },
        });
    }

    countByPharmacyId(pharmacyId: string, tx?: Prisma.TransactionClient) {
        return this.count({ pharmacy_id: pharmacyId }, tx);
    }

    updatePharmacy(userId: string, pharmacyId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).user.update({
            where: { id: userId },
            data: { pharmacy_id: pharmacyId },
        });
    }

    createUserRole(userId: string, roleId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).userRole.create({
            data: { user_id: userId, role_id: roleId },
        });
    }

    deleteUserRoles(userId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).userRole.deleteMany({
            where: { user_id: userId },
        });
    }

    markEmailVerified(userId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).user.update({
            where: { id: userId },
            data: { is_email_verified: true },
        });
    }

    markPhoneVerified(userId: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).user.update({
            where: { id: userId },
            data: { is_phone_verified: true },
        });
    }
}
