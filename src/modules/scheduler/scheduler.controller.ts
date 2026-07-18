import { ConflictException, Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  IntegrityCheckRunReport,
  SubscriptionCheckReport,
} from '../../types/scheduler.types';
import { SchedulerService } from './scheduler.service';

@ApiTags('scheduler')
@Controller('scheduler')
export class SchedulerController {
  constructor(private readonly scheduler: SchedulerService) {}

  @Get('integrity-check')
  @ApiOperation({
    summary: 'Manually run integrity-check (check, cleanup, ensure-minimum)',
  })
  async integrityCheck(): Promise<IntegrityCheckRunReport> {
    const report = await this.scheduler.integrityCheck();
    if (!report) {
      throw new ConflictException(
        'integrity-check skipped: previous run is still in progress',
      );
    }
    return report;
  }

  @Get('subscription-check')
  @ApiOperation({
    summary: 'Manually run subscription-check (integrity + ensure-minimum)',
  })
  async subscriptionCheck(): Promise<SubscriptionCheckReport> {
    const report = await this.scheduler.subscriptionCheck();
    if (!report) {
      throw new ConflictException(
        'subscription-check skipped: previous run is still in progress',
      );
    }
    return report;
  }
}
