-- Aggiungi trigger per aggiornare la colonna updated_at sulla tabella documents
CREATE TRIGGER update_documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Aggiungi trigger per aggiornare la colonna updated_at sulla tabella admin_notes
CREATE TRIGGER update_admin_notes_updated_at
  BEFORE UPDATE ON public.admin_notes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Aggiungi policy per consentire l'UPDATE sulle proprie firme
CREATE POLICY "Users can update own signatures" ON public.signatures
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
