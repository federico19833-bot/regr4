import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface DocumentHistoryEntry {
  id: string;
  name: string;
  doc_type: "documento_firmato" | "delega";
  template?: string | null;
  created_at: string;
}

export const useDocumentHistory = () => {
  const { user } = useAuth();

  const saveToHistory = useCallback(
    async (entry: Omit<DocumentHistoryEntry, "id" | "created_at">) => {
      if (!user) return;
      await supabase.from("document_history").insert({
        user_id: user.id,
        name: entry.name,
        doc_type: entry.doc_type,
        template: entry.template ?? null,
      });
    },
    [user]
  );

  const fetchHistory = useCallback(async (): Promise<DocumentHistoryEntry[]> => {
    if (!user) return [];
    const { data, error } = await supabase
      .from("document_history")
      .select("id, name, doc_type, template, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error || !data) return [];
    return data as DocumentHistoryEntry[];
  }, [user]);

  const deleteEntry = useCallback(async (id: string) => {
    await supabase.from("document_history").delete().eq("id", id);
  }, []);

  return { saveToHistory, fetchHistory, deleteEntry };
};
