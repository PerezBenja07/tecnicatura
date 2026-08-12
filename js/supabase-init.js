// ============================================
// CARGA DEL SDK DE SUPABASE + CREACIÓN DEL CLIENTE
// Carga @supabase/supabase-js v2 desde CDN, con respaldo
// (si jsdelivr falla, prueba con unpkg).
// Al terminar deja el cliente en window.db y arranca la app.
// persistSession=false: al entrar siempre se pide la contraseña
// (la sesión no sobrevive a recargar la página).
// ============================================
(function () {
  function iniciar() {
    window.db = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
      auth: { persistSession: false }
    });
    if (typeof window.iniciarApp === 'function') {
      window.iniciarApp();
    }
  }

  function mostrarErrorCarga() {
    var m = document.getElementById('authMessage');
    if (m) m.textContent = 'No se pudo cargar Supabase. Revisá tu conexión a internet.';
  }

  if (window.supabase) {
    iniciar();
  } else {
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    s.onload = iniciar;
    s.onerror = function () {
      var s2 = document.createElement('script');
      s2.src = 'https://unpkg.com/@supabase/supabase-js@2';
      s2.onload = iniciar;
      s2.onerror = mostrarErrorCarga;
      document.head.appendChild(s2);
    };
    document.head.appendChild(s);
  }
})();
