import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "./useAuth";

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
