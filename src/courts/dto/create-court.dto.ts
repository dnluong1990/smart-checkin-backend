import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CourtStatus, CourtType } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateCourtDto {
  @ApiProperty({ example: 'San A1' })
  @IsString()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ enum: CourtType, default: CourtType.indoor })
  @IsOptional()
  @IsEnum(CourtType)
  type?: CourtType;

  @ApiPropertyOptional({ enum: CourtStatus, default: CourtStatus.available })
  @IsOptional()
  @IsEnum(CourtStatus)
  status?: CourtStatus;

  @ApiPropertyOptional({ example: 1, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
