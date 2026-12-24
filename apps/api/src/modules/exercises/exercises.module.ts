import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthorizationModule } from '../authorization/authorization.module';

import { ExercisesController } from './exercises.controller';
import { ExercisesRepository } from './exercises.repository';
import { ExercisesService } from './exercises.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [ExercisesController],
  providers: [ExercisesRepository, ExercisesService],
})
export class ExercisesModule {}
