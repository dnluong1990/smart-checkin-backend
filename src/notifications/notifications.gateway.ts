import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*', // Trong production nên giới hạn theo FRONTEND_URL
  },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(NotificationsGateway.name);

  @WebSocketServer()
  server!: Server;

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  /**
   * HLV tham gia phòng để nhận thông báo checkin của học viên
   */
  @SubscribeMessage('coach:subscribe')
  handleCoachSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { coachId: string },
  ) {
    const room = `coach:${data.coachId}`;
    client.join(room);
    this.logger.log(`Coach ${data.coachId} joined room: ${room}`);
    return { status: 'joined', room };
  }

  /**
   * Admin tham gia phòng để theo dõi live dashboard
   */
  @SubscribeMessage('admin:subscribe')
  handleAdminSubscribe(@ConnectedSocket() client: Socket) {
    const room = 'admin:dashboard';
    client.join(room);
    this.logger.log(`Admin joined live dashboard room`);
    return { status: 'joined', room };
  }
}
