import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { useCategories } from "@/hooks/useCategories";
import { cn } from "@/lib/utils";
import type { Video } from "@/types/video";

interface EditCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  video: Video | null;
  onSaveCategory: (
    videoId: string,
    categoryId: string | undefined,
  ) => Promise<void>;
}

export default function EditCategoryModal({
  isOpen,
  onClose,
  video,
  onSaveCategory,
}: EditCategoryModalProps) {
  const { categories } = useCategories();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && video) {
      setSelectedId(video.categoryId || null);
    }
  }, [isOpen, video]);

  const handleSave = async () => {
    if (!video) return;
    setIsSaving(true);
    try {
      await onSaveCategory(video.id, selectedId || undefined);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  if (!video) return null;

  return (
    <ResponsiveModal open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <ResponsiveModalContent className="sm:max-w-md bg-white border-none shadow-2xl p-0">
        <ResponsiveModalHeader className="p-6 pb-2">
          <ResponsiveModalTitle className="text-2xl font-serif">
            Edit Category
          </ResponsiveModalTitle>
        </ResponsiveModalHeader>

        {/* Body */}
        <div className="px-6 py-2 overflow-y-auto max-h-[50vh] no-scrollbar">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className={cn(
                "flex items-center justify-between p-3 rounded-xl border transition-all text-left cursor-pointer",
                selectedId === null
                  ? "border-primary bg-primary/5 text-primary font-semibold"
                  : "border-border/50 text-foreground/70 hover:bg-foreground/5",
              )}
            >
              <span className="font-medium text-sm">None</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedId(cat.id)}
                className={cn(
                  "flex items-center justify-between p-3 rounded-xl border transition-all text-left cursor-pointer",
                  selectedId === cat.id
                    ? "border-primary bg-primary/5 text-primary font-semibold"
                    : "border-border/50 text-foreground/70 hover:bg-foreground/5",
                )}
              >
                <span className="font-medium text-sm">{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <ResponsiveModalFooter className="m-0 border-t bg-background p-6 pt-4 flex flex-col sm:flex-row sm:justify-end items-center gap-2">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isSaving}
            className="w-full sm:w-auto order-2 sm:order-1 h-11 sm:h-9"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full sm:w-auto order-1 sm:order-2 h-11 sm:h-9"
          >
            {isSaving ? (
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </div>
            ) : (
              "Save Category"
            )}
          </Button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
