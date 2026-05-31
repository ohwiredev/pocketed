import useSWR from "swr";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";
import type { Category } from "@/types/category";

export function useCategories() {
  const { session, isInitialized } = useAuth();
  const user = session?.user;

  const { data, error, isLoading, mutate } = useSWR<Category[]>(
    isInitialized && user ? ["categories", user.id] : null,
    async () => {
      const { data, error: fetchError } = await supabase
        .from("categories")
        .select("*")
        .eq("user_id", user?.id)
        .order("created_at", { ascending: true });

      if (fetchError) throw fetchError;
      return data as Category[];
    },
    {
      revalidateOnFocus: false,
    },
  );

  const addCategory = async (label: string) => {
    if (!user) throw new Error("Not authenticated");

    try {
      const { data: newCategory, error: insertError } = await supabase
        .from("categories")
        .insert([{ user_id: user.id, label }])
        .select()
        .single();

      if (insertError) throw insertError;

      mutate((prev) => [...(prev || []), newCategory], false);
      return newCategory;
    } catch (err: any) {
      console.error("Failed to add category", err.message);
      throw err;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from("categories")
        .delete()
        .eq("id", id);

      if (deleteError) throw deleteError;

      mutate((prev) => prev?.filter((c) => c.id !== id), false);
    } catch (err: any) {
      console.error("Failed to delete category", err.message);
      throw err;
    }
  };

  return {
    categories: data || [],
    loading: isLoading,
    error: error?.message || null,
    addCategory,
    deleteCategory,
    refresh: mutate,
  };
}
