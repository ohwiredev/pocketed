import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import type { Video } from "@/types/video";

interface EditNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  video: Video | null;
  onSaveNotes: (videoId: string, newNotes: string) => Promise<void>;
}

export default function EditNoteModal({
  isOpen,
  onClose,
  video,
  onSaveNotes,
}: EditNoteModalProps) {
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Initialize notes when modal opens or video changes
  useEffect(() => {
    if (isOpen && video) {
      setNotes(video.notes || "");
    } else if (!isOpen) {
      setNotes("");
    }
  }, [isOpen, video]);

  const handleSave = async () => {
    if (!video) return;

    // Blur to hide keyboard on mobile
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    setIsSaving(true);
    try {
      await onSaveNotes(video.id, notes.trim());
      onClose();
    } catch (error) {
      console.error("Failed to save note", error);
    } finally {
      setIsSaving(false);
    }
  };

  if (!video) return null;

  const hasChanges = notes.trim() !== (video.notes || "").trim();

  return (
    <ResponsiveModal open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <ResponsiveModalContent className="sm:max-w-xl bg-white border-none shadow-2xl p-0">
        <ResponsiveModalHeader className="p-6 pb-2">
          <ResponsiveModalTitle className="text-2xl font-serif">
            Edit Note
          </ResponsiveModalTitle>
        </ResponsiveModalHeader>

        <div className="px-6 space-y-4 pb-4 sm:pb-0">
          <div>
            <p className="text-sm font-medium text-foreground/60 mb-3 px-1 line-clamp-1">
              {video.title.split("#")[0].trim()}
            </p>
            <div className="space-y-2">
              <label
                htmlFor="edit-note-textarea"
                className="text-xs font-semibold text-foreground/40 uppercase tracking-wider ml-1"
              >
                Note
              </label>
              <div className="relative">
                <textarea
                  id="edit-note-textarea"
                  placeholder="Why did you save this video?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full min-h-[120px] p-4 text-sm rounded-2xl border border-primary/20 bg-primary/5 focus-visible:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-300 resize-none pr-10"
                />
                {notes && (
                  <button
                    type="button"
                    onClick={() => setNotes("")}
                    className="absolute right-3 top-3 text-foreground/30 hover:text-foreground/50 h-8 w-8 flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <ResponsiveModalFooter className="m-0 flex flex-col sm:flex-row items-center justify-end gap-2 bg-primary/5 mt-6">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isSaving}
            className="hover:bg-primary/10 w-full sm:w-auto order-2 sm:order-1 h-12 sm:h-10"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving || !hasChanges}
            className="transition-all duration-300 active:scale-95 w-full sm:w-auto order-1 sm:order-2 h-12 sm:h-10"
          >
            {isSaving ? (
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </div>
            ) : (
              "Save Note"
            )}
          </Button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
