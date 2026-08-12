// ============================================
// APP (app.js)
// Autenticación, navegación entre pantallas y
// coordinación del refresco de datos.
// ============================================

// ---------- Modal de confirmación (borrar cosas) ----------
let accionPendiente = null;

function confirmarAccion(titulo, texto, fn) {
  document.getElementById('confirmTitle').textContent = titulo;
  document.getElementById('confirmText').textContent = texto;
  accionPendiente = fn;
  document.getElementById('confirmModal').hidden = false;
}

// ---------- Modo oscuro (se guarda la preferencia) ----------
const ModoOscuro = {
  inicializar() {
    const btn = document.getElementById('temaBtn');
    if (!btn) return;
    const aplicar = () => {
      const oscuro = document.documentElement.classList.contains('dark');
      btn.textContent = oscuro ? '☀️' : '🌙';
      btn.setAttribute('aria-label', oscuro ? 'Activar modo claro' : 'Activar modo oscuro');
    };
    aplicar();
    btn.addEventListener('click', () => {
      document.documentElement.classList.toggle('dark');
      localStorage.setItem('tecnicatura_dark', document.documentElement.classList.contains('dark') ? '1' : '0');
      aplicar();
    });
  }
};

// ---------- Estado global de la app ----------
const App = {
  materias: [],
  pantallas: ['loginScreen', 'menuScreen', 'cuentaScreen', 'materiasScreen', 'detalleScreen', 'archivosScreen', 'calendarioScreen', 'exportarScreen'],
  inicializado: false,

  inicializar() {
    if (this.inicializado) return;
    this.inicializado = true;

    this.registrarEventosAuth();
    this.registrarNavegacion();
    this.registrarModal();
    MateriasView.inicializar();
    ArchivosView.inicializar();
    CalendarioView.inicializar();
    ExportarView.inicializar();
    ModoOscuro.inicializar();

    db.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        this.mostrarResetCard();
      } else if (session) {
        this.irMenu();
      } else {
        this.mostrarLogin();
      }
    });

    db.auth.getSession().then(({ data }) => {
      if (data.session) this.irMenu();
      else this.mostrarLogin();
    });
  },

  // ---------- Pantallas ----------
  mostrarPantalla(nombre) {
    this.pantallas.forEach((p) => {
      document.getElementById(p).hidden = p !== nombre;
    });
    // Menú inferior: se oculta en el login y marca la sección activa
    document.getElementById('bottomNav').hidden = nombre === 'loginScreen';
    this.marcarNavActivo(nombre);
    window.scrollTo(0, 0);
  },

  marcarNavActivo(nombre) {
    const mapeo = {
      menuScreen: 'menu',
      cuentaScreen: 'menu',
      materiasScreen: 'materias',
      detalleScreen: 'materias',
      archivosScreen: 'archivos',
      calendarioScreen: 'calendario',
      exportarScreen: 'menu'
    };
    const activo = mapeo[nombre];
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('activo', btn.dataset.nav === activo);
    });
  },

  mostrarLogin() {
    // Autocompleta el email guardado (la contraseña siempre se pide)
    const recordado = localStorage.getItem('tecnicatura_email');
    if (recordado) document.getElementById('authEmail').value = recordado;
    document.getElementById('authPassword').value = '';
    document.getElementById('authCard').hidden = false;
    document.getElementById('resetCard').hidden = true;
    this.mostrarPantalla('loginScreen');
  },

  irMenu() {
    this.mostrarPantalla('menuScreen');
  },

  async irCuenta() {
    this.mostrarPantalla('cuentaScreen');
    const msg = document.getElementById('cuentaPassMsg');
    msg.textContent = '';
    msg.classList.remove('ok');
    document.getElementById('passwordForm').reset();
    const { data } = await db.auth.getUser();
    document.getElementById('cuentaEmail').textContent = (data.user && data.user.email) || '';
  },

  irMaterias() {
    this.mostrarPantalla('materiasScreen');
    this.refrescarDatos().catch(() => {});
  },

  irArchivos() {
    ArchivosView.abrir();
    this.refrescarDatos().catch(() => {});
  },

  irCalendario() {
    CalendarioView.abrir();
    this.refrescarDatos().catch(() => {});
  },

  irExportar() {
    ExportarView.abrir();
    this.refrescarDatos().catch(() => {});
  },

  // ---------- Datos ----------
  async refrescarDatos() {
    this.materias = await Api.listarMaterias();
    MateriasView.setDatos(this.materias);
    ArchivosView.setDatos(this.materias);
    CalendarioView.setDatos(this.materias);
    ExportarView.setDatos(this.materias);
  },

  // ---------- Autenticación ----------
  registrarEventosAuth() {
    const emailInput = document.getElementById('authEmail');
    const passInput = document.getElementById('authPassword');
    const msg = document.getElementById('authMessage');
    const submitBtn = document.getElementById('authSubmit');
    const toggleBtn = document.getElementById('authToggle');

    // Autocompleta el email que quedó guardado
    const recordado = localStorage.getItem('tecnicatura_email');
    if (recordado) emailInput.value = recordado;

    let modo = 'login';

    const aplicarModo = () => {
      const title = document.getElementById('authTitle');
      const forgot = document.getElementById('authForgot');
      if (modo === 'login') {
        title.textContent = 'Iniciar sesión';
        submitBtn.textContent = 'Iniciar sesión';
        toggleBtn.textContent = '¿No tenés cuenta? Crear cuenta';
        toggleBtn.style.display = '';
        forgot.style.display = '';
      } else if (modo === 'register') {
        title.textContent = 'Crear cuenta';
        submitBtn.textContent = 'Crear cuenta';
        toggleBtn.textContent = '¿Ya tenés cuenta? Iniciar sesión';
        toggleBtn.style.display = '';
        forgot.style.display = 'none';
      } else {
        title.textContent = 'Recuperar contraseña';
        submitBtn.textContent = 'Enviar enlace';
        toggleBtn.style.display = 'none';
        forgot.style.display = 'none';
      }
      msg.textContent = '';
    };

    toggleBtn.addEventListener('click', () => {
      modo = modo === 'login' ? 'register' : 'login';
      aplicarModo();
    });

    document.getElementById('authForgot').addEventListener('click', () => {
      modo = 'forgot';
      aplicarModo();
    });

    submitBtn.addEventListener('click', async () => {
      const email = emailInput.value.trim();
      const password = passInput.value;
      msg.textContent = '';
      submitBtn.disabled = true;
      try {
        if (modo === 'forgot') {
          if (!email) {
            msg.textContent = 'Escribí tu correo.';
            return;
          }
          const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
          if (error) {
            msg.textContent = msjError(error);
            return;
          }
          localStorage.setItem('tecnicatura_email', email);
          msg.textContent = 'Te enviamos un enlace a tu correo. Revisá la bandeja de entrada.';
          msg.classList.add('ok');
          return;
        }
        if (!email || !password) {
          msg.textContent = 'Escribí tu correo y tu contraseña.';
          return;
        }
        if (modo === 'login') {
          const { error } = await db.auth.signInWithPassword({ email, password });
          if (error) {
            msg.textContent = msjError(error);
            return;
          }
        } else {
          const { data, error } = await db.auth.signUp({ email, password });
          if (error) {
            msg.textContent = msjError(error);
            return;
          }
          if (!data.session) {
            msg.textContent = 'Cuenta creada. Si el proyecto pide confirmar el correo, revisá tu email y después iniciá sesión.';
            msg.classList.add('ok');
            modo = 'login';
            aplicarModo();
            return;
          }
        }
        // Recuerda el email para que se autocomplete la próxima vez
        localStorage.setItem('tecnicatura_email', email);
      } catch (err) {
        msg.textContent = 'Error: ' + (err.message || err);
      } finally {
        submitBtn.disabled = false;
      }
    });

    // Mostrar/ocultar contraseña
    document.getElementById('authTogglePassword').addEventListener('click', () => {
      this.alternarPassword(passInput, document.getElementById('authTogglePassword'));
    });

    // ---------- Restablecer contraseña (link recibido por email) ----------
    document.getElementById('resetSubmit').addEventListener('click', async () => {
      const resetPass = document.getElementById('resetPassword');
      const resetMsg = document.getElementById('resetMessage');
      resetMsg.textContent = '';
      if (!resetPass.value) {
        resetMsg.textContent = 'Escribí tu nueva contraseña.';
        return;
      }
      document.getElementById('resetSubmit').disabled = true;
      try {
        const { error } = await db.auth.updateUser({ password: resetPass.value });
        if (error) {
          resetMsg.textContent = msjError(error);
          return;
        }
        await db.auth.signOut();
        resetPass.value = '';
        this.mostrarLogin();
        const am = document.getElementById('authMessage');
        am.textContent = 'Contraseña actualizada. Ahora iniciá sesión.';
        am.classList.add('ok');
      } catch (err) {
        resetMsg.textContent = 'Error: ' + (err.message || err);
      } finally {
        document.getElementById('resetSubmit').disabled = false;
      }
    });

    document.getElementById('resetBack').addEventListener('click', () => {
      this.mostrarLogin();
    });

    document.getElementById('resetTogglePassword').addEventListener('click', () => {
      this.alternarPassword(document.getElementById('resetPassword'), document.getElementById('resetTogglePassword'));
    });

    // ---------- Mi cuenta: cambiar contraseña ----------
    document.getElementById('passwordForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pass = document.getElementById('cuentaNuevaPass').value;
      const pass2 = document.getElementById('cuentaNuevaPass2').value;
      const passMsg = document.getElementById('cuentaPassMsg');
      passMsg.textContent = '';
      passMsg.classList.remove('ok');
      if (pass.length < 6) {
        passMsg.textContent = 'La contraseña debe tener al menos 6 caracteres.';
        return;
      }
      if (pass !== pass2) {
        passMsg.textContent = 'Las contraseñas no coinciden.';
        return;
      }
      const btn = e.target.querySelector('.add-btn');
      btn.disabled = true;
      try {
        const { error } = await db.auth.updateUser({ password: pass });
        if (error) {
          passMsg.textContent = msjError(error);
          return;
        }
        await db.auth.signOut();
        const am = document.getElementById('authMessage');
        am.textContent = 'Contraseña actualizada. Iniciá sesión con tu nueva contraseña.';
        am.classList.add('ok');
        this.mostrarLogin();
      } catch (err) {
        passMsg.textContent = 'Error: ' + (err.message || err);
      } finally {
        btn.disabled = false;
      }
    });

    this.mostrarResetCard = () => {
      document.getElementById('authCard').hidden = true;
      document.getElementById('resetCard').hidden = false;
      this.mostrarPantalla('loginScreen');
    };
  },

  alternarPassword(input, btn) {
    const esPassword = input.type === 'password';
    input.type = esPassword ? 'text' : 'password';
    btn.setAttribute('aria-label', esPassword ? 'Ocultar contraseña' : 'Mostrar contraseña');
  },

  // ---------- Navegación ----------
  registrarNavegacion() {
    document.getElementById('cuentaBtn').addEventListener('click', () => this.irCuenta());
    document.getElementById('cuentaBackBtn').addEventListener('click', () => this.irMenu());
    document.getElementById('cuentaLogoutBtn').addEventListener('click', async () => {
      await db.auth.signOut();
    });
    document.getElementById('materiasMenuBtn').addEventListener('click', () => this.irMenu());
    document.querySelectorAll('.menu-card').forEach((card) => {
      card.addEventListener('click', () => {
        const seccion = card.dataset.seccion;
        if (seccion === 'materias') this.irMaterias();
        else if (seccion === 'archivos') this.irArchivos();
        else if (seccion === 'calendario') this.irCalendario();
        else if (seccion === 'exportar') this.irExportar();
      });
    });

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const destino = btn.dataset.nav;
        if (destino === 'menu') this.irMenu();
        else if (destino === 'materias') this.irMaterias();
        else if (destino === 'archivos') this.irArchivos();
        else if (destino === 'calendario') this.irCalendario();
      });
    });
  },

  // ---------- Modal ----------
  registrarModal() {
    document.getElementById('confirmCancel').addEventListener('click', () => {
      accionPendiente = null;
      document.getElementById('confirmModal').hidden = true;
    });
    document.getElementById('confirmOk').addEventListener('click', () => {
      const fn = accionPendiente;
      accionPendiente = null;
      document.getElementById('confirmModal').hidden = true;
      if (fn) fn();
    });
  }
};

// Mensaje de error legible
function msjError(error) {
  const clave = (error && error.message) || String(error || '');
  const mapa = {
    'Invalid login credentials': 'Correo o contraseña incorrectos.',
    'Email not confirmed': 'Todavía no confirmaste tu correo.',
    'User already registered': 'Ya existe una cuenta con ese correo.',
    'Password should be at least 6 characters': 'La contraseña debe tener al menos 6 caracteres.',
    'Unable to validate email address': 'Ese correo no parece válido.'
  };
  for (const k in mapa) {
    if (clave.indexOf(k) !== -1) return mapa[k];
  }
  return clave;
}

// Lo llama supabase-init.js cuando el cliente queda listo
function iniciarApp() {
  App.inicializar();
}
window.iniciarApp = iniciarApp;
