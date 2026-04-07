import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://amomynixbsatalbbnpsq.supabase.co'
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFtb215bml4YnNhdGFsYmJucHNxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NTEzMzg4NywiZXhwIjoyMDkwNzA5ODg3fQ.KsN4yaaYxpwF5OMIbc5fo7psRcYIbmSmeGufpMNnIzk'

const adminAuthClient = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function checkUserStatus() {
  const { data: usersData, error: listError } = await adminAuthClient.auth.admin.listUsers()
  
  if (listError) {
    console.error('Errore lettura utenti:', listError.message)
    return
  }

  const user = usersData.users.find(u => u.email === 'federico1983@hotmail.it')
  
  if (!user) {
    console.log('Utente non trovato nel database auth')
    return
  }

  console.log('--- STATO UTENTE ---')
  console.log('Email confermata in data:', user.email_confirmed_at ? user.email_confirmed_at : 'NON CONFERMATA')
  console.log('Ultimo accesso:', user.last_sign_in_at)
  console.log('Utente completo:', JSON.stringify(user, null, 2))
}

checkUserStatus()