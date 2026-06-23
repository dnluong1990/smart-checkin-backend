import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { CreateSectionSlotDto } from './create-section-slot.dto';

export class ReplaceSectionSlotsDto {
  @ApiProperty({ type: [CreateSectionSlotDto] })
  @IsArray()
  @ArrayMinSize(0)
  @ValidateNested({ each: true })
  @Type(() => CreateSectionSlotDto)
  slots!: CreateSectionSlotDto[];
}
