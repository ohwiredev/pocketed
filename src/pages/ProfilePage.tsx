import { Bell, LogOut, Palette, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import PremiumUpgradeModal from "@/components/modals/PremiumUpgradeModal";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { useMeta } from "@/hooks/useMeta";
import { getStatusDisplayInfo, useSubscription } from "@/hooks/useSubscription";
import { useTitle } from "@/hooks/useTitle";

export default function ProfilePage() {
  useTitle("Profile");
  useMeta({
    description: "Manage your Pocketed account settings and preferences.",
  });
  const { session, signOut, updateProfile } = useAuth();
  const { status, isPro, loading: subLoading } = useSubscription();
  const statusInfo = getStatusDisplayInfo(status);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  const user = session?.user;
  const currentDisplayName =
    session?.user?.user_metadata?.display_name ||
    session?.user?.email?.split("@")[0];

  const [displayName, setDisplayName] = useState(currentDisplayName || "");
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");

  // Sync displayName state when currentDisplayName changes (e.g., when session loads)
  useEffect(() => {
    if (currentDisplayName) {
      setDisplayName(currentDisplayName);
    }
  }, [currentDisplayName]);

  const initials = currentDisplayName
    ? currentDisplayName.slice(0, 2).toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || "??";

  const handleUpdateProfile = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    setUpdateMessage("");

    const { error } = await updateProfile({ displayName });

    if (error) {
      setUpdateMessage("Failed to update profile.");
    } else {
      setUpdateMessage("Profile updated successfully!");
    }
    setIsUpdating(false);
  };

  return (
    <main className="container mx-auto max-w-7xl px-4 pt-8 md:px-8">
      <h1 className="mb-8 font-serif text-3xl font-bold tracking-tight md:text-4xl">
        Profile Settings
      </h1>

      <div className="space-y-6">
        {/* Identity Block */}
        <Card>
          <CardContent>
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border-2 border-primary/20 bg-primary">
                <AvatarImage
                  src={
                    user?.user_metadata?.avatar_url ||
                    `https://api.dicebear.com/9.x/lorelei/svg?seed=${encodeURIComponent(currentDisplayName || "User")}`
                  }
                  alt={currentDisplayName || "User"}
                />
                <AvatarFallback className="text-xl bg-primary text-primary-foreground font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold">
                  {currentDisplayName || "User"}
                </h2>
                <p className="text-muted-foreground">{user?.email}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Settings Block */}
        <Card>
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
            <CardDescription>
              Update your public profile information.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your display name"
                  className="max-w-md text-sm"
                />
              </div>
              {updateMessage && (
                <p
                  className={`text-sm ${updateMessage.includes("success") ? "text-green-500" : "text-destructive"}`}
                >
                  {updateMessage}
                </p>
              )}
              <Button
                type="submit"
                disabled={isUpdating || displayName === currentDisplayName}
              >
                {isUpdating ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Billing & Subscription */}
        <Card className={isPro ? "border-primary/20" : ""}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Subscription & Billing</CardTitle>
                <CardDescription>
                  Manage your subscription plans and invoices.
                </CardDescription>
              </div>
              {isPro && (
                <div
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${statusInfo.badgeClass}`}
                >
                  <span
                    className={`size-1.5 rounded-full ${statusInfo.dotClass}`}
                  />
                  {statusInfo.label}
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {subLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="size-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                Loading billing status...
              </div>
            ) : isPro ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-muted/30 p-4 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">Pocketed Pro Member</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {statusInfo.description}
                    </p>
                  </div>
                  <Button
                    asChild
                    variant="outline"
                    className="sm:w-auto h-10 border-primary/20 text-primary hover:bg-primary/5 cursor-pointer"
                  >
                    <a
                      href="https://my.lemonsqueezy.com/billing"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Manage Subscription
                    </a>
                  </Button>
                </div>
              </div>
            ) : status === "expired" ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-muted/40 p-4 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">
                      Subscription Expired
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {statusInfo.description}
                    </p>
                  </div>
                  <Button
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="sm:w-auto h-10 cursor-pointer"
                  >
                    <Sparkles className="mr-2 size-4" />
                    Renew Subscription
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-muted/40 p-4 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">Free Plan</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Save up to 25 videos and create up to 3 custom
                      collections.
                    </p>
                  </div>
                  <Button
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="sm:w-auto cursor-pointer"
                  >
                    Upgrade to Pro
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Preferences Block (Placeholder) */}
        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>
              Customize your Pocketed experience.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
              <div className="flex items-center gap-3">
                <Palette className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Appearance</p>
                  <p className="text-sm text-muted-foreground">
                    Light, dark, or system default
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" disabled>
                Coming Soon
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
              <div className="flex items-center gap-3">
                <Bell className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Notifications</p>
                  <p className="text-sm text-muted-foreground">
                    Manage email alerts
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" disabled>
                Coming Soon
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="border-destructive/20 bg-destructive/5">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>
              Log out of your account on this device.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="destructive"
              onClick={signOut}
              className="gap-2 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Log Out
            </Button>
          </CardContent>
        </Card>
      </div>

      <PremiumUpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
      />
    </main>
  );
}
