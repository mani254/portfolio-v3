import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { UserEntity } from '@org/dal';
import type { FastifyRequest } from 'fastify';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context
      .switchToHttp()
      .getRequest<FastifyRequest & { user?: UserEntity }>();

    if (!request.user) {
      throw new UnauthorizedException('Authentication required');
    }

    if (request.user.role !== 'admin') {
      throw new ForbiddenException('Administrator access required');
    }

    return true;
  }
}
