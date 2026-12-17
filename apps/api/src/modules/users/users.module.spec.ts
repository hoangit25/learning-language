import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../prisma/prisma.service';

import { UsersModule } from './users.module';
import { UsersRepository } from './users.repository';

describe('UsersModule', () => {
  it('resolves the repository through dependency injection', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        UsersModule,
        // AuthModule registers JwtModule globally; this isolated module test mirrors it.
        JwtModule.register({ secret: 'module-spec-secret-value-123456', global: true }),
      ],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    expect(moduleRef.get(UsersRepository)).toBeInstanceOf(UsersRepository);

    await moduleRef.close();
  });
});
