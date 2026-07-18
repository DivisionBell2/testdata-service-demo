import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DatabaseService } from '../database/database.service';
import { PROVIDER } from '../provider/provider.constants';
import { ProviderEntity, ProviderPort } from '../provider/provider.port';
import { SubscriptionState } from '../../types/enums/subscription-state.enum';
import {
  StateEnsureMinimumResult,
  StateIntegrityResult,
  SubscriptionCheckReport,
  SubscriptionEnsureMinimumReport,
  SubscriptionIntegrityReport,
} from '../../types/scheduler.types';
import { createConcurrencyLimiter } from '../../utils/concurrency.util';

const PROVIDER_ID_KEY = 'providerId';

const MINIMUM_ENV_BY_STATE: Record<SubscriptionState, string> = {
  [SubscriptionState.ACTIVE]: 'MIN_SUB_ACTIVE',
  [SubscriptionState.PENDING]: 'MIN_SUB_PENDING',
  [SubscriptionState.EXPIRED]: 'MIN_SUB_EXPIRED',
  [SubscriptionState.GIFT]: 'MIN_SUB_GIFT',
  [SubscriptionState.FROZEN]: 'MIN_SUB_FROZEN',
};

@Injectable()
export class SubscriptionCheckService {
  private readonly limit = createConcurrencyLimiter(5);

  constructor(
    private readonly database: DatabaseService,
    @Inject(PROVIDER) private readonly provider: ProviderPort,
  ) {}

  async run(): Promise<SubscriptionCheckReport> {
    const integrity = await this.checkIntegrity();
    const ensureMinimum = await this.ensureMinimum();
    return { integrity, ensureMinimum };
  }

  private async checkIntegrity(): Promise<SubscriptionIntegrityReport> {
    const states = Object.values(SubscriptionState);
    const results = await Promise.all(
      states.map((state) => this.limit(() => this.checkState(state))),
    );

    return {
      states: results,
      totalChecked: results.reduce((sum, row) => sum + row.checked, 0),
      totalChanged: results.reduce((sum, row) => sum + row.changed, 0),
      totalDeleted: results.reduce((sum, row) => sum + row.deleted, 0),
    };
  }

  private async ensureMinimum(): Promise<SubscriptionEnsureMinimumReport> {
    const states = Object.values(SubscriptionState);
    const results = await Promise.all(
      states.map((state) => this.limit(() => this.ensureState(state))),
    );

    return {
      states: results,
      totalCreated: results.reduce((sum, row) => sum + row.created, 0),
    };
  }

  private async checkState(
    state: SubscriptionState,
  ): Promise<StateIntegrityResult> {
    const fixtures = await this.database.fixture.findMany({
      where: { kind: state, isUsed: false },
    });

    const existing = await this.provider.fetchExisting(state);
    const byId = new Map(existing.map((entity) => [entity.id, entity]));

    let changed = 0;
    let deleted = 0;
    const idsToMark: number[] = [];

    for (const fixture of fixtures) {
      const storedPayload = this.toPayloadRecord(fixture.payload);
      const providerId = this.resolveProviderId(storedPayload);

      if (!providerId) {
        idsToMark.push(fixture.id);
        deleted += 1;
        continue;
      }

      const entity = byId.get(providerId);
      if (!entity) {
        idsToMark.push(fixture.id);
        deleted += 1;
        continue;
      }

      if (!this.payloadsMatch(storedPayload, entity)) {
        idsToMark.push(fixture.id);
        changed += 1;
      }
    }

    if (idsToMark.length > 0) {
      await this.database.fixture.updateMany({
        where: { id: { in: idsToMark } },
        data: { isUsed: true },
      });
    }

    return {
      state,
      checked: fixtures.length,
      changed,
      deleted,
    };
  }

  private async ensureState(
    state: SubscriptionState,
  ): Promise<StateEnsureMinimumResult> {
    const minimum = this.readMinimum(MINIMUM_ENV_BY_STATE[state]);
    const current = await this.database.fixture.count({
      where: { kind: state, isUsed: false },
    });
    const shortage = Math.max(0, minimum - current);
    let created = 0;

    for (let i = 0; i < shortage; i += 1) {
      const entity = await this.provider.createEntity(state, {});
      await this.database.fixture.create({
        data: {
          kind: state,
          env: 'demo',
          payload: this.toStoredPayload(entity.payload, entity.id),
        },
      });
      created += 1;
    }

    return { state, minimum, current, created };
  }

  private readMinimum(envKey: string): number {
    const value = Number(process.env[envKey]);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }

  private resolveProviderId(
    payload: Record<string, unknown>,
  ): string | undefined {
    const value = payload[PROVIDER_ID_KEY];
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  }

  private toPayloadRecord(payload: Prisma.JsonValue): Record<string, unknown> {
    if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
      return payload;
    }
    return {};
  }

  private payloadsMatch(
    stored: Record<string, unknown>,
    entity: ProviderEntity,
  ): boolean {
    return (
      this.stableStringify(this.stripProviderId(stored)) ===
      this.stableStringify(entity.payload)
    );
  }

  private stripProviderId(
    payload: Record<string, unknown>,
  ): Record<string, unknown> {
    const rest = { ...payload };
    delete rest[PROVIDER_ID_KEY];
    return rest;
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

  private stableStringify(value: unknown): string {
    if (value === null || typeof value !== 'object') {
      return JSON.stringify(value);
    }

    if (Array.isArray(value)) {
      return `[${value.map((item) => this.stableStringify(item)).join(',')}]`;
    }

    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    const entries = keys.map(
      (key) => `${JSON.stringify(key)}:${this.stableStringify(record[key])}`,
    );
    return `{${entries.join(',')}}`;
  }
}
