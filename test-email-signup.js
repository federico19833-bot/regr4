import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://amomynixbsatalbbnpsq.supabase.co'
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFtb215bml4YnNhdGFsYmJucHNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUxMzM4ODcsImV4cCI6MjA5MDcwOTg4N30.3V0EMdSuHqKtvGZSPnYGoehtD9DVXoGiYJWW63FjUNA'

const supabase = createClient(supabaseUrl, supabaseKey)

async function testSignupEmail() {
  // Nota: questo utente esiste già, quindi dobbiamo forzare un invio
  // tramite la funzione resend() per mandare nuovamente l'email di conferma (magic link / OTP)
  const { data, error } = await supabase.auth.resend({
    type: 'signup',
    email: 'federico19833@gmail.com',
    options: {
      emailRedirectTo: 'http://localhost:8081/'
    }
  })

  if (error) {
    console.error('Errore:', error.message)
  } else {
    console.log('Email di CONFERMA REGISTRAZIONE inviata con successo a federico19833@gmail.com!')
  }
}

testSignupEmail()