// ============================================
// VISTA PRÓXIMAS FECHAS (calendario.js)
// Reúne las tareas con fecha límite de todas las
// materias y las agrupa por estado: vencidas, hoy,
// próximos 7 días, más adelante y completadas.
// ============================================

const CalendarioView = {
  materias: [],
  inicializado: false,

  inicializar() {
    if (this.inicializado) return;
    this.inicializado = true;

    document.getElementById('calendarioBackBtn').addEventListener('click', () => App.irMenu());
    document.getElementById('calendarioList').addEventListener('click', (e) => {
      const chk = e.target.closest('[data-tarea]');
      if (chk) {
        this.cambiarTarea(chk.dataset.tarea, chk.checked);
        return;
      }
      const btn = e.target.closest('[data-materia]');
      if (btn) MateriasView.abrirMateria(btn.dataset.materia);
    });
  },

  // Recibe las materias actualizadas y repinta la lista
  setDatos(materias) {
    this.materias = materias || [];
    this.render();
  },

  abrir() {
    App.mostrarPantalla('calendarioScreen');
    this.render();
  },

  // Junta todas las tareas con fecha límite de todas las materias
  itemsConFecha() {
    const items = [];
    this.materias.forEach((m) => {
      (m.tareas || []).forEach((t) => {
        if (t.fecha_limite) items.push({ materia: m, tarea: t });
      });
    });
    return items;
  },

  render() {
    const contenedor = document.getElementById('calendarioList');
    const msg = document.getElementById('calendarioMsg');
    if (msg) {
      msg.textContent = '';
      msg.classList.remove('ok');
    }

    const hoy = hoyISO();
    const finSemana = new Date();
    finSemana.setDate(finSemana.getDate() + 7);
    const finSemanaISO = finSemana.getFullYear() + '-' +
      String(finSemana.getMonth() + 1).padStart(2, '0') + '-' +
      String(finSemana.getDate()).padStart(2, '0');

    const grupos = { vencidas: [], hoy: [], proximas: [], adelante: [], completadas: [] };

    this.itemsConFecha().forEach((item) => {
      const t = item.tarea;
      const f = t.fecha_limite;
      if (t.completada) {
        grupos.completadas.push(item);
      } else if (f < hoy) {
        grupos.vencidas.push(item);
      } else if (f === hoy) {
        grupos.hoy.push(item);
      } else if (f <= finSemanaISO) {
        grupos.proximas.push(item);
      } else {
        grupos.adelante.push(item);
      }
    });

    const definir = {
      vencidas: { titulo: 'Vencidas', clase: 'vencidas' },
      hoy: { titulo: 'Para hoy', clase: 'hoy' },
      proximas: { titulo: 'Próximos 7 días', clase: 'proximas' },
      adelante: { titulo: 'Más adelante', clase: 'adelante' },
      completadas: { titulo: 'Completadas', clase: 'completadas' }
    };

    let html = '';
    ['vencidas', 'hoy', 'proximas', 'adelante', 'completadas'].forEach((clave) => {
      const lista = grupos[clave];
      if (lista.length === 0) return;
      lista.sort((a, b) => a.tarea.fecha_limite.localeCompare(b.tarea.fecha_limite));
      html += '<div class="cal-grupo ' + definir[clave].clase + '">' +
        '<div class="cal-grupo-titulo">' + definir[clave].titulo +
        ' <span class="cal-grupo-num">' + lista.length + '</span></div>' +
        lista.map((item) => this.itemHTML(item)).join('') +
        '</div>';
    });

    if (html === '') {
      html = estadoVacio('📅', 'No tenés tareas con fecha límite todavía.<br>Agregalas desde cada materia.');
    }
    contenedor.innerHTML = html;
  },

  itemHTML(item) {
    const m = item.materia;
    const t = item.tarea;
    const vencida = !t.completada && t.fecha_limite < hoyISO();
    return (
      '<div class="cal-item' + (t.completada ? ' completada' : '') + '">' +
        '<label class="cal-check">' +
          '<input type="checkbox" data-tarea="' + t.id + '" ' + (t.completada ? 'checked' : '') + '>' +
        '</label>' +
        '<div class="cal-info">' +
          '<div class="cal-titulo">' + escapeHTML(t.titulo) + '</div>' +
          '<div class="cal-meta">' + escapeHTML(m.nombre) +
            ' · <span class="cal-fecha' + (vencida ? ' vencida' : '') + '">' +
            fechaCorta(t.fecha_limite) + (vencida ? ' ⚠' : '') + '</span>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="cal-abrir" data-materia="' + m.id + '">Abrir</button>' +
      '</div>'
    );
  },

  async cambiarTarea(id, completada) {
    try {
      await Api.toggleTarea(id, completada);
      await App.refrescarDatos();
    } catch (err) {
      const msg = document.getElementById('calendarioMsg');
      if (msg) msg.textContent = 'Error: ' + err.message;
    }
  }
};
