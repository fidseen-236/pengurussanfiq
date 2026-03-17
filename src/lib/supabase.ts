import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://wyeqwyoffpmuubtzdiby.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind5ZXF3eW9mZnBtdXVidHpkaWJ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM3NTgxNjQsImV4cCI6MjA4OTMzNDE2NH0.U73PRxApvZdXsN4XehK5kl54qd5jIs2thmRQBJ229lE';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
