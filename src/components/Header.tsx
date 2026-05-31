import { LogOut } from "lucide-react";
import trademark from "@/assets/brand/trademark.svg";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";

export default function Header() {
  const { signOut, session } = useAuth();
  const user = session?.user;
  const userName =
    user?.user_metadata?.display_name || user?.email?.split("@")[0] || "User";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/40 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-8">
        <div className="flex items-center">
          <img src={trademark} alt="Pocketed" className="h-12 w-auto" />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 pl-2">
            <Avatar className="h-9 w-9 border border-primary/20 bg-primary">
              <AvatarImage
                src={
                  user?.user_metadata?.avatar_url ||
                  `https://api.dicebear.com/9.x/lorelei/svg?seed=${encodeURIComponent(userName)}`
                }
                alt={userName}
              />
              <AvatarFallback className="bg-primary text-primary-foreground uppercase text-xs font-semibold">
                {user?.email?.substring(0, 2) || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="hidden flex-col md:flex">
              <span className="text-xs font-bold leading-none">{userName}</span>
              <button
                type="button"
                onClick={signOut}
                className="flex items-center gap-1 text-[10px] font-medium text-foreground/50 hover:text-destructive transition-colors mt-0.5"
              >
                <LogOut className="size-3" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
