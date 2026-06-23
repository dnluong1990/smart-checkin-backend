import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { PackageType } from '@prisma/client';
import { ArrayMinSize, IsArray, IsEnum, IsOptional, IsString, IsUUID, MaxLength, ValidateNested } from 'class-validator';
import { CreateSectionSlotDto } from './create-section-slot.dto';

export class CreateScheduleSectionDto {
  @ApiProperty()
  @IsUUID()
  customerId!: string;

  @ApiProperty({ example: 'Lịch tối sân A' })
  @IsString()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: 'Khung chơi cố định cho tuần hiện tại' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ enum: PackageType })
  @IsOptional()
  @IsEnum(PackageType)
  entitlementType?: PackageType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  lessonPackageId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  bookingPackageId?: string;

  @ApiPropertyOptional({ type: [CreateSectionSlotDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(0)
  @ValidateNested({ each: true })
  @Type(() => CreateSectionSlotDto)
  slots?: CreateSectionSlotDto[];
}
