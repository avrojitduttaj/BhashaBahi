/**
 * Server-side SecretProvider abstraction.
 * Resolves shop-specific database credentials from secret references.
 * Never exposes credentials to client bundles, API responses, or logs.
 */

export interface SecretProvider {
  resolveDatabaseUrl(secretRef: string): Promise<string>;
}

const ENV_PREFIX = "env:";

export class EnvSecretProvider implements SecretProvider {
  async resolveDatabaseUrl(secretRef: string): Promise<string> {
    if (!secretRef || !secretRef.startsWith(ENV_PREFIX)) {
      throw new Error("Invalid secret reference format");
    }
    const envVarName = secretRef.slice(ENV_PREFIX.length).trim();
    if (!/^[A-Z0-9_]+$/.test(envVarName)) {
      throw new Error("Invalid environment secret reference");
    }
    const value = process.env[envVarName];
    if (!value || !value.startsWith("postgres")) {
      throw new Error(`Database secret not configured for reference ${secretRef}`);
    }
    return value;
  }
}

let defaultProvider: SecretProvider = new EnvSecretProvider();

export function getSecretProvider(): SecretProvider {
  return defaultProvider;
}

export function setSecretProviderForTesting(provider: SecretProvider): void {
  defaultProvider = provider;
}
