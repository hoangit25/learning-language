import type { CourseAccess } from './enrollment.types';

/**
 * Resolves the access an enrollment grants (DEC-029, OD-PROD-02). Until Phase 6 introduces paid
 * entitlements, free courses grant full access while paid courses remain enrollable but gated.
 * Phase 6 replaces the paid branch with a server-side subscription/entitlement check.
 */
export function resolveCourseAccess(isFree: boolean): CourseAccess {
  return isFree ? 'full' : 'payment_required';
}
