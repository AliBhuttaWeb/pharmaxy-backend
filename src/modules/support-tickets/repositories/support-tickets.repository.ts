import { Injectable } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';

import { BaseRepository, buildSearchFilter } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import {
    CreateSupportTicketDto,
    SupportTicketQueryDto,
    UpdateSupportTicketStatusDto,
} from '../dtos';

const SUPPORT_TICKET_RELATIONS = {
    branch: {
        select: {
            id: true,
            name: true,
            pharmacy: {
                select: { id: true, name: true },
            },
        },
    },
    creator: {
        select: {
            id: true,
            first_name: true,
            last_name: true,
            email: true,
            avatar_url: true,
        },
    },
    messages: {
        orderBy: { created_at: 'asc' as const },
    },
} satisfies Prisma.SupportTicketInclude;

type SupportTicketWithRelations = Prisma.SupportTicketGetPayload<{
    include: typeof SUPPORT_TICKET_RELATIONS;
}>;

@Injectable()
export class SupportTicketsRepository extends BaseRepository<
    SupportTicketWithRelations,
    Prisma.SupportTicketWhereInput,
    Prisma.SupportTicketCreateInput,
    Prisma.SupportTicketUpdateInput,
    Prisma.SupportTicketOrderByWithRelationInput,
    typeof SUPPORT_TICKET_RELATIONS
> {
    constructor(prisma: PrismaService) {
        super(prisma, 'supportTicket', {
            defaultInclude: SUPPORT_TICKET_RELATIONS,
            softDelete: false,
        });
    }

    findMany(branchId: string | undefined, query: SupportTicketQueryDto) {
        const { page, limit, status, search } = query;

        const where: Prisma.SupportTicketWhereInput = {
            ...(branchId && { branch_id: branchId }),
            ...(status && { status }),
            ...buildSearchFilter(search, ['subject', 'ticket_number']),
        };

        return this.paginate({
            where,
            orderBy: { created_at: 'desc' },
            page,
            limit,
        });
    }

    override findById(
        id: string,
        tx?: Prisma.TransactionClient,
    ): Promise<SupportTicketWithRelations | null>;
    override findById(
        id: string,
        branchId?: string,
        tx?: Prisma.TransactionClient,
    ): Promise<SupportTicketWithRelations | null>;
    override findById(
        id: string,
        branchIdOrTx?: string | Prisma.TransactionClient,
        tx?: Prisma.TransactionClient,
    ) {
        if (typeof branchIdOrTx !== 'string') {
            return super.findById(id, branchIdOrTx);
        }

        return this.findFirst({ id, branch_id: branchIdOrTx }, tx, {
            include: SUPPORT_TICKET_RELATIONS,
        });
    }

    override async create(
        branchId: string,
        userId: string,
        dto: CreateSupportTicketDto,
    ): Promise<SupportTicketWithRelations>;
    override create(
        data: Prisma.SupportTicketCreateInput,
        tx?: Prisma.TransactionClient,
    ): Promise<SupportTicketWithRelations>;
    override async create(
        branchIdOrData: string | Prisma.SupportTicketCreateInput,
        userIdOrTx?: string | Prisma.TransactionClient,
        dto?: CreateSupportTicketDto,
    ) {
        if (typeof branchIdOrData !== 'string') {
            return super.create(
                branchIdOrData,
                userIdOrTx as Prisma.TransactionClient | undefined,
            );
        }

        const branchId = branchIdOrData;
        const userId = userIdOrTx as string;
        const payload = dto!;
        const count = await this.count({ branch_id: branchId });
        const ticketNumber = `TK-${String(count + 1).padStart(4, '0')}`;

        return super.create({
            branch: { connect: { id: branchId } },
            creator: { connect: { id: userId } },
            ticket_number: ticketNumber,
            subject: payload.subject,
            ...(payload.message && {
                messages: {
                    create: {
                        user: { connect: { id: userId } },
                        message: payload.message,
                    },
                },
            }),
        });
    }

    updateStatus(id: string, dto: UpdateSupportTicketStatusDto, tx?: Prisma.TransactionClient) {
        return super.update(id, { status: dto.status }, tx);
    }
}
