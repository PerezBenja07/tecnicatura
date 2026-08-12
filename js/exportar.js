// ============================================
// VISTA EXPORTAR DATOS (exportar.js)
// Elegí qué materias, tareas y archivos querés
// descargar y bajalos como CSV (separados por
// punto y coma, listos para Excel).
// ============================================

const ExportarView = {
  materias: [],
  inicializado: false,

  inicializar() {
    if (this.inicializado) return;
    this.inicializado = true;

    document.getElementById('exportarBackBtn').addEventListener('click', () => App.irMenu());

    document.getElementById('exportarMateriasBtn').addEventListener('click', () => this.exportarMaterias());
    document.getElementById('exportarTareasBtn').addEventListener('click', () => this.exportarTareas());
    document.getElementById('exportarArchivosBtn').addEventListener('click', () => this.exportarArchivos());

    document.getElementById('materiasTodos').addEventListener('click', () => this.marcarTodas('materias', true));
    document.getElementById('materiasNinguno').addEventListener('click', () => this.marcarTodas('materias', false));
    document.getElementById('tareasTodos').addEventListener('click', () => this.marcarTodas('tareas', true));
    document.getElementById('tareasNinguno').addEventListener('click', () => this.marcarTodas('tareas', false));
    document.getElementById('archivosTodos').addEventListener('click', () => this.marcarTodas('archivos', true));
    document.getElementById('archivosNinguno').addEventListener('click', () => this.marcarTodas('archivos', false));

    ['materias', 'tareas', 'archivos'].forEach((seccion) => {
      document.getElementById(seccion + 'CheckList').addEventListener('change', () => this.actualizarContador(seccion));
    });
  },

  setDatos(materias) {
    this.materias = materias || [];
  },

  abrir() {
    App.mostrarPantalla('exportarScreen');
    this.render();
  },

  render() {
    this.renderResumen();
    this.renderMaterias();
    this.renderTareas();
    this.renderArchivos();
    ['materias', 'tareas', 'archivos'].forEach((seccion) => this.actualizarContador(seccion));
  },

  renderResumen() {
    const totalTareas = this.materias.reduce((acc, m) => acc + (m.tareas || []).length, 0);
    const totalArchivos = this.materias.reduce((acc, m) => acc + (m.archivos || []).length, 0);
    document.getElementById('exportarResumen').innerHTML =
      '<h2>Resumen</h2>' +
      '<div class="exportar-resumen">' +
        '<div class="exportar-num"><strong>' + this.materias.length + '</strong><span>Materias</span></div>' +
        '<div class="exportar-num"><strong>' + totalTareas + '</strong><span>Tareas</span></div>' +
        '<div class="exportar-num"><strong>' + totalArchivos + '</strong><span>Archivos</span></div>' +
      '</div>';
  },

  renderMaterias() {
    const cont = document.getElementById('materiasCheckList');
    if (this.materias.length === 0) {
      cont.innerHTML = estadoVacio('📚', 'Sin materias para exportar.');
      return;
    }
    cont.innerHTML = this.materias.map((m) =>
      '<div class="check-row">' +
        '<label>' +
          '<input type="checkbox" data-id="' + m.id + '" checked>' +
          '<span>' + escapeHTML(m.nombre) +
            ' <span class="check-meta">' +
            (m.cuatrimestre != null ? m.cuatrimestre + 'º cuat. · ' : '') +
            escapeHTML(m.estado || 'Cursando') + '</span></span>' +
        '</label>' +
      '</div>'
    ).join('');
  },

  renderTareas() {
    const cont = document.getElementById('tareasCheckList');
    let filas = '';
    this.materias.forEach((m) => {
      (m.tareas || []).forEach((t) => {
        filas += '<div class="check-row">' +
          '<label>' +
            '<input type="checkbox" data-id="' + m.id + '|' + t.id + '" checked>' +
            '<span>' + escapeHTML(t.titulo) +
              ' <span class="check-meta">' + escapeHTML(m.nombre) +
              (t.fecha_limite ? ' · ' + fechaCorta(t.fecha_limite) : '') + '</span></span>' +
          '</label>' +
        '</div>';
      });
    });
    cont.innerHTML = filas || estadoVacio('📝', 'Sin tareas para exportar.');
  },

  renderArchivos() {
    const cont = document.getElementById('archivosCheckList');
    let filas = '';
    this.materias.forEach((m) => {
      (m.archivos || []).forEach((a) => {
        const icono = a.tipo_archivo === 'imagen' ? '🖼️' : (a.tipo_archivo === 'video' ? '🎬' : '📄');
        filas += '<div class="check-row">' +
          '<label>' +
            '<input type="checkbox" data-id="' + m.id + '|' + a.id + '" checked>' +
            '<span>' + icono + ' ' + escapeHTML(a.nombre_archivo) +
              ' <span class="check-meta">' + escapeHTML(m.nombre) + '</span></span>' +
          '</label>' +
        '</div>';
      });
    });
    cont.innerHTML = filas || estadoVacio('📄', 'Sin archivos para exportar.');
  },

  // Marca o desmarca todas las casillas de una sección
  marcarTodas(seccion, marcar) {
    document.querySelectorAll('#' + seccion + 'CheckList input[type="checkbox"]').forEach((chk) => {
      chk.checked = marcar;
    });
    this.actualizarContador(seccion);
  },

  actualizarContador(seccion) {
    const n = document.querySelectorAll('#' + seccion + 'CheckList input:checked').length;
    const sufijo = seccion === 'archivos' ? 'seleccionados' : 'seleccionadas';
    const el = document.getElementById(seccion + 'Count');
    if (el) el.textContent = n + ' ' + sufijo;
  },

  // Crea y descarga el archivo CSV (con BOM para que Excel lea bien los acentos)
  descargarCSV(nombre, filas) {
    const campo = (v) => {
      const s = String(v == null ? '' : v);
      return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const contenido = '\uFEFF' + filas.map((f) => f.map(campo).join(';')).join('\r\n');
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  mensaje(seccion, texto, ok) {
    const msg = document.getElementById(seccion + 'Msg');
    msg.textContent = texto;
    msg.classList.toggle('ok', !!ok);
  },

  exportarMaterias() {
    this.mensaje('materias', '', false);
    const seleccionadas = this.materias.filter((m) => {
      const chk = document.querySelector('#materiasCheckList input[data-id="' + m.id + '"]');
      return chk && chk.checked;
    });
    if (seleccionadas.length === 0) {
      this.mensaje('materias', 'Elegí al menos una materia.', false);
      return;
    }
    const filas = [['Nombre', 'Cuatrimestre', 'Estado', 'Tareas pendientes', 'Archivos']];
    seleccionadas.forEach((m) => {
      const pendientes = (m.tareas || []).filter((t) => !t.completada).length;
      filas.push([
        m.nombre,
        m.cuatrimestre != null ? m.cuatrimestre + 'º' : '',
        m.estado || 'Cursando',
        pendientes,
        (m.archivos || []).length
      ]);
    });
    this.descargarCSV('materias.csv', filas);
    this.mensaje('materias', 'Descargadas ' + seleccionadas.length + ' materias.', true);
  },

  exportarTareas() {
    this.mensaje('tareas', '', false);
    const filas = [['Materia', 'Título', 'Fecha límite', 'Completada']];
    this.materias.forEach((m) => {
      (m.tareas || []).forEach((t) => {
        const chk = document.querySelector('#tareasCheckList input[data-id="' + m.id + '|' + t.id + '"]');
        if (chk && chk.checked) {
          filas.push([m.nombre, t.titulo, t.fecha_limite || '', t.completada ? 'Sí' : 'No']);
        }
      });
    });
    if (filas.length === 1) {
      this.mensaje('tareas', 'Elegí al menos una tarea.', false);
      return;
    }
    this.descargarCSV('tareas.csv', filas);
    this.mensaje('tareas', 'Descargadas ' + (filas.length - 1) + ' tareas.', true);
  },

  exportarArchivos() {
    this.mensaje('archivos', '', false);
    const filas = [['Materia', 'Archivo', 'Tipo']];
    this.materias.forEach((m) => {
      (m.archivos || []).forEach((a) => {
        const chk = document.querySelector('#archivosCheckList input[data-id="' + m.id + '|' + a.id + '"]');
        if (chk && chk.checked) {
          filas.push([m.nombre, a.nombre_archivo, a.tipo_archivo]);
        }
      });
    });
    if (filas.length === 1) {
      this.mensaje('archivos', 'Elegí al menos un archivo.', false);
      return;
    }
    this.descargarCSV('archivos.csv', filas);
    this.mensaje('archivos', 'Descargados ' + (filas.length - 1) + ' archivos.', true);
  }
};
