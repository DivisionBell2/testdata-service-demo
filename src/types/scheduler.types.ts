import { FixtureKind } from './enums/fixture-kind.enum';
import { SubscriptionState } from './enums/subscription-state.enum';

export interface KindIntegrityResult {
  kind: FixtureKind;
  checked: number;
  changed: number;
  deleted: number;
}

export interface IntegrityCheckReport {
  kinds: KindIntegrityResult[];
  totalChecked: number;
  totalChanged: number;
  totalDeleted: number;
}

export interface KindEnsureMinimumResult {
  kind: FixtureKind;
  minimum: number;
  current: number;
  created: number;
}

export interface EnsureMinimumReport {
  kinds: KindEnsureMinimumResult[];
  totalCreated: number;
}

export interface RetentionCleanupReport {
  retentionDays: number;
  deleted: number;
}

export interface IntegrityCheckRunReport {
  integrity: IntegrityCheckReport;
  cleanup: RetentionCleanupReport;
  ensureMinimum: EnsureMinimumReport;
}

export interface StateIntegrityResult {
  state: SubscriptionState;
  checked: number;
  changed: number;
  deleted: number;
}

export interface SubscriptionIntegrityReport {
  states: StateIntegrityResult[];
  totalChecked: number;
  totalChanged: number;
  totalDeleted: number;
}

export interface StateEnsureMinimumResult {
  state: SubscriptionState;
  minimum: number;
  current: number;
  created: number;
}

export interface SubscriptionEnsureMinimumReport {
  states: StateEnsureMinimumResult[];
  totalCreated: number;
}

export interface SubscriptionCheckReport {
  integrity: SubscriptionIntegrityReport;
  ensureMinimum: SubscriptionEnsureMinimumReport;
}
