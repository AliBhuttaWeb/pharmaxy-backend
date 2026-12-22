import { Injectable } from '@nestjs/common';
import { Prisma } from '@gen/prisma/client';

import { BaseRepository } from '@/common/repositories';
import { PrismaService } from '@/database/prisma/prisma.service';

import { PharmacyPaymentMethodQueryDto } from '../dtos';

const PHARMACY_PAYMENT_METHOD_RELATIONS = {
    payment_method: {
        include: { provider: true },
    },
} satisfies Prisma.PharmacyPaymentMethodInclude;

type PharmacyPaymentMethodWithRelations = Prisma.PharmacyPaymentMethodGetPayload<{
    include: typeof PHARMACY_PAYMENT_METHOD_RELATIONS;
}>;

@Injectable()
export class PharmacyPaymentMethodsRepository extends BaseRepository<
    PharmacyPaymentMethodWithRelations,
    Prisma.PharmacyPaymentMethodWhereInput,
    Prisma.PharmacyPaymentMethodUncheckedCreateInput,
    Prisma.PharmacyPaymentMethodUncheckedUpdateInput,
    Prisma.PharmacyPaymentMethodOrderByWithRelationInput,
    typeof PHARMACY_PAYMENT_METHOD_RELATIONS
> {
    constructor(prisma: PrismaService) {
        super(prisma, 'pharmacyPaymentMethod', {
            defaultInclude: PHARMACY_PAYMENT_METHOD_RELATIONS,
            softDelete: false,
        });
    }

    findByPaymentMethodId(
        pharmacyId: string,
        paymentMethodId: string,
        tx?: Prisma.TransactionClient,
    ) {
        return this.prisma.getClient(tx).pharmacyPaymentMethod.findUnique({
            where: {
                pharmacy_id_payment_method_id: {
                    pharmacy_id: pharmacyId,
                    payment_method_id: paymentMethodId,
                },
            },
        });
    }

    findMany(
        pharmacyId: string,
        query?: PharmacyPaymentMethodQueryDto,
        tx?: Prisma.TransactionClient,
    ) {
        const { page, limit, is_active } = query ?? {};

        const where: Prisma.PharmacyPaymentMethodWhereInput = {
            pharmacy_id: pharmacyId,
            ...(is_active !== undefined && { is_active }),
        };

        return this.paginate({
            where,
            orderBy: { display_order: 'asc' },
            page,
            limit,
            tx,
        });
    }

    override findById(
        id: string,
        tx?: Prisma.TransactionClient,
    ): Promise<PharmacyPaymentMethodWithRelations | null>;
    override findById(
        id: string,
        pharmacyId?: string,
        tx?: Prisma.TransactionClient,
    ): Promise<PharmacyPaymentMethodWithRelations | null>;
    override findById(
        id: string,
        pharmacyIdOrTx?: string | Prisma.TransactionClient,
        tx?: Prisma.TransactionClient,
    ) {
        if (typeof pharmacyIdOrTx !== 'string') {
            return super.findById(id, pharmacyIdOrTx);
        }

        return this.findFirst({ id, pharmacy_id: pharmacyIdOrTx }, tx, {
            include: PHARMACY_PAYMENT_METHOD_RELATIONS,
        });
    }

    override update(
        id: string,
        pharmacyIdOrData: string | Prisma.PharmacyPaymentMethodUncheckedUpdateInput,
        dataOrTx?: Prisma.PharmacyPaymentMethodUncheckedUpdateInput | Prisma.TransactionClient,
        tx?: Prisma.TransactionClient,
    ) {
        if (typeof pharmacyIdOrData === 'string') {
            return super.update(
                id,
                dataOrTx as Prisma.PharmacyPaymentMethodUncheckedUpdateInput,
                tx,
            );
        }

        return super.update(id, pharmacyIdOrData, dataOrTx as Prisma.TransactionClient | undefined);
    }

    updateStatus(id: string, pharmacyId: string, isActive: boolean, tx?: Prisma.TransactionClient) {
        return this.prisma.getClient(tx).pharmacyPaymentMethod.updateMany({
            where: { id, pharmacy_id: pharmacyId },
            data: { is_active: isActive },
        });
    }
}
