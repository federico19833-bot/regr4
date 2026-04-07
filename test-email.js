import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://amomynixbsatalbbnpsq.supabase.co'
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFtb215bml4YnNhdGFsYmJucHNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUxMzM4ODcsImV4cCI6MjA5MDcwOTg4N30.3V0EMdSuHqKtvGZSPnYGoehtD9DVXoGiYJWW63FjUNA'

const supabase = createClient(supabaseUrl, supabaseKey)

async function testEmail() {
  const { data, error } = await supabase.auth.resetPasswordForEmail(
    'federico19833@gmail.com',
    {
      redirectTo: 'http://localhost:8081/reset-password',
    }
  )

  if (error) {
    console.error('Errore:', error.message)
  } else {
    console.log('Email di recupero password inviata con successo a federico19833@gmail.com!')
  }
}

testEmail()
