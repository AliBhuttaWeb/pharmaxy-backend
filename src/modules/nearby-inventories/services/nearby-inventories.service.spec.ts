import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RadiusUnit, RoleScope, UserStatus } from '@gen/prisma/enums';

import { ROLES } from '@/common/constants';
import { AuthenticatedUser } from '@/modules/auth/types';
import { PREMIUM_FEATUIRES } from '@/modules/subscriptions/constants';

import { MESSAGES } from '../constants';
import { NearbyInventoriesRepository } from '../repositories/nearby-inventories.repository';
import { NearbyInventoriesService } from './nearby-inventories.service';

describe('NearbyInventoriesService', () => {
    let service: NearbyInventoriesService;
    let mockPrisma: any;
    let mockNearbyInventoriesRepo: any;
    let mockNearbyReservationsRepo: any;
    let mockSubscriptionConstraintService: any;

    const branchUser: AuthenticatedUser = {
        id: 'user-1',
        first_name: 'Branch',
        last_name: 'Cashier',
        email: 'cashier@pharmacy.test',
        phone: null,
        status: UserStatus.ACTIVE,
        pharmacy_id: 'pharmacy-1',
        branch_id: 'branch-origin',
        is_email_verified: true,
        is_phone_verified: false,
        roles: [
            {
                id: 'role-1',
                name: ROLES.CASHIER.name,
                role_scope: RoleScope.BRANCH,
                signup_scope: null,
            },
        ],
    };

    const makeBranchProduct = (
        id: string,
        branchId: string,
        latitude: string | null,
        longitude: string | null,
        quantity = 10,
    ) => ({
        id,
        branch_id: branchId,
        quantity,
        branch: {
            id: branchId,
            name: `Branch ${branchId}`,
            latitude,
            longitude,
        },
        product: {
            id: 'prod-1',
            name: 'Paracetamol',
        },
    });

    beforeEach(() => {
        mockPrisma = {
            $transaction: jest.fn(),
        };

        mockNearbyInventoriesRepo = {
            findBranchCoordinates: jest.fn(),
            findAvailableAcrossBranches: jest.fn(),
            findStoreById: jest.fn(),
            incrementBranchProductStock: jest.fn(),
            incrementBatchStock: jest.fn(),
        };

        mockNearbyReservationsRepo = {
            findExpiredActiveReservations: jest.fn().mockResolvedValue([]),
        };

        mockSubscriptionConstraintService = {
            validateFeatureAccess: jest.fn().mockResolvedValue(undefined),
        };

        service = new NearbyInventoriesService(
            mockPrisma,
            mockNearbyInventoriesRepo,
            mockNearbyReservationsRepo,
            mockSubscriptionConstraintService,
        );
    });

    describe('search', () => {
        it('should throw BadRequestException if only one of query latitude/longitude is provided', async () => {
            await expect(service.search({ latitude: 31.5204 }, branchUser)).rejects.toThrow(
                new BadRequestException(MESSAGES.ERROR.COORDINATES_PAIR_REQUIRED),
            );
            expect(mockNearbyInventoriesRepo.findAvailableAcrossBranches).not.toHaveBeenCalled();
        });

        it('should throw BadRequestException when neither query nor active branch has coordinates', async () => {
            mockNearbyInventoriesRepo.findBranchCoordinates.mockResolvedValue({
                id: 'branch-origin',
                pharmacy_id: 'pharmacy-1',
                latitude: null,
                longitude: null,
                city: 'Lahore',
                settings: { search_radius: '5', radius_unit: RadiusUnit.KM },
            });

            await expect(service.search({}, branchUser)).rejects.toThrow(
                new BadRequestException(MESSAGES.ERROR.ORIGIN_COORDINATES_REQUIRED),
            );
            expect(mockSubscriptionConstraintService.validateFeatureAccess).toHaveBeenCalledWith(
                branchUser,
                PREMIUM_FEATUIRES.NEARBY_INVENTORY,
            );
            expect(mockNearbyInventoriesRepo.findAvailableAcrossBranches).not.toHaveBeenCalled();
        });

        it('should filter by branch settings search_radius in KM, exclude null-coordinate branches, and sort by distance_km ascending', async () => {
            // Origin: Lahore (31.5204, 74.3587) with 5 KM default radius
            mockNearbyInventoriesRepo.findBranchCoordinates.mockResolvedValue({
                id: 'branch-origin',
                pharmacy_id: 'pharmacy-1',
                latitude: '31.5204',
                longitude: '74.3587',
                city: 'Lahore',
                settings: { search_radius: '5', radius_unit: RadiusUnit.KM },
            });

            mockNearbyInventoriesRepo.findAvailableAcrossBranches.mockResolvedValue([
                // ~3.3 km away (within 5 km)
                makeBranchProduct('bp-mid', 'branch-mid', '31.5500', '74.3587', 15),
                // ~1.1 km away (nearest, within 5 km)
                makeBranchProduct('bp-near', 'branch-near', '31.5300', '74.3587', 5),
                // ~20 km away (outside 5 km)
                makeBranchProduct('bp-far', 'branch-far', '31.7000', '74.3587', 50),
                // Missing coordinates (must never be included)
                makeBranchProduct('bp-null', 'branch-null', null, null, 100),
            ]);

            const result = await service.search({}, branchUser);

            expect(result.records.map((r) => r.id)).toEqual(['bp-near', 'bp-mid']);
            expect(result.records[0].distance_km).toBeLessThan(result.records[1].distance_km);
            expect(result.records.every((r) => r.distance_km <= 5)).toBe(true);
        });

        it('should convert branch settings search_radius from MILE to KM when radius_unit is MILE', async () => {
            // Origin: (31.5204, 74.3587), radius = 5 MILE (~8.05 km)
            mockNearbyInventoriesRepo.findBranchCoordinates.mockResolvedValue({
                id: 'branch-origin',
                pharmacy_id: 'pharmacy-1',
                latitude: '31.5204',
                longitude: '74.3587',
                city: 'Lahore',
                settings: { search_radius: '5', radius_unit: RadiusUnit.MILE },
            });

            mockNearbyInventoriesRepo.findAvailableAcrossBranches.mockResolvedValue([
                // ~6.6 km away (outside 5 km, but within 5 miles = 8.05 km)
                makeBranchProduct('bp-in-miles', 'branch-in-miles', '31.5800', '74.3587', 10),
                // ~10 km away (outside 5 miles)
                makeBranchProduct('bp-out-miles', 'branch-out-miles', '31.6100', '74.3587', 10),
            ]);

            const result = await service.search({}, branchUser);

            expect(result.records.map((r) => r.id)).toEqual(['bp-in-miles']);
        });

        it('should prefer explicit query coordinates and query radius over branch defaults', async () => {
            mockNearbyInventoriesRepo.findAvailableAcrossBranches.mockResolvedValue([
                makeBranchProduct('bp-near', 'branch-near', '31.5300', '74.3587', 10),
                makeBranchProduct('bp-far', 'branch-far', '31.5600', '74.3587', 10),
            ]);

            const result = await service.search(
                { latitude: 31.5204, longitude: 74.3587, radius: 2, page: 1, limit: 10 },
                branchUser,
            );

            expect(mockNearbyInventoriesRepo.findBranchCoordinates).not.toHaveBeenCalled();
            expect(result.records.map((r) => r.id)).toEqual(['bp-near']);
            expect(result.pagination?.totalRecords).toBe(1);
        });
    });

    describe('getStore', () => {
        it('should throw NotFoundException if store has missing coordinates or is not found', async () => {
            mockNearbyInventoriesRepo.findStoreById.mockResolvedValue(null);

            await expect(service.getStore('branch-missing', {}, branchUser)).rejects.toThrow(
                new NotFoundException(MESSAGES.ERROR.STORE_NOT_FOUND),
            );
        });
    });
});

