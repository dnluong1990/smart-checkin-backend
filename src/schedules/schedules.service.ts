import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PackageType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWeeklySlotDto } from './dto/create-weekly-slot.dto';
import { UpdateWeeklySlotDto } from './dto/update-weekly-slot.dto';
import { CreateScheduleSectionDto } from './dto/create-schedule-section.dto';
import { UpdateScheduleSectionDto } from './dto/update-schedule-section.dto';
import { CreateSectionSlotDto } from './dto/create-section-slot.dto';

@Injectable()
export class SchedulesService {
  constructor(private readonly prisma: PrismaService) {}

  async findSectionsByCustomer(customerId: string) {
    await this.ensureCustomerExists(customerId);
    return this.prisma.scheduleSection.findMany({
      where: { customerId },
      include: {
        lessonPackage: {
          include: { coach: true },
        },
        bookingPackage: true,
        scheduleSlots: {
          include: { court: true },
          orderBy: [{ slotDate: 'asc' }, { timeStart: 'asc' }],
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findSectionById(id: string) {
    const section = await this.prisma.scheduleSection.findUnique({
      where: { id },
      include: {
        customer: true,
        lessonPackage: {
          include: { coach: true },
        },
        bookingPackage: true,
        scheduleSlots: {
          include: { court: true },
          orderBy: [{ slotDate: 'asc' }, { timeStart: 'asc' }],
        },
      },
    });

    if (!section) {
      throw new NotFoundException('Schedule section không tồn tại.');
    }

    return section;
  }

  async createSection(data: CreateScheduleSectionDto) {
    await this.ensureCustomerExists(data.customerId);
    const entitlementData = await this.resolveSectionEntitlement({
      customerId: data.customerId,
      entitlementType: data.entitlementType,
      lessonPackageId: data.lessonPackageId,
      bookingPackageId: data.bookingPackageId,
    });
    const createdSection = await this.prisma.$transaction(async (tx) => {
      const section = await tx.scheduleSection.create({
        data: {
          customerId: data.customerId,
          name: data.name,
          description: data.description ?? null,
          entitlementType: entitlementData.entitlementType,
          lessonPackageId: entitlementData.lessonPackageId,
          bookingPackageId: entitlementData.bookingPackageId,
        },
      });

      if (data.slots) {
        await this.replaceSectionSlotsInTransaction(tx, section.id, data.slots);
      }

      return section;
    });

    return this.findSectionById(createdSection.id);
  }

  async updateSection(id: string, data: UpdateScheduleSectionDto) {
    const currentSection = await this.findSectionById(id);
    const entitlementData = await this.resolveSectionEntitlement({
      customerId: currentSection.customerId,
      entitlementType: data.entitlementType,
      lessonPackageId: data.lessonPackageId,
      bookingPackageId: data.bookingPackageId,
      currentSection,
    });
    await this.prisma.$transaction(async (tx) => {
      await tx.scheduleSection.update({
        where: { id },
        data: {
          name: data.name,
          description: data.description,
          entitlementType: entitlementData.entitlementType,
          lessonPackageId: entitlementData.lessonPackageId,
          bookingPackageId: entitlementData.bookingPackageId,
        },
      });

      if (data.slots) {
        await this.replaceSectionSlotsInTransaction(tx, id, data.slots);
      }
    });

    return this.findSectionById(id);
  }

  async removeSection(id: string) {
    await this.findSectionById(id);
    await this.assertSectionSlotsDeletable(id);
    return this.prisma.scheduleSection.delete({
      where: { id },
    });
  }

  async findSlotsBySection(sectionId: string) {
    await this.ensureSectionExists(sectionId);
    return this.prisma.scheduleSectionSlot.findMany({
      where: { scheduleSectionId: sectionId },
      include: { court: true },
      orderBy: [{ slotDate: 'asc' }, { timeStart: 'asc' }],
    });
  }

  async createSectionSlot(sectionId: string, data: CreateSectionSlotDto) {
    await this.ensureSectionExists(sectionId);
    return this.createScheduleSectionSlotRecord(sectionId, data);
  }

  async removeSectionSlot(slotId: string) {
    const slot = await this.prisma.scheduleSectionSlot.findUnique({
      where: { id: slotId },
      include: {
        checkinRecords: {
          where: { status: 'confirmed' },
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!slot) {
      throw new NotFoundException('Section slot không tồn tại.');
    }

    this.assertSlotDeletable(slot);

    return this.prisma.scheduleSectionSlot.delete({
      where: { id: slotId },
    });
  }

  async replaceSectionSlots(sectionId: string, slots: CreateSectionSlotDto[]) {
    await this.ensureSectionExists(sectionId);
    await this.assertSectionSlotsDeletable(sectionId);

    await this.prisma.$transaction(async (tx) => {
      await this.replaceSectionSlotsInTransaction(tx, sectionId, slots);
    });

    return this.findSectionById(sectionId);
  }

  /**
   * Lấy danh sách slot của một gói (học hoặc chơi)
   */
  async findSlotsByPackage(packageId: string, packageType: PackageType) {
    if (packageType === 'lesson') {
      return this.prisma.weeklySlot.findMany({
        where: { lessonPackageId: packageId },
        include: { court: true },
      });
    } else {
      return this.prisma.weeklySlot.findMany({
        where: { bookingPackageId: packageId },
        include: { court: true },
      });
    }
  }

  /**
   * Tạo slot mới cho gói
   */
  async createSlot(
    packageId: string,
    packageType: PackageType,
    data: CreateWeeklySlotDto,
  ) {
    // 1. Kiểm tra gói tồn tại
    if (packageType === 'lesson') {
      const pkg = await this.prisma.lessonPackage.findUnique({ where: { id: packageId } });
      if (!pkg) throw new NotFoundException('Gói học không tồn tại.');
    } else {
      const pkg = await this.prisma.bookingPackage.findUnique({ where: { id: packageId } });
      if (!pkg) throw new NotFoundException('Gói chơi không tồn tại.');
    }

    // 2. Kiểm tra sân tồn tại nếu gán
    if (data.courtId) {
      const court = await this.prisma.court.findUnique({ where: { id: data.courtId } });
      if (!court) throw new NotFoundException('Sân được gán không tồn tại.');
    }

    // 3. Parse giờ sang Date object (ở ngày 1970-01-01 để match kiểu DB Time)
    const timeStart = this.parseTimeString(data.timeStart);
    const timeEnd = this.parseTimeString(data.timeEnd);

    if (timeStart >= timeEnd) {
      throw new BadRequestException('Thời gian bắt đầu phải trước thời gian kết thúc.');
    }

    return this.prisma.weeklySlot.create({
      data: {
        dayOfWeek: data.dayOfWeek,
        timeStart,
        timeEnd,
        courtId: data.courtId || null,
        packageType: packageType === 'lesson' ? 'lesson' : 'booking',
        lessonPackageId: packageType === 'lesson' ? packageId : null,
        bookingPackageId: packageType === 'booking' ? packageId : null,
        scheduleSectionId: null,
      },
      include: { court: true },
    });
  }

  /**
   * Cập nhật slot
   */
  async updateSlot(
    id: string,
    data: UpdateWeeklySlotDto,
  ) {
    const slot = await this.prisma.weeklySlot.findUnique({ where: { id } });
    if (!slot) {
      throw new NotFoundException('Khung giờ lịch tuần không tồn tại.');
    }

    const updateData: any = {};
    if (data.dayOfWeek !== undefined) updateData.dayOfWeek = data.dayOfWeek;
    
    if (data.courtId !== undefined) {
      if (data.courtId) {
        const court = await this.prisma.court.findUnique({ where: { id: data.courtId } });
        if (!court) throw new NotFoundException('Sân không tồn tại.');
        updateData.courtId = data.courtId;
      } else {
        updateData.courtId = null;
      }
    }

    if (data.timeStart) updateData.timeStart = this.parseTimeString(data.timeStart);
    if (data.timeEnd) updateData.timeEnd = this.parseTimeString(data.timeEnd);

    if (updateData.timeStart || updateData.timeEnd) {
      const start = updateData.timeStart || slot.timeStart;
      const end = updateData.timeEnd || slot.timeEnd;
      if (new Date(start) >= new Date(end)) {
        throw new BadRequestException('Thời gian bắt đầu phải trước thời gian kết thúc.');
      }
    }

    return this.prisma.weeklySlot.update({
      where: { id },
      data: updateData,
      include: { court: true },
    });
  }

  /**
   * Xóa slot
   */
  async removeSlot(id: string) {
    const slot = await this.prisma.weeklySlot.findUnique({ where: { id } });
    if (!slot) {
      throw new NotFoundException('Khung giờ lịch tuần không tồn tại.');
    }
    return this.prisma.weeklySlot.delete({
      where: { id },
    });
  }

  private async createWeeklySlotRecord(data: {
    dayOfWeek: number;
    timeStart: string;
    timeEnd: string;
    courtId?: string;
    packageType: PackageType | null;
    lessonPackageId: string | null;
    bookingPackageId: string | null;
    scheduleSectionId: string | null;
  }) {
    await this.ensureCourtExists(data.courtId);

    const timeStart = this.parseTimeString(data.timeStart);
    const timeEnd = this.parseTimeString(data.timeEnd);

    if (timeStart >= timeEnd) {
      throw new BadRequestException('Thời gian bắt đầu phải trước thời gian kết thúc.');
    }

    return this.prisma.weeklySlot.create({
      data: {
        dayOfWeek: data.dayOfWeek,
        timeStart,
        timeEnd,
        courtId: data.courtId || null,
        packageType: data.packageType,
        lessonPackageId: data.lessonPackageId,
        bookingPackageId: data.bookingPackageId,
        scheduleSectionId: data.scheduleSectionId,
      },
      include: { court: true },
    });
  }

  private async createScheduleSectionSlotRecord(
    scheduleSectionId: string,
    data: CreateSectionSlotDto,
  ) {
    await this.ensureCourtExists(data.courtId);

    const slotDate = this.parseDateString(data.slotDate);
    const dayOfWeek = slotDate.getDay();
    const timeStart = this.parseTimeString(data.timeStart);
    const timeEnd = this.parseTimeString(data.timeEnd);

    if (timeStart >= timeEnd) {
      throw new BadRequestException('Thời gian bắt đầu phải trước thời gian kết thúc.');
    }

    return this.prisma.scheduleSectionSlot.create({
      data: {
        scheduleSectionId,
        slotDate,
        dayOfWeek,
        timeStart,
        timeEnd,
        courtId: data.courtId || null,
      },
      include: { court: true },
    });
  }

  private async replaceSectionSlotsInTransaction(
    tx: Prisma.TransactionClient,
    sectionId: string,
    slots: CreateSectionSlotDto[],
  ) {
    const existingSlots = await tx.scheduleSectionSlot.findMany({
      where: { scheduleSectionId: sectionId },
      include: {
        checkinRecords: {
          where: { status: 'confirmed' },
          select: { id: true },
          take: 1,
        },
      },
    });

    existingSlots.forEach((slot) => this.assertSlotDeletable(slot));

    await tx.scheduleSectionSlot.deleteMany({
      where: { scheduleSectionId: sectionId },
    });

    for (const slot of slots) {
      await this.ensureCourtExists(slot.courtId);
      const slotDate = this.parseDateString(slot.slotDate);
      const dayOfWeek = slotDate.getDay();
      const timeStart = this.parseTimeString(slot.timeStart);
      const timeEnd = this.parseTimeString(slot.timeEnd);

      if (timeStart >= timeEnd) {
        throw new BadRequestException('Thời gian bắt đầu phải trước thời gian kết thúc.');
      }

      await tx.scheduleSectionSlot.create({
        data: {
          scheduleSectionId: sectionId,
          slotDate,
          dayOfWeek,
          timeStart,
          timeEnd,
          courtId: slot.courtId || null,
        },
      });
    }
  }

  private async ensureCustomerExists(customerId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });

    if (!customer) {
      throw new NotFoundException('Khách hàng không tồn tại.');
    }

    return customer;
  }

  private async ensureSectionExists(sectionId: string) {
    const section = await this.prisma.scheduleSection.findUnique({
      where: { id: sectionId },
    });

    if (!section) {
      throw new NotFoundException('Schedule section không tồn tại.');
    }

    return section;
  }

  private async ensureCourtExists(courtId?: string) {
    if (!courtId) return null;

    const court = await this.prisma.court.findUnique({ where: { id: courtId } });
    if (!court) {
      throw new NotFoundException('Sân được gán không tồn tại.');
    }

    return court;
  }

  private async assertSectionSlotsDeletable(sectionId: string) {
    const slots = await this.prisma.scheduleSectionSlot.findMany({
      where: { scheduleSectionId: sectionId },
      include: {
        checkinRecords: {
          where: { status: 'confirmed' },
          select: { id: true },
          take: 1,
        },
      },
    });

    slots.forEach((slot) => this.assertSlotDeletable(slot));
  }

  private assertSlotDeletable(slot: {
    id: string;
    status: 'planned' | 'checked_in' | 'cancelled' | 'locked';
    checkinRecords?: Array<{ id: string }>;
  }) {
    if (slot.status === 'checked_in') {
      throw new BadRequestException(
        'Section slot đã được check-in, không thể xóa hoặc replace trực tiếp.',
      );
    }

    if (slot.checkinRecords?.length) {
      throw new BadRequestException(
        'Section slot đã có lịch sử check-in confirmed, không thể xóa hoặc replace trực tiếp.',
      );
    }
  }

  private async resolveSectionEntitlement(params: {
    customerId: string;
    entitlementType?: PackageType;
    lessonPackageId?: string;
    bookingPackageId?: string;
    currentSection?: Awaited<ReturnType<SchedulesService['findSectionById']>>;
  }) {
    const current = params.currentSection;
    const entitlementType =
      params.entitlementType !== undefined
        ? params.entitlementType
        : (current?.entitlementType ?? null);
    const lessonPackageId =
      params.lessonPackageId !== undefined
        ? params.lessonPackageId
        : (current?.lessonPackageId ?? null);
    const bookingPackageId =
      params.bookingPackageId !== undefined
        ? params.bookingPackageId
        : (current?.bookingPackageId ?? null);

    if (!entitlementType) {
      return {
        entitlementType: null,
        lessonPackageId: null,
        bookingPackageId: null,
      };
    }

    return {
      entitlementType,
      lessonPackageId: null,
      bookingPackageId: null,
    };
  }

  private parseDateString(dateStr: string): Date {
    const parsed = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('Format ngày không hợp lệ. Sử dụng định dạng YYYY-MM-DD.');
    }
    return parsed;
  }

  /** Helper: Chuyển chuỗi "17:00" thành Date object */
  private parseTimeString(timeStr: string): Date {
    const [hours, minutes] = timeStr.split(':').map(Number);
    if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      throw new BadRequestException('Format thời gian không hợp lệ. Sử dụng định dạng HH:MM.');
    }
    // Dùng múi giờ local/UTC để lưu
    const d = new Date(1970, 0, 1, hours, minutes, 0, 0);
    return d;
  }
}
