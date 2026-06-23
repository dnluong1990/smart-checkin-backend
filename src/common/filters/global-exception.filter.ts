import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';
import {
  AppException,
  APP_ERROR_MESSAGES,
  AppExceptionResponseBody,
  ErrorResponseBody,
  ErrorCode,
  JWT_ERROR_NAMES,
} from '../errors/app-errors';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const normalizedException = this.normalizeException(exception);
    const status = normalizedException.getStatus();
    const exceptionResponse = normalizedException.getResponse();

    let message: string | string[];
    let code: ErrorCode;
    let details: unknown;
    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
      code = this.resolveErrorCode(normalizedException, message);
    } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
      const responseObj = exceptionResponse as Partial<AppExceptionResponseBody>;
      message = responseObj.message ?? normalizedException.message;
      code = responseObj.code ?? this.resolveErrorCode(normalizedException, message);
      details = responseObj.details;
    } else {
      message = normalizedException.message;
      code = this.resolveErrorCode(normalizedException, message);
    }

    if (!(normalizedException instanceof HttpException) || status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `Request failed: ${request.method} ${request.url} -> [${code}] ${message}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    } else if (status >= HttpStatus.BAD_REQUEST) {
      this.logger.warn(`Request failed: ${request.method} ${request.url} -> [${code}] ${message}`);
    }

    const errorResponse: ErrorResponseBody = {
      success: false,
      statusCode: status,
      code,
      message,
      details,
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    response.status(status).json(errorResponse);
  }

  private normalizeException(exception: unknown): HttpException {
    if (exception instanceof HttpException) {
      return exception;
    }

    if (this.isJwtError(exception)) {
      return new AppException(
        ErrorCode.AUTH_INVALID_REFRESH_TOKEN,
        APP_ERROR_MESSAGES.AUTH_INVALID_REFRESH_TOKEN,
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.mapPrismaError(exception);
    }

    return new AppException(
      ErrorCode.INTERNAL_SERVER_ERROR,
      APP_ERROR_MESSAGES.INTERNAL_SERVER_ERROR,
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  private isJwtError(exception: unknown): exception is Error {
    return exception instanceof Error && JWT_ERROR_NAMES.has(exception.name);
  }

  private mapPrismaError(exception: Prisma.PrismaClientKnownRequestError): HttpException {
    switch (exception.code) {
      case 'P2002':
        return new AppException(
          ErrorCode.CONFLICT,
          'Dữ liệu đã tồn tại.',
          HttpStatus.CONFLICT,
        );
      case 'P2025':
        return new AppException(
          ErrorCode.RESOURCE_NOT_FOUND,
          'Không tìm thấy dữ liệu yêu cầu.',
          HttpStatus.NOT_FOUND,
        );
      default:
        return new AppException(
          ErrorCode.INTERNAL_SERVER_ERROR,
          APP_ERROR_MESSAGES.INTERNAL_SERVER_ERROR,
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
    }
  }

  private resolveErrorCode(
    exception: HttpException,
    message: string | string[],
  ): ErrorCode {
    if (Array.isArray(message)) {
      return ErrorCode.VALIDATION_ERROR;
    }

    switch (exception.getStatus()) {
      case HttpStatus.BAD_REQUEST:
        return ErrorCode.BAD_REQUEST;
      case HttpStatus.UNAUTHORIZED:
        return ErrorCode.AUTH_UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ErrorCode.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ErrorCode.RESOURCE_NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ErrorCode.CONFLICT;
      default:
        return ErrorCode.INTERNAL_SERVER_ERROR;
    }
  }
}
