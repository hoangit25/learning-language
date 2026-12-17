
# VNPay Payment Specification

## 1. Purpose

Define secure payment processing for Polyglot Academy subscriptions.

## 2. Responsibilities

NestJS owns:
- Order creation.
- Payment request creation.
- Signature generation.
- IPN verification.
- Payment state transitions.
- Subscription activation.

Frontend only initiates the payment experience and displays the result.

## 3. Payment Flow

1. Student selects an eligible plan.
2. Backend checks current user and plan.
3. Backend creates a pending order.
4. Backend generates a VNPay payment URL.
5. Student is redirected to VNPay.
6. VNPay processes payment.
7. VNPay sends an IPN notification.
8. Backend verifies the notification.
9. Backend validates order, amount, currency and transaction.
10. Backend processes the payment idempotently.
11. Backend activates the subscription when the payment is verified successful.
12. Frontend displays the result using backend state.

## 4. Verification Requirements

Verify:
- Signature.
- Merchant configuration.
- Order reference.
- Amount.
- Currency.
- Transaction reference.
- Transaction result.
- Order state.
- Callback authenticity.

Use the current official VNPay integration documentation when implementing.

Do not invent parameter names or signature algorithms from memory.

## 5. Idempotency

Repeated notifications for the same transaction must not:
- Create duplicate payments.
- Activate the same subscription multiple times.
- Extend subscription periods repeatedly.
- Duplicate financial side effects.

Use a unique external transaction reference or another approved idempotency key.

## 6. State Management

Define explicit order and payment states before implementation.

Do not treat a frontend query parameter as a payment state transition.

## 7. Monetary Values

- Store amount as integer VND.
- Validate amount against the original order.
- Do not use floating-point arithmetic for money.

## 8. Security

- Merchant secret stays server-side.
- Do not log signature secrets.
- Validate all callback data.
- Reject invalid signatures.
- Do not activate from browser return alone.
- Audit payment state transitions.

## 9. Failure Scenarios

Test:
- Invalid signature.
- Wrong amount.
- Unknown order.
- Duplicate IPN.
- Failed payment.
- Expired payment.
- Already processed payment.
- Database failure during processing.
- Browser return without a verified IPN.

## 10. Open Decisions

- Merchant configuration.
- Sandbox and production URLs.
- Subscription duration.
- Renewal behavior.
- Refund policy.
- Cancellation policy.

The consolidated register is docs/17-OPEN-DECISIONS.md (OD-PAY-*).
