import { ApiPropertyOptional } from '@nestjs/swagger';
import { ContactRequestStatus } from '@gen/prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '@/common/pagination';

export class ContactRequestQueryDto extends PaginationQueryDto {
    @ApiPropertyOptional({ enum: ContactRequestStatus })
    @IsOptional()
    @IsEnum(ContactRequestStatus)
    status?: ContactRequestStatus;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @Transform(({ value }) => {
        if (value === 'true') return true;
        if (value === 'false') return false;
        return value;
    })
    @IsBoolean()
    is_read?: boolean;
}
