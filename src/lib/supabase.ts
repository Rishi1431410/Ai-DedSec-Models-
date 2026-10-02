import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zacguqlarvzekeljgnqt.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InphY2d1cWxhcnZ6ZWtlbGpnbnF0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg4NTQ4NzYsImV4cCI6MjEwNDQzMDg3Nn0.hpjSS_gX3P2xod4BwiGop6ncMg15abNdX6dS9QVs-T8';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
