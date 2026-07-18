import { Injectable } from '@nestjs/common';
import { ProviderEntity, ProviderPort } from './provider.port';

const VENUE_NAMES = [
  'Venue Alpha',
  'Venue Beta',
  'Venue Gamma',
  'Venue Delta',
  'Venue Epsilon',
];

const COUPON_LABELS = [
  'Coupon Alpha',
  'Coupon Beta',
  'Coupon Gamma',
  'Coupon Delta',
  'Coupon Epsilon',
];

@Injectable()
export class MockProvider implements ProviderPort {
  private readonly store = new Map<string, ProviderEntity>();
  private readonly sequences = new Map<string, number>();

  async fetchExisting(kind: string): Promise<ProviderEntity[]> {
    return Array.from(this.store.values()).filter(
      (entity) => entity.kind === kind,
    );
  }

  async createEntity(
    kind: string,
    payload: Record<string, unknown>,
  ): Promise<ProviderEntity> {
    const seq = (this.sequences.get(kind) ?? 0) + 1;
    this.sequences.set(kind, seq);

    const id = this.buildId(kind, seq);
    const entity: ProviderEntity = {
      id,
      kind,
      payload: { ...this.buildPayload(kind, seq), ...payload },
    };

    this.store.set(id, entity);
    return entity;
  }

  async getById(id: string): Promise<ProviderEntity | null> {
    return this.store.get(id) ?? null;
  }

  private buildId(kind: string, seq: number): string {
    return `${kind}-${seq.toString().padStart(6, '0')}`;
  }

  private buildPayload(kind: string, seq: number): Record<string, unknown> {
    switch (kind) {
      case 'account':
        return {
          email: `account-${seq}@demo-mail.example`,
          displayName: `Account ${seq}`,
          locale: 'en',
          active: true,
        };
      case 'staff':
        return {
          email: `staff-${seq}@demo-mail.example`,
          fullName: `Staff Member ${seq}`,
          role: this.pick(['role-a', 'role-b', 'role-c'], seq),
        };
      case 'venue':
        return {
          name: this.pick(VENUE_NAMES, seq),
          city: `City ${seq}`,
          capacity: 100 + seq * 10,
        };
      case 'coupon':
        return {
          code: `COUPON-${seq.toString().padStart(4, '0')}`,
          label: this.pick(COUPON_LABELS, seq),
          discountPercent: 5 + (seq % 5) * 5,
          active: true,
        };
      case 'badge':
        return {
          serial: `BADGE-${seq.toString().padStart(6, '0')}`,
          level: this.pick(['bronze', 'silver', 'gold'], seq),
        };
      case 'active':
      case 'pending':
      case 'expired':
      case 'gift':
      case 'frozen':
        return {
          reference: `SUB-${seq.toString().padStart(6, '0')}`,
          state: kind,
          tier: this.pick(['tier-a', 'tier-b', 'tier-c'], seq),
        };
      default:
        return {
          label: `${kind}-${seq}`,
        };
    }
  }

  private pick<T>(values: readonly T[], seq: number): T {
    return values[(seq - 1) % values.length];
  }
}
