import { buildPaginatedResponse } from '@/common/pagination';
import { PrismaService } from '@/database/prisma/prisma.service';

import {
    BaseRepository,
    buildDateRangeFilter,
    buildExcludeIdFilter,
    buildOrderBy,
    buildSearchFilter,
    buildSoftDeleteFilter,
} from './index';

class SoftDeleteRepo extends BaseRepository<any, any, any, any, any, any> {
    constructor(prisma: PrismaService) {
        super(prisma, 'category', {
            softDelete: true,
            defaultInclude: { parent: true },
        });
    }
}

class HardDeleteRepo extends BaseRepository<any, any, any, any, any, any> {
    constructor(prisma: PrismaService) {
        super(prisma, 'paymentMethod', {
            softDelete: false,
        });
    }
}

describe('BaseRepository', () => {
    let mockDelegate: any;
    let mockPrisma: any;
    let softRepo: SoftDeleteRepo;
    let hardRepo: HardDeleteRepo;

    beforeEach(() => {
        mockDelegate = {
            findFirst: jest.fn(),
            findUnique: jest.fn(),
            findMany: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            count: jest.fn(),
        };

        mockPrisma = {
            category: mockDelegate,
            paymentMethod: mockDelegate,
            getClient: jest.fn((tx?: any) => tx ?? mockPrisma),
            $transaction: jest.fn((ops: Promise<any>[]) => Promise.all(ops)),
        };

        softRepo = new SoftDeleteRepo(mockPrisma);
        hardRepo = new HardDeleteRepo(mockPrisma);
    });

    it('uses findFirst with deleted_at: null and defaultInclude for soft-delete findById', async () => {
        mockDelegate.findFirst.mockResolvedValue({ id: 'cat-1' });

        const result = await softRepo.findById('cat-1');

        expect(result).toEqual({ id: 'cat-1' });
        expect(mockDelegate.findFirst).toHaveBeenCalledWith({
            where: { id: 'cat-1', deleted_at: null },
            include: { parent: true },
        });
    });

    it('uses findUnique without deleted_at filter for hard-delete findById', async () => {
        mockDelegate.findUnique.mockResolvedValue({ id: 'pm-1' });

        const result = await hardRepo.findById('pm-1');

        expect(result).toEqual({ id: 'pm-1' });
        expect(mockDelegate.findUnique).toHaveBeenCalledWith({
            where: { id: 'pm-1' },
        });
    });

    it('returns unpaginated records when page or limit is omitted', async () => {
        mockDelegate.findMany.mockResolvedValue([{ id: '1' }]);

        const result = await softRepo.paginate({
            where: { deleted_at: null },
            orderBy: { name: 'asc' },
        });

        expect(result).toEqual({ records: [{ id: '1' }] });
        expect(mockPrisma.$transaction).not.toHaveBeenCalled();
        expect(mockDelegate.findMany).toHaveBeenCalledWith({
            where: { deleted_at: null },
            orderBy: { name: 'asc' },
            include: { parent: true },
        });
    });

    it('runs $transaction for paginated queries without tx', async () => {
        mockDelegate.findMany.mockResolvedValue([{ id: '1' }]);
        mockDelegate.count.mockResolvedValue(25);

        const result = await softRepo.paginate({
            where: { deleted_at: null },
            orderBy: { created_at: 'desc' },
            page: 2,
            limit: 10,
        });

        expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
        expect(mockDelegate.findMany).toHaveBeenCalledWith({
            where: { deleted_at: null },
            orderBy: { created_at: 'desc' },
            include: { parent: true },
            skip: 10,
            take: 10,
        });
        expect(mockDelegate.count).toHaveBeenCalledWith({ where: { deleted_at: null } });
        expect(result).toEqual({ records: [{ id: '1' }], total: 25 });
    });

    it('uses Promise.all with tx delegate instead of $transaction when tx is provided', async () => {
        const txDelegate = {
            findMany: jest.fn().mockResolvedValue([{ id: 'tx-1' }]),
            count: jest.fn().mockResolvedValue(1),
        };
        const mockTx = { category: txDelegate } as any;

        const result = await softRepo.paginate({
            where: { deleted_at: null },
            page: 1,
            limit: 10,
            tx: mockTx,
        });

        expect(mockPrisma.$transaction).not.toHaveBeenCalled();
        expect(txDelegate.findMany).toHaveBeenCalled();
        expect(txDelegate.count).toHaveBeenCalled();
        expect(result).toEqual({ records: [{ id: 'tx-1' }], total: 1 });
    });

    it('soft-deletes when softDelete=true and hard-deletes when softDelete=false', async () => {
        mockDelegate.update.mockResolvedValue({ id: 'cat-1' });
        mockDelegate.delete.mockResolvedValue({ id: 'pm-1' });

        await softRepo.delete('cat-1');
        expect(mockDelegate.update).toHaveBeenCalledWith({
            where: { id: 'cat-1' },
            data: { deleted_at: expect.any(Date) },
        });

        await hardRepo.delete('pm-1');
        expect(mockDelegate.delete).toHaveBeenCalledWith({
            where: { id: 'pm-1' },
        });
    });

    it('restores soft-deleted records with defaultInclude', async () => {
        mockDelegate.update.mockResolvedValue({ id: 'cat-1', deleted_at: null });

        await softRepo.restore('cat-1');

        expect(mockDelegate.update).toHaveBeenCalledWith({
            where: { id: 'cat-1' },
            data: { deleted_at: null },
            include: { parent: true },
        });
    });

    it('computes exists via count', async () => {
        mockDelegate.count.mockResolvedValueOnce(2).mockResolvedValueOnce(0);

        await expect(softRepo.exists({ name: 'Pain Relief' })).resolves.toBe(true);
        await expect(softRepo.exists({ name: 'Missing' })).resolves.toBe(false);
    });
});

