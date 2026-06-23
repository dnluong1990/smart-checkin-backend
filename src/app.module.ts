import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { CustomersModule } from './customers/customers.module';
import { CoachesModule } from './coaches/coaches.module';
import { CourtsModule } from './courts/courts.module';
import { PackagesModule } from './packages/packages.module';
import { SchedulesModule } from './schedules/schedules.module';
import { CheckinModule } from './checkin/checkin.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    // Global Config Module
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    
    // Rate limiting
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 100,
    }]),

    PrismaModule,
    AuthModule,
    CustomersModule,
    CoachesModule,
    CourtsModule,
    PackagesModule,
    SchedulesModule,
    CheckinModule,
    NotificationsModule,
    AdminModule,
  ],
})
export class AppModule {}
