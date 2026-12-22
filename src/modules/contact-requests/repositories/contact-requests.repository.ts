import { Injectable } from '@nestjs/common';
import { ContactRequest, ContactRequestStatus, Prisma } from '@gen/prisma/client';

import { BaseRepository, buildSearchFilter } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { ContactRequestQueryDto } from '../dtos/contact-request-query.dto';

@Injectable()
export class ContactRequestsRepository extends BaseRepository<
    ContactRequest,
    Prisma.ContactRequestWhereInput,
    Prisma.ContactRequestCreateInput,
    Prisma.ContactRequestUpdateInput,
    Prisma.ContactRequestOrderByWithRelationInput
> {
    constructor(prisma: PrismaService) {
        super(prisma, 'contactRequest', { softDelete: true });
    }

    private buildWhere(query: ContactRequestQueryDto): Prisma.ContactRequestWhereInput {
        const { search, status, is_read } = query;

        return {
            deleted_at: null,
            ...(status && { status }),
            ...(is_read !== undefined && { is_read }),
            ...buildSearchFilter(search, ['full_name', 'pharmacy_name', 'email', 'phone', 'message']),
        };
    }

    findTodayByEmail(email: string) {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        return this.prisma.contactRequest.findFirst({
            where: {
                email,
                deleted_at: null,
                created_at: { gte: startOfDay },
            },
            select: { id: true },
        });
    }

    async findMany(query: ContactRequestQueryDto) {
        const where = this.buildWhere(query);
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;

        const [{ records, total = 0 }, unread, newCount, demoScheduled] = await Promise.all([
            this.paginate({ where, orderBy: { created_at: 'desc' }, page, limit }),
            this.count({ deleted_at: null, is_read: false }),
            this.count({ deleted_at: null, status: ContactRequestStatus.NEW }),
            this.count({ deleted_at: null, status: ContactRequestStatus.DEMO_SCHEDULED }),
        ]);

        return {
            records,
            total,
            summary: {
                total,
                unread,
                newCount,
                demoScheduled,
            },
        };
    }

    softDelete(id: string, tx?: Prisma.TransactionClient) {
        return super.delete(id, tx);
    }
}
