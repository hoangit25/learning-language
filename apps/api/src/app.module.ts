import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { validateApiEnv } from './config/env.validation';
import { AuthModule } from './modules/auth/auth.module';
import { AuthorizationModule } from './modules/authorization/authorization.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { CourseModulesModule } from './modules/course-modules/course-modules.module';
import { CourseReviewsModule } from './modules/course-reviews/course-reviews.module';
import { CoursesModule } from './modules/courses/courses.module';
import { EnrollmentsModule } from './modules/enrollments/enrollments.module';
import { ExercisesModule } from './modules/exercises/exercises.module';
import { FrameworksModule } from './modules/frameworks/frameworks.module';
import { GrammarModule } from './modules/grammar/grammar.module';
import { HealthModule } from './modules/health/health.module';
import { LanguagesModule } from './modules/languages/languages.module';
import { LessonsModule } from './modules/lessons/lessons.module';
import { PublicationsModule } from './modules/publications/publications.module';
import { UsersModule } from './modules/users/users.module';
import { VocabularyModule } from './modules/vocabulary/vocabulary.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: (config) => validateApiEnv(config),
    }),
    PrismaModule,
    HealthModule,
    AuthorizationModule,
    UsersModule,
    AuthModule,
    LanguagesModule,
    FrameworksModule,
    CategoriesModule,
    CoursesModule,
    CourseModulesModule,
    EnrollmentsModule,
    CourseReviewsModule,
    PublicationsModule,
    LessonsModule,
    VocabularyModule,
    GrammarModule,
    ExercisesModule,
  ],
})
export class AppModule {}
