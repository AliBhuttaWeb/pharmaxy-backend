import { Injectable } from '@nestjs/common';
import { Category, Prisma } from '@gen/prisma/client';

import {
    BaseRepository,
    buildExcludeIdFilter,
    buildOrderBy,
    buildSearchFilter,
    buildSoftDeleteFilter,
} from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { CreateCategoryDto, CategoryQueryDto, UpdateCategoryDto } from '../dtos';

@Injectable()
export class CategoriesRepository extends BaseRepository<
    Category,
    Prisma.CategoryWhereInput,
    CreateCategoryDto,
    UpdateCategoryDto,
    Prisma.CategoryOrderByWithRelationInput
> {
    private static readonly SORTABLE_FIELDS = ['name', 'created_at', 'updated_at'] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'category', { softDelete: true });
    }

    findMany(query: CategoryQueryDto) {
        const { search, is_deleted, page, limit, sort_by, sort_order } = query;

        const where: Prisma.CategoryWhereInput = {
            ...buildSoftDeleteFilter(is_deleted),
            ...buildSearchFilter(search, ['name', 'description']),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            CategoriesRepository.SORTABLE_FIELDS,
            'name',
            'asc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findByName(name: string, excludeId?: string, tx?: Prisma.TransactionClient) {
        return this.findFirst(
            {
                name,
                deleted_at: null,
                ...buildExcludeIdFilter(excludeId),
            },
            tx,
        );
    }
}
