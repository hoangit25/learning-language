
# AI Service Design

## 1. Purpose

Provide AI-assisted learning through external AI providers.

## 2. Service Boundaries

NestJS owns:
- User identity.
- Authorization.
- Entitlements.
- AI quotas.
- Usage accounting.
- Billing relationship.
- Public learner API.

FastAPI owns:
- Provider adapters.
- Prompt execution.
- Provider request normalization.
- Provider response normalization.
- Timeout and retry behavior.

## 3. Request Flow

1. Learner submits request.
2. NestJS authenticates the user.
3. NestJS checks permissions.
4. NestJS checks plan entitlement.
5. NestJS checks quota.
6. NestJS validates the request.
7. NestJS calls FastAPI.
8. FastAPI calls the configured provider.
9. FastAPI normalizes the response.
10. NestJS validates and records usage.
11. NestJS returns the permitted response.

## 4. AI Use Cases

Potential capabilities:
- Grammar explanation.
- Vocabulary explanation.
- Guided practice.
- Writing feedback.
- Conversation practice.
- Additional exercise generation.

Each use case requires its own input/output contract.

## 5. Prompt Management

Prompts should:
- Have stable identifiers.
- Have versions.
- Be reviewed.
- Be testable.
- Avoid embedding secrets.
- Define expected output structure.
- Define fallback behavior.

Do not edit production prompts without recording the change.

## 6. Data Privacy

- Send only data required for the request.
- Avoid sending authentication tokens.
- Avoid sending unnecessary personal data.
- Define retention expectations with the provider.
- Do not assume provider data is private or not retained without checking its terms.

## 7. Quota and Cost

Quota values are not defined yet.

Before implementation, approve:
- Usage unit.
- Per-plan quota.
- Reset period.
- Over-quota behavior.
- Retry charging policy.
- Failed-request charging policy.
- Provider cost monitoring.

Quota enforcement must happen server-side.

The consolidated register is docs/17-OPEN-DECISIONS.md (OD-AI-*).

## 8. Reliability

Define:
- Timeout.
- Retryable error classes.
- Maximum retry count.
- Rate limits.
- Provider fallback policy.
- Circuit-breaking strategy if needed.

Do not retry requests indefinitely.

## 9. AI Output Safety

- Validate structured output.
- Treat provider output as untrusted.
- Do not execute generated code or commands.
- Do not allow AI output to change roles, entitlements or payments.
- AI-generated course content requires human review before publication.

## 10. Testing

Test:
- Successful provider response.
- Invalid provider response.
- Provider timeout.
- Provider rate limit.
- Provider outage.
- Quota exhausted.
- Unauthorized request.
- Invalid learner input.
- Usage accounting.

## 11. Implemented Adapter Contract

Status: implemented in P1-07 (provider mocked in tests). This is the internal contract between
NestJS and FastAPI; it is not a public learner API.

### GET /health

Returns `{ status, service, version, environment, provider: { name, configured, base_url, default_model } }`.
`status` is `ok` when a provider key is configured, otherwise `degraded`. No secret is returned.

### POST /ai/chat

Request:

```json
{
  "messages": [{ "role": "user", "content": "Giải thích thì hiện tại đơn" }],
  "request_type": "explain_grammar",
  "request_id": "01J8Z3K5V6",
  "model": "openai/gpt-4o-mini",
  "temperature": 0.7,
  "max_tokens": 1024
}
```

- `messages`: 1..50 items; `role` is `system`, `user` or `assistant`; `content` is 1..8000 characters.
- `request_id` is a correlation identifier, never a credential.
- `model`, `temperature` and `max_tokens` are optional and fall back to service configuration.

Response:

```json
{
  "content": "…",
  "model": "openai/gpt-4o-mini",
  "provider": "openrouter",
  "request_id": "01J8Z3K5V6",
  "usage": { "input_tokens": 0, "output_tokens": 0, "total_tokens": 0 },
  "latency_ms": 812
}
```

Errors use the approved codes (DEC-013): `VALIDATION_ERROR` 400, `SERVICE_UNAVAILABLE` 503 (no provider key),
`EXTERNAL_PROVIDER_ERROR` 502, `EXTERNAL_PROVIDER_TIMEOUT` 504, `INTERNAL_SERVER_ERROR` 500.
Provider payloads, stack traces and credentials are never returned.

The adapter performs no authentication and must not be publicly exposed; NestJS is the only caller
(ARCHITECTURE.md sections 9 and 11). The current Nginx exposure is tracked as finding F-01.
