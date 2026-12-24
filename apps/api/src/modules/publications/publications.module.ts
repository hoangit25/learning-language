import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthorizationModule } from '../authorization/authorization.module';

import { PublicationsController } from './publications.controller';
import { PublicationsRepository } from './publications.repository';
import { PublicationsService } from './publications.service';

@Module({
  imports: [PrismaModule, AuthorizationModule],
  controllers: [PublicationsController],
  providers: [PublicationsRepository, PublicationsService],
})
export class PublicationsModule {}
