import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DatabaseService } from '../database/database.service';
import { NotifierService } from '../notifier/notifier.service';
import { EnsureMinimumService } from './ensure-minimum.service';
import { IntegrityCheckService } from './integrity-check.service';
import { SubscriptionCheckService } from './subscription-check.service';
import {
  IntegrityCheckRunReport,
  RetentionCleanupReport,
  SubscriptionCheckReport,
} from '../../types/scheduler.types';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);
  private isIntegrityCheckRunning = false;
  private isSubscriptionCheckRunning = false;

  constructor(
    private readonly database: DatabaseService,
    private readonly integrityCheckService: IntegrityCheckService,
    private readonly ensureMinimumService: EnsureMinimumService,
    private readonly subscriptionCheckService: SubscriptionCheckService,
    private readonly notifier: NotifierService,
  ) {}

  @Cron(`0 ${'*'}/15 * * * *`, { name: 'integrity-check' })
  async integrityCheck(): Promise<IntegrityCheckRunReport | undefined> {
    if (this.isIntegrityCheckRunning) {
      this.logger.warn(
        'integrity-check skipped: previous run is still in progress',
      );
      return undefined;
    }

    this.isIntegrityCheckRunning = true;
    try {
      const integrity = await this.integrityCheckService.run();
      const cleanup = await this.cleanupUsedFixtures();
      const ensureMinimum = await this.ensureMinimumService.run();
      const report: IntegrityCheckRunReport = {
        integrity,
        cleanup,
        ensureMinimum,
      };

      await this.notifier.send(
        `integrity-check finished: ${JSON.stringify(report)}`,
      );

      return report;
    } finally {
      this.isIntegrityCheckRunning = false;
    }
  }

  @Cron('0 0 * * * *', { name: 'subscription-check' })
  async subscriptionCheck(): Promise<SubscriptionCheckReport | undefined> {
    if (this.isSubscriptionCheckRunning) {
      this.logger.warn(
        'subscription-check skipped: previous run is still in progress',
      );
      return undefined;
    }

    this.isSubscriptionCheckRunning = true;
    try {
      const report = await this.subscriptionCheckService.run();
      await this.notifier.send(
        `subscription-check finished: ${JSON.stringify(report)}`,
      );
      return report;
    } finally {
      this.isSubscriptionCheckRunning = false;
    }
  }

  private async cleanupUsedFixtures(): Promise<RetentionCleanupReport> {
    const retentionDays = this.readRetentionDays();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - retentionDays);

    const { count } = await this.database.fixture.deleteMany({
      where: {
        isUsed: true,
        createdAt: { lt: cutoff },
      },
    });

    return { retentionDays, deleted: count };
  }

  private readRetentionDays(): number {
    const value = Number(process.env.RETENTION_DAYS);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }
}
