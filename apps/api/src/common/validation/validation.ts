import { ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

import { AppException, ERROR_CODES, type FieldError } from '../http/error-codes';

/** Flattens nested class-validator errors into `error.details` entries. */
export function flattenValidationErrors(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = Object.values(error.constraints ?? {}).map((message) => ({ field, message }));
    const children = error.children?.length ? flattenValidationErrors(error.children, field) : [];

    return [...own, ...children];
  });
}

/**
 * Global validation pipe.
 * Unknown properties are rejected instead of silently stripped (docs/11 section 5),
 * and every failure is reported as VALIDATION_ERROR (DEC-013).
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
    exceptionFactory: (errors: ValidationError[]) =>
      new AppException(
        ERROR_CODES.VALIDATION_ERROR,
        'Request validation failed',
        flattenValidationErrors(errors)
      ),
  });
}
