import 'reflect-metadata';

import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';
import { configureApp } from './setup-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  configureApp(app);

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT') ?? 4000;
  const swaggerEnabled = config.get<boolean>('SWAGGER_ENABLED') ?? true;

  if (swaggerEnabled) {
    const documentConfig = new DocumentBuilder()
      .setTitle('Polyglot Academy API')
      .setDescription(
        'REST API for Polyglot Academy. Base path /api/v1. Envelope: { success, data, error, meta } (DEC-012).'
      )
      .setVersion(config.get<string>('APP_VERSION') ?? '0.0.0')
      .build();

    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, documentConfig));
  }

  await app.listen(port);

  Logger.log(`API listening on http://localhost:${port}`, 'Bootstrap');
}

void bootstrap().catch((error: unknown) => {
  const detail = error instanceof Error ? (error.stack ?? error.message) : String(error);

  Logger.error(`API failed to start: ${detail}`, undefined, 'Bootstrap');
  process.exitCode = 1;
});
