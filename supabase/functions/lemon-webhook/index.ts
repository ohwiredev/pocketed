import { createClient } from "@supabase/supabase-js";

async function verifySignature(
  secret: string,
  bodyText: string,
  signature: string,
): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(secret);
    const messageData = encoder.encode(bodyText);

    const key = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );

    // Convert hex signature to Uint8Array safely
    const cleanSignature = signature.trim().toLowerCase();
    if (cleanSignature.length !== 64) {
      console.warn(
        `Invalid signature format length: ${cleanSignature.length} (expected 64)`,
      );
      return false;
    }

    const sigBytes = new Uint8Array(cleanSignature.length / 2);
    for (let i = 0; i < cleanSignature.length; i += 2) {
      sigBytes[i / 2] = parseInt(cleanSignature.substring(i, i + 2), 16);
    }

    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      messageData,
    );

    if (!isValid) {
      console.warn(
        "Signature verification failed. Potential mismatch between LEMON_SQUEEZY_WEBHOOK_SECRET and the webhook secret configured in Lemon Squeezy dashboard.",
      );
      console.log(
        `Diagnostics: secret_len=${secret.length}, body_len=${bodyText.length}, signature_len=${signature.length}`,
      );
    }

    return isValid;
  } catch (err) {
    console.error("Signature verification error:", err);
    return false;
  }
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
  let payload: any;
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
