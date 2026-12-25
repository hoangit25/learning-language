import { resolveCourseAccess } from './access-policy';

describe('resolveCourseAccess (DEC-029)', () => {
  it('grants full access to free courses', () => {
    expect(resolveCourseAccess(true)).toBe('full');
  });

  it('keeps paid courses behind the paywall until Phase 6 entitlements', () => {
    expect(resolveCourseAccess(false)).toBe('payment_required');
  });
});
