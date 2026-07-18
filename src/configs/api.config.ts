import { registerAs } from '@nestjs/config';

export interface ApiConfig {
  baseUrl: string;
  authBaseUrl: string;
  authClientId: string;
  authClientSecret: string;
}

export const apiConfig = registerAs('api', (): ApiConfig => ({
  baseUrl: process.env.API_BASE_URL ?? 'https://api.demo-platform.example',
  authBaseUrl:
    process.env.AUTH_BASE_URL ?? 'https://auth.demo-platform.example',
  authClientId: process.env.AUTH_CLIENT_ID ?? 'demo',
  authClientSecret: process.env.AUTH_CLIENT_SECRET ?? '',
}));
