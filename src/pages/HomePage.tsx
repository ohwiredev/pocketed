import { AnimatePresence, motion } from "framer-motion";
import { PackageOpen, Plus, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { PlatformFilter } from "@/components/FilterBar";
import FilterBar from "@/components/FilterBar";
import AddToCollectionModal from "@/components/modals/AddToCollectionModal";
import DeleteConfirmationModal from "@/components/modals/DeleteConfirmationModal";
import EditCategoryModal from "@/components/modals/EditCategoryModal";
import EditNoteModal from "@/components/modals/EditNoteModal";
import SaveSheet from "@/components/SaveSheet";
import VideoCard from "@/components/VideoCard";

import { useAuth } from "@/hooks/useAuth";
import { useCategories } from "@/hooks/useCategories";
import { useMeta } from "@/hooks/useMeta";
import { useTitle } from "@/hooks/useTitle";
import { useVideos } from "@/hooks/useVideos";
import { cn } from "@/lib/utils";
import type { Video } from "@/types/video";

export default function HomePage() {
  useTitle("Home");
  useMeta({
    description:
      "Browse your pocketed videos, search by title or tags, and filter by platform.",
  });

  const { session } = useAuth();
  const {
    videos,
    loading,
    updateVideoCategory,
    updateVideoNotes,
    deleteVideo,
    deleteVideos,
  } = useVideos();
  const { categories } = useCategories();
  const [activePlatform, setActivePlatform] = useState<PlatformFilter>("all");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [editingNotesVideo, setEditingNotesVideo] = useState<Video | null>(
    null,
  );
  const [addingVideoToCollection, setAddingVideoToCollection] =
    useState<Video | null>(null);
  const [videoToDelete, setVideoToDelete] = useState<Video | null>(null);
  const [isSaveSheetOpen, setIsSaveSheetOpen] = useState(false);

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  useEffect(() => {
    if (searchParams.get("payment") === "success") {
      setShowSuccessToast(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (isSelectionMode) {
      document.body.classList.add("selection-mode-active");
    } else {
      document.body.classList.remove("selection-mode-active");
    }
    return () => {
      document.body.classList.remove("selection-mode-active");
    };
  }, [isSelectionMode]);

  const handleSelectVideo = useCallback((id: string, selected: boolean) => {
    setSelectedVideoIds((prev) =>
      selected ? [...prev, id] : prev.filter((vId) => vId !== id),
    );
  }, []);

  const handleCancelSelection = useCallback(() => {
    setIsSelectionMode(false);
    setSelectedVideoIds([]);
  }, []);

  const filteredVideos = videos.filter((video) => {
    const matchesPlatform =
      activePlatform === "all" || video.platform === activePlatform;

    // logic for category
    const matchesCategory =
      activeCategory === null || video.categoryId === activeCategory;

    const query = searchQuery.toLowerCase();

    const matchesSearch =
      !searchQuery ||
      video.title.toLowerCase().includes(query) ||
      video.author?.toLowerCase().includes(query) ||
      video.notes?.toLowerCase().includes(query);

    return matchesPlatform && matchesCategory && matchesSearch;
  });

  const clearAllFilters = useCallback(() => {
    setActivePlatform("all");
    setActiveCategory(null);
    setSearchQuery("");
  }, []);

  const toggleSelectAll = useCallback(() => {
    const visibleIds = filteredVideos.map((v) => v.id);
    const allSelected = visibleIds.every((id) => selectedVideoIds.includes(id));
    if (allSelected) {
      setSelectedVideoIds((prev) =>
        prev.filter((id) => !visibleIds.includes(id)),
      );
    } else {
      setSelectedVideoIds((prev) => {
        const union = new Set([...prev, ...visibleIds]);
        return Array.from(union);
      });
    }
  }, [filteredVideos, selectedVideoIds]);

  const userName =
    session?.user?.user_metadata?.display_name ||
    session?.user?.email?.split("@")[0] ||
    "User";

  const videoCount = videos.length;

  // Check if any filters are active
  const hasActiveFilters =
    activeCategory !== null ||
    activePlatform !== "all" ||
    searchQuery.length > 0;

  return (
    <main className="min-h-screen relative">
      {/* Compact Welcome Bar */}
      <section className="container mx-auto max-w-7xl px-4 md:px-8 pt-6 pb-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="font-serif text-xl font-bold tracking-tight text-foreground md:text-2xl">
            Welcome back, {userName}
          </h1>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-3 py-1 text-xs font-semibold text-primary whitespace-nowrap">
              {videoCount} videos
            </span>
            {videoCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (isSelectionMode) {
                    handleCancelSelection();
                  } else {
                    setIsSelectionMode(true);
                  }
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer border transition-all duration-200 whitespace-nowrap",
                  isSelectionMode
                    ? "bg-destructive/15 text-destructive border-destructive/30 hover:bg-destructive/20"
                    : "bg-white/5 text-foreground/75 border-border/40 hover:bg-white/10",
                )}
              >
                {isSelectionMode ? "Cancel Selection" : "Select Videos"}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Sticky Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activePlatform={activePlatform}
        onSelectPlatform={setActivePlatform}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        categories={categories}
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
                    onEditCategory={(v) => setEditingVideo(v)}
                    onEditNotes={(v) => setEditingNotesVideo(v)}
                    onAddToCollection={(v) => setAddingVideoToCollection(v)}
                    onCategoryClick={(catId) => setActiveCategory(catId)}
                    onRemove={() => setVideoToDelete(video)}
                    isSelectionMode={isSelectionMode}
                    isSelected={selectedVideoIds.includes(video.id)}
                    onSelect={handleSelectVideo}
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
                  type="button"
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
      {!isSelectionMode && (
        <div className="fixed bottom-24 right-6 md:bottom-12 md:right-12 z-50">
          <button
            type="button"
            onClick={() => setIsSaveSheetOpen(true)}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-105 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 cursor-pointer"
            aria-label="Add new video"
          >
            <Plus className="h-6 w-6" />
          </button>
        </div>
      )}

      {/* Floating Selection actions bar */}
      <AnimatePresence>
        {isSelectionMode && (
          <motion.div
            initial={{ opacity: 0, y: 100, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 100, x: "-50%" }}
            className="fixed bottom-6 left-1/2 z-50 flex items-center gap-2 rounded-2xl border border-border/40 bg-background/90 px-3 py-2.5 shadow-2xl backdrop-blur-xl w-[calc(100%-2rem)] sm:w-auto sm:min-w-[400px] sm:px-6 sm:py-3 sm:gap-4 justify-between text-foreground md:bottom-8"
          >
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="text-xs font-semibold text-foreground/70 whitespace-nowrap">
                {selectedVideoIds.length} selected
              </span>
              {filteredVideos.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
                >
                  {filteredVideos.every((v) => selectedVideoIds.includes(v.id))
                    ? "Deselect All"
                    : "Select All"}
                </button>
              )}
            </div>
            <div className="flex gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleCancelSelection}
                className="rounded-lg bg-foreground/5 hover:bg-foreground/10 px-2.5 py-1.5 sm:px-3 sm:py-1.5 text-xs font-semibold text-foreground/80 cursor-pointer transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selectedVideoIds.length === 0}
                onClick={() => setIsBulkDeleteModalOpen(true)}
                className="rounded-lg bg-destructive hover:bg-destructive/90 disabled:opacity-50 disabled:pointer-events-none px-2.5 py-1.5 sm:px-3 sm:py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trash2 className="size-3.5" />
                Delete
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <EditCategoryModal
        isOpen={!!editingVideo}
        onClose={() => setEditingVideo(null)}
        video={editingVideo}
        onSaveCategory={updateVideoCategory}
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

      <DeleteConfirmationModal
        isOpen={isBulkDeleteModalOpen}
        onClose={() => setIsBulkDeleteModalOpen(false)}
        onConfirm={async () => {
          if (selectedVideoIds.length > 0) {
            await deleteVideos(selectedVideoIds);
            handleCancelSelection();
          }
        }}
        title={`Delete ${selectedVideoIds.length} ${selectedVideoIds.length === 1 ? "Video" : "Videos"}`}
        description={`Are you sure you want to permanently delete the ${selectedVideoIds.length} selected ${selectedVideoIds.length === 1 ? "video" : "videos"}? This action cannot be undone.`}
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
              type="button"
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
