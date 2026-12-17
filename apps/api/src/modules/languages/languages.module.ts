import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';

import { LanguagesController } from './languages.controller';
import { LanguagesRepository } from './languages.repository';
import { LanguagesService } from './languages.service';

@Module({
  imports: [PrismaModule],
  controllers: [LanguagesController],
  providers: [LanguagesRepository, LanguagesService],
})
export class LanguagesModule {}
