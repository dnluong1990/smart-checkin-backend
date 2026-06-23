import { ApiProperty } from '@nestjs/swagger';
import { PackageType } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class PackageTypeQueryDto {
  @ApiProperty({ enum: PackageType })
  @IsEnum(PackageType)
  packageType!: PackageType;
}
