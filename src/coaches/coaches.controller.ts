import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CoachesService } from './coaches.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CreateCoachDto } from './dto/create-coach.dto';
import { UpdateCoachDto } from './dto/update-coach.dto';

@ApiTags('Coaches')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('coaches')
export class CoachesController {
  constructor(private readonly coachesService: CoachesService) {}

  @Post()
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Tạo mới Huấn luyện viên (Admin)' })
  async create(@Body() body: CreateCoachDto) {
    return this.coachesService.create(body);
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách tất cả Huấn luyện viên' })
  async findAll(@Query('search') search?: string) {
    return this.coachesService.findAll(search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy thông tin chi tiết Huấn luyện viên' })
  async findOne(@Param('id') id: string) {
    return this.coachesService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Cập nhật thông tin Huấn luyện viên (Admin)' })
  async update(@Param('id') id: string, @Body() body: UpdateCoachDto) {
    return this.coachesService.update(id, body);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Xóa (Tạm khóa) Huấn luyện viên (Admin)' })
  async remove(@Param('id') id: string) {
    return this.coachesService.remove(id);
  }
}
