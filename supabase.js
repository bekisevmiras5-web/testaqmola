const SUPABASE_URL = "https://grvdvauktgoujjjbgjfi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ewI_POOWMNmMTOLNzW2X-A_seBHKX1e";

window.aqmolaSupabase = null;

if (!window.supabase || typeof window.supabase.createClient !== "function") {
  console.error(
    "Supabase JS не загружен. Проверьте подключение CDN перед supabase.js."
  );
} else if (!SUPABASE_URL.startsWith("https://") || !SUPABASE_PUBLISHABLE_KEY) {
  console.error("Неверно указаны SUPABASE_URL или SUPABASE_PUBLISHABLE_KEY.");
} else {
  try {
    window.aqmolaSupabase = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY
    );
  } catch (error) {
    console.error("Не удалось инициализировать Supabase:", error);
  }
}
