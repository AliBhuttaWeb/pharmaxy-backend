import type { Prisma, PrismaClient } from '@gen/prisma/client';

import type { PaginatedQueryResult } from '@/common/pagination';
import { getPaginationOptions } from '@/common/pagination';
import { PrismaService } from '@/database/prisma/prisma.service';

export type PrismaModelName = {
    [K in keyof PrismaClient]: PrismaClient[K] extends {
        findMany: (...args: any[]) => any;
        findFirst: (...args: any[]) => any;
        count: (...args: any[]) => any;
    }
        ? K
        : never;
}[keyof PrismaClient];

export interface BaseRepositoryOptions<TInclude = Record<string, unknown>> {
    /** Default Prisma `include` applied to standard reads and writes (`findById`, `paginate`, `create`, `update`, `restore`). */
    defaultInclude?: TInclude;
    /** When `true` (default), `findById` filters `deleted_at: null` and `delete` performs a soft delete. */
    softDelete?: boolean;
}

export interface PaginateOptions<
    TWhere = Record<string, unknown>,
    TOrderBy = Record<string, unknown>,
    TInclude = Record<string, unknown>,
> {
    where?: TWhere;
    orderBy?: TOrderBy | TOrderBy[];
    page?: number;
    limit?: number;
    include?: TInclude;
    select?: Record<string, unknown>;
    tx?: Prisma.TransactionClient;
}

export interface FindFirstOptions<TInclude = Record<string, unknown>> {
    include?: TInclude;
    select?: Record<string, unknown>;
    orderBy?: Record<string, unknown> | Record<string, unknown>[];
}

export abstract class BaseRepository<
    TModel extends Record<string, any> = any,
    TWhere extends Record<string, any> = Record<string, any>,
    TCreateInput = Record<string, any>,
    TUpdateInput = Record<string, any>,
    TOrderBy = Record<string, any>,
    TInclude = Record<string, any>,
> {
    protected readonly defaultInclude?: TInclude;
    protected readonly useSoftDelete: boolean;

    constructor(
        protected readonly prisma: PrismaService,
        protected readonly modelName: PrismaModelName,
        options: BaseRepositoryOptions<TInclude> = {},
    ) {
        this.defaultInclude = options.defaultInclude;
        this.useSoftDelete = options.softDelete ?? true;
    }

    protected getDelegate(tx?: Prisma.TransactionClient): any {
        return (this.prisma.getClient(tx) as Record<string, any>)[this.modelName];
    }

    protected getDefaultIncludeOption(): { include: TInclude } | Record<string, never> {
        return this.defaultInclude ? { include: this.defaultInclude } : {};
    }

    findById(id: string, tx?: Prisma.TransactionClient): Promise<TModel | null> {
        const delegate = this.getDelegate(tx);

        if (this.useSoftDelete) {
            return delegate.findFirst({
                where: { id, deleted_at: null },
                ...this.getDefaultIncludeOption(),
            });
        }

        return delegate.findUnique({
            where: { id },
            ...this.getDefaultIncludeOption(),
        });
    }

    findByIdIncludingDeleted(id: string, tx?: Prisma.TransactionClient): Promise<TModel | null> {
        return this.getDelegate(tx).findUnique({
            where: { id },
            ...this.getDefaultIncludeOption(),
        });
    }

    findFirst(
        where: TWhere,
        tx?: Prisma.TransactionClient,
        options?: FindFirstOptions<TInclude>,
    ): Promise<TModel | null> {
        const relationOption = options?.select
            ? { select: options.select }
            : options?.include
              ? { include: options.include }
              : {};

        return this.getDelegate(tx).findFirst({
            where,
            ...(options?.orderBy && { orderBy: options.orderBy }),
            ...relationOption,
        });
    }

    async paginate(
        options: PaginateOptions<TWhere, TOrderBy, TInclude> = {},
    ): Promise<PaginatedQueryResult<TModel>> {
        const { where, orderBy, page, limit, include, select, tx } = options;
        const delegate = this.getDelegate(tx);

        const resolvedInclude = include ?? this.defaultInclude;
        const relationOption = select
            ? { select }
            : resolvedInclude
              ? { include: resolvedInclude }
              : {};

        const isPaginated = page !== undefined && limit !== undefined;

        if (!isPaginated) {
            const records = await delegate.findMany({
                where,
                orderBy,
                ...relationOption,
            });
            return { records };
        }

        const { skip, take } = getPaginationOptions(page, limit);

        if (tx) {
            const [records, total] = await Promise.all([
                delegate.findMany({
                    where,
                    orderBy,
                    ...relationOption,
                    skip,
                    take,
                }),
                delegate.count({ where }),
            ]);
            return { records, total };
        }

        const [records, total] = await this.prisma.$transaction([
            delegate.findMany({
                where,
                orderBy,
                ...relationOption,
                skip,
                take,
            }),
            delegate.count({ where }),
        ]);

        return { records, total };
    }

    create(data: TCreateInput, tx?: Prisma.TransactionClient): Promise<TModel> {
        return this.getDelegate(tx).create({
            data,
            ...this.getDefaultIncludeOption(),
        });
    }

    update(id: string, data: TUpdateInput, tx?: Prisma.TransactionClient): Promise<TModel> {
        return this.getDelegate(tx).update({
            where: { id },
            data,
            ...this.getDefaultIncludeOption(),
        });
    }

    delete(id: string, tx?: Prisma.TransactionClient): Promise<TModel> {
        const delegate = this.getDelegate(tx);

        if (this.useSoftDelete) {
            return delegate.update({
                where: { id },
                data: { deleted_at: new Date() },
            });
        }

        return delegate.delete({
            where: { id },
        });
    }

    hardDelete(id: string, tx?: Prisma.TransactionClient): Promise<TModel> {
        return this.getDelegate(tx).delete({
            where: { id },
        });
    }

    restore(id: string, tx?: Prisma.TransactionClient): Promise<TModel> {
        return this.getDelegate(tx).update({
            where: { id },
            data: { deleted_at: null },
            ...this.getDefaultIncludeOption(),
        });
    }

    count(where?: TWhere, tx?: Prisma.TransactionClient): Promise<number> {
        return this.getDelegate(tx).count({ where });
    }

    async exists(where: TWhere, tx?: Prisma.TransactionClient): Promise<boolean> {
        const total = await this.count(where, tx);
        return total > 0;
    }
}
