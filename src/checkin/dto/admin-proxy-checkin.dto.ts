import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PackageType } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

export class AdminProxyCheckinDto {
  @ApiProperty()
  @IsUUID()
  customerId!: string;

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

  @ApiProperty({ example: '2026-06-19' })
  @IsDateString()
  sessionDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  courtId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  coachId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  note?: string;
}
