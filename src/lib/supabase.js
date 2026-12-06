// Legacy import path.
//
// The pages and services in this project were written against a client called
// `supabase`. That client is now our own (src/lib/api.js → server/index.js), and
// nothing here talks to Supabase any more. The old name is kept as an alias so
// the rest of the code did not have to change.
import { api } from "./api";

export const supabase = api;
export const isSupabaseConfigured = true; // the backend is always "configured"
export default api;
