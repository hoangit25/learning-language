import { SetMetadata } from '@nestjs/common';

export const SKIP_ENVELOPE_KEY = 'skipResponseEnvelope';

/**
 * Marks a handler/controller whose response must not be wrapped in the API envelope.
 * Reserved for operational endpoints outside `/api/v1` (for example `/health`).
 */
export const SkipEnvelope = (): MethodDecorator & ClassDecorator =>
  SetMetadata(SKIP_ENVELOPE_KEY, true);
