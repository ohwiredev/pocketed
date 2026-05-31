import { useCallback, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Video } from "@/types/video";
import { useSubscription } from "./useSubscription";

export type SaveFlowState =
  | "idle"
  | "loading"
  | "success"
  | "error"
  | "duplicate"
  | "payment_required";

export type SaveFlowResult = {
  state: SaveFlowState;
  savedVideo: Video | null;
  categoryId: string | null;
  notes: string;
  title: string;
  errorMsg: string;
  save: (url: string) => Promise<void>;
  updateCategory: (categoryId: string) => void;
  setNotes: (notes: string) => void;
  updateNotes: () => void;
  setTitle: (title: string) => void;
  updateTitle: () => void;
  reset: () => void;
};

function normalizeVideo(raw: Record<string, unknown>): Video {
  return {
    id: raw.id as string,
    user_id: raw.user_id as string,
    title: (raw.title as string) || "Untitled",
    thumbnailUrl: raw.thumbnail_url as string,
    videoUrl: raw.video_url as string,
    platform: raw.platform as Video["platform"],
    aspectRatio: (raw.aspect_ratio as Video["aspectRatio"]) || "horizontal",
    notes: (raw.notes as string) || "",
    author: raw.author as string | undefined,
    categoryId: raw.category_id as string | undefined,
    createdAt: raw.created_at as string,
  };
}

export function useSaveVideoFlow(): SaveFlowResult {
  const { isPro } = useSubscription();
  const [state, setState] = useState<SaveFlowState>("idle");
  const [savedVideo, setSavedVideo] = useState<Video | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [notes, setNotesState] = useState("");
  const [title, setTitleState] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const isSavingRef = useRef(false);

  const save = useCallback(
    async (url: string) => {
      if (!url.trim() || isSavingRef.current) return;
      isSavingRef.current = true;

      // Blur active element to hide keyboard on mobile immediately
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      // Wait for the virtual keyboard to fully dismiss
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Enforce 25-video free tier limit
      if (!isPro) {
        try {
          const { count, error: countError } = await supabase
            .from("videos")
            .select("*", { count: "exact", head: true });

          if (countError) throw countError;

          if (count !== null && count >= 25) {
            setState("payment_required");
            isSavingRef.current = false;
            return;
          }
        } catch (err) {
          console.error("Failed to check free limit:", err);
        }
      }

      setState("loading");
      setErrorMsg("");

      try {
        const { data, error } = await supabase.functions.invoke("save-video", {
          body: { url },
        });

        if (error) {
          throw new Error(error.message || "Failed to save video");
        }

        // Check for structured duplicate response
        if (data?.status === "duplicate") {
          const existingVideo = data.video ? normalizeVideo(data.video) : null;
          setSavedVideo(existingVideo);
          setState("duplicate");
          return;
        }

        if (data?.error) {
          throw new Error(data.error || "Failed to save video");
        }

        const newVideo = normalizeVideo(data);

        setSavedVideo(newVideo);

        // The auto-tag function might have updated the DB and returned the categoryId
        const fetchedCategoryId =
          data?.categoryId || newVideo.categoryId || null;
        setCategoryId(fetchedCategoryId);
        setNotesState(newVideo.notes || "");
        setTitleState(newVideo.title || "");

        setState("success");

        // Cache the thumbnail in Supabase Storage asynchronously
        if (
          newVideo.thumbnailUrl?.startsWith("http") &&
          !newVideo.thumbnailUrl.includes(
            "/storage/v1/object/public/thumbnails/",
          )
        ) {
          uploadThumbnailFromClient(newVideo.id, newVideo.thumbnailUrl)
            .then((cachedUrl) => {
              setSavedVideo((prev) =>
                prev ? { ...prev, thumbnailUrl: cachedUrl } : null,
              );
            })
            .catch((err) => {
              console.error("Failed to cache thumbnail on client:", err);
            });
        }
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error ? err.message : "An unknown error occurred",
        );
        setState("error");
      } finally {
        isSavingRef.current = false;
      }
    },
    [isPro],
  );

  const updateCategory = useCallback(
    (newCategoryId: string) => {
      if (!savedVideo) return;
      setCategoryId(newCategoryId);
      updateVideoCategoryInDb(savedVideo.id, newCategoryId);
    },
    [savedVideo],
  );

  const setNotes = useCallback((value: string) => {
    setNotesState(value);
  }, []);

  const updateNotes = useCallback(() => {
    if (savedVideo && notes !== savedVideo.notes) {
      updateVideoNotesInDb(savedVideo.id, notes);
      setSavedVideo({ ...savedVideo, notes });
    }
  }, [savedVideo, notes]);

  const setTitle = useCallback((value: string) => {
    setTitleState(value);
  }, []);

  const updateTitle = useCallback(() => {
    if (savedVideo && title !== savedVideo.title) {
      updateVideoTitleInDb(savedVideo.id, title);
      setSavedVideo({ ...savedVideo, title });
    }
  }, [savedVideo, title]);

  const reset = useCallback(() => {
    setState("idle");
    setSavedVideo(null);
    setCategoryId(null);
    setNotesState("");
    setTitleState("");
    setErrorMsg("");
  }, []);

  return {
    state,
    savedVideo,
    categoryId,
    notes,
    title,
    errorMsg,
    save,
    updateCategory,
    setNotes,
    updateNotes,
    setTitle,
    updateTitle,
    reset,
  };
}

