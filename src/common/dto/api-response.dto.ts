import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiResponseDto<T> {
  @ApiProperty({ description: 'Trạng thái request', example: true })
  success!: boolean;

  @ApiPropertyOptional({ description: 'Dữ liệu trả về' })
  data?: T;

  @ApiPropertyOptional({ description: 'Thông báo', example: 'Operation successful' })
  message?: string;

  @ApiPropertyOptional({ description: 'Thông tin phân trang' })
  meta?: PaginationMeta;
}

export class PaginationMeta {
  @ApiProperty({ description: 'Tổng số bản ghi' })
  total!: number;

  @ApiProperty({ description: 'Trang hiện tại' })
  page!: number;

  @ApiProperty({ description: 'Số bản ghi mỗi trang' })
  limit!: number;

  @ApiProperty({ description: 'Tổng số trang' })
  totalPages!: number;
}

/** Helper: tạo response thành công */
export function createSuccessResponse<T>(
  data: T,
  message = 'Success',
): ApiResponseDto<T> {
  return { success: true, data, message };
}

/** Helper: tạo response phân trang */
export function createPaginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): ApiResponseDto<T[]> {
  return {
    success: true,
    data,
    message: 'Success',
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}
