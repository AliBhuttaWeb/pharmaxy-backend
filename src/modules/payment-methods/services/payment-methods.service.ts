import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { buildPaginatedResponse } from '@/common/pagination';
import { CreatePaymentMethodDto, PaymentMethodQueryDto, UpdatePaymentMethodDto } from '../dtos';
import { PaymentMethodsRepository } from '../repositories/payment-methods.repository';
import { MESSAGES } from '../constants';

@Injectable()
export class PaymentMethodsService {
    constructor(private readonly paymentMethodsRepository: PaymentMethodsRepository) {}

    async findMany(query: PaymentMethodQueryDto) {
        const result = await this.paymentMethodsRepository.findMany(query);
        return buildPaginatedResponse(result, query);
    }

    async findById(id: string) {
        const paymentMethod = await this.paymentMethodsRepository.findById(id);

        if (!paymentMethod) {
            throw new NotFoundException(MESSAGES.ERROR.NOT_FOUND);
        }

        return { paymentMethod };
    }

    async create(dto: CreatePaymentMethodDto) {
        const existingByName = await this.paymentMethodsRepository.findByName(dto.name);
        if (existingByName) {
            throw new ConflictException(MESSAGES.ERROR.NAME_ALREADY_EXISTS);
        }

        const existingByCode = await this.paymentMethodsRepository.findByCode(dto.code);
        if (existingByCode) {
            throw new ConflictException(MESSAGES.ERROR.CODE_ALREADY_EXISTS);
        }

        const paymentMethod = await this.paymentMethodsRepository.create(dto);
        return {
            paymentMethod,
            message: MESSAGES.SUCCESS.CREATED,
        };
    }

    async update(id: string, dto: UpdatePaymentMethodDto) {
        await this.findById(id);

        if (dto.name) {
            const existingByName = await this.paymentMethodsRepository.findByName(dto.name, id);
            if (existingByName) {
                throw new ConflictException(MESSAGES.ERROR.NAME_ALREADY_EXISTS);
            }
        }

        if (dto.code) {
            const existingByCode = await this.paymentMethodsRepository.findByCode(dto.code, id);
            if (existingByCode) {
                throw new ConflictException(MESSAGES.ERROR.CODE_ALREADY_EXISTS);
            }
        }

        const paymentMethod = await this.paymentMethodsRepository.update(id, dto);
        return {
            paymentMethod,
            message: MESSAGES.SUCCESS.UPDATED,
        };
    }

    async delete(id: string) {
        await this.findById(id);

        await this.paymentMethodsRepository.delete(id);
        return { message: MESSAGES.SUCCESS.DELETED };
    }
}
