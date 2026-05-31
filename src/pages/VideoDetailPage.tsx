import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  ExternalLink,
  FileText,
  Play,
  Tags,
  Trash2,
  Video as VideoIcon,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import instagramIcon from "@/assets/icons/instagram-icon.svg";
import tiktokIcon from "@/assets/icons/tiktok-icon-light.svg";
import youtubeIcon from "@/assets/icons/youtube.svg";
import DeleteConfirmationModal from "@/components/modals/DeleteConfirmationModal";
import { useCategories } from "@/hooks/useCategories";
import { useMeta } from "@/hooks/useMeta";
import { useTitle } from "@/hooks/useTitle";
import { useVideos } from "@/hooks/useVideos";

function PlatformIcon({ platform }: { platform: string }) {
  switch (platform) {
    case "youtube":
      return <img src={youtubeIcon} alt="YouTube" className="size-4" />;
    case "instagram":
      return <img src={instagramIcon} alt="Instagram" className="size-4" />;
    case "tiktok":
      return <img src={tiktokIcon} alt="TikTok" className="size-4" />;
    default:
      return <VideoIcon className="size-4" />;
  }
}

export default function VideoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    videos,
    loading,
    updateVideoCategory,
    updateVideoNotes,
    deleteVideo,
  } = useVideos();
  const { categories } = useCategories();

  const video = videos.find((v) => v.id === id);

  useTitle(video ? video.title : "Video Details");
  useMeta({
    description: video
      ? `View details and notes for: ${video.title}`
      : "View video details, categories, and notes in your Pocketed library.",
  });

  const [prevVideoId, setPrevVideoId] = useState<string | undefined>(undefined);
  const [notesText, setNotesText] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">(
    "idle",
  );
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Sync state with SWR loaded video data during render when video changes
  if (video && video.id !== prevVideoId) {
    setPrevVideoId(video.id);
    setNotesText(video.notes || "");
  }

  if (loading && !video) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!video) {
    return (
      <main className="container mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mb-6 flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-foreground/4">
          <Trash2 className="size-7 text-foreground/30" />
        </div>
        <h1 className="font-serif text-2xl font-bold mb-2">Video Not Found</h1>
        <p className="text-sm text-foreground/60 mb-6">
          The video you are looking for does not exist or has been removed.
        </p>
        <Link
          to="/home"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg hover:scale-[1.02] transition-all cursor-pointer"
        >
          <ArrowLeft className="size-4" />
          Back to Home
        </Link>
      </main>
    );
  }

  const handleSaveNotes = async () => {
    setIsSavingNotes(true);
    setSaveStatus("idle");
    try {
      await updateVideoNotes(video.id, notesText);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2500);
    } catch (err) {
      console.error(err);
      setSaveStatus("error");
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteVideo(video.id);
      navigate("/home");
    } catch (err) {
      console.error("Failed to delete video", err);
    }
  };

  const formattedDate = new Date(video.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <main className="container mx-auto max-w-7xl px-4 pt-6 pb-12 md:px-8">
      {/* Back Button Link */}
      <div className="mb-6">
        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground/60 hover:text-primary transition-colors"
        >
          <ArrowLeft className="size-4" />
          Back to Library
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Media Preview Card & Platform Call to Action (4 Cols on desktop) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="relative overflow-hidden rounded-3xl border border-border/40 bg-white shadow-md">
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              className="w-full object-cover"
              style={{
                aspectRatio:
                  video.aspectRatio === "horizontal" ? "16/9" : "9/16",
              }}
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/40 to-transparent" />

            {/* Play Button Overlay */}
            <a
              href={video.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-90 hover:bg-black/35 transition-all duration-300 group"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md shadow-xl border border-white/30 hover:scale-105 transition-transform duration-300">
                <Play className="size-6 fill-white" />
              </div>
            </a>
          </div>

          {/* Primary Call-to-Action to Watch on Platform */}
          <a
            href={video.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-primary text-primary-foreground py-4 px-6 text-base font-semibold shadow-lg shadow-primary/10 hover:scale-[1.01] hover:shadow-xl transition-all cursor-pointer text-center"
          >
            <span>
              Watch on{" "}
              {video.platform.charAt(0).toUpperCase() + video.platform.slice(1)}
            </span>
            <ExternalLink className="size-4" />
          </a>

          {/* Danger Zone: Delete Video */}
          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(true)}
            className="flex items-center justify-center gap-2 rounded-2xl border border-destructive/20 bg-destructive/5 text-destructive py-3 px-6 text-sm font-semibold hover:bg-destructive/10 transition-all cursor-pointer"
          >
            <Trash2 className="size-4" />
            Remove from Library
          </button>
        </div>

        {/* Right Column: Editorial Details & interactive Notes (7 Cols on desktop) */}
        <div className="lg:col-span-7 flex flex-col gap-6 bg-white/60 backdrop-blur-md border border-border/40 p-6 md:p-8 rounded-3xl shadow-xs">
          {/* Header Metadata */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center gap-1.5 rounded-md bg-foreground/5 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-foreground/75">
                <PlatformIcon platform={video.platform} />
                {video.platform}
              </div>
              {video.author && (
                <span className="text-xs text-foreground/50">
                  by {video.author}
                </span>
              )}
            </div>

            <h1 className="font-serif text-2xl font-bold tracking-tight text-foreground md:text-3xl leading-tight mb-3 line-clamp-3">
              {video.title}
            </h1>

            <div className="flex items-center gap-1.5 text-xs text-foreground/40 leading-none">
              <Calendar className="size-3.5" />
              <span>Saved on {formattedDate}</span>
            </div>
          </div>

          <hr className="border-border/30" />

          {/* Notes Section */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="notes-area"
                className="text-sm font-bold uppercase tracking-wider text-foreground/70 flex items-center gap-1.5"
              >
                <FileText className="size-4 text-primary" />
                Personal Notes & Recipes
              </label>

              {/* Status Indicator */}
              <AnimatePresence mode="wait">
                {saveStatus === "saved" && (
                  <motion.span
                    initial={{ opacity: 0, x: 5 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -5 }}
                    className="text-xs text-primary font-semibold flex items-center gap-1"
                  >
                    <CheckCircle className="size-3.5" />
                    Changes saved
                  </motion.span>
                )}
                {saveStatus === "error" && (
                  <motion.span
                    initial={{ opacity: 0, x: 5 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -5 }}
                    className="text-xs text-destructive font-semibold"
                  >
                    Failed to save note
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            <textarea
              id="notes-area"
              value={notesText}
              onChange={(e) => setNotesText(e.target.value)}
              onBlur={handleSaveNotes}
              placeholder="Add recipes, instructions, checklists, or personal thoughts here... (autodrafts click-away)"
              rows={8}
              className="w-full rounded-2xl border border-border/50 bg-white/60 p-4 text-sm outline-none transition-all focus:border-primary/50 focus:bg-white focus:ring-4 focus:ring-primary/10 shadow-inner resize-y placeholder:text-foreground/30 leading-relaxed"
            />

            <button
              type="button"
              onClick={handleSaveNotes}
              disabled={isSavingNotes || video.notes === notesText}
              className="mt-1 self-start rounded-full bg-foreground/5 hover:bg-primary/10 hover:text-primary text-foreground/80 px-4 py-2 text-xs font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
            >
              {isSavingNotes ? "Saving..." : "Save Note"}
            </button>
          </div>

          <hr className="border-border/30" />

          {/* Category Section */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="category-select"
              className="text-sm font-bold uppercase tracking-wider text-foreground/70 flex items-center gap-1.5"
            >
              <Tags className="size-4 text-primary" />
              Category
            </label>
            <select
              id="category-select"
              value={video.categoryId || ""}
              onChange={(e) =>
                updateVideoCategory(video.id, e.target.value || undefined)
              }
              className="max-w-sm h-10 px-3 text-sm rounded-xl border border-border/50 bg-white/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary font-semibold"
            >
              <option value="">None (Uncategorized)</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="Remove Video"
        description="Are you sure you want to remove this video from your library? This action is permanent and cannot be undone."
      />
    </main>
  );
}
