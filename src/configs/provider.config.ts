import { registerAs } from '@nestjs/config';

export type ProviderMode = 'mock';

export interface ProviderConfig {
  mode: ProviderMode;
  notifierWebhookUrl: string;
}

export const providerConfig = registerAs('provider', (): ProviderConfig => ({
  mode: (process.env.PROVIDER_MODE as ProviderMode) ?? 'mock',
  notifierWebhookUrl: process.env.NOTIFIER_WEBHOOK_URL ?? '',
}));
