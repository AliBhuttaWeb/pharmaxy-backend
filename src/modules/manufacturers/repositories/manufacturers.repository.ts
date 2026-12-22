import { Injectable } from '@nestjs/common';
import { Manufacturer, Prisma } from '@gen/prisma/client';

import {
    BaseRepository,
    buildOrderBy,
    buildSearchFilter,
    buildSoftDeleteFilter,
} from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { CreateManufacturerDto, FindManufacturersQueryDto, UpdateManufacturerDto } from '../dtos';

@Injectable()
export class ManufacturersRepository extends BaseRepository<
    Manufacturer,
    Prisma.ManufacturerWhereInput,
    CreateManufacturerDto,
    UpdateManufacturerDto,
    Prisma.ManufacturerOrderByWithRelationInput
> {
    private static readonly SORTABLE_FIELDS = ['name', 'created_at', 'updated_at'] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'manufacturer', { softDelete: true });
    }

    findMany(query: FindManufacturersQueryDto) {
        const { search, is_deleted, page, limit, sort_by, sort_order } = query;

        const where: Prisma.ManufacturerWhereInput = {
            ...buildSoftDeleteFilter(is_deleted),
            ...buildSearchFilter(search, ['name', 'description']),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            ManufacturersRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findByName(name: string, tx?: Prisma.TransactionClient) {
        return this.findFirst({ name, deleted_at: null }, tx);
    }
}