// ── Database helpers (kept separate from hook to avoid SWR dependency) ──

async function updateVideoCategoryInDb(
  videoId: string,
  categoryId: string | null,
) {
  try {
    const { error: updateError } = await supabase
      .from("videos")
      .update({ category_id: categoryId })
      .eq("id", videoId);

    if (updateError) throw updateError;
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Failed to update category";
    console.error(errorMsg);
    throw err;
  }
}

async function updateVideoNotesInDb(videoId: string, newNotes: string) {
  try {
    const { error: updateError } = await supabase
      .from("videos")
      .update({ notes: newNotes })
      .eq("id", videoId);

    if (updateError) throw updateError;
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Failed to update notes";
    console.error(errorMsg);
    throw err;
  }
}

async function updateVideoTitleInDb(videoId: string, newTitle: string) {
  try {
    const { error: updateError } = await supabase
      .from("videos")
      .update({ title: newTitle })
      .eq("id", videoId);

    if (updateError) throw updateError;
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : "Failed to update title";
    console.error(errorMsg);
    throw err;
  }
}

async function uploadThumbnailFromClient(
  videoId: string,
  remoteUrl: string,
): Promise<string> {
  let response: Response;
  try {
    // Try fetching via wsrv.nl proxy first to bypass CORS and blocks
    const proxiedUrl = `https://images.weserv.nl/?url=${encodeURIComponent(remoteUrl)}`;
    response = await fetch(proxiedUrl);
    if (!response.ok)
      throw new Error(`Proxy fetch failed with status: ${response.status}`);
  } catch (err) {
    console.warn("Proxy fetch failed, retrying direct fetch:", err);
    // Fallback to direct fetch (e.g. for localhost or URLs that support CORS)
    response = await fetch(remoteUrl);
    if (!response.ok) {
      throw new Error(
        `Failed to fetch remote image directly: ${response.statusText}`,
      );
    }
  }
  const blob = await response.blob();
  const contentType = blob.type || "image/jpeg";

  let ext = "jpg";
  if (contentType.includes("png")) ext = "png";
  else if (contentType.includes("webp")) ext = "webp";
  else if (contentType.includes("gif")) ext = "gif";

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("User not authenticated");

  const filename = `${user.id}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("thumbnails")
    .upload(filename, blob, {
      contentType,
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const {
    data: { publicUrl },
  } = supabase.storage.from("thumbnails").getPublicUrl(filename);

  const { error: updateError } = await supabase
    .from("videos")
    .update({ thumbnail_url: publicUrl })
    .eq("id", videoId);

  if (updateError) throw updateError;

  return publicUrl;
}
