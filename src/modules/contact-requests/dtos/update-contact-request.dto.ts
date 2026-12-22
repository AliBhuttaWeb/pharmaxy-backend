import { ApiPropertyOptional } from '@nestjs/swagger';
import { ContactRequestStatus } from '@gen/prisma/client';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateContactRequestDto {
    @ApiPropertyOptional({ enum: ContactRequestStatus })
    @IsOptional()
    @IsEnum(ContactRequestStatus)
    status?: ContactRequestStatus;

    @ApiPropertyOptional({ type: Boolean })
    @IsOptional()
    @IsBoolean()
    is_read?: boolean;

    @ApiPropertyOptional({ maxLength: 2000 })
    @IsOptional()
    @IsString()
    @MaxLength(2000)
    admin_notes?: string;
}
