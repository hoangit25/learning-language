import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';

/**
 * Argon2id password hashing (DEC-009). Parameters come from the validated environment
 * (`ARGON2_*`), so every runtime uses the same cost settings. Plaintext passwords are
 * never logged and never stored.
 */
@Injectable()
export class PasswordHasher {
  constructor(private readonly config: ConfigService) {}

  hash(plain: string): Promise<string> {
    return argon2.hash(plain, this.options());
  }

  /** Returns false instead of throwing when a stored hash is malformed or truncated. */
  async verify(hash: string, plain: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plain);
    } catch {
      return false;
    }
  }

  private options(): argon2.Options {
    return {
      type: argon2.argon2id,
      memoryCost: this.config.get<number>('ARGON2_MEMORY_COST') ?? 19456,
      timeCost: this.config.get<number>('ARGON2_TIME_COST') ?? 2,
      parallelism: this.config.get<number>('ARGON2_PARALLELISM') ?? 1,
      hashLength: this.config.get<number>('ARGON2_HASH_LENGTH') ?? 32,
    };
  }
}
