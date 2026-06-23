import { PartialType } from '@nestjs/swagger';
import { PackageStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsUUID, Min } from 'class-validator';
import { CreateLessonPackageDto } from './create-lesson-package.dto';

export class UpdateLessonPackageDto extends PartialType(CreateLessonPackageDto) {
  @IsOptional()
  @IsUUID()
  coachId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  usedSessions?: number;

  @IsOptional()
  @IsEnum(PackageStatus)
  status?: PackageStatus;
}
