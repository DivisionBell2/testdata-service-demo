export interface ProviderEntity {
  id: string;
  kind: string;
  payload: Record<string, unknown>;
}

export interface ProviderPort {
  fetchExisting(kind: string): Promise<ProviderEntity[]>;
  createEntity(
    kind: string,
    payload: Record<string, unknown>,
  ): Promise<ProviderEntity>;
  getById(id: string): Promise<ProviderEntity | null>;
}
