// ============================================
// HELPERS DE INTERFAZ (ui.js)
// Funciones chicas reutilizadas por las vistas.
// ============================================

// Evita que texto del usuario se "inyecte" como HTML
function escapeHTML(valor) {
  return String(valor == null ? '' : valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Fecha de hoy en formato YYYY-MM-DD (para comparar fechas)
function hoyISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + dia;
}

// 'YYYY-MM-DD' -> '12/03/2026'
function fechaCorta(iso) {
  if (!iso) return '';
  const partes = String(iso).split('-');
  if (partes.length !== 3) return iso;
  return partes[2] + '/' + partes[1] + '/' + partes[0];
}

// Calcula el semáforo según las tareas de una materia:
//   verde   -> todas las tareas están completadas (o no hay tareas)
//   amarillo-> hay pendientes pero ninguna pasada de fecha
//   rojo    -> hay al menos una tarea pendiente con fecha límite vencida
function tipoSemaforo(tareas) {
  const lista = tareas || [];
  const pendientes = lista.filter(function (t) { return !t.completada; });
  if (pendientes.length === 0) return 'verde';
  const vencida = pendientes.some(function (t) {
    return t.fecha_limite && t.fecha_limite < hoyISO();
  });
  return vencida ? 'rojo' : 'amarillo';
}

const SEMAFORO_INFO = {
  verde: { texto: 'Al día', emoji: '🟢' },
  amarillo: { texto: 'Por vencer', emoji: '🟡' },
  rojo: { texto: 'Atrasado', emoji: '🔴' }
};

// Elige un emoji relacionado con el nombre de la materia
// (busca palabras clave; si no encuentra, usa el libro genérico)
function emojiMateria(nombre) {
  const texto = String(nombre || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const pares = [
    ['electrotecnia', '⚡'],
    ['electrica', '⚡'],
    ['electronica', '🔌'],
    ['matematic', '🔢'],
    ['algebra', '🔢'],
    ['estadistic', '📊'],
    ['fisica', '🧲'],
    ['quimica', '🧪'],
    ['biologia', '🧬'],
    ['ingles', '🔤'],
    ['lengua', '📖'],
    ['comunicacion', '🗣️'],
    ['informatica', '💻'],
    ['computacion', '💻'],
    ['programacion', '💻'],
    ['sistemas', '💻'],
    ['tecnologia', '💻'],
    ['mecanica', '⚙️'],
    ['maquinas', '⚙️'],
    ['maquinaria', '⚙️'],
    ['neumatica', '🌀'],
    ['hidraulica', '💧'],
    ['mantenimiento', '🔧'],
    ['taller', '🔨'],
    ['soldadura', '🔥'],
    ['gestion', '📊'],
    ['administracion', '📊'],
    ['organizacion', '📊'],
    ['calidad', '✅'],
    ['seguridad', '🦺'],
    ['higiene', '🦺'],
    ['dibujo', '📐'],
    ['diseno', '📐'],
    ['metrologia', '📏'],
    ['materiales', '🧱'],
    ['metalurg', '⚒️'],
    ['costos', '💰'],
    ['economia', '💰'],
    ['finanzas', '💰'],
    ['refrigeracion', '❄️'],
    ['aire acondicionado', '❄️'],
    ['automatizacion', '🤖'],
    ['robotica', '🤖'],
    ['control', '🎛️'],
    ['instrumentacion', '🎚️'],
    ['practicas', '📝'],
    ['pasantia', '📝'],
    ['etica', '🤝'],
    ['legislacion', '⚖️']
  ];

  for (var i = 0; i < pares.length; i++) {
    if (texto.indexOf(pares[i][0]) !== -1) return pares[i][1];
  }
  return '📚';
}

// Estado vacío con un emoji grande y un mensaje
function estadoVacio(emoji, texto) {
  return '<div class="empty"><span class="empty-emoji">' + emoji + '</span><span class="empty-texto">' + texto + '</span></div>';
}
