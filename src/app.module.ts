import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { GlobalExceptionFilter } from './common/exceptions/global-exception.filter';
import { LoggerService } from './common/logger/logger.service';
import { apiConfig } from './configs/api.config';
import { providerConfig } from './configs/provider.config';
import { DatabaseModule } from './modules/database/database.module';
import { FixturesModule } from './modules/fixtures/fixtures.module';
import { NotifierModule } from './modules/notifier/notifier.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [apiConfig, providerConfig],
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    NotifierModule,
    FixturesModule,
    SchedulerModule,
  ],
  providers: [
    LoggerService,
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
})
export class AppModule {}
