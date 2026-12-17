
# Error Handling and Logging

## 1. Error Principles

- Errors must be predictable.
- Do not expose stack traces to public clients.
- Do not silently swallow errors.
- Do not return success when an operation failed.
- Preserve useful diagnostic context.

## 2. Error Categories

Status: APPROVED (OD-API-02, DEC-013, 2026-12-14).
The original list in the previous revision is preserved below; four codes were added for
credential failure, expired sessions, provider timeouts and dependency outages.

| Code | HTTP status | Used when |
|---|---|---|
| `VALIDATION_ERROR` | 400 | DTO, query, path or pagination input is invalid |
| `AUTHENTICATION_REQUIRED` | 401 | Missing, malformed or invalid access token |
| `INVALID_CREDENTIALS` | 401 | Login failed; message must not reveal whether the account exists |
| `SESSION_EXPIRED` | 401 | Refresh token expired, revoked or reused |
| `PERMISSION_DENIED` | 403 | Authenticated but missing permission, ownership or entitlement |
| `RESOURCE_NOT_FOUND` | 404 | Requested resource does not exist or is not visible to the caller |
| `RESOURCE_CONFLICT` | 409 | Unique constraint or illegal state transition |
| `RATE_LIMITED` | 429 | Rate limit exceeded |
| `QUOTA_EXCEEDED` | 429 | AI or feature quota exhausted |
| `PAYMENT_VERIFICATION_FAILED` | 400 | Signature, amount, currency, order reference or transaction state mismatch |
| `EXTERNAL_PROVIDER_ERROR` | 502 | External provider returned an unusable response |
| `EXTERNAL_PROVIDER_TIMEOUT` | 504 | External provider exceeded the configured timeout |
| `SERVICE_UNAVAILABLE` | 503 | Required internal dependency is unavailable |
| `INTERNAL_SERVER_ERROR` | 500 | Unexpected server failure |

Rules:
- Codes are UPPER_SNAKE_CASE and are part of the public API contract.
- Clients branch on `error.code`, never on `error.message`.
- A new code requires updating this document before it is emitted.
- Raw provider, database or framework error messages must never be returned to clients
  (see docs/15 sections 4 and 5, and docs/04 section 2).

## 3. Logging

Use structured logs where practical.

Include:
- Timestamp.
- Severity.
- Environment.
- Service.
- Request ID.
- Error code.
- Relevant operation context.

## 4. Sensitive Data

Never log:
- Passwords.
- Access tokens.
- Refresh tokens.
- API keys.
- Merchant secrets.
- Full payment credentials.
- Unnecessary personal data.

## 5. External Provider Errors

Map provider-specific errors into stable internal error categories.

Do not expose raw provider responses to users.

## 6. Request Correlation

Use a request identifier to connect related logs across NestJS and FastAPI.

Do not use request IDs as authentication credentials.

## 7. Monitoring

Track:
- Error rate.
- Latency.
- Provider availability.
- Database errors.
- Payment verification failures.
- Quota exhaustion.
