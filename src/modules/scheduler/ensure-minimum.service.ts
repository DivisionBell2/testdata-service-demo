import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DatabaseService } from '../database/database.service';
import { PROVIDER } from '../provider/provider.constants';
import { ProviderPort } from '../provider/provider.port';
import { FixtureKind } from '../../types/enums/fixture-kind.enum';
import {
  EnsureMinimumReport,
  KindEnsureMinimumResult,
} from '../../types/scheduler.types';
import { createConcurrencyLimiter } from '../../utils/concurrency.util';

const PROVIDER_ID_KEY = 'providerId';

const MINIMUM_ENV_BY_KIND: Record<FixtureKind, string> = {
  [FixtureKind.ACCOUNT]: 'MIN_ACCOUNTS',
  [FixtureKind.STAFF]: 'MIN_STAFF',
  [FixtureKind.VENUE]: 'MIN_VENUES',
  [FixtureKind.COUPON]: 'MIN_COUPONS',
  [FixtureKind.BADGE]: 'MIN_BADGES',
};

@Injectable()
export class EnsureMinimumService {
  private readonly limit = createConcurrencyLimiter(5);

  constructor(
    private readonly database: DatabaseService,
    @Inject(PROVIDER) private readonly provider: ProviderPort,
  ) {}

  async run(): Promise<EnsureMinimumReport> {
    const kinds = Object.values(FixtureKind);
    const results = await Promise.all(
      kinds.map((kind) => this.limit(() => this.ensureKind(kind))),
    );

    return {
      kinds: results,
      totalCreated: results.reduce((sum, row) => sum + row.created, 0),
    };
  }

  private async ensureKind(
    kind: FixtureKind,
  ): Promise<KindEnsureMinimumResult> {
    const minimum = this.readMinimum(MINIMUM_ENV_BY_KIND[kind]);
    const current = await this.database.fixture.count({
      where: { kind, isUsed: false },
    });
    const shortage = Math.max(0, minimum - current);
    let created = 0;

    for (let i = 0; i < shortage; i += 1) {
      const entity = await this.provider.createEntity(kind, {});
      await this.database.fixture.create({
        data: {
          kind,
          env: 'demo',
          payload: this.toStoredPayload(entity.payload, entity.id),
        },
      });
      created += 1;
    }

    return { kind, minimum, current, created };
  }

  private readMinimum(envKey: string): number {
    const value = Number(process.env[envKey]);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }

  private toStoredPayload(
    payload: Record<string, unknown>,
    providerId: string,
  ): Prisma.InputJsonValue {
    return {
      ...payload,
      [PROVIDER_ID_KEY]: providerId,
    };
  }
}
