CREATE POLICY "Users can update own attachments"
ON public.document_attachments
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);