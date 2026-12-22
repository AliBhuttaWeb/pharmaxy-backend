import { Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '@/modules/auth/types';
import { isSuperAdmin } from '@/common/helpers';
import { buildPaginatedResponse } from '@/common/pagination';
import { SystemLogQueryDto } from '../dtos';
import { SystemLogsRepository } from '../repositories/system-logs.repository';

@Injectable()
export class SystemLogsService {
    constructor(private readonly systemLogsRepository: SystemLogsRepository) {}

    async findMany(user: AuthenticatedUser, query: SystemLogQueryDto) {
        const pharmacyId = !isSuperAdmin(user.roles) ? (user.pharmacy_id || undefined) : undefined;
        const result = await this.systemLogsRepository.findMany(pharmacyId, query);
        return buildPaginatedResponse(result, query);
    }
}
