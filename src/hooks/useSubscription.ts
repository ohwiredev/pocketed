import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "./useAuth";

export type SubscriptionStatus =
  | "inactive"
  | "active"
  | "on_trial"
  | "cancelled"
  | "expired";

export function useSubscription() {
  const { session } = useAuth();
  const [status, setStatus] = useState<string>("inactive");
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!session?.user?.id) {
      setStatus("inactive");
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);

    const fetchSubscription = async () => {
      try {
        const { data } = await supabase
          .from("user_subscriptions")
          .select("subscription_status")
          .eq("id", session.user.id)
          .maybeSingle();

        if (!isMounted) return;

        if (data) {
          setStatus(data.subscription_status || "inactive");
        } else {
          setStatus("inactive");
        }
      } catch (err) {
        console.error("Failed to fetch subscription status:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchSubscription();

    // Subscribe to real-time subscription changes with a completely unique channel name per hook instance
    const uniqueChannelName = `user_subscriptions_${session.user.id}_${Math.random()
      .toString(36)
      .substring(2, 9)}`;
    const channel = supabase
      .channel(uniqueChannelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_subscriptions",
          filter: `id=eq.${session.user.id}`,
        },
        (payload: any) => {
          if (isMounted && payload.new) {
            setStatus(payload.new.subscription_status || "inactive");
          }
        },
      )
      .subscribe();

    return () => {
      isMounted = false;
      channel.unsubscribe();
    };
  }, [session?.user?.id]);

  const isPro =
    status === "active" || status === "on_trial" || status === "cancelled";

  return {
    status,
    isPro,
    loading,
  };
}

export interface StatusDisplayInfo {
  label: string;
  description: string;
  dotClass: string;
  badgeClass: string;
}

const statusDisplayMap: Record<string, StatusDisplayInfo> = {
  active: {
    label: "Active",
    description: "Your Pro subscription is active.",
    dotClass: "bg-green-500",
    badgeClass:
      "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
  },
  on_trial: {
    label: "Trial",
    description: "You're currently on a free trial.",
    dotClass: "bg-primary",
    badgeClass: "bg-primary/10 text-primary border-primary/20",
  },
  cancelled: {
    label: "Cancelled",
    description:
      "Your subscription has been cancelled. You'll retain Pro access until the end of your billing period.",
    dotClass: "bg-amber-500",
    badgeClass:
      "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  },
  expired: {
    label: "Expired",
    description: "Your subscription has expired. Renew to regain Pro access.",
    dotClass: "bg-red-500",
    badgeClass:
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
  },
};

export function getStatusDisplayInfo(status: string): StatusDisplayInfo {
  return (
    statusDisplayMap[status] || {
      label: "Free",
      description:
        "Save up to 25 videos and create up to 3 custom collections.",
      dotClass: "bg-muted-foreground",
      badgeClass: "bg-muted/30 text-muted-foreground border-border",
    }
  );
}
