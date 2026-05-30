import { AnimatePresence, motion } from "framer-motion";
import { PackageOpen, Plus, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { PlatformFilter } from "@/components/FilterBar";
import FilterBar from "@/components/FilterBar";
import AddToCollectionModal from "@/components/modals/AddToCollectionModal";
import DeleteConfirmationModal from "@/components/modals/DeleteConfirmationModal";
import EditNoteModal from "@/components/modals/EditNoteModal";
import EditTagsModal from "@/components/modals/EditTagsModal";
import SaveSheet from "@/components/SaveSheet";
import VideoCard from "@/components/VideoCard";

import { useAuth } from "@/hooks/useAuth";
import { useMeta } from "@/hooks/useMeta";
import { useTitle } from "@/hooks/useTitle";
import { useVideos } from "@/hooks/useVideos";
import type { Video } from "@/types/video";

export default function HomePage() {
  useTitle("Home");
  useMeta({
    description:
      "Browse your pocketed videos, search by title or tags, and filter by platform.",
  });

  const { session } = useAuth();
  const { videos, loading, updateVideoTags, updateVideoNotes, deleteVideo } =
    useVideos();
  const [activePlatform, setActivePlatform] = useState<PlatformFilter>("all");
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [editingNotesVideo, setEditingNotesVideo] = useState<Video | null>(
    null,
  );
  const [addingVideoToCollection, setAddingVideoToCollection] =
    useState<Video | null>(null);
  const [videoToDelete, setVideoToDelete] = useState<Video | null>(null);
  const [isSaveSheetOpen, setIsSaveSheetOpen] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  useEffect(() => {
    if (searchParams.get("payment") === "success") {
      setShowSuccessToast(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Derive top tags
  const tagCounts = new Map<string, number>();
  videos.forEach((v) => {
    v.tags?.forEach((t) => {
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    });
  });

  const topTags = Array.from(tagCounts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  const toggleTag = (tag: string) => {
    setActiveTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const filteredVideos = videos.filter((video) => {
    const matchesPlatform =
      activePlatform === "all" || video.platform === activePlatform;

    // AND logic for tags
    const matchesManualTags =
      activeTags.length === 0 ||
      activeTags.every((tag) => video.tags?.includes(tag));

    const query = searchQuery.toLowerCase();

    const matchesSearch =
      !searchQuery ||
      video.title.toLowerCase().includes(query) ||
      video.author?.toLowerCase().includes(query) ||
      video.tags?.some((tag) => tag.toLowerCase().includes(query)) ||
      video.notes?.toLowerCase().includes(query);

    return matchesPlatform && matchesManualTags && matchesSearch;
  });

  const clearAllFilters = useCallback(() => {
    setActivePlatform("all");
    setActiveTags([]);
    setSearchQuery("");
  }, []);

  const userName =
    session?.user?.user_metadata?.display_name ||
    session?.user?.email?.split("@")[0] ||
    "User";

  const videoCount = videos.length;

  // Check if any filters are active
  const hasActiveFilters =
    activeTags.length > 0 || activePlatform !== "all" || searchQuery.length > 0;

  return (
    <main className="min-h-screen relative">
      {/* Compact Welcome Bar */}
      <section className="container mx-auto max-w-7xl px-4 md:px-8 pt-6 pb-2">
        <div className="flex items-center justify-between">
          <h1 className="font-serif text-xl font-bold tracking-tight text-foreground md:text-2xl">
            Welcome back, {userName}
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-3 py-1 text-xs font-semibold text-primary">
            {videoCount} videos
          </span>
        </div>
      </section>


      {/* Sticky Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activePlatform={activePlatform}
        onSelectPlatform={setActivePlatform}
        activeTags={activeTags}
        onToggleTag={toggleTag}
        topTags={topTags}
        videos={videos}
        filteredCount={filteredVideos.length}
        totalCount={videoCount}
        onClearAll={clearAllFilters}
      />

      {/* Video Feed */}
      <section className="container mx-auto max-w-7xl px-4 md:px-8 mt-4 pb-4">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
          </div>
        ) : filteredVideos.length > 0 ? (
          <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 xl:columns-4">
            <AnimatePresence mode="popLayout">
              {filteredVideos.map((video) => (
                <motion.div
                  key={video.id}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                >
                  <VideoCard
                    video={video}
                    onEditTags={(v) => setEditingVideo(v)}
                    onEditNotes={(v) => setEditingNotesVideo(v)}
                    onAddToCollection={(v) => setAddingVideoToCollection(v)}
                    onTagClick={(tag) => setActiveTags([tag])}
                    onRemove={() => setVideoToDelete(video)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          /* Empty State */
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-foreground/4">
              <PackageOpen className="size-6 text-foreground/25" />
            </div>
            <p className="text-sm font-medium text-foreground/55 mb-1">
              {hasActiveFilters
                ? "No videos match your filters"
                : "You haven't pocketed any videos yet."}
            </p>
            {hasActiveFilters && (
              <>
                <p className="text-xs text-foreground/35 mb-3 max-w-xs">
                  Try removing some filters or searching for something else.
                </p>
                <button
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/15 transition-colors cursor-pointer"
                >
                  Clear all filters
                </button>
              </>
            )}
          </motion.div>
        )}
      </section>

      {/* Floating Action Button */}
      <div className="fixed bottom-24 right-6 md:bottom-12 md:right-12 z-50">
        <button
          onClick={() => setIsSaveSheetOpen(true)}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-105 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          aria-label="Add new video"
        >
          <Plus className="h-6 w-6" />
        </button>
      </div>

      <EditTagsModal
        isOpen={!!editingVideo}
        onClose={() => setEditingVideo(null)}
        video={editingVideo}
        onSaveTags={updateVideoTags}
      />

      <EditNoteModal
        isOpen={!!editingNotesVideo}
        onClose={() => setEditingNotesVideo(null)}
        video={editingNotesVideo}
        onSaveNotes={updateVideoNotes}
      />

      <AddToCollectionModal
        isOpen={!!addingVideoToCollection}
        onClose={() => setAddingVideoToCollection(null)}
        video={addingVideoToCollection}
      />

      <SaveSheet
        isOpen={isSaveSheetOpen}
        onClose={() => setIsSaveSheetOpen(false)}
      />

      <DeleteConfirmationModal
        isOpen={!!videoToDelete}
        onClose={() => setVideoToDelete(null)}
        onConfirm={async () => {
          if (videoToDelete) {
            await deleteVideo(videoToDelete.id);
          }
        }}
        title="Remove Video"
        description="Are you sure you want to remove this video? This action cannot be undone."
      />

      {/* Premium Upgrade Success Toast */}
      <AnimatePresence>
        {showSuccessToast && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-6 inset-x-4 mx-auto max-w-sm bg-linear-to-r from-primary via-violet-600 to-primary text-white p-4 rounded-2xl shadow-2xl shadow-primary/20 border border-primary/20 z-100 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-full bg-white/20 flex items-center justify-center">
                <Sparkles className="size-4 text-white fill-white" />
              </div>
              <div>
                <p className="font-semibold text-sm">
                  Welcome to Pocketed Pro!
                </p>
                <p className="text-xs text-white/80">
                  Your subscription is now active.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowSuccessToast(false)}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 transition-colors cursor-pointer"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
