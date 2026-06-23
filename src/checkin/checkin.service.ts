import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CheckinBy, Prisma } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { CustomerCheckinDto } from './dto/customer-checkin.dto';
import { AdminProxyCheckinDto } from './dto/admin-proxy-checkin.dto';

@Injectable()
export class CheckinService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Khách hàng tự check-in
   */
  async customerCheckin(
    customerId: string,
    data: CustomerCheckinDto,
  ) {
    const today = new Date();
    const sessionDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    return this.processCheckin({
      customerId,
      packageId: data.packageId,
      packageType: data.packageType,
      scheduleSectionId: data.scheduleSectionId,
      scheduleSectionSlotId: data.scheduleSectionSlotId,
      timeSlot: data.timeSlot,
      sessionDate,
      checkinBy: 'customer',
      courtId: data.courtId,
      coachId: data.coachId,
    });
  }

  /**
   * Admin check-in hộ khách
   */
  async adminProxyCheckin(
    adminId: string,
    data: AdminProxyCheckinDto,
  ) {
    const sessionDate = new Date(`${data.sessionDate}T00:00:00`);

    return this.processCheckin({
      customerId: data.customerId,
      packageId: data.packageId,
      packageType: data.packageType,
      scheduleSectionId: data.scheduleSectionId,
      scheduleSectionSlotId: data.scheduleSectionSlotId,
      timeSlot: data.timeSlot,
      sessionDate,
      checkinBy: 'admin',
      adminId,
      courtId: data.courtId,
      coachId: data.coachId,
      note: data.note,
    });
  }

  /**
   * Lịch sử check-in (Admin lấy hết hoặc lọc theo khách, Khách tự lấy của mình)
   */
  async getHistory(page = 1, limit = 20, customerId?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (customerId) {
      where.customerId = customerId;
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.checkinRecord.findMany({
        where,
        skip,
        take: limit,
        include: {
          customer: true,
          court: true,
          coach: true,
          scheduleSection: true,
          admin: { select: { id: true, name: true, email: true } },
        },
        orderBy: { checkinTime: 'desc' },
      }),
      this.prisma.checkinRecord.count({ where }),
    ]);

    return { items, total };
  }

  /**
   * Thống kê check-in cho Admin Dashboard
   */
  async getStats() {
    const today = new Date();
    const sessionDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const [todayTotal, todayLessons, todayBookings, activeCourts] = await Promise.all([
      this.prisma.checkinRecord.count({
        where: { sessionDate, status: 'confirmed' },
      }),
      this.prisma.checkinRecord.count({
        where: { sessionDate, packageType: 'lesson', status: 'confirmed' },
      }),
      this.prisma.checkinRecord.count({
        where: { sessionDate, packageType: 'booking', status: 'confirmed' },
      }),
      this.prisma.checkinRecord.groupBy({
        by: ['courtId'],
        where: { sessionDate, status: 'confirmed', courtId: { not: null } },
      }),
    ]);

    return {
      todayCheckins: todayTotal,
      todayLessons,
      todayBookings,
      activeCourtsCount: activeCourts.length,
    };
  }

  // ==========================================
  // LOGIC XỬ LÝ CHECK-IN CHUNG
  // ==========================================

  private async processCheckin(params: {
    customerId: string;
    packageId?: string;
    packageType?: 'lesson' | 'booking';
    scheduleSectionId?: string;
    scheduleSectionSlotId?: string;
    timeSlot: string;
    sessionDate: Date;
    checkinBy: CheckinBy;
    adminId?: string;
    courtId?: string;
    coachId?: string;
    note?: string;
  }) {
    const {
      customerId,
      packageId,
      packageType,
      scheduleSectionId,
      scheduleSectionSlotId,
      timeSlot,
      sessionDate,
      checkinBy,
      adminId,
      courtId,
      coachId,
      note,
    } = params;
    let resolvedPackageId = packageId;
    let resolvedPackageType = packageType;

    const isPackageCheckin = Boolean(resolvedPackageId && resolvedPackageType);
    const isSectionCheckin = Boolean(scheduleSectionId);

    if (!isPackageCheckin && !isSectionCheckin) {
      throw new BadRequestException('Check-in phải gắn với package hoặc schedule section.');
    }

    if (isPackageCheckin && isSectionCheckin) {
      throw new BadRequestException('Một lần check-in chỉ nên dùng package hoặc schedule section, không dùng đồng thời.');
    }

    let resolvedScheduleSectionId: string | null = scheduleSectionId || null;
    let resolvedScheduleSectionSlotId: string | null = scheduleSectionSlotId || null;
    let resolvedSectionSlotStatus: 'planned' | 'checked_in' | 'cancelled' | 'locked' | null = null;

    if (isSectionCheckin) {
      const section = await this.prisma.scheduleSection.findUnique({
        where: { id: scheduleSectionId },
        include: {
          lessonPackage: true,
          bookingPackage: true,
        },
      });

      if (!section) {
        throw new NotFoundException('Schedule section không tồn tại.');
      }

      if (section.customerId !== customerId) {
        throw new BadRequestException('Schedule section này không thuộc về khách hàng.');
      }

      if (scheduleSectionSlotId) {
        const slot = await this.prisma.scheduleSectionSlot.findUnique({
          where: { id: scheduleSectionSlotId },
        });

        if (!slot) {
          throw new NotFoundException('Section slot không tồn tại.');
        }

        if (slot.scheduleSectionId !== scheduleSectionId) {
          throw new BadRequestException('Section slot không thuộc section đã chọn.');
        }

        const slotTime = `${this.formatTime(slot.timeStart)}-${this.formatTime(slot.timeEnd)}`;
        const slotDate = new Date(slot.slotDate);
        const normalizedSlotDate = new Date(
          slotDate.getFullYear(),
          slotDate.getMonth(),
          slotDate.getDate(),
        );

        if (slotTime !== timeSlot) {
          throw new BadRequestException('Khung giờ check-in không khớp với section slot đã chọn.');
        }

        if (normalizedSlotDate.getTime() !== sessionDate.getTime()) {
          throw new BadRequestException('Ngày check-in không khớp với section slot đã chọn.');
        }

        resolvedScheduleSectionSlotId = slot.id;
        resolvedSectionSlotStatus = slot.status;
      }

      if (!section.entitlementType) {
        throw new BadRequestException('Section này chưa được gắn loại lịch để check-in.');
      }

      if (section.entitlementType === 'lesson') {
        resolvedPackageType = 'lesson';
        resolvedPackageId = section.lessonPackageId || undefined;
      } else {
        resolvedPackageType = 'booking';
        resolvedPackageId = section.bookingPackageId || undefined;
      }
    }

    // 1. Kiểm tra xem đã check-in cho slot này chưa
    const existingCheckin = await this.prisma.checkinRecord.findFirst({
      where: {
        customerId,
        packageType: resolvedPackageType ?? null,
        lessonPackageId: resolvedPackageType === 'lesson' ? resolvedPackageId : null,
        bookingPackageId: resolvedPackageType === 'booking' ? resolvedPackageId : null,
        scheduleSectionId: resolvedScheduleSectionId,
        scheduleSectionSlotId: resolvedScheduleSectionSlotId,
        sessionDate,
        timeSlot,
        status: 'confirmed',
      },
    });

    if (existingCheckin) {
      throw new BadRequestException('Buổi này đã được check-in thành công trước đó.');
    }

    const record = await this.prisma.$transaction(async (tx) => {
      await this.applyEntitlementConsumption(tx, {
        customerId,
        packageId: resolvedPackageId,
        packageType: resolvedPackageType,
        timeSlot,
      });

      if (resolvedScheduleSectionSlotId) {
        if (resolvedSectionSlotStatus === 'locked') {
          throw new BadRequestException('Section slot này đang bị khóa và không thể check-in.');
        }

        await tx.scheduleSectionSlot.update({
          where: { id: resolvedScheduleSectionSlotId },
          data: { status: 'checked_in' },
        });
      }

      return tx.checkinRecord.create({
        data: {
          customerId,
          packageType: resolvedPackageType ?? null,
          lessonPackageId: resolvedPackageType === 'lesson' ? resolvedPackageId : null,
          bookingPackageId: resolvedPackageType === 'booking' ? resolvedPackageId : null,
          scheduleSectionId: resolvedScheduleSectionId,
          scheduleSectionSlotId: resolvedScheduleSectionSlotId,
          checkinBy,
          adminId: adminId || null,
          courtId: courtId || null,
          coachId: coachId || null,
          sessionDate,
          timeSlot,
          note: note || null,
          status: 'confirmed',
        },
        include: {
          customer: true,
          court: true,
          coach: true,
          scheduleSection: true,
        },
      });
    });

    // Phát thông báo realtime
    this.notificationsService.notifyCheckin(record);

    return record;
  }

  /**
   * Tính số giờ từ chuỗi "HH:MM-HH:MM" (VD: "17:00-18:30" => 1.5)
   */
  private calculateSlotDuration(timeSlot: string): number {
    try {
      const [startStr, endStr] = timeSlot.split('-');
      const [startH, startM] = startStr.split(':').map(Number);
      const [endH, endM] = endStr.split(':').map(Number);

      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;

      if (endMinutes <= startMinutes) {
        throw new Error();
      }

      return (endMinutes - startMinutes) / 60;
    } catch (e) {
      throw new BadRequestException('Khung giờ không đúng định dạng HH:MM-HH:MM (VD: 17:00-18:30).');
    }
  }

  private formatTime(date: Date): string {
    const value = new Date(date);
    const hours = value.getHours().toString().padStart(2, '0');
    const minutes = value.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  private async applyEntitlementConsumption(
    tx: Prisma.TransactionClient,
    params: {
      customerId: string;
      packageId?: string;
      packageType?: 'lesson' | 'booking';
      timeSlot: string;
    },
  ) {
    const { customerId, packageId, packageType, timeSlot } = params;

    if (packageType === 'lesson' && packageId) {
      const pkg = await tx.lessonPackage.findUnique({
        where: { id: packageId },
      });

      if (!pkg) throw new NotFoundException('Gói học không tồn tại.');
      if (pkg.customerId !== customerId) throw new BadRequestException('Gói học này không thuộc về khách hàng.');
      if (pkg.status !== 'active') throw new BadRequestException('Gói học đã hết hạn hoặc kết thúc.');
      if (pkg.usedSessions >= pkg.totalSessions) throw new BadRequestException('Gói học đã dùng hết số buổi.');

      const newUsed = pkg.usedSessions + 1;
      const newStatus = newUsed >= pkg.totalSessions ? 'completed' : 'active';

      await tx.lessonPackage.update({
        where: { id: packageId },
        data: { usedSessions: newUsed, status: newStatus },
      });
      return;
    }

    if (packageType === 'booking' && packageId) {
      const pkg = await tx.bookingPackage.findUnique({
        where: { id: packageId },
      });

      if (!pkg) throw new NotFoundException('Gói chơi không tồn tại.');
      if (pkg.customerId !== customerId) throw new BadRequestException('Gói chơi này không thuộc về khách hàng.');
      if (pkg.status !== 'active') throw new BadRequestException('Gói chơi đã hết hạn hoặc kết thúc.');

      const durationHours = this.calculateSlotDuration(timeSlot);
      const remainingHours = Number(pkg.totalHours) - Number(pkg.usedHours);

      if (durationHours > remainingHours) {
        throw new BadRequestException(
          `Gói chơi không đủ giờ để check-in. Giờ yêu cầu: ${durationHours}h, Giờ còn lại: ${remainingHours}h.`,
        );
      }

      const newUsedHours = Number(pkg.usedHours) + durationHours;
      const newStatus = newUsedHours >= Number(pkg.totalHours) ? 'completed' : 'active';

      await tx.bookingPackage.update({
        where: { id: packageId },
        data: { usedHours: newUsedHours, status: newStatus },
      });
    }
  }
}