describe('NearbyInventoriesRepository', () => {
    it('should exclude branches with null latitude/longitude in findAvailableAcrossBranches and findStoreById', async () => {
        const mockPrismaService = {
            branchProduct: {
                findMany: jest.fn().mockResolvedValue([]),
                findFirst: jest.fn().mockResolvedValue(null),
            },
            branch: {
                findFirst: jest.fn().mockResolvedValue(null),
            },
            getClient: jest.fn(),
        };
        mockPrismaService.getClient.mockReturnValue(mockPrismaService);

        const repo = new NearbyInventoriesRepository(mockPrismaService as any);

        await repo.findAvailableAcrossBranches({}, 'branch-origin');
        expect(mockPrismaService.branchProduct.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({
                    branch: expect.objectContaining({
                        latitude: { not: null },
                        longitude: { not: null },
                    }),
                }),
            }),
        );

        await repo.findStoreById('branch-target');
        expect(mockPrismaService.branch.findFirst).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({
                    latitude: { not: null },
                    longitude: { not: null },
                }),
            }),
        );

        await repo.findTargetBranchProductById('bp-1');
        expect(mockPrismaService.branchProduct.findFirst).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({
                    branch: expect.objectContaining({
                        latitude: { not: null },
                        longitude: { not: null },
                    }),
                }),
            }),
        );
    });
});
