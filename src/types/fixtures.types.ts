import { Env } from '@prisma/client';
import { FixtureKind } from './enums/fixture-kind.enum';

export type FixtureEnv = Env;

export interface FixtureRecord {
  id: number;
  kind: string;
  env: FixtureEnv;
  payload: Record<string, unknown>;
  isUsed: boolean;
  createdAt: Date;
}

export interface CatalogEntry {
  kind: FixtureKind;
  total: number;
  available: number;
  used: number;
}

export interface FixtureCatalog {
  kinds: CatalogEntry[];
  total: number;
  available: number;
}
