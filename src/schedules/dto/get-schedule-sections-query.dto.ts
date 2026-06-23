import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class GetScheduleSectionsQueryDto {
  @ApiProperty()
  @IsUUID()
  customerId!: string;
}
