# Known defects

Found while writing the suite. Each one has a test that reproduces it.

## BUG-01 · High · Refund larger than the amount paid is accepted

**Where:** `POST /api/orders/{id}/refunds`
**Test:** `tests/api/refunds.spec.ts` › "BUG-01: refund above the remaining balance must be rejected" (marked `test.fail`, so CI stays green while the bug is open and turns red once it is fixed)

**Steps**
1. Sign in as `demo@shop.test` and place an order for 2 × Ceramic mug, country UA (total 30.00 EUR).
2. Send `POST /api/orders/{id}/refunds` with `{ "amount": 3001 }`.

**Expected:** `422`, the refund is rejected: it exceeds the 30.00 EUR that can still be refunded.
**Actual:** `201`, `refunded` becomes 30.01 EUR and the order is marked `refunded`. The shop pays back more than it charged.

**Impact:** direct money loss; ledger totals no longer reconcile with the payment provider.
**Fix hint:** reject when `refunded + amount > total`, inside the same lock or transaction as the update.
