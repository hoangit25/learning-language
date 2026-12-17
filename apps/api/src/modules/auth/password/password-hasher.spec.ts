import { ConfigService } from '@nestjs/config';

import { PasswordHasher } from './password-hasher';

const parameters: Record<string, number> = {
  ARGON2_MEMORY_COST: 8192,
  ARGON2_TIME_COST: 2,
  ARGON2_PARALLELISM: 1,
  ARGON2_HASH_LENGTH: 32,
};

function createHasher(): PasswordHasher {
  const config = {
    get: (key: string): number | undefined => parameters[key],
  };

  return new PasswordHasher(config as unknown as ConfigService);
}

describe('PasswordHasher', () => {
  const plain = 'correct horse battery staple';

  it('produces an Argon2id hash that verifies only the right plaintext', async () => {
    const hasher = createHasher();
    const hash = await hasher.hash(plain);

    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(hash).not.toContain(plain);
    await expect(hasher.verify(hash, plain)).resolves.toBe(true);
    await expect(hasher.verify(hash, 'wrong password')).resolves.toBe(false);
  });

  it('salts every hash so the same password never yields the same digest', async () => {
    const hasher = createHasher();

    const first = await hasher.hash(plain);
    const second = await hasher.hash(plain);

    expect(first).not.toBe(second);
  });

  it('returns false for a malformed stored hash instead of throwing', async () => {
    await expect(createHasher().verify('not-a-hash', plain)).resolves.toBe(false);
  });
});
