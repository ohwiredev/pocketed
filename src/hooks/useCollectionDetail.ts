import useSWR from "swr";
import { supabase } from "@/lib/supabase";
import type { Video } from "@/types/video";

export function useCollectionDetail(collectionId: string | undefined) {
  // Fetch collection name separately if needed or together
  const {
    data: collection,
    error: colError,
    isLoading: colLoading,
  } = useSWR(collectionId ? ["collection", collectionId] : null, async () => {
    const { data, error } = await supabase
      .from("collections")
      .select("name")
      .eq("id", collectionId)
      .single();
    if (error) throw error;
    return data;
  });

  const {
    data: videos,
    error: videosError,
    isLoading: videosLoading,
    mutate: mutateVideos,
  } = useSWR(
    collectionId ? ["collection-videos", collectionId] : null,
    async () => {
      const { data, error } = await supabase
        .from("collection_videos")
        .select(`
          video:videos(*)
        `)
        .eq("collection_id", collectionId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []).map((v: any) => ({
        id: v.video.id,
        user_id: v.video.user_id,
        title: v.video.title,
        thumbnailUrl: v.video.thumbnail_url,
        videoUrl: v.video.video_url,
        platform: v.video.platform,
        aspectRatio: v.video.aspect_ratio,
        notes: v.video.notes,
        author: v.video.author,
        categoryId: v.video.category_id,
        createdAt: v.video.created_at,
      })) as Video[];
    },
  );

  const addVideosToCollection = async (videoIds: string[]) => {
    if (!collectionId) return;

    try {
      const inserts = videoIds.map((vId) => ({
        collection_id: collectionId,
        video_id: vId,
      }));

      const { error: addError } = await supabase
        .from("collection_videos")
        .insert(inserts);

      if (addError) throw addError;

      // Re-fetch to get full video objects
      mutateVideos();
    } catch (err: any) {
      console.error(err.message);
      throw err;
    }
  };

  const removeVideoFromCollection = async (videoId: string) => {
    if (!collectionId) return;

    try {
      const { error: removeError } = await supabase
        .from("collection_videos")
        .delete()
        .eq("collection_id", collectionId)
        .eq("video_id", videoId);

      if (removeError) throw removeError;

      // Optimistic update
      mutateVideos((prev) => prev?.filter((v) => v.id !== videoId), false);
    } catch (err: any) {
      console.error(err.message);
      throw err;
    }
  };

  const updateVideoCategory = async (
    videoId: string,
    categoryId: string | undefined,
  ) => {
    try {
      const { error: updateError } = await supabase
        .from("videos")
        .update({ category_id: categoryId || null })
        .eq("id", videoId);

      if (updateError) throw updateError;

      // Optimistically update local data
      mutateVideos(
        (prevVideos) =>
          prevVideos?.map((v) => (v.id === videoId ? { ...v, categoryId } : v)),
        false,
      );
    } catch (err: any) {
      console.error("Failed to update category in collection", err.message);
      throw err;
    }
  };

  const updateVideoNotes = async (videoId: string, newNotes: string) => {
    try {
      const { error: updateError } = await supabase
        .from("videos")
        .update({ notes: newNotes })
        .eq("id", videoId);

      if (updateError) throw updateError;

      mutateVideos(
        (prevVideos) =>
          prevVideos?.map((v) =>
            v.id === videoId ? { ...v, notes: newNotes } : v,
          ),
        false,
      );
    } catch (err: any) {
      console.error("Failed to update notes in collection", err.message);
      throw err;
    }
  };

  return {
    videos: videos || [],
    loading: colLoading || videosLoading,
    collectionName: collection?.name || "",
    error: (colError || videosError)?.message || null,
    addVideosToCollection,
    removeVideoFromCollection,
    updateVideoCategory,
    updateVideoNotes,
    mutateVideos,
  };
}
