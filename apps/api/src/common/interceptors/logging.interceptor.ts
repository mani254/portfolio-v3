import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

const SENSITIVE_KEYS = new Set([
  'password',
  'newpassword',
  'currentpassword',
  'token',
  'idtoken',
  'accesstoken',
  'refreshtoken',
  'secret',
  'otp',
]);

function redactObject(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactObject(item, depth + 1));
  }
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      result[key] = '[REDACTED]';
    } else {
      result[key] = redactObject(val, depth + 1);
    }
  }
  return result;
}

/**
 * Clean HTTP Logging Interceptor.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  private formatPayload(body: unknown): string {
    if (!body || typeof body !== 'object' || Object.keys(body).length === 0) {
      return '';
    }
    try {
      const json = JSON.stringify(redactObject(body));
      return ` | payload: ${json.length > 200 ? json.substring(0, 200) + '...' : json}`;
    } catch {
      return '';
    }
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<FastifyRequest>();
    const response = http.getResponse<FastifyReply>();

    const { method, url, body } = request;
    const start = Date.now();
    const payloadStr = this.formatPayload(body);

    return next.handle().pipe(
      tap(() => {
        const ms = Date.now() - start;
        this.logger.log(
          `[${method}] ${url} -> ${response.statusCode} (+${ms}ms)${payloadStr}`,
        );
      }),
      catchError((err: unknown) => {
        const ms = Date.now() - start;
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(
          `[${method}] ${url} -> ERROR (${msg}) (+${ms}ms)${payloadStr}`,
        );
        return throwError(() => err);
      }),
    );
  }
}
