import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateCustomerDto) {
    const existing = await this.prisma.customer.findUnique({
      where: { phone: data.phone },
    });
    if (existing) {
      throw new BadRequestException('Số điện thoại đã tồn tại trong hệ thống.');
    }
    return this.prisma.customer.create({ data });
  }

  async findAll(page = 1, limit = 20, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.customer.count({ where }),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        scheduleSections: {
          include: {
            lessonPackage: {
              include: { coach: true },
            },
            bookingPackage: true,
            scheduleSlots: {
              include: { court: true },
            },
          },
        },
        lessonPackages: {
          include: {
            coach: true,
            weeklySlots: {
              include: { court: true }
            }
          },
        },
        bookingPackages: {
          include: {
            weeklySlots: {
              include: { court: true }
            }
          }
        },
      },
    });
    if (!customer) {
      throw new NotFoundException('Khách hàng không tồn tại.');
    }
    return customer;
  }

  async update(id: string, data: UpdateCustomerDto) {
    await this.findOne(id);
    if (data.phone) {
      const existing = await this.prisma.customer.findFirst({
        where: { phone: data.phone, NOT: { id } },
      });
      if (existing) {
        throw new BadRequestException('Số điện thoại đã được sử dụng bởi khách hàng khác.');
      }
    }
    return this.prisma.customer.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.customer.update({
      where: { id },
      data: { status: 'inactive' },
    });
  }

  /**
   * Lấy lịch học và lịch chơi của khách trong ngày hôm nay
   */
  async getTodaySchedules(customerId: string) {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = CN, 1 = T2, ..., 6 = T7

    // Format ngày hôm nay YYYY-MM-DD để query check-in
    const sessionDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const sessionDateKey = sessionDate.toISOString().split('T')[0];

    // 1. Tìm các gói học/chơi active của khách hàng và các section slots trong ngày
    const [lessonPackages, bookingPackages, scheduleSections] = await Promise.all([
      this.prisma.lessonPackage.findMany({
        where: {
          customerId,
          status: 'active',
          startDate: { lte: today },
          expiryDate: { gte: today },
        },
        include: {
          coach: true,
          weeklySlots: {
            where: { dayOfWeek },
            include: { court: true },
          },
        },
      }),
      this.prisma.bookingPackage.findMany({
        where: {
          customerId,
          status: 'active',
          startDate: { lte: today },
          expiryDate: { gte: today },
        },
        include: {
          weeklySlots: {
            where: { dayOfWeek },
            include: { court: true },
          },
        },
      }),
      this.prisma.scheduleSection.findMany({
        where: { customerId },
        include: {
          lessonPackage: {
            include: { coach: true },
          },
          bookingPackage: true,
          scheduleSlots: {
            where: { slotDate: sessionDate },
            include: { court: true },
            orderBy: { timeStart: 'asc' },
          },
        },
      }),
    ]);

    // 2. Tìm tất cả các check-in đã thực hiện trong ngày hôm nay
    const todayCheckins = await this.prisma.checkinRecord.findMany({
      where: {
        customerId,
        sessionDate,
        status: 'confirmed',
      },
    });

    const schedules: any[] = [];

    // 3. Xử lý lịch học (lessons)
    for (const pkg of lessonPackages) {
      for (const slot of pkg.weeklySlots) {
        const timeSlotStr = `${this.formatTime(slot.timeStart)}-${this.formatTime(slot.timeEnd)}`;
        
        // Kiểm tra xem slot này đã check-in chưa
        const isCheckedIn = todayCheckins.some(
          (c) => c.lessonPackageId === pkg.id && c.timeSlot === timeSlotStr,
        );

        schedules.push({
          id: slot.id,
          packageId: pkg.id,
          packageType: 'lesson',
          timeStart: slot.timeStart,
          timeEnd: slot.timeEnd,
          timeSlot: timeSlotStr,
          court: slot.court ? { id: slot.court.id, name: slot.court.name } : null,
          coach: pkg.coach ? { id: pkg.coach.id, name: pkg.coach.name } : null,
          level: pkg.level,
          remainingSessions: pkg.totalSessions - pkg.usedSessions,
          isCheckedIn,
        });
      }
    }

    // 4. Xử lý lịch chơi (bookings)
    for (const pkg of bookingPackages) {
      for (const slot of pkg.weeklySlots) {
        const timeSlotStr = `${this.formatTime(slot.timeStart)}-${this.formatTime(slot.timeEnd)}`;
        
        // Kiểm tra xem slot này đã check-in chưa
        const isCheckedIn = todayCheckins.some(
          (c) => c.bookingPackageId === pkg.id && c.timeSlot === timeSlotStr,
        );

        schedules.push({
          id: slot.id,
          packageId: pkg.id,
          packageType: 'booking',
          timeStart: slot.timeStart,
          timeEnd: slot.timeEnd,
          timeSlot: timeSlotStr,
          court: slot.court ? { id: slot.court.id, name: slot.court.name } : null,
          remainingHours: Number(pkg.totalHours) - Number(pkg.usedHours),
          isCheckedIn,
        });
      }
    }

    // 5. Xử lý lịch section theo ngày thực tế
    for (const section of scheduleSections) {
      for (const slot of section.scheduleSlots) {
        const timeSlotStr = `${this.formatTime(slot.timeStart)}-${this.formatTime(slot.timeEnd)}`;

        const isCheckedIn = todayCheckins.some(
          (c) =>
            c.scheduleSectionSlotId === slot.id ||
            (c.scheduleSectionId === section.id &&
              c.sessionDate.toISOString().split('T')[0] === sessionDateKey &&
              c.timeSlot === timeSlotStr),
        );

        schedules.push({
          id: slot.id,
          scheduleKind: section.entitlementType ?? 'section',
          packageId:
            section.entitlementType === 'lesson'
              ? section.lessonPackageId
              : section.entitlementType === 'booking'
                ? section.bookingPackageId
                : null,
          packageType: section.entitlementType ?? null,
          scheduleSectionId: section.id,
          scheduleSectionSlotId: slot.id,
          scheduleName: section.name,
          timeStart: slot.timeStart,
          timeEnd: slot.timeEnd,
          timeSlot: timeSlotStr,
          court: slot.court ? { id: slot.court.id, name: slot.court.name } : null,
          coach:
            section.entitlementType === 'lesson' && section.lessonPackage?.coach
              ? {
                  id: section.lessonPackage.coach.id,
                  name: section.lessonPackage.coach.name,
                }
              : null,
          remainingSessions:
            section.entitlementType === 'lesson' && section.lessonPackage
              ? section.lessonPackage.totalSessions - section.lessonPackage.usedSessions
              : undefined,
          remainingHours:
            section.entitlementType === 'booking' && section.bookingPackage
              ? Number(section.bookingPackage.totalHours) - Number(section.bookingPackage.usedHours)
              : undefined,
          isCheckedIn,
        });
      }
    }

    // Sắp xếp lịch theo thời gian bắt đầu
    return schedules.sort((a, b) => {
      const aTime = new Date(a.timeStart).getHours() * 60 + new Date(a.timeStart).getMinutes();
      const bTime = new Date(b.timeStart).getHours() * 60 + new Date(b.timeStart).getMinutes();
      return aTime - bTime;
    });
  }

  private formatTime(date: Date): string {
    const d = new Date(date);
    // Lưu ý trong Postgres, time type trả về dưới dạng Date object trong JS với ngày mặc định 1970-01-01
    const hours = d.getHours().toString().padStart(2, '0');
    const minutes = d.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }
}
