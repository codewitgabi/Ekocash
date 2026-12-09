/**
 * Launch gate. Payments stay on Flutterwave test keys until written
 * permission is given; while this is false every page shows the sandbox
 * banner.
 */
export const PAYMENTS_LIVE = process.env.PAYMENTS_LIVE === "true"
