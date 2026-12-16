import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type UserEntity, UserRepository } from '@org/dal';
import type { FastifyRequest } from 'fastify';
import { IS_OPTIONAL_AUTH_KEY, toWebHeaders } from '../../../common';
import { auth } from '../better-auth.config';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly userRepository = new UserRepository();

  constructor(private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const isOptionalAuth = this.reflector.getAllAndOverride<boolean>(
      IS_OPTIONAL_AUTH_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context
      .switchToHttp()
      .getRequest<FastifyRequest & { user?: UserEntity }>();

    try {
      const headers = toWebHeaders(request.headers);

      // Session verification via Better Auth API (supports cookies & Authorization Bearer header)
      const session = await auth.api.getSession({ headers });

      if (session?.user) {
        let userEntity: UserEntity | null = null;
        if (session.user.id) {
          userEntity = await this.userRepository.findById(session.user.id);
        }
        if (!userEntity && session.user.email) {
          userEntity = await this.userRepository.findByEmail(
            session.user.email,
          );
        }
        if (userEntity) {
          request.user = userEntity;
          return true;
        }
      }
    } catch {
      if (isOptionalAuth) {
        return true;
      }
      throw new UnauthorizedException(
        'Authentication session expired or invalid',
      );
    }

    if (isOptionalAuth) {
      return true;
    }

    throw new UnauthorizedException(
      'Authentication required to access this resource',
    );
  }
}
