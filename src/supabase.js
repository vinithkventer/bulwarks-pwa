import { createClient } from '@supabase/supabase-js'

const SUPA_URL = "https://awloilvmeenfensikiqm.supabase.co"
const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF3bG9pbHZtZWVuZmVuc2lraXFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU5MTExNTQsImV4cCI6MjA5MTQ4NzE1NH0.ZO-_6fwcYEijf8LqhzldL3pWmnU89V5XID-IdJbo6Bc"

export const supabase = createClient(SUPA_URL, SUPA_KEY)
