import { createClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";

// ── Constants ───────────────────────────────────────────────────────

const GEMINI_MODEL = "gemini-3.1-flash-lite";
const GEMINI_API_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";

// ── Supabase setup ──────────────────────────────────────────────────

const SUPABASE_PUBLISHABLE_KEYS = JSON.parse(
  Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!,
);

// ── Helpers ─────────────────────────────────────────────────────────

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

async function generateCategory(
  title: string,
  platform: string,
  categories: { id: string; label: string }[],
): Promise<string | null> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  if (categories.length === 0) {
    return null;
  }

  const url = `${GEMINI_API_BASE}/${GEMINI_MODEL}:generateContent`;

  const categoryOptions = categories
    .map((c) => `- ${c.label} (ID: ${c.id})`)
    .join("\n");

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Available Categories:\n${categoryOptions}\n\nVideo to classify:\nTitle: "${title}"\nPlatform: ${platform || "unknown"}`,
            },
          ],
        },
      ],
      systemInstruction: {
        parts: [
          {
            text: "You are a precise classifier for a personal video library. Given a video's title, platform, and a list of categories with their IDs, select the single best category and output ONLY its corresponding ID as plain text. Do not include quotes, markdown formatting, introductory or explanatory text. If none of the categories fit well, choose 'Other' or the closest possible match.",
          },
        ],
      },
      generationConfig: {
        responseMimeType: "text/plain",
        temperature: 0.1,
      },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();

    console.error("Gemini API error:", response.status, errorBody);
    throw new Error(`Gemini API returned ${response.status}`);
  }

  const data = await response.json();

  // Gemini returns { candidates: [{ content: { parts: [{ text }] } }] }
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    console.error("Unexpected Gemini response shape:", JSON.stringify(data));
    throw new Error("No content in Gemini response");
  }

  const chosenId = String(text).trim();

  // Validate the returned ID exists in our categories list
  const validCategory = categories.find((c) => c.id === chosenId);
  if (validCategory) {
    return validCategory.id;
  }

  // Fallback to 'Other' if Gemini returned invalid ID, or first category if 'Other' not found
  const otherCat = categories.find((c) => c.label.toLowerCase() === "other");
  return otherCat ? otherCat.id : categories[0].id;
}

// ── Handler ─────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Only accept POST
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    // ── Parse & validate input ────────────────────────────────────
    let body: Record<string, unknown>;

    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }

    const video_id = body.video_id as string | undefined;
    const title = body.title as string | undefined;
    const platform = body.platform as string | undefined;

    if (!video_id || typeof video_id !== "string") {
      return jsonResponse({ error: "Missing or invalid video_id" }, 400);
    }
    if (!title || typeof title !== "string") {
      return jsonResponse({ error: "Missing or invalid title" }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const publishableKey = SUPABASE_PUBLISHABLE_KEYS?.default;

    if (!supabaseUrl || !publishableKey) {
      console.error("Missing Supabase environment variables");
      throw new Error("Server misconfiguration");
    }

    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authHeader! } },
    });

    // 1. Fetch user to get user_id for categories
    const { data: userData, error: userError } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") || "",
    );

    if (userError || !userData?.user) {
      throw new Error("Unauthorized");
    }

    // 2. Fetch user categories
    const { data: categories, error: catError } = await supabase
      .from("categories")
      .select("id, label")
      .eq("user_id", userData.user.id);

    if (catError) {
      throw new Error("Failed to fetch categories");
    }

    // 3. Generate category ID via Gemini
    const categoryId = await generateCategory(
      title,
      platform || "unknown",
      categories || [],
    );

    if (categoryId) {
      // 4. Update the video with the new category_id
      const { error: updateError } = await supabase
        .from("videos")
        .update({ category_id: categoryId })
        .eq("id", video_id);

      if (updateError) {
        console.error("Supabase update error:", JSON.stringify(updateError));
        throw new Error(updateError.message);
      }
    }

    return jsonResponse({ categoryId });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Internal server error";

    console.error("auto-categorize error:", message);
    return jsonResponse({ error: message }, 500);
  }
});