describe('Repository Query Helpers & buildPaginatedResponse', () => {
    it('buildSearchFilter supports flat and dot-nested fields and ignores blank terms', () => {
        expect(buildSearchFilter('  ', ['name'])).toEqual({});
        expect(buildSearchFilter(undefined, ['name'])).toEqual({});
        expect(buildSearchFilter('para', ['name', 'supplier.name'])).toEqual({
            OR: [
                { name: { contains: 'para', mode: 'insensitive' } },
                { supplier: { name: { contains: 'para', mode: 'insensitive' } } },
            ],
        });
    });

    it('buildSoftDeleteFilter handles true, false, and undefined', () => {
        expect(buildSoftDeleteFilter(true)).toEqual({ deleted_at: { not: null } });
        expect(buildSoftDeleteFilter(false)).toEqual({ deleted_at: null });
        expect(buildSoftDeleteFilter(undefined)).toEqual({});
        expect(buildSoftDeleteFilter(undefined, true)).toEqual({ deleted_at: null });
    });

    it('buildOrderBy falls back safely for disallowed fields', () => {
        const allowed = ['name', 'created_at'] as const;

        expect(buildOrderBy('name', 'asc', allowed, 'created_at', 'desc')).toEqual({
            name: 'asc',
        });
        expect(buildOrderBy('password', 'asc', allowed, 'created_at', 'desc')).toEqual({
            created_at: 'asc',
        });
        expect(buildOrderBy(undefined, undefined, allowed, 'created_at', 'desc')).toEqual({
            created_at: 'desc',
        });
    });

    it('buildDateRangeFilter and buildExcludeIdFilter build expected clauses', () => {
        expect(buildDateRangeFilter()).toBeUndefined();
        expect(buildDateRangeFilter('2026-01-01', '2026-01-31')).toEqual({
            gte: new Date('2026-01-01'),
            lte: new Date('2026-01-31'),
        });
        expect(buildExcludeIdFilter()).toEqual({});
        expect(buildExcludeIdFilter('id-1')).toEqual({ NOT: { id: 'id-1' } });
    });

    it('buildPaginatedResponse attaches pagination meta when total, page, and limit are present (including total=0)', () => {
        expect(buildPaginatedResponse({ records: ['a'] }, {})).toEqual({ records: ['a'] });
        expect(
            buildPaginatedResponse({ records: [], total: 0 }, { page: 1, limit: 10 }),
        ).toEqual({
            records: [],
            pagination: {
                currentPage: 1,
                limit: 10,
                totalRecords: 0,
                totalPages: 0,
                hasNextPage: false,
                hasPreviousPage: false,
            },
        });
    });
});
