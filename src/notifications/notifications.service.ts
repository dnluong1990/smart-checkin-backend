import { Injectable, Logger } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly gateway: NotificationsGateway) {}

  /**
   * Phát tin nhắn realtime khi khách check-in thành công
   */
  notifyCheckin(checkinRecord: any) {
    this.logger.log(`Broadcasting checkin event for customer: ${checkinRecord.customer.name}`);
    
    // 1. Gửi tới tất cả admin/dashboard đang nghe sự kiện chung
    this.gateway.server.emit('admin:checkin', checkinRecord);

    // 2. Gửi tới huấn luyện viên riêng nếu đó là buổi học và có HLV
    if (checkinRecord.packageType === 'lesson' && checkinRecord.coachId) {
      const coachRoom = `coach:${checkinRecord.coachId}`;
      this.logger.log(`Emitting checkin to room: ${coachRoom}`);
      this.gateway.server.to(coachRoom).emit('coach:lesson-checkin', {
        id: checkinRecord.id,
        customerName: checkinRecord.customer.name,
        timeSlot: checkinRecord.timeSlot,
        courtName: checkinRecord.court ? checkinRecord.court.name : 'Chưa gán',
        sessionDate: checkinRecord.sessionDate,
      });
    }
  }
}
