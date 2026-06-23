import { PaginationDto } from '../../common/dto/pagination.dto';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class GetCustomersQueryDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Tìm kiếm theo tên hoặc số điện thoại' })
  @IsOptional()
  @IsString()
  search?: string;
}
