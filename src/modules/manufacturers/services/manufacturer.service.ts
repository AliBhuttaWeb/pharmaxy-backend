import {
    ConflictException,
    forwardRef,
    Inject,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { MESSAGES } from '../constants';
import { CreateManufacturerDto, FindManufacturersQueryDto, UpdateManufacturerDto } from '../dtos';
import { ManufacturersRepository } from '../repositories/manufacturers.repository';
import { ProductsService } from '@/modules/products/services/products.service';
import { buildPaginatedResponse } from '@/common/pagination';

@Injectable()
export class ManufacturersService {
    constructor(
        private readonly manufacturersRepository: ManufacturersRepository,
        @Inject(forwardRef(() => ProductsService))
        private readonly productsService: ProductsService,
    ) {}

    async list(query: FindManufacturersQueryDto) {
        const result = await this.manufacturersRepository.findMany(query);
        return buildPaginatedResponse(result, query);
    }

    async get(id: string) {
        const manufacturer = await this.manufacturersRepository.findById(id);

        if (!manufacturer) {
            throw new NotFoundException(MESSAGES.ERROR.NOT_FOUND);
        }

        return { manufacturer };
    }

    async create(dto: CreateManufacturerDto) {
        const existingManufacturer = await this.manufacturersRepository.findByName(dto.name);

        if (existingManufacturer) {
            throw new ConflictException(MESSAGES.ERROR.NAME_ALREADY_EXISTS);
        }

        const manufacturer = await this.manufacturersRepository.create(dto);

        return {
            manufacturer,
            message: MESSAGES.SUCCESS.CREATED,
        };
    }

    async update(id: string, dto: UpdateManufacturerDto) {
        const manufacturer = await this.manufacturersRepository.findById(id);

        if (!manufacturer) {
            throw new NotFoundException(MESSAGES.ERROR.NOT_FOUND);
        }

        if (dto.name && dto.name !== manufacturer.name) {
            const existingManufacturer = await this.manufacturersRepository.findByName(dto.name);

            if (existingManufacturer && existingManufacturer.id !== id) {
                throw new ConflictException(MESSAGES.ERROR.NAME_ALREADY_EXISTS);
            }
        }

        const updatedManufacturer = await this.manufacturersRepository.update(id, dto);

        return {
            manufacturer: updatedManufacturer,
            message: MESSAGES.SUCCESS.UPDATED,
        };
    }

    async delete(id: string) {
        const manufacturer = await this.manufacturersRepository.findById(id);

        if (!manufacturer) {
            throw new NotFoundException(MESSAGES.ERROR.NOT_FOUND);
        }

        const isInUse = await this.productsService.existsByManufacturer(id);
        if (isInUse) {
            throw new ConflictException(MESSAGES.ERROR.IN_USE);
        }

        await this.manufacturersRepository.delete(id);

        return {
            message: MESSAGES.SUCCESS.DELETED,
        };
    }
}
