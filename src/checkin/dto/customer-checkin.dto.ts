import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PackageType } from '@prisma/client';
import { IsEnum, IsOptional, IsString, IsUUID, Matches } from 'class-validator';

export class CustomerCheckinDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  packageId!: string;

  @ApiPropertyOptional({ enum: PackageType })
  @IsOptional()
  @IsEnum(PackageType)
  packageType!: PackageType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  scheduleSectionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  scheduleSectionSlotId?: string;

  @ApiProperty({ example: '17:00-18:30' })
  @IsString()
  @Matches(/^\d{2}:\d{2}-\d{2}:\d{2}$/)
  timeSlot!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  courtId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  coachId?: string;
}
