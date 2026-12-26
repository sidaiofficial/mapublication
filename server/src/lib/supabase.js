import { createClient } from '@supabase/supabase-js';
import { env, useSupabase } from '../config/env.js';

export const supabaseAdmin = useSupabase
  ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;
