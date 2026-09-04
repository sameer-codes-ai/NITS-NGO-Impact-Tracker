import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { CausesModule } from './causes/causes.module';
import { NgosModule } from './ngos/ngos.module';
import { ProjectsModule } from './projects/projects.module';
import { DonationsModule } from './donations/donations.module';
import { ExpensesModule } from './expenses/expenses.module';
import { MilestonesModule } from './milestones/milestones.module';
import { UpdatesModule } from './updates/updates.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AdminModule } from './admin/admin.module';
import { ChatModule } from './chat/chat.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditModule,
    AuthModule,
    CausesModule,
    NgosModule,
    ProjectsModule,
    DonationsModule,
    ExpensesModule,
    MilestonesModule,
    UpdatesModule,
    NotificationsModule,
    AdminModule,
    ChatModule,
  ],
})
export class AppModule {}
