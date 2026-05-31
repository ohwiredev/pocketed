import { createClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";

// ── Helpers ─────────────────────────────────────────────────────────

function getAspectRatio(width: number, height: number): string {
  return height > width ? "vertical" : "horizontal";
}

function normalizeUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") {
      const vid = u.pathname.slice(1).split("?")[0];
      if (vid) return `https://www.youtube.com/watch?v=${vid}`;
    }
    if (
      u.hostname.includes("tiktok.com") ||
      u.hostname.includes("instagram.com") ||
      u.hostname.includes("youtube.com")
    ) {
      const clean = new URL(u.origin + u.pathname);
      if (u.hostname.includes("youtube.com")) {
        const v = u.searchParams.get("v");
        if (v) clean.searchParams.set("v", v);
      }
      return clean.toString();
    }
    return u.toString();
  } catch {
    return url;
  }
}

type Platform = "tiktok" | "instagram" | "youtube";

function detectPlatform(url: string): Platform | null {
  if (url.includes("tiktok")) return "tiktok";
  if (url.includes("instagram")) return "instagram";
  if (url.includes("youtube") || url.includes("youtu.be")) return "youtube";

  return null;
}

function isValidUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function getPlaceholderThumbnail(platform: string): string {
  let gradStart = "%230f6e56"; // Default Pocketed green
  let gradEnd = "%230a2e26";
  const textColor = "%23ffffff";
  let brandName = "Pocketed";

  if (platform === "tiktok") {
    gradStart = "%23121212";
    gradEnd = "%23000000";
    brandName = "TikTok";
  } else if (platform === "instagram") {
    gradStart = "%23833ab4";
    gradEnd = "%23fd1d1d";
    brandName = "Instagram";
  } else if (platform === "youtube") {
    gradStart = "%23ff0000";
    gradEnd = "%23282828";
    brandName = "YouTube";
  }

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='360' height='640' viewBox='0 0 360 640'>
    <defs>
      <linearGradient id='g' x1='0%' y1='0%' x2='100%' y2='100%'>
        <stop offset='0%' stop-color='${gradStart}'/>
        <stop offset='100%' stop-color='${gradEnd}'/>
      </linearGradient>
    </defs>
    <rect width='100%' height='100%' fill='url(#g)'/>
    <circle cx='180' cy='320' r='100' fill='white' opacity='0.03'/>
    <circle cx='180' cy='320' r='60' fill='white' opacity='0.03'/>
    <text x='50%' y='280' font-family='system-ui, sans-serif' font-weight='bold' font-size='18' fill='${textColor}' opacity='0.4' text-anchor='middle' letter-spacing='4'>POCKETED</text>
    <text x='50%' y='330' font-family='system-ui, sans-serif' font-weight='bold' font-size='28' fill='${textColor}' text-anchor='middle'>${brandName}</text>
    <text x='50%' y='370' font-family='system-ui, sans-serif' font-size='14' fill='${textColor}' opacity='0.7' text-anchor='middle'>Video Library</text>
  </svg>`;

  const encodedSvg = encodeURIComponent(svg)
    .replace(/'/g, "%27")
    .replace(/"/g, "%22");

  return `data:image/svg+xml;utf8,${encodedSvg}`;
}

async function getInstagramMetadata(url: string) {
  const response = await fetch(
    `https://api.microlink.io/?url=${encodeURIComponent(url)}`,
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch instagram metadata: ${response.statusText}`,
    );
  }

  const { data } = await response.json();

  const description = data.description || "";
  const afterColon = description.split(": ").slice(1).join(": ");
  const content = afterColon
    .replace(
      /^[\u201c\u201d\u2018\u2019"']+|[\u201c\u201d\u2018\u2019"'.]+$/g,
      "",
    )
    .trim();
  const firstSentence = content.split(/[.!?\n]/)[0].trim();

  return {
    title: firstSentence,
    thumbnail_url: data.image?.url,
    aspect_ratio: getAspectRatio(
      data.image?.width || 0,
      data.image?.height || 0,
    ),
    video_url: url,
    author: data.author,
  };
}

async function getOEmbedMetadata(
  platform: Exclude<Platform, "instagram">,
  url: string,
) {
  const oembedUrls = {
    tiktok: `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
    youtube: `https://www.youtube.com/oembed?url=${encodeURIComponent(
      url,
    )}&format=json`,
  };

  const response = await fetch(oembedUrls[platform]);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${platform} metadata: ${response.statusText}`,
    );
  }

  return await response.json();
}
async function uploadThumbnailToStorage(
  // biome-ignore lint/suspicious/noExplicitAny: Supabase client
  supabaseClient: any,
  userId: string,
  remoteThumbnailUrl: string,
): Promise<string> {
  if (!remoteThumbnailUrl?.startsWith("http")) {
    return remoteThumbnailUrl;
  }

  try {
    const response = await fetch(remoteThumbnailUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });

    if (!response.ok) {
      console.warn(`Failed to fetch remote thumbnail: ${response.statusText}`);
      return remoteThumbnailUrl;
    }

    const contentType = response.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await response.arrayBuffer();

    let ext = "jpg";
    if (contentType.includes("png")) ext = "png";
    else if (contentType.includes("webp")) ext = "webp";
    else if (contentType.includes("gif")) ext = "gif";

    const filename = `${userId}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabaseClient.storage
      .from("thumbnails")
      .upload(filename, arrayBuffer, {
        contentType,
        upsert: true,
      });

    if (uploadError) {
      console.error("Storage upload failed:", uploadError);
      return remoteThumbnailUrl;
    }

    const {
      data: { publicUrl },
    } = supabaseClient.storage.from("thumbnails").getPublicUrl(filename);

    // Replace internal docker network URL with public-facing URL in local development
    return publicUrl.replace("http://kong:8000", "http://127.0.0.1:54321");
  } catch (err) {
    console.error("Error downloading/uploading thumbnail to Storage:", err);
    return remoteThumbnailUrl;
  }
}

