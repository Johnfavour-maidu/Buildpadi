import "server-only";

/**
 * Payment provider boundary.
 *
 * Phase 1 runs in TEST MODE: no real money moves, and each "payment" is recorded
 * with a TEST- reference. To go live, connect a licensed provider (e.g. Paystack)
 * here: initialise a transaction, redirect the buyer, and verify the webhook before
 * recording the hold. Releases become transfers to the seller's bank account.
 */
export const PAYMENTS_LIVE = Boolean(process.env.PAYSTACK_SECRET_KEY) && process.env.PAYMENTS_MODE === "live";

export function testReference(prefix: string) {
  return `TEST-${prefix}-${Date.now().toString(36).toUpperCase()}`;
}
