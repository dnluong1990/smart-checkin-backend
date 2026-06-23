import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID, Matches } from 'class-validator';

export class CreateSectionSlotDto {
  @ApiProperty({ example: '2026-06-21' })
  @IsDateString()
  slotDate!: string;

  @ApiProperty({ example: '17:00' })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  timeStart!: string;

  @ApiProperty({ example: '18:30' })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  timeEnd!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  courtId?: string;
}
