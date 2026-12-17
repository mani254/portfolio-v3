import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
} from '@nestjs/common';
import { type UserEntity, UserRepository } from '@org/dal';
import { Socket } from 'socket.io';
import { toWebHeaders } from '../../../common';
import { auth } from '../../auth/better-auth.config';

@Injectable()
export class WsAuthGuard implements CanActivate {
  private readonly logger = new Logger(WsAuthGuard.name);

  constructor(private readonly userRepository: UserRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client: Socket = context.switchToWs().getClient();
    return this.validateSocket(client);
  }

  async validateSocket(client: Socket): Promise<boolean> {
    try {
      const handshake = client.handshake;
      const rawAuthHeader = handshake.headers?.['authorization'];
      const headerToken =
        typeof rawAuthHeader === 'string'
          ? rawAuthHeader.replace(/^bearer\s+/i, '').trim()
          : undefined;
      const token =
        (typeof handshake.auth?.['token'] === 'string'
          ? handshake.auth['token'].trim()
          : undefined) ||
        headerToken ||
        (typeof handshake.query?.['token'] === 'string'
          ? handshake.query['token'].trim()
          : undefined);

      if (!token && !handshake.headers.cookie) {
        this.logger.warn(
          `[WsAuthGuard] Missing credentials on socket connection ${client.id}`,
        );
        return false;
      }

      const headers = toWebHeaders(handshake.headers);
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }

      const session = await auth.api.getSession({ headers });

      if (!session?.user) {
        this.logger.warn(
          `[WsAuthGuard] Invalid or expired session for socket ${client.id}`,
        );
        return false;
      }

      let userEntity: UserEntity | null = null;
      if (session.user.id) {
        userEntity = await this.userRepository.findById(session.user.id);
      }
      if (!userEntity && session.user.email) {
        userEntity = await this.userRepository.findByEmail(session.user.email);
      }
      if (!userEntity) {
        return false;
      }

      client.data.user = userEntity;
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      this.logger.error(`[WsAuthGuard] Socket authentication error: ${msg}`);
      return false;
    }
  }
}
