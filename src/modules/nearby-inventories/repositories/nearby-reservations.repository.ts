import { Injectable } from '@nestjs/common';
import { NearbyReservationStatus, Prisma } from '@gen/prisma/client';

import { BaseRepository, buildOrderBy, buildSearchFilter } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { RESERVATION_DIRECTION } from '../constants';
import { NearbyReservationsQueryDto } from '../dtos';

const BRANCH_SUMMARY_SELECT = {
    id: true,
    name: true,
    address: true,
    city: true,
    phone: true,
    email: true,
    pharmacy: {
        select: {
            id: true,
            name: true,
            phone: true,
            email: true,
        },
    },
} as const;

const NEARBY_RESERVATION_RELATIONS = {
    requesting_branch: { select: BRANCH_SUMMARY_SELECT },
    target_branch: { select: BRANCH_SUMMARY_SELECT },
    branch_product: {
        select: {
            id: true,
            quantity: true,
            selling_price: true,
            product: {
                select: {
                    id: true,
                    name: true,
                    generic_name: true,
                    strength: true,
                    pack_quantity: true,
                    barcode: true,
                    manufacturer: { select: { id: true, name: true } },
                    category: { select: { id: true, name: true } },
                    dosage_form: { select: { id: true, name: true } },
                },
            },
        },
    },
    branch_product_batch: {
        select: {
            id: true,
            batch_number: true,
            expiry_date: true,
            mrp: true,
            purchase_price: true,
            quantity: true,
        },
    },
} satisfies Prisma.NearbyReservationInclude;

type NearbyReservationWithRelations = Prisma.NearbyReservationGetPayload<{
    include: typeof NEARBY_RESERVATION_RELATIONS;
}>;

@Injectable()
export class NearbyReservationsRepository extends BaseRepository<
    NearbyReservationWithRelations,
    Prisma.NearbyReservationWhereInput,
    Prisma.NearbyReservationCreateInput,
    Prisma.NearbyReservationUpdateInput,
    Prisma.NearbyReservationOrderByWithRelationInput,
    typeof NEARBY_RESERVATION_RELATIONS
> {
    private static readonly SORTABLE_FIELDS = [
        'created_at',
        'expires_at',
        'quantity',
        'status',
        'reservation_number',
    ] as const;

    constructor(prisma: PrismaService) {
        super(prisma, 'nearbyReservation', {
            defaultInclude: NEARBY_RESERVATION_RELATIONS,
            softDelete: true,
        });
    }

    findExpiredActiveReservations(now: Date, branchId?: string) {
        return this.prisma.nearbyReservation.findMany({
            where: {
                deleted_at: null,
                status: {
                    in: [NearbyReservationStatus.PENDING, NearbyReservationStatus.CONFIRMED],
                },
                expires_at: { lte: now },
                ...(branchId && {
                    OR: [{ requesting_branch_id: branchId }, { target_branch_id: branchId }],
                }),
            },
            select: {
                id: true,
                branch_product_id: true,
                branch_product_batch_id: true,
                quantity: true,
            },
        });
    }

    markExpired(id: string, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).nearbyReservation.update({
            where: { id },
            data: { status: NearbyReservationStatus.EXPIRED },
        });
    }

    updateStatus(
        id: string,
        data: Prisma.NearbyReservationUpdateInput,
        tx?: Prisma.TransactionClient,
    ) {
        return super.update(id, data, tx);
    }

    findMany(query: NearbyReservationsQueryDto, currentBranchId?: string) {
        const {
            page,
            limit,
            search,
            sort_by,
            sort_order,
            direction = RESERVATION_DIRECTION.ALL,
            status,
            branch_product_id,
            requesting_branch_id,
            target_branch_id,
        } = query;

        const andConditions: Prisma.NearbyReservationWhereInput[] = [{ deleted_at: null }];

        if (currentBranchId) {
            if (direction === RESERVATION_DIRECTION.OUTGOING) {
                andConditions.push({ requesting_branch_id: currentBranchId });
            } else if (direction === RESERVATION_DIRECTION.INCOMING) {
                andConditions.push({ target_branch_id: currentBranchId });
            } else {
                andConditions.push({
                    OR: [
                        { requesting_branch_id: currentBranchId },
                        { target_branch_id: currentBranchId },
                    ],
                });
            }
        }

        if (requesting_branch_id) andConditions.push({ requesting_branch_id });
        if (target_branch_id) andConditions.push({ target_branch_id });
        if (status) andConditions.push({ status });
        if (branch_product_id) andConditions.push({ branch_product_id });

        const searchFilter = buildSearchFilter(search, [
            'reservation_number',
            'customer_name',
            'customer_phone',
            'branch_product.product.name',
            'branch_product.product.generic_name',
            'requesting_branch.name',
            'target_branch.name',
        ]);
        if ('OR' in searchFilter) {
            andConditions.push(searchFilter);
        }

        const orderBy = buildOrderBy(
            sort_by,
            sort_order,
            NearbyReservationsRepository.SORTABLE_FIELDS,
            'created_at',
            'desc',
        );

        return this.paginate({
            where: { AND: andConditions },
            orderBy,
            page,
            limit,
        });
    }
}
