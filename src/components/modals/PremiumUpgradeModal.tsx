import { ArrowUp, Loader2 } from "lucide-react";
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

export default function PremiumUpgradeModal({
  isOpen,
  onClose,
  triggerSource = "videos",
}: PremiumUpgradeModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "annual">(
    "annual",
  );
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
      <ResponsiveModalContent className="sm:max-w-[420px] p-0 overflow-hidden border border-border/80 bg-background/98 backdrop-blur-md shadow-2xl rounded-2xl">
        <div className="p-8 space-y-6">
          <ResponsiveModalHeader className="text-center space-y-3">
            <ResponsiveModalTitle className="text-3xl font-extrabold tracking-tight text-foreground text-center">
              Unlock all Features
            </ResponsiveModalTitle>
            <div className="space-y-1">
              <h3 className="font-bold text-lg text-foreground">
                Pro Personal
              </h3>
              <ResponsiveModalDescription className="text-sm text-muted-foreground">
                {isSavingLimit
                  ? "Unlock unlimited video saves and custom folders"
                  : "Enjoy all exclusive features without limitations"}
              </ResponsiveModalDescription>
            </div>
          </ResponsiveModalHeader>

          {/* Pricing Options */}
          <div className="space-y-3">
            {/* Annual Plan Card */}
            <button
              type="button"
              onClick={() => setSelectedPlan("annual")}
              className={`w-full relative flex items-center justify-between p-4 rounded-xl border-2 text-left transition-all duration-200 cursor-pointer outline-hidden focus-visible:ring-2 focus-visible:ring-primary/50 ${
                selectedPlan === "annual"
                  ? "border-black dark:border-white bg-secondary/5"
                  : "border-border/80 bg-card hover:bg-muted/10"
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Custom Radio Button */}
                <div
                  className={`size-5 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                    selectedPlan === "annual"
                      ? "border-black bg-black dark:border-white dark:bg-white"
                      : "border-border bg-transparent"
                  }`}
                >
                  {selectedPlan === "annual" && (
                    <div className="size-1.5 rounded-full bg-background" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground text-sm sm:text-base">
                      Annual Plan
                    </span>
                    <span className="inline-flex items-center rounded-full bg-secondary/10 px-2 py-0.5 text-[10px] font-bold text-secondary border border-secondary/20">
                      Save 35%
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    $3.25/month, billed annually
                  </p>
                </div>
              </div>

              <div className="text-right">
                <div className="flex items-baseline justify-end gap-0.5">
                  <span className="text-xl sm:text-2xl font-extrabold text-foreground">
                    $39.00
                  </span>
                  <span className="text-xs text-muted-foreground">/yr</span>
                </div>
              </div>
            </button>

            {/* Monthly Plan Card */}
            <button
              type="button"
              onClick={() => setSelectedPlan("monthly")}
              className={`w-full relative flex items-center justify-between p-4 rounded-xl border-2 text-left transition-all duration-200 cursor-pointer outline-hidden focus-visible:ring-2 focus-visible:ring-primary/50 ${
                selectedPlan === "monthly"
                  ? "border-black dark:border-white bg-secondary/5"
                  : "border-border/80 bg-card hover:bg-muted/10"
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Custom Radio Button */}
                <div
                  className={`size-5 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                    selectedPlan === "monthly"
                      ? "border-black bg-black dark:border-white dark:bg-white"
                      : "border-border bg-transparent"
                  }`}
                >
                  {selectedPlan === "monthly" && (
                    <div className="size-1.5 rounded-full bg-background" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground text-sm sm:text-base">
                      Monthly Plan
                    </span>
                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary border border-primary/20">
                      14-Day Trial
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Start free, cancel anytime
                  </p>
                </div>
              </div>

              <div className="text-right">
                <div className="flex items-baseline justify-end gap-0.5">
                  <span className="text-xl sm:text-2xl font-extrabold text-foreground">
                    $4.99
                  </span>
                  <span className="text-xs text-muted-foreground">/mo</span>
                </div>
              </div>
            </button>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <p className="text-xs text-center text-destructive font-medium bg-destructive/10 border border-destructive/20 rounded-lg p-2.5">
              {errorMsg}
            </p>
          )}

          {/* Action Button */}
          <div>
            <Button
              onClick={() => handleSubscribe(selectedPlan)}
              disabled={loadingVariant !== null}
              className="w-full transition-all duration-200 cursor-pointer shadow-xs active:scale-[0.98] text-sm flex items-center justify-center gap-2"
            >
              {loadingVariant !== null ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Redirecting...</span>
                </>
              ) : (
                <>
                  <ArrowUp className="size-4" strokeWidth={2.5} />
                  <span>
                    {selectedPlan === "monthly"
                      ? "Start 14-Day Free Trial"
                      : "Upgrade to Pro Personal"}
                  </span>
                </>
              )}
            </Button>
          </div>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
