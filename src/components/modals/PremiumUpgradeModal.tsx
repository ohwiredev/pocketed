import { Check, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal";
import { supabase } from "@/lib/supabase";

interface PremiumUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  triggerSource?: "videos" | "collections";
}

const proFeatures = [
  "Unlimited video saves (remove 25-video limit)",
  "Unlimited folders & collections (remove 3-collection limit)",
  "AI auto tagging & smart search",
  "Priority metadata fetching",
  "No ads & early access to new features",
];

export default function PremiumUpgradeModal({
  isOpen,
  onClose,
  triggerSource = "videos",
}: PremiumUpgradeModalProps) {
  const [loadingVariant, setLoadingVariant] = useState<
    "monthly" | "annual" | null
  >(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubscribe = async (billingPeriod: "monthly" | "annual") => {
    setErrorMsg("");
    setLoadingVariant(billingPeriod);

    // Get Variant ID from Env Variables
    const variantId =
      billingPeriod === "monthly"
        ? import.meta.env.VITE_LEMON_SQUEEZY_MONTHLY_VARIANT_ID
        : import.meta.env.VITE_LEMON_SQUEEZY_ANNUAL_VARIANT_ID;

    if (!variantId) {
      setErrorMsg(
        "Billing configuration missing. Please check your environment variables.",
      );
      setLoadingVariant(null);
      return;
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("You must be logged in to subscribe.");
      }

      const redirectUrl = `${window.location.origin}/profile`;

      // Invoke create-lemon-checkout Edge Function
      const { data, error } = await supabase.functions.invoke(
        "create-lemon-checkout",
        {
          body: { variantId, redirectUrl },
        },
      );

      if (error) {
        throw new Error(error.message || "Failed to initiate billing session.");
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (data?.url) {
        // Redirect user to Lemon Squeezy Hosted Checkout
        window.location.href = data.url;
      } else {
        throw new Error("Billing service failed to return checkout page.");
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Billing failed. Please try again later.",
      );
      setLoadingVariant(null);
    }
  };

  const isSavingLimit = triggerSource === "videos";

  return (
    <ResponsiveModal open={isOpen} onOpenChange={onClose}>
      <ResponsiveModalContent className="sm:max-w-lg p-0 overflow-hidden border border-primary/20 bg-background/95 backdrop-blur-md">
        {/* Glowing Header Gradient */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-linear-to-r from-primary via-violet-500 to-primary animate-pulse" />

        <div className="p-6 pt-8 space-y-6">
          <ResponsiveModalHeader className="text-center space-y-2">
            <div className="mx-auto size-12 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 mb-2">
              <Sparkles className="size-6 text-primary" />
            </div>
            <ResponsiveModalTitle className="font-serif text-3xl tracking-tight text-foreground">
              {isSavingLimit
                ? "Unlock Unlimited Saves"
                : "Organize Without Limits"}
            </ResponsiveModalTitle>
            <ResponsiveModalDescription className="text-sm text-muted-foreground max-w-sm mx-auto">
              {isSavingLimit
                ? "You've saved 25 videos! Upgrade to Pocketed Pro to keep building your ultimate library."
                : "Free plans support up to 3 folders. Upgrade to Pro for unlimited custom collections."}
            </ResponsiveModalDescription>
          </ResponsiveModalHeader>

          {/* Features Checklist */}
          <div className="bg-muted/40 border rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              What's Included in Pocketed Pro
            </h4>
            <ul className="space-y-2.5">
              {proFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-3">
                  <div className="shrink-0 mt-0.5 size-4 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                    <Check className="size-2.5 text-primary" strokeWidth={3} />
                  </div>
                  <span className="text-sm font-medium text-foreground/90">
                    {feature}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <p className="text-xs text-center text-destructive font-medium bg-destructive/10 border border-destructive/20 rounded-lg p-2.5">
              {errorMsg}
            </p>
          )}

          {/* Pricing Options */}
          <div className="grid sm:grid-cols-2 gap-4">
            {/* Monthly Card */}
            <div className="relative rounded-2xl border border-border bg-card p-5 flex flex-col justify-between hover:border-primary/40 transition-colors">
              <div className="absolute top-3 right-3 rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary">
                14-Day Trial
              </div>
              <div className="space-y-1">
                <span className="text-sm text-muted-foreground font-medium">
                  Monthly Plan
                </span>
                <div className="flex items-baseline gap-0.5">
                  <span className="text-3xl font-bold text-foreground">
                    $4.99
                  </span>
                  <span className="text-xs text-muted-foreground">/mo</span>
                </div>
                <p className="text-xs text-muted-foreground pt-1">
                  Start with a 14-day free trial. Cancel anytime.
                </p>
              </div>
              <Button
                onClick={() => handleSubscribe("monthly")}
                disabled={loadingVariant !== null}
                className="w-full mt-4 h-10 cursor-pointer"
              >
                {loadingVariant === "monthly" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  "Try 14 days free"
                )}
              </Button>
            </div>

            {/* Annual Card */}
            <div className="relative rounded-2xl border-2 border-primary/30 bg-card p-5 flex flex-col justify-between hover:border-primary/60 transition-colors shadow-sm shadow-primary/5">
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-white tracking-wide uppercase">
                Save 35%
              </div>
              <div className="space-y-1 mt-1">
                <span className="text-sm text-muted-foreground font-medium">
                  Annual Plan
                </span>
                <div className="flex items-baseline gap-0.5">
                  <span className="text-3xl font-bold text-foreground">
                    $39.00
                  </span>
                  <span className="text-xs text-muted-foreground">/yr</span>
                </div>
                <p className="text-xs text-muted-foreground pt-1">
                  Equivalent to just $3.25/month. billed yearly.
                </p>
              </div>
              <Button
                onClick={() => handleSubscribe("annual")}
                disabled={loadingVariant !== null}
                variant="outline"
                className="w-full mt-4 h-10 border-primary/30 text-primary hover:bg-primary/5 cursor-pointer"
              >
                {loadingVariant === "annual" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  "Subscribe Annual"
                )}
              </Button>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={onClose}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Maybe later, keep free version
            </button>
          </div>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
