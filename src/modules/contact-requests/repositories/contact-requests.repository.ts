import { Injectable } from '@nestjs/common';
import { ContactRequestStatus, Prisma } from '@gen/prisma/client';

import { PrismaService } from '@/database/prisma/prisma.service';
import { ContactRequestQueryDto } from '../dtos/contact-request-query.dto';

@Injectable()
export class ContactRequestsRepository {
    constructor(private readonly prisma: PrismaService) {}

    private buildWhere(query: ContactRequestQueryDto): Prisma.ContactRequestWhereInput {
        const { search, status, is_read } = query;

        return {
            deleted_at: null,
            ...(status && { status }),
            ...(is_read !== undefined && { is_read }),
            ...(search && {
                OR: [
                    { full_name: { contains: search, mode: 'insensitive' } },
                    { pharmacy_name: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                    { phone: { contains: search, mode: 'insensitive' } },
                    { message: { contains: search, mode: 'insensitive' } },
                ],
            }),
        };
    }

    create(data: Prisma.ContactRequestCreateInput) {
        return this.prisma.contactRequest.create({ data });
    }

    async findMany(query: ContactRequestQueryDto) {
        const where = this.buildWhere(query);
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;
        const skip = (page - 1) * limit;

        const [records, total, unread, newCount, demoScheduled] = await Promise.all([
            this.prisma.contactRequest.findMany({
                where,
                orderBy: [{ is_read: 'asc' }, { created_at: 'desc' }],
                skip,
                take: limit,
            }),
            this.prisma.contactRequest.count({ where }),
            this.prisma.contactRequest.count({ where: { deleted_at: null, is_read: false } }),
            this.prisma.contactRequest.count({
                where: { deleted_at: null, status: ContactRequestStatus.NEW },
            }),
            this.prisma.contactRequest.count({
                where: { deleted_at: null, status: ContactRequestStatus.DEMO_SCHEDULED },
            }),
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

    findById(id: string) {
        return this.prisma.contactRequest.findFirst({
            where: { id, deleted_at: null },
        });
    }

    update(id: string, data: Prisma.ContactRequestUpdateInput) {
        return this.prisma.contactRequest.update({
            where: { id },
            data,
        });
    }

    softDelete(id: string) {
        return this.prisma.contactRequest.update({
            where: { id },
            data: { deleted_at: new Date() },
        });
    }
}
