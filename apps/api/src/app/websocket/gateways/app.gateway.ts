import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { UserEntity } from '@org/dal';
import { WS_EVENTS } from '@org/shared';
import { Server, Socket } from 'socket.io';
import { RedisPresenceService } from '../../redis/redis-presence.service';
import { WsAuthGuard } from '../guards/ws-auth.guard';

@WebSocketGateway()
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(AppGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly redisPresenceService: RedisPresenceService,
    private readonly wsAuthGuard: WsAuthGuard,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const isAuthenticated = await this.wsAuthGuard.validateSocket(client);

      if (!isAuthenticated) {
        this.logger.warn(`Disconnecting unauthenticated socket ${client.id}`);
        client.emit(WS_EVENTS.WS_ERROR, { message: 'Authentication required' });
        client.disconnect(true);
        return;
      }

      const user: UserEntity = client.data.user;
      this.logger.log(
        `⚡ Connected: ${client.id} (User: ${user.email} [${user._id}])`,
      );

      await this.redisPresenceService.setUserOnline(user._id, client.id);
      await client.join(`user:${user._id}`);

      this.server.emit(WS_EVENTS.USER_ONLINE, {
        userId: user._id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        color: user.color,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[AppGateway] handleConnection error: ${msg}`);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket): Promise<void> {
    try {
      const user: UserEntity | undefined = client.data.user;
      if (!user) return;

      this.logger.log(`🔌 Disconnected: ${client.id} (User: ${user.email})`);

      await this.redisPresenceService.setUserOffline(user._id, client.id);

      const isStillOnline = await this.redisPresenceService.isUserOnline(
        user._id,
      );
      if (!isStillOnline) {
        this.server.emit(WS_EVENTS.USER_OFFLINE, {
          userId: user._id,
          email: user.email,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[AppGateway] handleDisconnect error: ${msg}`);
    }
  }

  @SubscribeMessage(WS_EVENTS.PRESENCE_PING)
  async handleHeartbeat(@ConnectedSocket() client: Socket): Promise<void> {
    try {
      const user: UserEntity | undefined = client.data.user;
      if (user) {
        await this.redisPresenceService.heartbeat(user._id);
        client.emit(WS_EVENTS.PRESENCE_PONG, {
          timestamp: new Date().toISOString(),
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[AppGateway] handleHeartbeat error: ${msg}`);
    }
  }

  @SubscribeMessage(WS_EVENTS.PRESENCE_GET_ONLINE)
  async handleGetOnlineUsers(@ConnectedSocket() client: Socket): Promise<void> {
    try {
      const onlineUserIds =
        await this.redisPresenceService.getOnlineUserIds();
      client.emit(WS_EVENTS.PRESENCE_ONLINE_LIST, { onlineUserIds });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`[AppGateway] handleGetOnlineUsers error: ${msg}`);
    }
  }
}
