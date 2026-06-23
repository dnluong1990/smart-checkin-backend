import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, IsUUID, Matches, Max, Min } from 'class-validator';

export class CreateWeeklySlotDto {
  @ApiProperty({ example: 1, description: '0=CN, 1=T2, ..., 6=T7' })
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek!: number;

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
