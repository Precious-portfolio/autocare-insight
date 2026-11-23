import { createClient } from "@supabase/supabase-js";

// Public values only. NEVER put the service_role key here.
const SUPABASE_URL = "https://fhffgncxwgfarlwesjwl.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Y8Hr01IwTA6PpCjQB7-NEw_qeqUX5sW";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
export const FUNCTIONS_URL = `${SUPABASE_URL}/functions/v1`;