// ── Handler ─────────────────────────────────────────────────────────

const SUPABASE_PUBLISHABLE_KEYS = JSON.parse(
  Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!,
);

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

  // ── Parse & validate request body ──────────────────────────────

  let url: string;
  let notes: string | undefined;

  try {
    const body = await req.json();
    url = body.url;
    notes = body.notes;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  if (!url || typeof url !== "string" || !isValidUrl(url)) {
    return new Response(JSON.stringify({ error: "A valid URL is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  // ── Detect platform ────────────────────────────────────────────

  const platform = detectPlatform(url);

  if (!platform) {
    return new Response(JSON.stringify({ error: "Unsupported platform" }), {
      status: 400,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  // ── Fetch metadata ─────────────────────────────────────────────

  let meta;

  try {
    if (platform === "instagram") {
      meta = await getInstagramMetadata(url);
    } else {
      meta = await getOEmbedMetadata(platform, url);
    }
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch metadata";

    console.warn("Metadata fetch error, falling back to placeholder:", message);

    const defaultTitles: Record<string, string> = {
      tiktok: "TikTok Video",
      instagram: "Instagram Post",
      youtube: "YouTube Video",
    };

    meta = {
      title: defaultTitles[platform] || "Untitled Video",
      thumbnail_url: getPlaceholderThumbnail(platform),
      aspect_ratio: platform === "youtube" ? "horizontal" : "vertical",
      video_url: url,
      author: null,
    };
  }

  // ── Save to database ──────────────────────────────────────────

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    SUPABASE_PUBLISHABLE_KEYS.default,
    {
      global: {
        headers: { Authorization: req.headers.get("Authorization")! },
      },
    },
  );

  // ── Normalize URL for consistent duplicate detection ──────────

  const normalizedUrl = normalizeUrl(url);

  // ── Check for existing duplicate ──────────────────────────────

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: existing } = await supabase
      .from("videos")
      .select("*")
      .eq("user_id", user.id)
      .eq("video_url", normalizedUrl)
      .maybeSingle();

    if (existing) {
      console.log(
        "Duplicate video detected for user:",
        user.id,
        "url:",
        normalizedUrl,
      );
      return new Response(
        JSON.stringify({ status: "duplicate", video: existing }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      );
    }
  }

  // ── Upload thumbnail to Supabase Storage (Only for Instagram & TikTok) ──
  if (
    user &&
    meta.thumbnail_url &&
    (platform === "instagram" || platform === "tiktok")
  ) {
    meta.thumbnail_url = await uploadThumbnailToStorage(
      supabase,
      user.id,
      meta.thumbnail_url,
    );
  }

  const { data: video, error } = await supabase
    .from("videos")
    .insert({
      title: meta.title || "Untitled",
      thumbnail_url: meta.thumbnail_url,
      aspect_ratio:
        meta.aspect_ratio ||
        getAspectRatio(
          meta.thumbnail_width || meta.width || 0,
          meta.thumbnail_height || meta.height || 0,
        ),
      video_url: normalizedUrl,
      platform,
      notes: notes || null,
      author: meta.author || meta.author_name || null,
    })
    .select()
    .single();

  if (error) {
    console.error("Supabase error:", JSON.stringify(error));
    return new Response(
      JSON.stringify({
        error: error.message,
        details: error.details,
        hint: error.hint,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  }

  // Invoke auto-tag function synchronously so tags are ready when returning
  // In a production app, a Database Webhook on INSERT to 'videos' is preferred.
  try {
    const { data: tagData, error: tagError } = await supabase.functions.invoke(
      "auto-tag",
      {
        body: {
          video_id: video.id,
          title: video.title,
          platform: video.platform,
        },
      },
    );

    if (tagError) {
      console.error("Auto-tag invocation failed:", tagError);
    } else if (tagData?.categoryId) {
      video.category_id = tagData.categoryId;
    }
  } catch (err) {
    console.error("Failed to trigger auto-tag:", err);
  }

  return new Response(JSON.stringify(video), {
    status: 200,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
});
