
# Security Requirements

## 1. General

Security is a system-wide requirement.

Every feature must consider authentication, authorization, validation, privacy and logging.

## 2. Secrets

- Never commit secrets.
- Never expose backend secrets to frontend builds.
- Use environment variables or a suitable secret manager.
- Maintain safe example environment files.
- Rotate compromised secrets.

## 3. Authentication

- Hash passwords with Argon2id using the approved parameters (DEC-009). bcrypt is not permitted for new password storage.
- Enforce the approved password strength policy (DEC-020): 12-128 Unicode code points, no
  character-composition rules, and a common-password deny list.
- Use secure session and refresh token handling.
- Apply rate limits to sensitive authentication endpoints.
- Revoke sessions when required.
- Avoid account enumeration where appropriate.

## 4. Authorization

- Enforce permissions in the backend.
- Check ownership of requested resources.
- Apply least privilege.
- Deny by default.
- Do not trust frontend role values.

## 5. Input and Output

- Validate DTOs.
- Sanitize or safely render untrusted content.
- Prevent injection vulnerabilities.
- Limit upload type and size.
- Validate external callback payloads.

## 6. Web Security

Evaluate:
- CORS.
- CSRF.
- XSS.
- SQL injection.
- SSRF.
- Clickjacking.
- Secure cookie settings.
- Session expiration.
- Rate limiting.

Choose mitigations based on the actual authentication and deployment configuration.

## 7. File Upload

- Validate MIME type and file size.
- Do not trust file extensions alone.
- Use randomized storage names.
- Restrict upload permissions.
- Avoid serving executable user uploads.
- Store metadata and ownership.

## 8. AI Privacy

- Do not send tokens or secrets to AI providers.
- Minimize personal data.
- Validate provider output.
- Define retention and provider data policies.

## 9. Payment Security

Follow docs/09-PAYMENT-VNPAY.md.

## 10. Audit

Audit sensitive operations:
- Role changes.
- User suspension.
- Content approval and publication.
- Payment adjustments.
- Subscription changes.
- Security configuration changes.

## 11. Incident Handling

Document:
- Detection.
- Containment.
- Secret rotation.
- Recovery.
- Audit review.
- Post-incident actions.
