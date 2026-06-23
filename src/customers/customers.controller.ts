import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { GetCustomersQueryDto } from './dto/get-customers-query.dto';

@ApiTags('Customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Tạo mới khách hàng (Admin)' })
  async create(@Body() body: CreateCustomerDto) {
    return this.customersService.create(body);
  }

  @Get()
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Lấy danh sách tất cả khách hàng có phân trang (Admin)' })
  async findAll(@Query() query: GetCustomersQueryDto) {
    return this.customersService.findAll(query.page, query.limit, query.search);
  }

  @Get('me/schedules/today')
  @ApiOperation({ summary: 'Lấy lịch học và chơi hôm nay của khách hàng đang đăng nhập' })
  async getMyTodaySchedules(@CurrentUser() user: JwtPayload) {
    return this.customersService.getTodaySchedules(user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy thông tin chi tiết khách hàng' })
  async findOne(@Param('id') id: string) {
    return this.customersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật thông tin khách hàng' })
  async update(@Param('id') id: string, @Body() body: UpdateCustomerDto) {
    return this.customersService.update(id, body);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Khóa khách hàng (soft delete)' })
  async remove(@Param('id') id: string) {
    return this.customersService.remove(id);
  }
}
