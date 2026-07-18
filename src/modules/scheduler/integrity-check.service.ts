import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DatabaseService } from '../database/database.service';
import { PROVIDER } from '../provider/provider.constants';
import { ProviderEntity, ProviderPort } from '../provider/provider.port';
import { FixtureKind } from '../../types/enums/fixture-kind.enum';
import {
  IntegrityCheckReport,
  KindIntegrityResult,
} from '../../types/scheduler.types';
import { createConcurrencyLimiter } from '../../utils/concurrency.util';

const PROVIDER_ID_KEY = 'providerId';

@Injectable()
export class IntegrityCheckService {
  private readonly limit = createConcurrencyLimiter(5);

  constructor(
    private readonly database: DatabaseService,
    @Inject(PROVIDER) private readonly provider: ProviderPort,
  ) {}

  async run(): Promise<IntegrityCheckReport> {
    const kinds = Object.values(FixtureKind);
    const results = await Promise.all(
      kinds.map((kind) => this.limit(() => this.checkKind(kind))),
    );

    return {
      kinds: results,
      totalChecked: results.reduce((sum, row) => sum + row.checked, 0),
      totalChanged: results.reduce((sum, row) => sum + row.changed, 0),
      totalDeleted: results.reduce((sum, row) => sum + row.deleted, 0),
    };
  }

  private async checkKind(kind: FixtureKind): Promise<KindIntegrityResult> {
    const fixtures = await this.database.fixture.findMany({
      where: { kind, isUsed: false },
    });

    const existing = await this.provider.fetchExisting(kind);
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
      kind,
      checked: fixtures.length,
      changed,
      deleted,
    };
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
