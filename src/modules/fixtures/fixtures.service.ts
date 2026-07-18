import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DatabaseService } from '../database/database.service';
import { FixtureKind } from '../../types/enums/fixture-kind.enum';
import {
  CatalogEntry,
  FixtureCatalog,
  FixtureEnv,
  FixtureRecord,
} from '../../types/fixtures.types';

@Injectable()
export class FixturesService {
  constructor(private readonly database: DatabaseService) {}

  async getCatalog(): Promise<FixtureCatalog> {
    const grouped = await this.database.fixture.groupBy({
      by: ['kind', 'isUsed'],
      _count: { _all: true },
    });

    const kinds: CatalogEntry[] = Object.values(FixtureKind).map((kind) => {
      const total = grouped
        .filter((row) => row.kind === kind)
        .reduce((sum, row) => sum + row._count._all, 0);
      const used = grouped
        .filter((row) => row.kind === kind && row.isUsed)
        .reduce((sum, row) => sum + row._count._all, 0);

      return { kind, total, available: total - used, used };
    });

    return {
      kinds,
      total: kinds.reduce((sum, entry) => sum + entry.total, 0),
      available: kinds.reduce((sum, entry) => sum + entry.available, 0),
    };
  }

  async takeOne(env: FixtureEnv, kind: FixtureKind): Promise<FixtureRecord> {
    return this.database.$transaction(async (tx) => {
      const candidate = await tx.fixture.findFirst({
        where: { env, kind, isUsed: false },
        orderBy: { createdAt: 'asc' },
      });

      if (!candidate) {
        throw new NotFoundException(
          `No available fixture for kind "${kind}" in env "${env}"`,
        );
      }

      const updated = await tx.fixture.update({
        where: { id: candidate.id },
        data: { isUsed: true },
      });

      return this.toRecord(updated);
    });
  }

  async create(
    kind: FixtureKind,
    payload: Record<string, unknown>,
    env: FixtureEnv = 'demo',
  ): Promise<FixtureRecord> {
    const created = await this.database.fixture.create({
      data: {
        kind,
        env,
        payload: payload as Prisma.InputJsonValue,
      },
    });

    return this.toRecord(created);
  }

  private toRecord(fixture: {
    id: number;
    kind: string;
    env: FixtureEnv;
    payload: Prisma.JsonValue;
    isUsed: boolean;
    createdAt: Date;
  }): FixtureRecord {
    return {
      id: fixture.id,
      kind: fixture.kind,
      env: fixture.env,
      payload: (fixture.payload ?? {}) as Record<string, unknown>,
      isUsed: fixture.isUsed,
      createdAt: fixture.createdAt,
    };
  }
}
