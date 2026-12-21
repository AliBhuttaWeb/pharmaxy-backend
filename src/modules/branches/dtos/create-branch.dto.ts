import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    IsBoolean,
    IsEmail,
    IsLatitude,
    IsLongitude,
    IsNotEmpty,
    IsOptional,
    IsPhoneNumber,
    IsString,
    IsUUID,
    MaxLength,
} from 'class-validator';

export class CreateBranchDto {
    @ApiProperty()
    @IsUUID()
    pharmacy_id!: string;

    @ApiProperty()
    @IsString()
    @MaxLength(255)
    name!: string;

    @ApiProperty()
    @IsString()
    address!: string;

    @ApiProperty()
    @IsString()
    @MaxLength(100)
    city!: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @MaxLength(100)
    state?: string;

    @ApiProperty()
    @IsString()
    @MaxLength(100)
    country!: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @MaxLength(20)
    postal_code?: string;

    @ApiProperty()
    @IsNotEmpty()
    @Type(() => Number)
    @IsLatitude()
    latitude!: number;

    @ApiProperty()
    @IsNotEmpty()
    @Type(() => Number)
    @IsLongitude()
    longitude!: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsEmail()
    email?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsPhoneNumber()
    phone?: string;

    @ApiPropertyOptional({
        default: false,
    })
    @IsOptional()
    @IsBoolean()
    is_main?: boolean;
}
