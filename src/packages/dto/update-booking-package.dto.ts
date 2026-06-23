import { PartialType } from '@nestjs/swagger';
import { PackageStatus } from '@prisma/client';
import { IsEnum, IsNumber, IsOptional, Min } from 'class-validator';
import { CreateBookingPackageDto } from './create-booking-package.dto';

export class UpdateBookingPackageDto extends PartialType(CreateBookingPackageDto) {
  @IsOptional()
  @IsNumber()
  @Min(0)
  usedHours?: number;

  @IsOptional()
  @IsEnum(PackageStatus)
  status?: PackageStatus;
}
