import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { RoleScope, SignupScope, UserStatus } from '@gen/prisma/enums';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ROLES } from '@/common/constants';
import { AuthenticatedUser } from '@/modules/auth/types';

import { MESSAGES } from '../constants/messages.constants';
import { CreateBranchDto, UpdateBranchDto } from '../dtos';
import { BranchesService } from './branches.service';

describe('BranchesService', () => {
    let service: BranchesService;
    let mockBranchesRepo: any;
    let mockSubscriptionConstraintService: any;

    const pharmacyAdminUser: AuthenticatedUser = {
        id: 'user-1',
        first_name: 'Admin',
        last_name: 'User',
        email: 'admin@pharmacy.test',
        phone: null,
        status: UserStatus.ACTIVE,
        pharmacy_id: 'pharmacy-1',
        branch_id: 'branch-1',
        is_email_verified: true,
        is_phone_verified: false,
        roles: [
            {
                id: 'role-1',
                name: ROLES.PHARMACY_ADMIN.name,
                role_scope: RoleScope.PHARMACY,
                signup_scope: SignupScope.CONSOLE,
            },
        ],
    };

    beforeEach(() => {
        mockBranchesRepo = {
            findById: jest.fn(),
            delete: jest.fn(),
            findMany: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            countByPharmacyId: jest.fn(),
            findByName: jest.fn(),
            findMainBranch: jest.fn(),
            updateStatus: jest.fn(),
        };

        mockSubscriptionConstraintService = {
            validateBranchesLimit: jest.fn(),
        };

        service = new BranchesService(mockBranchesRepo, mockSubscriptionConstraintService);
    });

    describe('create', () => {
        it('should create a branch with required latitude and longitude', async () => {
            const dto: CreateBranchDto = {
                pharmacy_id: '550e8400-e29b-41d4-a716-446655440000',
                name: 'Downtown Branch',
                address: '123 Main St',
                city: 'Lahore',
                country: 'Pakistan',
                latitude: 31.5204,
                longitude: 74.3587,
            };

            mockBranchesRepo.countByPharmacyId.mockResolvedValue(0);
            mockBranchesRepo.findByName.mockResolvedValue(null);
            mockBranchesRepo.create.mockResolvedValue({
                id: 'branch-new',
                ...dto,
                pharmacy_id: 'pharmacy-1',
                is_main: true,
            });

            const result = await service.create(dto, pharmacyAdminUser);

            expect(mockBranchesRepo.create).toHaveBeenCalledWith({
                ...dto,
                is_main: true,
                pharmacy_id: 'pharmacy-1',
            });
            expect(result.message).toBe(MESSAGES.SUCCESS.CREATED);
            expect(result.branch.latitude).toBe(31.5204);
            expect(result.branch.longitude).toBe(74.3587);
        });
    });

    describe('update', () => {
        const existingBranch = {
            id: 'branch-1',
            pharmacy_id: 'pharmacy-1',
            name: 'Main Branch',
            is_main: true,
            latitude: '31.5204000',
            longitude: '74.3587000',
        };

        it('should throw BadRequestException if only latitude is provided', async () => {
            mockBranchesRepo.findById.mockResolvedValue(existingBranch);

            await expect(
                service.update('branch-1', { latitude: 31.55 }, pharmacyAdminUser),
            ).rejects.toThrow(new BadRequestException(MESSAGES.ERROR.COORDINATES_PAIR_REQUIRED));
            expect(mockBranchesRepo.update).not.toHaveBeenCalled();
        });

        it('should throw BadRequestException if only longitude is provided', async () => {
            mockBranchesRepo.findById.mockResolvedValue(existingBranch);

            await expect(
                service.update('branch-1', { longitude: 74.36 }, pharmacyAdminUser),
            ).rejects.toThrow(new BadRequestException(MESSAGES.ERROR.COORDINATES_PAIR_REQUIRED));
            expect(mockBranchesRepo.update).not.toHaveBeenCalled();
        });

        it('should throw BadRequestException if latitude or longitude is null', async () => {
            mockBranchesRepo.findById.mockResolvedValue(existingBranch);

            await expect(
                service.update(
                    'branch-1',
                    { latitude: null as unknown as number, longitude: 74.36 },
                    pharmacyAdminUser,
                ),
            ).rejects.toThrow(new BadRequestException(MESSAGES.ERROR.COORDINATES_PAIR_REQUIRED));
            expect(mockBranchesRepo.update).not.toHaveBeenCalled();
        });

        it('should update coordinates when both latitude and longitude are provided', async () => {
            mockBranchesRepo.findById.mockResolvedValue(existingBranch);
            mockBranchesRepo.update.mockResolvedValue({
                ...existingBranch,
                latitude: '31.5500000',
                longitude: '74.3600000',
            });

            const result = await service.update(
                'branch-1',
                { latitude: 31.55, longitude: 74.36 },
                pharmacyAdminUser,
            );

            expect(mockBranchesRepo.update).toHaveBeenCalledWith('branch-1', {
                latitude: 31.55,
                longitude: 74.36,
            });
            expect(result.message).toBe(MESSAGES.SUCCESS.UPDATED);
        });

        it('should allow updating non-coordinate fields without latitude or longitude', async () => {
            mockBranchesRepo.findById.mockResolvedValue(existingBranch);
            mockBranchesRepo.findByName.mockResolvedValue(null);
            mockBranchesRepo.update.mockResolvedValue({
                ...existingBranch,
                name: 'Renamed Branch',
            });

            const result = await service.update(
                'branch-1',
                { name: 'Renamed Branch' },
                pharmacyAdminUser,
            );

            expect(mockBranchesRepo.update).toHaveBeenCalledWith('branch-1', {
                name: 'Renamed Branch',
            });
            expect(result.message).toBe(MESSAGES.SUCCESS.UPDATED);
        });
    });

    describe('delete', () => {
        it('should throw NotFoundException if branch does not exist', async () => {
            mockBranchesRepo.findById.mockResolvedValue(null);

            await expect(service.delete('non-existent-id', pharmacyAdminUser)).rejects.toThrow(
                new NotFoundException(MESSAGES.ERROR.NOT_FOUND),
            );
            expect(mockBranchesRepo.delete).not.toHaveBeenCalled();
        });

        it('should throw ConflictException if trying to delete the main branch', async () => {
            mockBranchesRepo.findById.mockResolvedValue({
                id: 'branch-1',
                pharmacy_id: 'pharmacy-1',
                name: 'Main Branch',
                is_main: true,
            });

            await expect(service.delete('branch-1', pharmacyAdminUser)).rejects.toThrow(
                new ConflictException(MESSAGES.ERROR.CANNOT_DELETE_MAIN_BRANCH),
            );
            expect(mockBranchesRepo.delete).not.toHaveBeenCalled();
        });

        it('should delete and return success message when branch is not main branch', async () => {
            mockBranchesRepo.findById.mockResolvedValue({
                id: 'branch-2',
                pharmacy_id: 'pharmacy-1',
                name: 'Secondary Branch',
                is_main: false,
            });
            mockBranchesRepo.delete.mockResolvedValue({ id: 'branch-2', deleted_at: new Date() });

            const result = await service.delete('branch-2', pharmacyAdminUser);

            expect(mockBranchesRepo.delete).toHaveBeenCalledWith('branch-2');
            expect(result).toEqual({ message: MESSAGES.SUCCESS.DELETED });
        });
    });

    describe('DTO validation', () => {
        const basePayload = {
            pharmacy_id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Central Branch',
            address: '123 Main St',
            city: 'Lahore',
            country: 'Pakistan',
        };

        it('should fail CreateBranchDto validation when latitude or longitude is missing', async () => {
            const dto = plainToInstance(CreateBranchDto, basePayload);
            const errors = await validate(dto);
            const props = errors.map((e) => e.property);

            expect(props).toContain('latitude');
            expect(props).toContain('longitude');
        });

        it('should pass CreateBranchDto validation with valid numeric or string coordinates', async () => {
            const dto = plainToInstance(CreateBranchDto, {
                ...basePayload,
                latitude: '31.5204',
                longitude: '74.3587',
            });
            const errors = await validate(dto);

            expect(errors).toHaveLength(0);
            expect(dto.latitude).toBe(31.5204);
            expect(dto.longitude).toBe(74.3587);
        });

        it('should reject pharmacy_id on UpdateBranchDto when non-whitelisted properties are forbidden', async () => {
            const dto = plainToInstance(UpdateBranchDto, {
                pharmacy_id: '550e8400-e29b-41d4-a716-446655440000',
                name: 'Updated Name',
            });
            const errors = await validate(dto, {
                whitelist: true,
                forbidNonWhitelisted: true,
            });
            const props = errors.map((e) => e.property);

            expect(props).toContain('pharmacy_id');
        });
    });
});
