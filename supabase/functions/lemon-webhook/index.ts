import { createClient } from "@supabase/supabase-js";

async function verifySignature(
  secret: string,
  bodyText: string,
  signature: string,
): Promise<boolean> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(bodyText);

  const key = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signatureBuffer = await crypto.subtle.sign("HMAC", key, messageData);

  const signatureArray = Array.from(new Uint8Array(signatureBuffer));
  const computedSignature = signatureArray
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return computedSignature === signature;
}

Deno.serve(async (req) => {
  // Only accept POST requests
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const webhookSecret = Deno.env.get("LEMON_SQUEEZY_WEBHOOK_SECRET");
  if (!webhookSecret) {
    console.error("Missing LEMON_SQUEEZY_WEBHOOK_SECRET");
    return new Response("Webhook secret not configured", { status: 500 });
  }

  const signature = req.headers.get("x-signature");
  if (!signature) {
    return new Response("Missing signature header", { status: 400 });
  }

  const bodyText = await req.text();

  // Verify signature
  const isValid = await verifySignature(webhookSecret, bodyText, signature);
  if (!isValid) {
    console.warn("Invalid webhook signature received");
    return new Response("Invalid signature", { status: 401 });
  }

  // Parse payload
  let payload;
  try {
    payload = JSON.parse(bodyText);
  } catch {
    return new Response("Invalid JSON payload", { status: 400 });
  }

  const eventName = req.headers.get("x-event-name") || payload.meta?.event_name;
  console.log(`Received Lemon Squeezy Webhook: ${eventName}`);

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, // Bypass RLS to update tables
  );

  // Sync subscription status
  if (
    eventName === "subscription_created" ||
    eventName === "subscription_updated" ||
    eventName === "subscription_cancelled" ||
    eventName === "subscription_expired"
  ) {
    const customData = payload.meta?.custom_data;
    const userId = customData?.user_id;
    const attributes = payload.data?.attributes;
    const subscriptionId = payload.data?.id?.toString();
    const customerId = attributes?.customer_id?.toString();
    const status = attributes?.status?.toString() || "inactive";

    try {
      if (userId) {
        console.log(
          `Upserting subscription status for user: ${userId} (${status})`,
        );
        const { error } = await supabaseAdmin
          .from("user_subscriptions")
          .upsert({
            id: userId,
            lemon_squeezy_customer_id: customerId,
            lemon_squeezy_subscription_id: subscriptionId,
            subscription_status: status,
            updated_at: new Date().toISOString(),
          });

        if (error) throw error;
      } else {
        console.log(
          `Updating subscription ${subscriptionId} status: ${status}`,
        );
        const { error } = await supabaseAdmin
          .from("user_subscriptions")
          .update({
            subscription_status: status,
            updated_at: new Date().toISOString(),
          })
          .eq("lemon_squeezy_subscription_id", subscriptionId);

        if (error) throw error;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Database update failed";
      console.error("Failed to sync Lemon Squeezy event to DB:", msg);
      return new Response(JSON.stringify({ error: msg }), { status: 500 });
    }
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
