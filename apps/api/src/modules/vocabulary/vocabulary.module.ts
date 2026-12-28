import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthorizationModule } from '../authorization/authorization.module';

import { VocabularyController } from './vocabulary.controller';
import { VocabularyRepository } from './vocabulary.repository';
import { VocabularyService } from './vocabulary.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [VocabularyController],
  providers: [VocabularyRepository, VocabularyService],
  exports: [VocabularyRepository],
})
export class VocabularyModule {}
