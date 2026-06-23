import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateCoachDto {
  @ApiProperty({ example: 'Tran Minh' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: '0981112222' })
  @IsString()
  @Matches(/^0\d{9,10}$/, { message: 'Số điện thoại phải bắt đầu bằng 0 và có 10-11 chữ số.' })
  phone!: string;

  @ApiPropertyOptional({ example: 'https://example.com/coach.jpg' })
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ example: 'Huấn luyện viên Pickleball Level 2 IPTPA' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  speciality?: string;
}
