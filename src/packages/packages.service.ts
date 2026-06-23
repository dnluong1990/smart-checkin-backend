import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLessonPackageDto } from './dto/create-lesson-package.dto';
import { UpdateLessonPackageDto } from './dto/update-lesson-package.dto';
import { CreateBookingPackageDto } from './dto/create-booking-package.dto';
import { UpdateBookingPackageDto } from './dto/update-booking-package.dto';

@Injectable()
export class PackagesService {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // LESSON PACKAGES (Gói Học - Tính theo buổi)
  // ==========================================

  async createLessonPackage(data: CreateLessonPackageDto) {
    return this.prisma.lessonPackage.create({
      data: {
        customerId: data.customerId,
        coachId: data.coachId || null,
        totalSessions: data.totalSessions,
        usedSessions: 0,
        level: data.level || 'Cơ bản',
        startDate: new Date(data.startDate),
        expiryDate: new Date(data.expiryDate),
        status: 'active',
      },
      include: { customer: true, coach: true },
    });
  }

  async findAllLessonPackages() {
    return this.prisma.lessonPackage.findMany({
      include: { customer: true, coach: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneLessonPackage(id: string) {
    const pkg = await this.prisma.lessonPackage.findUnique({
      where: { id },
      include: { customer: true, coach: true, weeklySlots: { include: { court: true } } },
    });
    if (!pkg) {
      throw new NotFoundException('Gói học không tồn tại.');
    }
    return pkg;
  }

  async updateLessonPackage(
    id: string,
    data: UpdateLessonPackageDto,
  ) {
    await this.findOneLessonPackage(id);
    return this.prisma.lessonPackage.update({
      where: { id },
      data: {
        ...data,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        expiryDate: data.expiryDate ? new Date(data.expiryDate) : undefined,
      },
      include: { customer: true, coach: true },
    });
  }

  async removeLessonPackage(id: string) {
    await this.findOneLessonPackage(id);
    return this.prisma.lessonPackage.update({
      where: { id },
      data: { status: 'expired' },
      include: { customer: true, coach: true },
    });
  }

  // ==========================================
  // BOOKING PACKAGES (Gói Chơi - Tính theo giờ)
  // ==========================================

  async createBookingPackage(data: CreateBookingPackageDto) {
    return this.prisma.bookingPackage.create({
      data: {
        customerId: data.customerId,
        totalHours: data.totalHours,
        usedHours: 0,
        startDate: new Date(data.startDate),
        expiryDate: new Date(data.expiryDate),
        status: 'active',
      },
      include: { customer: true },
    });
  }

  async findAllBookingPackages() {
    return this.prisma.bookingPackage.findMany({
      include: { customer: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneBookingPackage(id: string) {
    const pkg = await this.prisma.bookingPackage.findUnique({
      where: { id },
      include: { customer: true, weeklySlots: { include: { court: true } } },
    });
    if (!pkg) {
      throw new NotFoundException('Gói chơi không tồn tại.');
    }
    return pkg;
  }

  async updateBookingPackage(
    id: string,
    data: UpdateBookingPackageDto,
  ) {
    await this.findOneBookingPackage(id);
    return this.prisma.bookingPackage.update({
      where: { id },
      data: {
        ...data,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        expiryDate: data.expiryDate ? new Date(data.expiryDate) : undefined,
      },
      include: { customer: true },
    });
  }

  async removeBookingPackage(id: string) {
    await this.findOneBookingPackage(id);
    return this.prisma.bookingPackage.update({
      where: { id },
      data: { status: 'expired' },
      include: { customer: true },
    });
  }
}
