import { verifyEvent } from "@/modules/payments/events";
import { paymentService } from "@/modules/payments/service";
import { paymentConfig } from "@/modules/payments/config";
import { logError } from "@/lib/errors";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const config = paymentConfig();
  if (!config) return new Response(null, { status: 503 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response(null, { status: 400 });
  let event;
  try {
    event = verifyEvent(await request.text(), signature, config.STRIPE_WEBHOOK_SECRET);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (event) {
    try {
      const { error } = await paymentService().rpc("apply_stripe_event", event);
      if (error) throw error;
    } catch (error) {
      logError("stripe.webhook", error);
      return new Response(null, { status: 500 });
    }
  }
  return new Response(null, { status: 200 });
}
