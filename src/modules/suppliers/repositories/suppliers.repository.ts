import { Injectable } from '@nestjs/common';
import { Prisma, Supplier, SupplierStatus } from '@gen/prisma/client';

import {
    BaseRepository,
    buildOrderBy,
    buildSearchFilter,
    buildSoftDeleteFilter,
} from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { CreateSupplierDto, FindSuppliersQueryDto, UpdateSupplierDto } from '../dtos';

@Injectable()
export class SuppliersRepository extends BaseRepository<
    Supplier,
    Prisma.SupplierWhereInput,
    CreateSupplierDto,
    UpdateSupplierDto | Prisma.SupplierUpdateInput,
    Prisma.SupplierOrderByWithRelationInput
> {
    private static readonly SORTABLE_FIELDS = [
        'name',
        'company_name',
        'contact_person',
        'city',
        'status',
        'created_at',
        'updated_at',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'supplier', { softDelete: true });
    }

    findMany(query: FindSuppliersQueryDto) {
        const { search, pharmacy_id, status, is_deleted, page, limit, sort_by, sort_order } = query;

        const where: Prisma.SupplierWhereInput = {
            ...buildSoftDeleteFilter(is_deleted),
            ...buildSearchFilter(search, [
                'name',
                'company_name',
                'contact_person',
                'phone',
                'email',
                'city',
            ]),
            ...(pharmacy_id && { pharmacy_id }),
            ...(status && { status }),
        };

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            SuppliersRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({ where, orderBy, page, limit });
    }

    findByName(pharmacyId: string, name: string, tx?: Prisma.TransactionClient) {
        return this.findFirst({ pharmacy_id: pharmacyId, name, deleted_at: null }, tx);
    }

    override create(dto: CreateSupplierDto, tx?: Prisma.TransactionClient) {
        const { pharmacy_id, ...data } = dto;

        return this.prisma.getClient(tx).supplier.create({
            data: {
                ...data,
                pharmacy: { connect: { id: pharmacy_id } },
            },
        });
    }

    updateStatus(id: string, status: SupplierStatus, tx?: Prisma.TransactionClient) {
        return super.update(id, { status }, tx);
    }
}
