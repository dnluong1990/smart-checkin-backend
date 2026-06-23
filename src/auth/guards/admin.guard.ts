import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtPayload } from '../strategies/jwt.strategy';

/**
 * Guard kiểm tra quyền admin.
 * Chỉ cho phép user có type = 'admin' truy cập.
 * Có thể mở rộng để kiểm tra role cụ thể (super_admin, admin, staff).
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: JwtPayload }>();
    const user = request.user;

    if (user?.type !== 'admin') {
      throw new ForbiddenException('Chỉ admin mới có quyền truy cập');
    }

    // Kiểm tra role cụ thể nếu có decorator @Roles()
    const requiredRoles = this.reflector.get<string[]>(
      'roles',
      context.getHandler(),
    );

    if (requiredRoles?.length) {
      if (!user.role || !requiredRoles.includes(user.role)) {
        throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này');
      }
    }

    return true;
  }
}
