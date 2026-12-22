import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateContactRequestDto {
    @ApiProperty({ example: 'Dr. Ahmed Khan' })
    @IsString()
    @IsNotEmpty()
    @MinLength(2)
    @MaxLength(120)
    full_name: string;

    @ApiProperty({ example: 'City Care Pharmacy' })
    @IsString()
    @IsNotEmpty()
    @MinLength(2)
    @MaxLength(150)
    pharmacy_name: string;

    @ApiProperty({ example: 'ahmed@citycarepharmacy.com' })
    @IsEmail()
    @MaxLength(255)
    email: string;

    @ApiPropertyOptional({ example: '+923001234567' })
    @IsOptional()
    @IsString()
    @MaxLength(30)
    phone?: string;

    @ApiProperty({ example: '2-5' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(30)
    branch_count: string;

    @ApiPropertyOptional({ example: 'Professional' })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    preferred_plan?: string;

    @ApiProperty({ example: 'We want to migrate 3 pharmacy branches and set up thermal POS.' })
    @IsString()
    @IsNotEmpty()
    @MinLength(10)
    @MaxLength(2000)
    message: string;
}
