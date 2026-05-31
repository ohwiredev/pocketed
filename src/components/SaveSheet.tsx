import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import PremiumUpgradeModal from "@/components/modals/PremiumUpgradeModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { useCategories } from "@/hooks/useCategories";
import { useSaveVideoFlow } from "@/hooks/useSaveVideoFlow";
import { useVideos } from "@/hooks/useVideos";
import { detectPlatform } from "@/lib/shareTarget";

interface SaveSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

const PLATFORM_LABELS: Record<string, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
};

const LOADING_MESSAGES = [
  "Fetching title and thumbnail...",
  "Categorizing video...",
  "Saving to your library...",
];

export default function SaveSheet({ isOpen, onClose }: SaveSheetProps) {
  const { refresh } = useVideos();
  const { categories } = useCategories();
  const {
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
  } = useSaveVideoFlow();

  const [url, setUrl] = useState("");
  const [loadMsgIdx, setLoadMsgIdx] = useState(0);

  const platform = url ? detectPlatform(url) : null;
  const platformLabel = platform ? PLATFORM_LABELS[platform] : null;

  // Rotate loading messages during save
  useEffect(() => {
    if (state !== "loading") {
      setLoadMsgIdx(0);
      return;
    }
    const interval = setInterval(() => {
      setLoadMsgIdx((i) => (i + 1) % LOADING_MESSAGES.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [state]);

  const handleSave = () => {
    save(url);
  };

  const handleClose = () => {
    reset();
    setUrl("");
    refresh();
    onClose();
  };

  const showInput = state === "idle";

  return (
    <>
      <ResponsiveModal open={isOpen} onOpenChange={handleClose}>
        <ResponsiveModalContent
          key={isOpen ? "open" : "closed"}
          className="sm:max-w-md p-0"
          aria-describedby={undefined}
        >
          {showInput ? (
            <div className="p-6">
              <ResponsiveModalHeader className="mb-4 p-0">
                <ResponsiveModalTitle className="text-xl font-serif">
                  Save a Video
                </ResponsiveModalTitle>
              </ResponsiveModalHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSave();
                }}
                className="space-y-4"
              >
                <Input
                  placeholder="Paste TikTok, Instagram, or YouTube URL..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  autoFocus
                  className="h-12 sm:h-10"
                  type="text"
                  inputMode="url"
                  enterKeyHint="go"
                />
                <Button
                  type="submit"
                  className="w-full h-12 sm:h-10"
                  disabled={!url.trim()}
                >
                  Save
                </Button>
              </form>
            </div>
          ) : state === "loading" ? (
            <div className="p-12 flex flex-col items-center justify-center space-y-4 min-h-[300px] text-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <div className="space-y-1">
                <p className="font-medium">
                  {platformLabel
                    ? `Saving from ${platformLabel}...`
                    : "Saving this to Pocketed"}
                </p>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={loadMsgIdx}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="text-sm text-muted-foreground"
                  >
                    {LOADING_MESSAGES[loadMsgIdx]}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          ) : state === "duplicate" ? (
            <div className="p-6 pb-8 sm:pb-6 text-center space-y-6">
              <div className="space-y-1">
                <h1 className="text-xl font-semibold">Already saved</h1>
                <p className="text-sm text-muted-foreground">
                  This video is already in your library
                </p>
              </div>

              {savedVideo && (
                <div className="flex gap-4 rounded-xl border bg-muted/50 p-3 text-left">
                  <div className="h-20 w-16 shrink-0 overflow-hidden rounded bg-black/5">
                    <img
                      src={savedVideo.thumbnailUrl}
                      alt="Thumbnail"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug">
                      {savedVideo.title}
                    </p>
                    {savedVideo.author && (
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        @{savedVideo.author} · {savedVideo.platform}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <Button className="w-full h-12 sm:h-10" onClick={handleClose}>
                Done
              </Button>
            </div>
          ) : state === "error" ? (
            <div className="p-6 pb-8 sm:pb-6 text-center space-y-6">
              <div className="space-y-1">
                <h1 className="text-xl font-semibold text-destructive">
                  We couldn't save that video
                </h1>
                <p className="text-sm text-muted-foreground">
                  {errorMsg ||
                    "The link might be private, deleted, or unsupported"}
                </p>
              </div>

              <div className="rounded-xl border bg-muted/30 p-3 text-left">
                {platformLabel && (
                  <p className="text-xs text-muted-foreground mb-1">
                    From {platformLabel}
                  </p>
                )}
                <p className="truncate text-sm font-medium">{url}</p>
              </div>

              <div className="space-y-3">
                <Button className="w-full h-12 sm:h-10" onClick={handleSave}>
                  Try again
                </Button>
                <Button
                  variant="outline"
                  className="w-full h-12 sm:h-10"
                  onClick={() => reset()}
                >
                  Edit link
                </Button>
                <Button
                  variant="ghost"
                  className="w-full h-12 sm:h-10 text-muted-foreground"
                  onClick={handleClose}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-6 pb-8 sm:pb-6">
              <ResponsiveModalHeader className="mb-6 flex flex-row items-center gap-2 space-y-0 p-0 text-left">
                <CheckCircle2 className="h-6 w-6 text-green-500" />
                <ResponsiveModalTitle className="text-xl font-serif text-green-600 dark:text-green-400">
                  Pocketed!
                </ResponsiveModalTitle>
              </ResponsiveModalHeader>

              {savedVideo && (
                <div className="space-y-6">
                  <div className="flex gap-4 p-3 rounded-xl bg-muted/50 border border-border/50">
                    <div className="h-20 w-16 shrink-0 overflow-hidden rounded bg-black/5">
                      <img
                        src={savedVideo.thumbnailUrl}
                        alt="Thumbnail"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <p className="text-sm font-semibold line-clamp-2 leading-snug">
                        {savedVideo.title}
                      </p>
                      {savedVideo.author && (
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          @{savedVideo.author} · {savedVideo.platform}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="save-sheet-title"
                      className="text-xs font-semibold uppercase tracking-wider text-foreground/60"
                    >
                      Title
                    </label>
                    <Input
                      id="save-sheet-title"
                      placeholder="Video title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      onBlur={updateTitle}
                      className="h-10 text-sm font-semibold"
                      enterKeyHint="done"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="save-sheet-category"
                      className="text-xs font-semibold text-foreground/60 uppercase tracking-wider"
                    >
                      Category
                    </label>
                    <select
                      id="save-sheet-category"
                      value={categoryId || ""}
                      onChange={(e) => updateCategory(e.target.value)}
                      className="w-full h-10 px-3 text-sm rounded-xl border bg-transparent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                    >
                      <option value="" disabled>
                        Select a category
                      </option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="save-sheet-notes"
                      className="text-xs font-semibold text-foreground/60 uppercase tracking-wider"
                    >
                      Notes (optional)
                    </label>
                    <textarea
                      id="save-sheet-notes"
                      placeholder="Why did you save this?"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      onBlur={updateNotes}
                      className="w-full min-h-20 p-3 text-sm rounded-xl border bg-transparent resize-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                    />
                  </div>

                  <Button
                    className="w-full h-12 sm:h-10 mt-2"
                    onClick={handleClose}
                    size="lg"
                  >
                    Done
                  </Button>
                </div>
              )}
            </div>
          )}
        </ResponsiveModalContent>
      </ResponsiveModal>

      <PremiumUpgradeModal
        isOpen={state === "payment_required"}
        onClose={handleClose}
        triggerSource="videos"
      />
    </>
  );
}
