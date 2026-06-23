import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CourtsService } from './courts.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CreateCourtDto } from './dto/create-court.dto';
import { UpdateCourtDto } from './dto/update-court.dto';

@ApiTags('Courts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('courts')
export class CourtsController {
  constructor(private readonly courtsService: CourtsService) {}

  @Post()
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Tạo sân mới (Admin)' })
  async create(@Body() body: CreateCourtDto) {
    return this.courtsService.create(body);
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách tất cả các sân' })
  async findAll() {
    return this.courtsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy thông tin chi tiết sân' })
  async findOne(@Param('id') id: string) {
    return this.courtsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Cập nhật thông tin sân (Admin)' })
  async update(@Param('id') id: string, @Body() body: UpdateCourtDto) {
    return this.courtsService.update(id, body);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Đặt sân vào trạng thái bảo trì/không hoạt động (Admin)' })
  async remove(@Param('id') id: string) {
    return this.courtsService.remove(id);
  }
}
