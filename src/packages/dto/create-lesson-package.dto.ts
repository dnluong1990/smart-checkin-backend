import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsInt, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';

export class CreateLessonPackageDto {
  @ApiProperty()
  @IsUUID()
  customerId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  coachId?: string;

  @ApiProperty({ example: 20 })
  @IsInt()
  @Min(1)
  totalSessions!: number;

  @ApiPropertyOptional({ example: 'Co ban' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  level?: string;

  @ApiProperty({ example: '2026-06-01' })
  @IsDateString()
  startDate!: string;

  @ApiProperty({ example: '2026-09-01' })
  @IsDateString()
  expiryDate!: string;
}
