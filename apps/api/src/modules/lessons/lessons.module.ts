import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthorizationModule } from '../authorization/authorization.module';
import { EnrollmentsModule } from '../enrollments/enrollments.module';
import { GrammarModule } from '../grammar/grammar.module';
import { VocabularyModule } from '../vocabulary/vocabulary.module';

import { LessonsPlayerController } from './lessons-player.controller';
import { LessonsController } from './lessons.controller';
import { LessonsRepository } from './lessons.repository';
import { LessonsService } from './lessons.service';

@Module({
  imports: [PrismaModule, AuthorizationModule, EnrollmentsModule, VocabularyModule, GrammarModule],
  controllers: [LessonsPlayerController, LessonsController],
  providers: [LessonsRepository, LessonsService],
})
export class LessonsModule {}
