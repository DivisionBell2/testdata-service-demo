import { Module, Provider } from '@nestjs/common';
import { MockProvider } from './mock.provider';
import { PROVIDER } from './provider.constants';
import { ProviderPort } from './provider.port';

const providerFactory: Provider = {
  provide: PROVIDER,
  useFactory: (mock: MockProvider): ProviderPort => {
    const mode = process.env.PROVIDER_MODE ?? 'mock';
    switch (mode) {
      case 'mock':
      default:
        return mock;
    }
  },
  inject: [MockProvider],
};

@Module({
  providers: [MockProvider, providerFactory],
  exports: [PROVIDER],
})
export class ProviderModule {}
