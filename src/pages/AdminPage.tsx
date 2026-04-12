import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, Shield, Users, Save, ScanText, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { supabase } from "@/integrations/supabase/client";
import { isConfiguredAdminOwnerEmail } from "@/lib/admin-access";
import { useOcrExtract } from "@/hooks/useOcrExtract";

interface AdminUser {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  profile: { display_name: string | null; bio: string | null } | null;
  roles: string[];
}

const AdminPage = () => {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: adminCheckLoading } = useIsAdmin();
  const navigate = useNavigate();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [query, setQuery] = useState("");
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [noteContent, setNoteContent] = useState("");
  const [noteId, setNoteId] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);
  const { extractTextFromFile, extracting } = useOcrExtract();

  useEffect(() => {
    if (authLoading || adminCheckLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    if (!isAdmin) navigate("/");
  }, [user, authLoading, adminCheckLoading, isAdmin, navigate]);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const { data, error } = await supabase.rpc("get_all_users_for_admin");
      if (error) {
        throw error;
      }
      if (data) {
        setUsers(data as unknown as AdminUser[]);
      }
    } catch (e) {
      console.error(e);
      toast.error("Errore nel caricamento utenti");
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
      
      // Fetch personal admin note
      if (user?.id) {
        supabase
          .from("admin_notes")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle()
          .then(({ data, error }) => {
            if (!error && data) {
              setNoteContent(data.content || "");
              setNoteId(data.id);
            }
          });
      }
    }
  }, [isAdmin, fetchUsers, user?.id]);

  const saveAdminNote = async () => {
    if (!user?.id) return;
    setSavingNote(true);
    try {
      if (noteId) {
        const { error } = await supabase
          .from("admin_notes")
          .update({ content: noteContent, updated_at: new Date().toISOString() })
          .eq("id", noteId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("admin_notes")
          .insert({ user_id: user.id, content: noteContent })
          .select()
          .single();
        if (error) throw error;
        if (data) setNoteId(data.id);
      }
      toast.success("Note salvate correttamente!");
    } catch (e) {
      toast.error("Errore durante il salvataggio delle note");
      console.error(e);
    } finally {
      setSavingNote(false);
    }
  };

  const deleteUser = async () => {
    if (!userToDelete) return;
    setDeleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-users?action=delete`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({ userId: userToDelete.id }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Errore eliminazione");
      setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id));
      toast.success(`Utente ${userToDelete.email} eliminato`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Errore durante l'eliminazione");
    } finally {
      setDeleting(false);
      setUserToDelete(null);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const email = u.email?.toLowerCase() ?? "";
      const name = u.profile?.display_name?.toLowerCase() ?? "";
      return email.includes(q) || name.includes(q);
    });
  }, [users, query]);

  if (authLoading || adminCheckLoading || !user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 pt-12 sm:pt-14">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}> 
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <Users className="w-6 h-6 text-primary" />
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">Dashboard iscritti</h1>
          <Button variant="outline" size="sm" className="ml-auto" onClick={fetchUsers} disabled={loadingUsers}>
            {loadingUsers ? <Loader2 className="w-4 h-4 animate-spin" /> : "Aggiorna"}
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca per email o nome"
            className="sm:max-w-sm"
          />
          <div className="text-xs text-muted-foreground sm:ml-auto">
            Totale: <span className="font-medium text-foreground">{filteredUsers.length}</span>
          </div>
        </div>

        {loadingUsers ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="border border-border rounded-xl overflow-hidden bg-card">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead className="hidden sm:table-cell">Nome</TableHead>
                    <TableHead className="hidden md:table-cell">Ruolo</TableHead>
                    <TableHead className="hidden lg:table-cell">Registrato</TableHead>
                    <TableHead className="hidden lg:table-cell">Ultimo accesso</TableHead>
                    <TableHead className="w-[60px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === user?.id;
                    const isAdminUser = u.roles.includes("admin") || isConfiguredAdminOwnerEmail(u.email);
                    return (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium text-sm max-w-[220px] truncate">{u.email}</TableCell>
                        <TableCell className="hidden sm:table-cell text-sm">{u.profile?.display_name || "—"}</TableCell>
                        <TableCell className="hidden md:table-cell">
                          {isAdminUser ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                              <Shield className="w-3 h-3" /> Admin
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">User</span>
                          )}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                          {new Date(u.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                          {u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleString() : "—"}
                        </TableCell>
                        <TableCell>
                          {!isSelf && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              title="Elimina utente"
                              onClick={() => setUserToDelete(u)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-sm text-muted-foreground py-10 text-center">
                        Nessun iscritto trovato
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        <div className="mt-12 bg-card border border-border rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Aggiornamenti e Note</h2>
              <p className="text-sm text-muted-foreground mt-1">Usa questo spazio per segnarti gli aggiornamenti da fare o eventuali bug riscontrati. (Visibile solo a te, anche in Home)</p>
            </div>
            <Button onClick={saveAdminNote} disabled={savingNote} className="w-full sm:w-auto shrink-0">
              {savingNote ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              Salva Note
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = "image/*,application/pdf";
                input.onchange = async (e: Event) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (file) {
                    const text = await extractTextFromFile(file);
                    if (text) {
                      setNoteContent((prev) => prev ? `${prev}\n\n${text}` : text);
                    }
                  }
                };
                input.click();
              }}
              disabled={extracting}
              className="w-full sm:w-auto shrink-0"
            >
              {extracting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ScanText className="w-4 h-4 mr-2" />}
              Estrai da foto
            </Button>
          </div>
          <Textarea 
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Esempio: Controllare il caricamento PDF su Safari, aggiornare i testi della Privacy Policy..."
            className="min-h-[200px] resize-y"
          />
        </div>

      </div>

      <AlertDialog open={!!userToDelete} onOpenChange={(open) => { if (!open) setUserToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminare l'utente?</AlertDialogTitle>
            <AlertDialogDescription>
              Stai per eliminare definitivamente l'account di{" "}
              <span className="font-semibold text-foreground">{userToDelete?.email}</span>.
              <br />
              Tutti i suoi dati (documenti, firme, deleghe) verranno cancellati. Questa azione è irreversibile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteUser}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
              Elimina utente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminPage;
