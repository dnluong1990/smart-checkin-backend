import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SchedulesService } from './schedules.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { PackageTypeQueryDto } from './dto/package-type-query.dto';
import { CreateWeeklySlotDto } from './dto/create-weekly-slot.dto';
import { UpdateWeeklySlotDto } from './dto/update-weekly-slot.dto';
import { CreateScheduleSectionDto } from './dto/create-schedule-section.dto';
import { UpdateScheduleSectionDto } from './dto/update-schedule-section.dto';
import { GetScheduleSectionsQueryDto } from './dto/get-schedule-sections-query.dto';
import { ReplaceSectionSlotsDto } from './dto/replace-section-slots.dto';
import { CreateSectionSlotDto } from './dto/create-section-slot.dto';

@ApiTags('Schedules')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('schedules')
export class SchedulesController {
  constructor(private readonly schedulesService: SchedulesService) {}

  @Get('sections')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Lấy danh sách schedule sections của một khách hàng (Admin)' })
  async findSections(@Query() query: GetScheduleSectionsQueryDto) {
    return this.schedulesService.findSectionsByCustomer(query.customerId);
  }

  @Post('sections')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Tạo schedule section cho khách hàng (Admin)' })
  async createSection(@Body() body: CreateScheduleSectionDto) {
    return this.schedulesService.createSection(body);
  }

  @Get('sections/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Lấy chi tiết một schedule section (Admin)' })
  async findSection(@Param('id') id: string) {
    return this.schedulesService.findSectionById(id);
  }

  @Patch('sections/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Cập nhật thông tin schedule section (Admin)' })
  async updateSection(@Param('id') id: string, @Body() body: UpdateScheduleSectionDto) {
    return this.schedulesService.updateSection(id, body);
  }

  @Delete('sections/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Xóa schedule section và toàn bộ slots của section (Admin)' })
  async removeSection(@Param('id') id: string) {
    return this.schedulesService.removeSection(id);
  }

  @Get('sections/:sectionId/slots')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Lấy dated slots của một schedule section (Admin)' })
  async findSectionSlots(@Param('sectionId') sectionId: string) {
    return this.schedulesService.findSlotsBySection(sectionId);
  }

  @Post('sections/:sectionId/slots')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Thêm dated slot vào schedule section (Admin)' })
  async createSectionSlot(
    @Param('sectionId') sectionId: string,
    @Body() body: CreateSectionSlotDto,
  ) {
    return this.schedulesService.createSectionSlot(sectionId, body);
  }

  @Delete('sections/slots/:slotId')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Xóa một dated slot khỏi schedule section (Admin)' })
  async removeSectionSlot(@Param('slotId') slotId: string) {
    return this.schedulesService.removeSectionSlot(slotId);
  }

  @Patch('sections/:sectionId/slots')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Thay thế toàn bộ dated slots của một schedule section (Admin)' })
  async replaceSectionSlots(
    @Param('sectionId') sectionId: string,
    @Body() body: ReplaceSectionSlotsDto,
  ) {
    return this.schedulesService.replaceSectionSlots(sectionId, body.slots);
  }

  @Get(':packageId/slots')
  @ApiOperation({ summary: 'Lấy các slots lịch tuần của một gói (Admin/Khách)' })
  async findSlots(@Param('packageId') packageId: string, @Query() query: PackageTypeQueryDto) {
    return this.schedulesService.findSlotsByPackage(packageId, query.packageType);
  }

  @Post(':packageId/slots')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Thêm mới slot lịch tuần vào một gói (Admin)' })
  async createSlot(
    @Param('packageId') packageId: string,
    @Query() query: PackageTypeQueryDto,
    @Body() body: CreateWeeklySlotDto,
  ) {
    return this.schedulesService.createSlot(packageId, query.packageType, body);
  }

  @Patch('slots/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Cập nhật thông tin slot lịch tuần (gán sân, thay đổi giờ) (Admin)' })
  async updateSlot(@Param('id') id: string, @Body() body: UpdateWeeklySlotDto) {
    return this.schedulesService.updateSlot(id, body);
  }

  @Delete('slots/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Xóa slot lịch tuần khỏi gói (Admin)' })
  async removeSlot(@Param('id') id: string) {
    return this.schedulesService.removeSlot(id);
  }
}
