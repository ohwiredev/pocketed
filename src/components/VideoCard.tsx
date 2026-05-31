import { motion } from "framer-motion";
import {
  ExternalLink,
  FolderPlus,
  MoreVertical,
  Pencil,
  Play,
  Tags,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import instagramIcon from "@/assets/icons/instagram-icon.svg";
import tiktokIcon from "@/assets/icons/tiktok-icon-dark.svg";
import youtubeIcon from "@/assets/icons/youtube.svg";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ResponsiveDropdownMenu,
  ResponsiveDropdownMenuContent,
  ResponsiveDropdownMenuItem,
  ResponsiveDropdownMenuTrigger,
} from "@/components/ui/responsive-dropdown";
import { useCategories } from "@/hooks/useCategories";
import { cn } from "@/lib/utils";
import type { Video } from "@/types/video";

interface VideoCardProps {
  video: Video;
  onRemove?: (id: string) => void;
  onEditCategory?: (video: Video) => void;
  onEditNotes?: (video: Video) => void;
  onAddToCollection?: (video: Video) => void;
  onCategoryClick?: (categoryId: string) => void;
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onSelect?: (id: string, selected: boolean) => void;
}

export default function VideoCard({
  video,
  onRemove,
  onEditCategory,
  onEditNotes,
  onAddToCollection,
  onCategoryClick,
  isSelectionMode = false,
  isSelected = false,
  onSelect,
}: VideoCardProps) {
  const { categories } = useCategories();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const handleCardClick = (e: React.MouseEvent) => {
    if (isSelectionMode) {
      e.stopPropagation();
      onSelect?.(video.id, !isSelected);
      return;
    }
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest("a") ||
      target.closest("[role='menuitem']") ||
      (target.classList.contains("cursor-pointer") &&
        !target.classList.contains("group"))
    ) {
      return;
    }
    navigate(`/video/${video.id}`);
  };

  const PlatformIcon = () => {
    switch (video.platform) {
      case "youtube":
        return <img src={youtubeIcon} alt="YouTube" className="size-3" />;
      case "instagram":
        return <img src={instagramIcon} alt="Instagram" className="size-3" />;
      case "tiktok":
        return <img src={tiktokIcon} alt="TikTok" className="size-3" />;
      default:
        return <Play className="size-3" />;
    }
  };

  const category = categories.find((c) => c.id === video.categoryId);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={handleCardClick}
      className={cn(
        "group relative cursor-pointer overflow-hidden rounded-2xl border border-border/40 bg-white/5 backdrop-blur-sm transition-all duration-300 hover:border-primary/25 hover:bg-white/10 hover:shadow-lg mb-5 break-inside-avoid",
        isSelected &&
          "border-primary border-2 bg-primary/10! shadow-xl shadow-primary/10 ring-3 ring-primary/25",
      )}
    >
      <div className="relative overflow-hidden bg-black/10">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className={cn(
            "w-full object-cover transition-transform duration-500",
            isSelected && "scale-[1.03]",
          )}
          style={{
            aspectRatio: video.aspectRatio === "horizontal" ? "16/9" : "9/16",
          }}
        />

        <div
          className={cn(
            "absolute inset-0 bg-linear-to-t from-black/50 to-transparent opacity-40 transition-opacity duration-300 group-hover:opacity-60",
            isSelected && "bg-primary/20 opacity-60",
          )}
        />

        {isSelectionMode ? (
          <div className="absolute top-2.5 left-2.5 z-20 flex items-center justify-center rounded-lg bg-black/60 p-1 backdrop-blur-md border border-white/10 shadow-xs">
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => {
                onSelect?.(video.id, !!checked);
              }}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        ) : (
          /* Platform Badge (icon only) */
          <div className="absolute top-2.5 left-2.5 flex items-center justify-center rounded-md bg-black/50 p-1.5 backdrop-blur-sm">
            <PlatformIcon />
          </div>
        )}

        {!isSelectionMode && (
          <Link to={video.videoUrl} target="_blank">
            <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md shadow-lg border border-white/25">
                <ExternalLink className="size-4.5" />
              </div>
            </div>
          </Link>
        )}
      </div>

      <div className="p-3.5">
        {video.author && (
          <p className="mb-1.5 text-[10px] font-medium text-foreground/35">
            {video.author}
          </p>
        )}

        <h3 className="mb-2 line-clamp-2 font-sans text-sm font-semibold leading-snug group-hover:text-primary transition-colors">
          {video.title}
        </h3>

        {category && (
          <div className="flex items-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCategoryClick?.(category.id);
              }}
              className={cn(
                "inline-flex items-center rounded-md bg-secondary/70 px-1.5 py-0.5 text-[10px] font-medium text-secondary-foreground border-none outline-none",
                onCategoryClick &&
                  "cursor-pointer hover:bg-secondary hover:shadow-xs focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
              )}
            >
              {category.label}
            </button>
          </div>
        )}
      </div>

      {/* Action Menu */}
      {!isSelectionMode &&
        (onRemove || onEditCategory || onEditNotes || onAddToCollection) && (
          <div
            className={cn(
              "absolute top-2.5 right-2.5 z-10 transition-opacity",
              isOpen
                ? "opacity-100"
                : "opacity-100 md:opacity-0 md:group-hover:opacity-100",
            )}
          >
            <ResponsiveDropdownMenu onOpenChange={setIsOpen}>
              <ResponsiveDropdownMenuTrigger className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 backdrop-blur shadow-xs hover:bg-white transition-colors">
                <MoreVertical className="size-3.5 text-foreground" />
              </ResponsiveDropdownMenuTrigger>
              <ResponsiveDropdownMenuContent
                align="end"
                className="min-w-44 bg-white/95 backdrop-blur-xl border-none shadow-2xl p-1"
              >
                {onEditCategory && (
                  <ResponsiveDropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditCategory(video);
                    }}
                    className="cursor-pointer gap-2.5"
                  >
                    <Tags className="h-4 w-4 md:h-3.5 md:w-3.5 text-muted-foreground" />
                    <span className="text-sm md:text-xs">Edit Category</span>
                  </ResponsiveDropdownMenuItem>
                )}
                {onEditNotes && (
                  <ResponsiveDropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditNotes(video);
                    }}
                    className="cursor-pointer gap-2.5"
                  >
                    <Pencil className="h-4 w-4 md:h-3.5 md:w-3.5 text-muted-foreground" />
                    <span className="text-sm md:text-xs">Edit Note</span>
                  </ResponsiveDropdownMenuItem>
                )}
                {onAddToCollection && (
                  <ResponsiveDropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToCollection(video);
                    }}
                    className="cursor-pointer gap-2.5"
                  >
                    <FolderPlus className="h-4 w-4 md:h-3.5 md:w-3.5 text-muted-foreground" />
                    <span className="text-sm md:text-xs">
                      Add to collection
                    </span>
                  </ResponsiveDropdownMenuItem>
                )}
                {onRemove && (
                  <ResponsiveDropdownMenuItem
                    variant="destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(video.id);
                    }}
                    className="cursor-pointer gap-2.5"
                  >
                    <Trash2 className="h-4 w-4 md:h-3.5 md:w-3.5" />
                    <span className="text-sm md:text-xs">Remove Video</span>
                  </ResponsiveDropdownMenuItem>
                )}
              </ResponsiveDropdownMenuContent>
            </ResponsiveDropdownMenu>
          </div>
        )}
    </motion.div>
  );
}
