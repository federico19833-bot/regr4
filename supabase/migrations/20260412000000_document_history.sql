-- Document history table: stores metadata of signed/downloaded documents per user
CREATE TABLE IF NOT EXISTS document_history (
  id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  doc_type    TEXT        NOT NULL DEFAULT 'documento_firmato',
  -- doc_type values: 'documento_firmato' | 'delega'
  template    TEXT,       -- template name for deleghe (e.g. 'Ritiro documenti')
  created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE document_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own history"
  ON document_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own history"
  ON document_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own history"
  ON document_history FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS document_history_user_id_idx ON document_history(user_id);
CREATE INDEX IF NOT EXISTS document_history_created_at_idx ON document_history(created_at DESC);
