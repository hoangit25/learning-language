import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthorizationModule } from '../authorization/authorization.module';

import { GrammarController } from './grammar.controller';
import { GrammarRepository } from './grammar.repository';
import { GrammarService } from './grammar.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [GrammarController],
  providers: [GrammarRepository, GrammarService],
  exports: [GrammarRepository],
})
export class GrammarModule {}
