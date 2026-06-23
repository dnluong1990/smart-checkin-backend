import { Injectable, UnauthorizedException, BadRequestException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import * as bcrypt from 'bcrypt';
import { AppException, APP_ERROR_MESSAGES, ErrorCode } from '../common/errors/app-errors';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  // Lưu trữ OTP tạm thời bằng Map (Key: Số điện thoại, Value: { otp, expiresAt })
  private readonly otpStore = new Map<string, { otp: string; expiresAt: Date }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Gửi OTP đến số điện thoại khách hàng
   */
  async sendOtp(dto: SendOtpDto): Promise<{ success: boolean; message: string; devOtpCode?: string }> {
    const { phone } = dto;

    // Kiểm tra xem khách hàng có tồn tại trong hệ thống không
    const customer = await this.prisma.customer.findUnique({
      where: { phone },
    });

    if (!customer) {
      throw new BadRequestException('Số điện thoại không tồn tại trên hệ thống. Vui lòng liên hệ Admin.');
    }

    if (customer.status === 'inactive') {
      throw new BadRequestException('Tài khoản khách hàng đã bị tạm khóa.');
    }

    // Cho phép cấu hình OTP cố định trong môi trường development để test flow ổn định hơn
    const fixedOtp = this.configService.get<string>('OTP_DEV_FIXED_CODE');
    const otp = fixedOtp && this.isDevelopment()
      ? fixedOtp
      : Math.floor(100000 + Math.random() * 900000).toString();
    const expirationSeconds = this.configService.get<number>('OTP_EXPIRATION_SECONDS', 300);
    const expiresAt = new Date(Date.now() + expirationSeconds * 1000);

    // Lưu vào store
    this.otpStore.set(phone, { otp, expiresAt });

    // Trong môi trường development, log OTP ra console. Sau này nối SMS Gateway (eSMS/Stringee)
    this.logger.log(`[OTP DEV] Gửi đến ${phone}: Mã OTP là ${otp}`);

    const result: { success: boolean; message: string; devOtpCode?: string } = {
      success: true,
      message: `Mã OTP đã được gửi đến số điện thoại ${phone}`,
    };

    if (this.isDevelopment()) {
      result.devOtpCode = otp;
    }

    return result;
  }

  /**
   * Xác thực OTP và trả về JWT Access Token + Refresh Token
   */
  async verifyOtp(dto: VerifyOtpDto): Promise<{ accessToken: string; refreshToken: string; customer: any }> {
    const { phone, otp } = dto;

    const record = this.otpStore.get(phone);
    if (!record) {
      throw new UnauthorizedException('Mã OTP đã hết hạn hoặc không tồn tại. Vui lòng gửi lại.');
    }

    if (record.expiresAt < new Date()) {
      this.otpStore.delete(phone);
      throw new UnauthorizedException('Mã OTP đã hết hạn. Vui lòng gửi lại.');
    }

    if (record.otp !== otp) {
      throw new UnauthorizedException('Mã OTP không chính xác.');
    }

    // OTP chính xác, xóa khỏi store
    this.otpStore.delete(phone);

    // Lấy thông tin khách hàng
    const customer = await this.prisma.customer.findUnique({
      where: { phone },
    });

    if (!customer) {
      throw new UnauthorizedException('Khách hàng không tồn tại.');
    }

    // Tạo payload JWT
    const payload = {
      sub: customer.id,
      phone: customer.phone,
      type: 'customer',
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRATION', '15m'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION', '7d'),
    });

    return {
      accessToken,
      refreshToken,
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        avatarUrl: customer.avatarUrl,
      },
    };
  }

  /**
   * Đăng nhập Admin bằng email và mật khẩu
   */
  async adminLogin(dto: AdminLoginDto): Promise<{ accessToken: string; refreshToken: string; admin: any }> {
    const { email, password } = dto;

    const admin = await this.prisma.adminUser.findUnique({
      where: { email },
    });

    if (!admin) {
      throw new UnauthorizedException('Email đăng nhập hoặc mật khẩu không chính xác.');
    }

    if (admin.status === 'inactive') {
      throw new UnauthorizedException('Tài khoản admin này đã bị khóa.');
    }

    // So sánh mật khẩu
    const isPasswordValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email đăng nhập hoặc mật khẩu không chính xác.');
    }

    // Tạo payload JWT
    const payload = {
      sub: admin.id,
      email: admin.email,
      role: admin.role,
      type: 'admin',
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRATION', '1h'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION', '7d'),
    });

    return {
      accessToken,
      refreshToken,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    };
  }

  /**
   * Refresh Token
   */
  async refresh(token: string): Promise<{ accessToken: string; refreshToken: string }> {
    if (!token) {
      throw new AppException(
        ErrorCode.AUTH_INVALID_REFRESH_TOKEN,
        APP_ERROR_MESSAGES.AUTH_INVALID_REFRESH_TOKEN,
        401,
      );
    }

    const payload = this.jwtService.verify(token);

    const newPayload = {
      sub: payload.sub,
      phone: payload.phone,
      email: payload.email,
      role: payload.role,
      type: payload.type,
    };

    const accessToken = this.jwtService.sign(newPayload, {
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRATION', '15m'),
    });

    const refreshToken = this.jwtService.sign(newPayload, {
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRATION', '7d'),
    });

    return { accessToken, refreshToken };
  }

  private isDevelopment(): boolean {
    return this.configService.get<string>('NODE_ENV', 'development') !== 'production';
  }
}
