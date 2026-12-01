const SUPABASE_URL = "https://grvdvauktgoujjjbgjfi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ewI_POOWMNmMTOLNzW2X-A_seBHKX1e";

if (!window.supabase || typeof window.supabase.createClient !== "function") {
  console.error("Supabase JS не загружен. Проверьте подключение к CDN.");
  window.aqmolaSupabase = null;
} else {
  window.aqmolaSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );
}
