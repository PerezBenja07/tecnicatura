// ============================================
// VISTA MATERIAS (materias.js)
// Grid con el estado (semáforo) de cada materia,
// alta/edición con modal, detalle de materia
// (tareas + archivos) y upload de archivos.
// ============================================

const MateriasView = {
  materias: [],
  materiaActivaId: null,
  materiaEditandoId: null,
  inicializado: false,

  inicializar() {
    if (this.inicializado) return;
    this.inicializado = true;

    document.getElementById('detalleBackBtn').addEventListener('click', () => this.volverLista());

    document.getElementById('agregarMateriaBtn').addEventListener('click', () => this.abrirModal());
    document.getElementById('materiaModalCancel').addEventListener('click', () => this.cerrarModal());
    document.getElementById('materiaModalOk').addEventListener('click', () => this.guardarModalMateria());
    document.getElementById('modalMateriaNombre').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.guardarModalMateria();
      }
    });

    document.getElementById('tareaForm').addEventListener('submit', (e) => this.agregarTarea(e));
    document.getElementById('subirBtn').addEventListener('click', () => this.subirArchivo());
    document.getElementById('detalleGuardarBtn').addEventListener('click', () => this.guardarMateria());
    document.getElementById('detalleEliminarBtn').addEventListener('click', () => this.eliminarMateria());
  },

  setDatos(materias) {
    this.materias = materias || [];
    this.renderGrid();
    if (this.materiaActivaId) this.renderDetalle();
  },

  renderGrid() {
    const contenedor = document.getElementById('materiasGrid');

    if (this.materias.length === 0) {
      contenedor.innerHTML = estadoVacio('📚', 'Todavía no cargaste materias.<br>Tocá "Agregar materia".');
      return;
    }

    contenedor.innerHTML = this.materias.map((m) => {
      const sem = tipoSemaforo(m.tareas);
      const info = SEMAFORO_INFO[sem];
      const pendientes = (m.tareas || []).filter((t) => !t.completada).length;
      const archivos = (m.archivos || []).length;
      const cuatrimestre = m.cuatrimestre != null ? m.cuatrimestre + 'º Cuatrimestre' : 'Sin cuatrimestre';

      return (
        '<div class="materia-card sem-' + sem + '" data-materia="' + m.id + '">' +
          '<div class="materia-card-top">' +
            '<div class="materia-semaforo ' + sem + '" title="' + info.texto + '">' + info.emoji + '</div>' +
            '<div class="materia-avatar">' + emojiMateria(m.nombre) + '</div>' +
          '</div>' +
          '<div class="materia-nombre">' + escapeHTML(m.nombre) + '</div>' +
          '<div class="materia-meta">' + cuatrimestre + '</div>' +
          '<div class="materia-badges">' +
            '<span class="badge sem ' + sem + '">' + info.texto + '</span>' +
            '<span class="badge estado ' + (m.estado || 'Cursando') + '">' + escapeHTML(m.estado || 'Cursando') + '</span>' +
            '<span class="badge">' + pendientes + ' pend.</span>' +
            '<span class="badge">' + archivos + ' arch.</span>' +
          '</div>' +
          '<button type="button" class="materia-edit-btn" data-editar="' + m.id + '">✏️ Editar</button>' +
        '</div>'
      );
    }).join('');

    contenedor.querySelectorAll('.materia-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-editar]')) return;
        this.abrirMateria(card.dataset.materia);
      });
    });
    contenedor.querySelectorAll('[data-editar]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const m = this.materias.find((x) => x.id === btn.dataset.editar);
        this.abrirModal(m);
      });
    });
  },

  // ---------- Modal agregar / editar materia ----------
  abrirModal(materia) {
    this.materiaEditandoId = materia ? materia.id : null;
    document.getElementById('materiaModalTitulo').textContent = materia ? 'Editar materia' : 'Agregar materia';
    document.getElementById('modalMateriaNombre').value = materia ? materia.nombre : '';
    document.getElementById('modalMateriaCuatrimestre').value =
      materia && materia.cuatrimestre != null ? String(materia.cuatrimestre) : '';
    document.getElementById('modalMateriaEstado').value = materia ? (materia.estado || 'Cursando') : 'Cursando';
    const msg = document.getElementById('materiaModalMsg');
    msg.textContent = '';
    msg.classList.remove('ok');
    document.getElementById('materiaModalOk').textContent = materia ? 'Guardar cambios' : 'Agregar materia';
    document.getElementById('materiaModal').hidden = false;
    document.getElementById('modalMateriaNombre').focus();
  },

  cerrarModal() {
    this.materiaEditandoId = null;
    document.getElementById('materiaModal').hidden = true;
  },

  async guardarModalMateria() {
    const msg = document.getElementById('materiaModalMsg');
    const btn = document.getElementById('materiaModalOk');
    const nombre = document.getElementById('modalMateriaNombre').value.trim();
    const cuatrimestreRaw = document.getElementById('modalMateriaCuatrimestre').value;
    const estado = document.getElementById('modalMateriaEstado').value;

    msg.textContent = '';
    msg.classList.remove('ok');
    if (!nombre) {
      msg.textContent = 'Escribí el nombre de la materia.';
      return;
    }
    const cuatrimestre = cuatrimestreRaw ? parseInt(cuatrimestreRaw, 10) : null;

    btn.disabled = true;
    try {
      if (this.materiaEditandoId) {
        await Api.actualizarMateria(this.materiaEditandoId, { nombre, cuatrimestre, estado });
      } else {
        await Api.crearMateria({ nombre, cuatrimestre, estado });
      }
      this.cerrarModal();
      await App.refrescarDatos();
    } catch (err) {
      msg.textContent = 'Error: ' + err.message;
    } finally {
      btn.disabled = false;
    }
  },

  // ---------- Detalle ----------
  abrirMateria(id) {
    this.materiaActivaId = id;
    ['detalleMsg', 'tareaMsg', 'subirMsg'].forEach((nombre) => {
      const el = document.getElementById(nombre);
      el.textContent = '';
      el.classList.remove('ok');
    });
    this.renderDetalle();
    App.mostrarPantalla('detalleScreen');
  },

  volverLista() {
    this.materiaActivaId = null;
    App.mostrarPantalla('materiasScreen');
  },

  materiaActiva() {
    return this.materias.find((m) => m.id === this.materiaActivaId);
  },

  renderDetalle() {
    const m = this.materiaActiva();
    if (!m) return;

    const sem = tipoSemaforo(m.tareas);
    const info = SEMAFORO_INFO[sem];
    document.getElementById('detalleSemaforo').textContent = info.emoji + ' ' + info.texto;
    document.getElementById('detalleSemaforo').className = 'detalle-semaforo ' + sem;
    document.getElementById('detalleTitulo').textContent = m.nombre;

    document.getElementById('detalleNombre').value = m.nombre || '';
    document.getElementById('detalleCuatrimestre').value = m.cuatrimestre != null ? String(m.cuatrimestre) : '';
    document.getElementById('detalleEstado').value = m.estado || 'Cursando';
    const dm = document.getElementById('detalleMsg');
    dm.textContent = '';
    dm.classList.remove('ok');

    this.renderTareas(m.tareas);
    this.renderArchivos(m.archivos);
  },

  async guardarMateria() {
    const m = this.materiaActiva();
    if (!m) return;
    const msg = document.getElementById('detalleMsg');
    msg.textContent = '';
    const cuatrimestreRaw = document.getElementById('detalleCuatrimestre').value;
    const nombre = document.getElementById('detalleNombre').value.trim();
    if (!nombre) {
      msg.textContent = 'Escribí el nombre de la materia.';
      return;
    }
    try {
      await Api.actualizarMateria(m.id, {
        nombre: nombre,
        cuatrimestre: cuatrimestreRaw ? parseInt(cuatrimestreRaw, 10) : null,
        estado: document.getElementById('detalleEstado').value
      });
      await App.refrescarDatos();
      msg.textContent = 'Materia actualizada.';
      msg.classList.add('ok');
    } catch (err) {
      msg.textContent = 'Error: ' + err.message;
    }
  },

  async eliminarMateria() {
    const m = this.materiaActiva();
    if (!m) return;
    confirmarAccion('Eliminar materia', 'Se borran la materia, sus tareas y archivos. ¿Seguro?', async () => {
      try {
        for (const a of (m.archivos || [])) {
          if (a.url_supabase) await AppStorage.eliminar(a.url_supabase).catch(() => {});
        }
        await Api.eliminarMateria(m.id);
        this.materiaActivaId = null;
        await App.refrescarDatos();
        App.mostrarPantalla('materiasScreen');
      } catch (err) {
        document.getElementById('detalleMsg').textContent = 'Error: ' + err.message;
      }
    });
  },

  // ---------- Tareas ----------
  renderTareas(tareas) {
    const lista = tareas || [];
    const contenedor = document.getElementById('tareasList');

    if (lista.length === 0) {
      contenedor.innerHTML = estadoVacio('✅', 'Sin tareas todavía.<br>Agregalas con el formulario de arriba.');
      return;
    }

    const ordenadas = lista.slice().sort((a, b) => {
      if (a.completada !== b.completada) return a.completada ? 1 : -1;
      return 0;
    });

    contenedor.innerHTML = ordenadas.map((t) => {
      const vencida = !t.completada && t.fecha_limite && t.fecha_limite < hoyISO();
      return (
        '<div class="tarea-row ' + (t.completada ? 'completada' : '') + '">' +
          '<label class="tarea-check">' +
            '<input type="checkbox" data-tarea="' + t.id + '" ' + (t.completada ? 'checked' : '') + '>' +
            '<span class="tarea-titulo">' + escapeHTML(t.titulo) + '</span>' +
          '</label>' +
          '<div class="tarea-right">' +
            (t.fecha_limite
              ? '<span class="tarea-fecha ' + (vencida ? 'vencida' : '') + '">' + fechaCorta(t.fecha_limite) + (vencida ? ' ⚠' : '') + '</span>'
              : '') +
            '<button type="button" class="icon-btn" data-tarea-del="' + t.id + '" aria-label="Borrar tarea">✕</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    contenedor.querySelectorAll('input[data-tarea]').forEach((chk) => {
      chk.addEventListener('change', () => this.cambiarTarea(chk.dataset.tarea, chk.checked));
    });
    contenedor.querySelectorAll('[data-tarea-del]').forEach((btn) => {
      btn.addEventListener('click', () => this.borrarTarea(btn.dataset.tareaDel));
    });
  },

  async cambiarTarea(id, completada) {
    try {
      await Api.toggleTarea(id, completada);
      await App.refrescarDatos();
    } catch (err) {
      document.getElementById('tareaMsg').textContent = 'Error: ' + err.message;
    }
  },

  async borrarTarea(id) {
    confirmarAccion('Borrar tarea', '¿Seguro que querés borrar esta tarea?', async () => {
      try {
        await Api.eliminarTarea(id);
        await App.refrescarDatos();
      } catch (err) {
        document.getElementById('tareaMsg').textContent = 'Error: ' + err.message;
      }
    });
  },

  async agregarTarea(e) {
    e.preventDefault();
    const m = this.materiaActiva();
    if (!m) return;
    const msg = document.getElementById('tareaMsg');
    const titulo = document.getElementById('tareaTitulo').value.trim();
    const fecha = document.getElementById('tareaFecha').value;

    msg.textContent = '';
    if (!titulo) {
      msg.textContent = 'Escribí el título de la tarea.';
      return;
    }
    try {
      await Api.crearTarea(m.id, { titulo, fecha_limite: fecha || null });
      e.target.reset();
      await App.refrescarDatos();
    } catch (err) {
      msg.textContent = 'Error: ' + err.message;
    }
  },

  // ---------- Archivos / Upload ----------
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

  async subirArchivo() {
    const m = this.materiaActiva();
    if (!m) return;
    const input = document.getElementById('archivoInput');
    const msg = document.getElementById('subirMsg');
    const btn = document.getElementById('subirBtn');

    const file = input.files && input.files[0];
    msg.textContent = '';
    if (!file) {
      msg.textContent = 'Elegí un archivo primero.';
      return;
    }
    const tipo = this.detectarTipo(file);
    if (!tipo) {
      msg.textContent = 'Formato no permitido. Subí imagen, video o PDF.';
      input.value = '';
      return;
    }

    btn.disabled = true;
    msg.textContent = 'Subiendo...';
    msg.classList.remove('ok');
    try {
      const ruta = await AppStorage.subir(m.id, file);
      await Api.crearArchivo(m.id, {
        nombre_archivo: file.name,
        tipo_archivo: tipo,
        url_supabase: ruta
      });
      input.value = '';
      msg.textContent = 'Archivo subido correctamente.';
      msg.classList.add('ok');
      await App.refrescarDatos();
    } catch (err) {
      msg.textContent = 'Error al subir: ' + err.message;
    } finally {
      btn.disabled = false;
    }
  },

  renderArchivos(archivos) {
    const lista = archivos || [];
    const contenedor = document.getElementById('archivosList');

    if (lista.length === 0) {
      contenedor.innerHTML = estadoVacio('🖼️', 'Sin archivos. Subí imagen, video o PDF.');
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
    const contenedor = document.querySelector('.archivo-item[data-archivo="' + a.id + '"] .archivo-body');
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
    const m = this.materiaActiva();
    const archivo = (m.archivos || []).find((a) => a.id === id);
    if (!archivo) return;
    confirmarAccion('Borrar archivo', '¿Seguro que querés borrar este archivo?', async () => {
      try {
        if (archivo.url_supabase) await AppStorage.eliminar(archivo.url_supabase).catch(() => {});
        await Api.eliminarArchivo(id);
        await App.refrescarDatos();
      } catch (err) {
        document.getElementById('subirMsg').textContent = 'Error: ' + err.message;
      }
    });
  }
};
