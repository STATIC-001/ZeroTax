/**
 * Payment gate placeholder for Razorpay integration.
 * When implementing:
 * - Load Razorpay script; use env var for key (e.g. VITE_RAZORPAY_KEY_ID).
 * - Create order server-side or via Supabase Edge Function; never expose secret key.
 * - On success, update user subscription in Supabase (e.g. profiles.is_pro) and refresh UI.
 */

export const FREE_PLAN_MAX_ASSETS = 5;

export type Plan = 'free' | 'pro';

export function canAddAsset(assetCount: number, plan: Plan): boolean {
  if (plan === 'pro') return true;
  return assetCount < FREE_PLAN_MAX_ASSETS;
}

// export async function createRazorpayOrder(amountInr: number, userId: string): Promise<{ orderId: string }> { ... }
// export async function verifyPayment(signature: string, orderId: string, paymentId: string): Promise<boolean> { ... }
