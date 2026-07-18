import { Module } from '@nestjs/common';
import { ProviderModule } from '../provider/provider.module';
import { EnsureMinimumService } from './ensure-minimum.service';
import { IntegrityCheckService } from './integrity-check.service';
import { SchedulerController } from './scheduler.controller';
import { SchedulerService } from './scheduler.service';
import { SubscriptionCheckService } from './subscription-check.service';

@Module({
  imports: [ProviderModule],
  controllers: [SchedulerController],
  providers: [
    IntegrityCheckService,
    EnsureMinimumService,
    SubscriptionCheckService,
    SchedulerService,
  ],
  exports: [
    IntegrityCheckService,
    EnsureMinimumService,
    SubscriptionCheckService,
    SchedulerService,
  ],
})
export class SchedulerModule {}
