import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { CheckinService } from './checkin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { CustomerCheckinDto } from './dto/customer-checkin.dto';
import { AdminProxyCheckinDto } from './dto/admin-proxy-checkin.dto';
import { GetCheckinHistoryQueryDto } from './dto/get-checkin-history-query.dto';

@ApiTags('Check-in')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('checkin')
export class CheckinController {
  constructor(private readonly checkinService: CheckinService) {}

  @Post()
  @ApiOperation({ summary: 'Khách hàng tự thực hiện Check-in tại cổng (cần quét QR trước)' })
  @ApiResponse({ status: 201, description: 'Check-in thành công, gói học/chơi đã trừ tương ứng' })
  @ApiResponse({ status: 400, description: 'Buổi đã check-in hoặc gói không đủ điều kiện' })
  async customerSelfCheckin(@CurrentUser() user: JwtPayload, @Body() body: CustomerCheckinDto) {
    return this.checkinService.customerCheckin(user.sub, body);
  }

  @Post('proxy')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Admin check-in hộ khách hàng (Admin)' })
  @ApiResponse({ status: 201, description: 'Admin check-in hộ thành công' })
  async adminProxyCheckin(@CurrentUser() adminUser: JwtPayload, @Body() body: AdminProxyCheckinDto) {
    return this.checkinService.adminProxyCheckin(adminUser.sub, body);
  }

  @Get('history')
  @ApiOperation({ summary: 'Lấy lịch sử check-in (Khách xem của mình, Admin xem toàn bộ)' })
  async getHistory(@CurrentUser() user: JwtPayload, @Query() query: GetCheckinHistoryQueryDto) {
    const targetCustomerId = user.type === 'admin' ? query.customerId : user.sub;
    return this.checkinService.getHistory(query.page, query.limit, targetCustomerId);
  }

  @Get('stats')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Lấy thống kê lượt check-in hôm nay cho Admin Dashboard (Admin)' })
  async getStats() {
    return this.checkinService.getStats();
  }
}
