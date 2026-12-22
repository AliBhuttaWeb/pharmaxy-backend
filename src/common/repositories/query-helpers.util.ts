import type { Prisma } from '@gen/prisma/client';

/**
 * Builds a case-insensitive Prisma `OR` search filter across one or more fields.
 * Supports dot-notation for nested relation fields (e.g. `'supplier.name'`).
 */
export function buildSearchFilter(
    search: string | undefined,
    fields: readonly string[],
): { OR: Record<string, unknown>[] } | Record<string, never> {
    const term = search?.trim();

    if (!term || fields.length === 0) {
        return {};
    }

    const conditions = fields.map((field) => {
        const segments = field.split('.');
        const leaf: Record<string, unknown> = {
            contains: term,
            mode: 'insensitive',
        };

        return segments.reduceRight<Record<string, unknown>>(
            (acc, segment) => ({ [segment]: acc }),
            leaf,
        );
    });

    return { OR: conditions };
}

/**
 * Builds a Prisma soft-delete filter from the standard `is_deleted` query parameter.
 *
 * - `true`  -> `{ deleted_at: { not: null } }`
 * - `false` -> `{ deleted_at: null }`
 * - `undefined` -> `{}` by default, or `{ deleted_at: null }` when `defaultActiveOnly` is `true`
 */
export function buildSoftDeleteFilter(
    isDeleted?: boolean,
    defaultActiveOnly = false,
): { deleted_at: null | { not: null } } | Record<string, never> {
    if (isDeleted === undefined) {
        return defaultActiveOnly ? { deleted_at: null } : {};
    }

    return {
        deleted_at: isDeleted ? { not: null } : null,
    };
}

/**
 * Builds a safe Prisma `orderBy` object by validating `sortBy` against an explicit allow-list.
 */
export function buildOrderBy<TField extends string>(
    sortBy: string | undefined,
    sortOrder: Prisma.SortOrder | undefined,
    allowedFields: readonly TField[],
    defaultField: TField,
    defaultOrder: Prisma.SortOrder = 'desc',
): Record<TField, Prisma.SortOrder> {
    const field: TField =
        sortBy && (allowedFields as readonly string[]).includes(sortBy)
            ? (sortBy as TField)
            : defaultField;

    return {
        [field]: sortOrder ?? defaultOrder,
    } as Record<TField, Prisma.SortOrder>;
}

/**
 * Builds a Prisma date range filter (`gte` / `lte`) if at least one bound is provided.
 */
export function buildDateRangeFilter(
    fromDate?: string | Date,
    toDate?: string | Date,
): { gte?: Date; lte?: Date } | undefined {
    if (!fromDate && !toDate) {
        return undefined;
    }

    return {
        ...(fromDate && { gte: new Date(fromDate) }),
        ...(toDate && { lte: new Date(toDate) }),
    };
}

/**
 * Builds a Prisma `NOT: { id }` exclusion filter (useful for uniqueness checks on updates).
 */
export function buildExcludeIdFilter(
    excludeId?: string,
): { NOT: { id: string } } | Record<string, never> {
    return excludeId ? { NOT: { id: excludeId } } : {};
}
