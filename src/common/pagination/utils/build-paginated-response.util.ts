import type { PaginationMeta } from '../types/pagination.type';
import { buildPaginationMeta } from './build-pagination.meta.util';

export type PaginatedQueryResult<T> = {
    records: T[];
    total?: number;
};

export type PaginatedResponse<T> = {
    records: T[];
    pagination?: PaginationMeta;
};

export function buildPaginatedResponse<T>(
    result: PaginatedQueryResult<T>,
    query?: { page?: number; limit?: number },
): PaginatedResponse<T> {
    const { records, total } = result;
    const page = query?.page;
    const limit = query?.limit;

    if (total === undefined || !page || !limit) {
        return { records };
    }

    return {
        records,
        pagination: buildPaginationMeta({
            currentPage: page,
            limit,
            totalRecords: total,
        }),
    };
}
