import { createClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Only accept POST
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  // ── Parse request body ──────────────────────────────────────────
  let variantId: string;
  let redirectUrl: string | undefined;
  try {
    const body = await req.json();
    variantId = body.variantId;
    redirectUrl = body.redirectUrl;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  if (!variantId || typeof variantId !== "string") {
    return new Response(JSON.stringify({ error: "variantId is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  // ── Authenticate User ───────────────────────────────────────────
  let anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (!anonKey) {
    try {
      const keys = JSON.parse(
        Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}",
      );
      anonKey = keys.default || "";
    } catch (_) {
      // Ignore
    }
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, anonKey, {
    global: {
      headers: { Authorization: req.headers.get("Authorization")! },
    },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  // ── Prepare Lemon Squeezy Call ──────────────────────────────────
  const apiKey = Deno.env.get("LEMON_SQUEEZY_API_KEY");
  const storeId = Deno.env.get("LEMON_SQUEEZY_STORE_ID");

  if (!apiKey || !storeId) {
    console.error(
      "Missing Lemon Squeezy environment keys in Supabase Edge Runtime",
    );
    return new Response(
      JSON.stringify({ error: "Billing service configuration error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  }

  const email = user.email || "";
  const name = user.user_metadata?.display_name || email.split("@")[0];

  try {
    const response = await fetch("https://api.lemonsqueezy.com/v1/checkouts", {
      method: "POST",
      headers: {
        Accept: "application/vnd.api+json",
        "Content-Type": "application/vnd.api+json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        data: {
          type: "checkouts",
          attributes: {
            checkout_data: {
              email: email,
              name: name,
              custom: {
                user_id: user.id,
              },
            },
            checkout_options: {
              embed: false,
            },
            product_options: redirectUrl
              ? {
                  redirect_url: redirectUrl,
                }
              : undefined,
          },
          relationships: {
            store: {
              data: {
                type: "stores",
                id: storeId,
              },
            },
            variant: {
              data: {
                type: "variants",
                id: variantId,
              },
            },
          },
        },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error("Lemon Squeezy API Error:", errBody);
      throw new Error(
        `Failed to create checkout session: ${response.statusText}`,
      );
    }

    const resJson = await response.json();
    const checkoutUrl = resJson?.data?.attributes?.url;

    if (!checkoutUrl) {
      throw new Error("No checkout URL returned from Lemon Squeezy API");
    }

    return new Response(JSON.stringify({ url: checkoutUrl }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal billing error";
    console.error("Checkout creation error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
});
