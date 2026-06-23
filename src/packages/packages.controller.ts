import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PackagesService } from './packages.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CreateLessonPackageDto } from './dto/create-lesson-package.dto';
import { UpdateLessonPackageDto } from './dto/update-lesson-package.dto';
import { CreateBookingPackageDto } from './dto/create-booking-package.dto';
import { UpdateBookingPackageDto } from './dto/update-booking-package.dto';

@ApiTags('Packages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('packages')
export class PackagesController {
  constructor(private readonly packagesService: PackagesService) {}

  // ==========================================
  // LESSON PACKAGES (Gói Học)
  // ==========================================

  @Post('lessons')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Mua/Tạo gói học mới cho khách hàng (Admin)' })
  async createLesson(@Body() body: CreateLessonPackageDto) {
    return this.packagesService.createLessonPackage(body);
  }

  @Get('lessons')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Lấy tất cả các gói học (Admin)' })
  async findAllLessons() {
    return this.packagesService.findAllLessonPackages();
  }

  @Get('lessons/:id')
  @ApiOperation({ summary: 'Lấy chi tiết gói học' })
  async findOneLesson(@Param('id') id: string) {
    return this.packagesService.findOneLessonPackage(id);
  }

  @Patch('lessons/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Cập nhật thông tin gói học (Admin)' })
  async updateLesson(@Param('id') id: string, @Body() body: UpdateLessonPackageDto) {
    return this.packagesService.updateLessonPackage(id, body);
  }

  @Delete('lessons/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Ngừng hiệu lực gói học (soft delete)' })
  async removeLesson(@Param('id') id: string) {
    return this.packagesService.removeLessonPackage(id);
  }

  // ==========================================
  // BOOKING PACKAGES (Gói Chơi)
  // ==========================================

  @Post('bookings')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Mua/Tạo gói chơi mới cho khách hàng (Admin)' })
  async createBooking(@Body() body: CreateBookingPackageDto) {
    return this.packagesService.createBookingPackage(body);
  }

  @Get('bookings')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Lấy tất cả các gói chơi (Admin)' })
  async findAllBookings() {
    return this.packagesService.findAllBookingPackages();
  }

  @Get('bookings/:id')
  @ApiOperation({ summary: 'Lấy chi tiết gói chơi' })
  async findOneBooking(@Param('id') id: string) {
    return this.packagesService.findOneBookingPackage(id);
  }

  @Patch('bookings/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Cập nhật thông tin gói chơi (Admin)' })
  async updateBooking(@Param('id') id: string, @Body() body: UpdateBookingPackageDto) {
    return this.packagesService.updateBookingPackage(id, body);
  }

  @Delete('bookings/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Ngừng hiệu lực gói chơi (soft delete)' })
  async removeBooking(@Param('id') id: string) {
    return this.packagesService.removeBookingPackage(id);
  }
}
