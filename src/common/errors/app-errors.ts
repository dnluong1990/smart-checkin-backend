import { HttpException, HttpStatus } from '@nestjs/common';

export enum ErrorCode {
  AUTH_INVALID_REFRESH_TOKEN = 'AUTH_INVALID_REFRESH_TOKEN',
  AUTH_UNAUTHORIZED = 'AUTH_UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  BAD_REQUEST = 'BAD_REQUEST',
  RESOURCE_NOT_FOUND = 'RESOURCE_NOT_FOUND',
  CONFLICT = 'CONFLICT',
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
}

export const APP_ERROR_MESSAGES = {
  AUTH_INVALID_REFRESH_TOKEN: 'Refresh token không hợp lệ hoặc đã hết hạn.',
  INTERNAL_SERVER_ERROR: 'Internal server error',
} as const;

export const JWT_ERROR_NAMES = new Set([
  'JsonWebTokenError',
  'TokenExpiredError',
  'NotBeforeError',
]);

export interface AppExceptionResponseBody {
  message: string | string[];
  code: ErrorCode;
  details?: unknown;
}

export interface ErrorResponseBody extends AppExceptionResponseBody {
  success: false;
  statusCode: number;
  timestamp: string;
  path: string;
}

export class AppException extends HttpException {
  constructor(
    code: ErrorCode,
    message: string | string[],
    status: HttpStatus,
    details?: unknown,
  ) {
    super(
      {
        message,
        code,
        details,
      } satisfies AppExceptionResponseBody,
      status,
    );
  }
}
