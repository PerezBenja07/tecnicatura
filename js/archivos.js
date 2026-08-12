// ============================================
// VISTA SUBIR ARCHIVOS (archivos.js)
// Sección del menú: elige una materia de las
// creadas y sube archivos (imagen, video o PDF).
// Reutiliza Api (tabla archivos) y AppStorage (bucket).
// ============================================

const ArchivosView = {
  materias: [],
  materiaActivaId: null,
  inicializado: false,

  inicializar() {
    if (this.inicializado) return;
    this.inicializado = true;
    document.getElementById('subirForm').addEventListener('submit', (e) => this.subirArchivos(e));
  },

  // Recibe las materias actualizadas y repinta la lista.
  // Si hay una materia seleccionada, también refresca sus archivos.
  setDatos(materias) {
    this.materias = materias || [];
    this.renderListaMaterias();
    if (this.materiaActivaId) {
      const m = this.materias.find((x) => x.id === this.materiaActivaId);
      if (m) this.renderArchivos(m.archivos);
    }
  },

  // Entra a la sección desde el menú
  abrir() {
    this.materiaActivaId = null;
    this.reset();
    this.renderListaMaterias();
    App.mostrarPantalla('archivosScreen');
  },

  reset() {
    document.getElementById('subirForm').hidden = true;
    document.getElementById('archivosSubidosCard').hidden = true;
    document.getElementById('subirArchivosMsg').textContent = '';
    document.getElementById('subirArchivoInput').value = '';
  },

  renderListaMaterias() {
    const contenedor = document.getElementById('archivosMateriasList');

    if (this.materias.length === 0) {
      contenedor.innerHTML = estadoVacio('📚', 'Todavía no creaste materias.<br>Agregalas en la sección Materias.');
      return;
    }

    contenedor.innerHTML = this.materias.map((m) => {
      const sem = tipoSemaforo(m.tareas);
      const info = SEMAFORO_INFO[sem];
      const cuatrimestre = m.cuatrimestre != null ? m.cuatrimestre + 'º Cuatrimestre' : 'Sin cuatrimestre';
      const activo = m.id === this.materiaActivaId;
      return (
        '<button type="button" class="archivo-materia' + (activo ? ' activo' : '') + '" data-materia="' + m.id + '">' +
          '<span class="archivo-materia-sem" title="' + info.texto + '">' + info.emoji + '</span>' +
          '<span class="archivo-materia-info">' +
            '<span class="archivo-materia-nombre">' + escapeHTML(m.nombre) + '</span>' +
            '<span class="archivo-materia-meta">' + cuatrimestre + ' · ' + escapeHTML(m.estado || 'Cursando') + ' · ' + info.texto + '</span>' +
          '</span>' +
          (activo ? '<span class="archivo-materia-check">✓</span>' : '') +
        '</button>'
      );
    }).join('');

    contenedor.querySelectorAll('.archivo-materia').forEach((btn) => {
      btn.addEventListener('click', () => this.seleccionarMateria(btn.dataset.materia));
    });
  },

  seleccionarMateria(id) {
    this.materiaActivaId = id;
    const m = this.materias.find((x) => x.id === id);
    if (!m) return;

    document.getElementById('subirMateriaTitulo').textContent = m.nombre;
    document.getElementById('subirArchivoInput').value = '';
    const msg = document.getElementById('subirArchivosMsg');
    msg.textContent = '';
    msg.classList.remove('ok');
    document.getElementById('subirForm').hidden = false;
    document.getElementById('archivosSubidosCard').hidden = false;
    this.renderListaMaterias();
    this.renderArchivos(m.archivos);
  },

  // ---------- Subida de archivos (puede ser más de uno a la vez) ----------
  detectarTipo(file) {
    const tipo = (file.type || '').toLowerCase();
    if (tipo.indexOf('image/') === 0) return 'imagen';
    if (tipo.indexOf('video/') === 0) return 'video';
    if (tipo === 'application/pdf') return 'pdf';
    const ext = (file.name || '').split('.').pop().toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].indexOf(ext) !== -1) return 'imagen';
    if (['mp4', 'webm', 'mov', 'm4v', 'ogv'].indexOf(ext) !== -1) return 'video';
    if (ext === 'pdf') return 'pdf';
    return null;
  },

  async subirArchivos(e) {
    e.preventDefault();
    const m = this.materias.find((x) => x.id === this.materiaActivaId);
    if (!m) return;

    const input = document.getElementById('subirArchivoInput');
    const msg = document.getElementById('subirArchivosMsg');
    const btn = document.getElementById('subirArchivosBtn');

    const files = input.files ? Array.from(input.files) : [];
    msg.textContent = '';
    msg.classList.remove('ok');
    if (files.length === 0) {
      msg.textContent = 'Elegí al menos un archivo.';
      return;
    }

    const permitidos = [];
    files.forEach((f) => {
      const tipo = this.detectarTipo(f);
      if (tipo) permitidos.push({ file: f, tipo: tipo });
    });
    if (permitidos.length === 0) {
      msg.textContent = 'Formato no permitido. Subí imagen, video o PDF.';
      input.value = '';
      return;
    }

    btn.disabled = true;
    msg.textContent = 'Subiendo ' + permitidos.length + ' archivo(s)...';
    let ok = 0;
    let errores = 0;

    for (const item of permitidos) {
      try {
        const ruta = await AppStorage.subir(m.id, item.file);
        await Api.crearArchivo(m.id, {
          nombre_archivo: item.file.name,
          tipo_archivo: item.tipo,
          url_supabase: ruta
        });
        ok++;
      } catch (err) {
        errores++;
      }
    }

    input.value = '';
    if (ok > 0) {
      msg.textContent = ok + ' archivo(s) subido(s).' + (errores ? ' Hubo ' + errores + ' error(es).' : '');
      msg.classList.add('ok');
      await App.refrescarDatos();
    } else {
      msg.textContent = 'No se pudo subir ningún archivo.';
    }
    btn.disabled = false;
  },

  // ---------- Listado y borrado de archivos ----------
  renderArchivos(archivos) {
    const lista = archivos || [];
    const contenedor = document.getElementById('archivosSubidosList');

    if (lista.length === 0) {
      contenedor.innerHTML = estadoVacio('📤', 'Sin archivos todavía.<br>Subí fotos, videos o PDFs de tus materias.');
      return;
    }

    contenedor.innerHTML = lista.map((a) => {
      const icono = a.tipo_archivo === 'imagen' ? '🖼️' : (a.tipo_archivo === 'video' ? '🎬' : '📄');
      return (
        '<div class="archivo-item" data-archivo="' + a.id + '">' +
          '<div class="archivo-header">' +
            '<span class="archivo-nombre">' + icono + ' ' + escapeHTML(a.nombre_archivo) + '</span>' +
            '<button type="button" class="icon-btn" data-archivo-del="' + a.id + '" aria-label="Borrar archivo">✕</button>' +
          '</div>' +
          '<div class="archivo-body cargando">Cargando...</div>' +
        '</div>'
      );
    }).join('');

    contenedor.querySelectorAll('[data-archivo-del]').forEach((btn) => {
      btn.addEventListener('click', () => this.borrarArchivo(btn.dataset.archivoDel));
    });
    lista.forEach((a) => this.cargarVistaArchivo(a));
  },

  async cargarVistaArchivo(a) {
    const contenedor = document.querySelector(
      '#archivosSubidosList .archivo-item[data-archivo="' + a.id + '"] .archivo-body'
    );
    if (!contenedor) return;
    try {
      const url = await AppStorage.urlFirmada(a.url_supabase, 3600);
      if (a.tipo_archivo === 'imagen') {
        contenedor.innerHTML = '<img src="' + url + '" alt="' + escapeHTML(a.nombre_archivo) + '" loading="lazy">';
      } else if (a.tipo_archivo === 'video') {
        contenedor.innerHTML = '<video controls preload="metadata" src="' + url + '"></video>';
      } else {
        contenedor.innerHTML =
          '<a class="pdf-link" href="' + url + '" target="_blank" rel="noopener">Abrir PDF</a>' +
          '<a class="pdf-link descargar" href="' + url + '" download="' + escapeHTML(a.nombre_archivo) + '">Descargar</a>';
      }
    } catch (err) {
      contenedor.textContent = 'No se pudo cargar el archivo.';
    }
  },

  async borrarArchivo(id) {
    const m = this.materias.find((x) => x.id === this.materiaActivaId);
    const archivo = (m && m.archivos || []).find((a) => a.id === id);
    if (!archivo) return;
    confirmarAccion('Borrar archivo', '¿Seguro que querés borrar este archivo?', async () => {
      try {
        if (archivo.url_supabase) await AppStorage.eliminar(archivo.url_supabase).catch(() => {});
        await Api.eliminarArchivo(id);
        await App.refrescarDatos();
      } catch (err) {
        document.getElementById('subirArchivosMsg').textContent = 'Error: ' + err.message;
      }
    });
  }
};
