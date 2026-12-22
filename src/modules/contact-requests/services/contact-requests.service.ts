import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';

import { buildPaginationMeta } from '@/common/pagination';
import { ContactRequestsRepository } from '../repositories/contact-requests.repository';
import { CreateContactRequestDto } from '../dtos/create-contact-request.dto';
import { ContactRequestQueryDto } from '../dtos/contact-request-query.dto';
import { UpdateContactRequestDto } from '../dtos/update-contact-request.dto';
import { CONTACT_REQUEST_MESSAGES } from '../constants/messages.constants';

@Injectable()
export class ContactRequestsService {
    constructor(private readonly contactRequestsRepository: ContactRequestsRepository) {}

    async create(dto: CreateContactRequestDto) {
        const normalizedEmail = dto.email.trim().toLowerCase();
        const existingToday = await this.contactRequestsRepository.findTodayByEmail(normalizedEmail);

        if (existingToday) {
            throw new ConflictException(CONTACT_REQUEST_MESSAGES.ERROR.DUPLICATE_TODAY);
        }

        const contactRequest = await this.contactRequestsRepository.create({
            full_name: dto.full_name.trim(),
            pharmacy_name: dto.pharmacy_name.trim(),
            email: normalizedEmail,
            phone: dto.phone?.trim() || null,
            branch_count: dto.branch_count.trim(),
            preferred_plan: dto.preferred_plan?.trim() || null,
            message: dto.message.trim(),
        });

        return {
            contactRequest,
            message: CONTACT_REQUEST_MESSAGES.SUCCESS.CREATED,
        };
    }

    async findMany(query: ContactRequestQueryDto) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;
        const { records, total, summary } = await this.contactRequestsRepository.findMany(query);
        const pagination = buildPaginationMeta({ currentPage: page, limit, totalRecords: total });

        return {
            records,
            pagination,
            summary,
        };
    }

    async findById(id: string) {
        const contactRequest = await this.contactRequestsRepository.findById(id);
        if (!contactRequest) {
            throw new NotFoundException(CONTACT_REQUEST_MESSAGES.ERROR.NOT_FOUND);
        }
        return { contactRequest };
    }

    async update(id: string, dto: UpdateContactRequestDto) {
        await this.findById(id);

        const data: Prisma.ContactRequestUpdateInput = {
            ...(dto.status !== undefined && { status: dto.status }),
            ...(dto.admin_notes !== undefined && {
                admin_notes: dto.admin_notes.trim() || null,
            }),
            ...(dto.is_read !== undefined && {
                is_read: dto.is_read,
                read_at: dto.is_read ? new Date() : null,
            }),
        };

        const contactRequest = await this.contactRequestsRepository.update(id, data);
        return {
            contactRequest,
            message: CONTACT_REQUEST_MESSAGES.SUCCESS.UPDATED,
        };
    }

    async delete(id: string) {
        await this.findById(id);
        await this.contactRequestsRepository.softDelete(id);
        return {
            message: CONTACT_REQUEST_MESSAGES.SUCCESS.DELETED,
        };
    }
}
