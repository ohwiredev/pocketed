import useSWR from "swr";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import type { Video } from "@/types/video";

export function useVideos() {
  const { session, isInitialized } = useAuth();
  const user = session?.user;

  const { data, error, isLoading, mutate } = useSWR(
    isInitialized && user ? ["videos", user.id] : null,
    async () => {
      const { data, error: fetchError } = await supabase
        .from("videos")
        .select("*")
        .eq("user_id", user?.id)
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      const formattedVideos: Video[] = (data || []).map((v: any) => ({
        id: v.id,
        user_id: v.user_id,
        title: v.title,
        thumbnailUrl: v.thumbnail_url,
        videoUrl: v.video_url,
        platform: v.platform,
        aspectRatio: v.aspect_ratio,
        notes: v.notes,
        author: v.author,
        categoryId: v.category_id,
        createdAt: v.created_at,
      }));

      return formattedVideos;
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 10000,
    },
  );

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
      mutate(
        (prevVideos) =>
          prevVideos?.map((v) => (v.id === videoId ? { ...v, categoryId } : v)),
        false,
      );
    } catch (err: any) {
      console.error("Failed to update category", err.message);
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

      mutate(
        (prevVideos) =>
          prevVideos?.map((v) =>
            v.id === videoId ? { ...v, notes: newNotes } : v,
          ),
        false,
      );
    } catch (err: any) {
      console.error("Failed to update notes", err.message);
      throw err;
    }
  };

  const deleteVideo = async (videoId: string) => {
    try {
      const { error: deleteError } = await supabase
        .from("videos")
        .delete()
        .eq("id", videoId);

      if (deleteError) throw deleteError;

      mutate(
        (prevVideos) => prevVideos?.filter((v) => v.id !== videoId),
        false,
      );
    } catch (err: any) {
      console.error("Failed to delete video", err.message);
      throw err;
    }
  };

  const deleteVideos = async (videoIds: string[]) => {
    try {
      const { error: deleteError } = await supabase
        .from("videos")
        .delete()
        .in("id", videoIds);

      if (deleteError) throw deleteError;

      mutate(
        (prevVideos) => prevVideos?.filter((v) => !videoIds.includes(v.id)),
        false,
      );
    } catch (err: any) {
      console.error("Failed to delete videos", err.message);
      throw err;
    }
  };

  return {
    videos: data || [],
    loading: isLoading,
    error: error?.message || null,
    refresh: mutate,
    updateVideoCategory,
    updateVideoNotes,
    deleteVideo,
    deleteVideos,
  };
}
