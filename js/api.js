// ============================================
// CAPA DE DATOS (api.js)
// Todas las consultas y cambios a las tablas de Supabase.
// Cada función devuelve una promesa. Si hay error, lanza una excepción.
// ============================================

const Api = {

  // ---------- MATERIAS ----------

  // Trae todas las materias del usuario, con sus tareas y archivos anidados
  async listarMaterias() {
    const { data, error } = await db
      .from('materias')
      .select('*, tareas(*), archivos(*)')
      .order('nombre');
    if (error) throw new Error(error.message);
    return data || [];
  },

  async crearMateria(materia) {
    const { data: user } = await db.auth.getUser();
    if (!user.user) throw new Error('No hay sesión activa.');
    const { data, error } = await db
      .from('materias')
      .insert({
        user_id: user.user.id,
        nombre: materia.nombre,
        cuatrimestre: materia.cuatrimestre,
        estado: materia.estado
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async actualizarMateria(id, cambios) {
    const { data, error } = await db
      .from('materias')
      .update(cambios)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  // Elimina la materia (las tareas y archivos de la tabla se borran solos por cascade)
  async eliminarMateria(id) {
    const { error } = await db.from('materias').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // ---------- TAREAS ----------

  async listarTareas(materiaId) {
    const { data, error } = await db
      .from('tareas')
      .select('*')
      .eq('materia_id', materiaId)
      .order('fecha_limite', { ascending: true, nullsFirst: true });
    if (error) throw new Error(error.message);
    return data || [];
  },

  async crearTarea(materiaId, tarea) {
    const { data: user } = await db.auth.getUser();
    if (!user.user) throw new Error('No hay sesión activa.');
    const { data, error } = await db
      .from('tareas')
      .insert({
        user_id: user.user.id,
        materia_id: materiaId,
        titulo: tarea.titulo,
        fecha_limite: tarea.fecha_limite || null,
        completada: false
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async toggleTarea(id, completada) {
    const { data, error } = await db
      .from('tareas')
      .update({ completada: !!completada })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async eliminarTarea(id) {
    const { error } = await db.from('tareas').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // ---------- ARCHIVOS (registros en la tabla) ----------

  async crearArchivo(materiaId, registro) {
    const { data: user } = await db.auth.getUser();
    if (!user.user) throw new Error('No hay sesión activa.');
    const { data, error } = await db
      .from('archivos')
      .insert({
        user_id: user.user.id,
        materia_id: materiaId,
        nombre_archivo: registro.nombre_archivo,
        tipo_archivo: registro.tipo_archivo,
        url_supabase: registro.url_supabase
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async listarArchivos(materiaId) {
    const { data, error } = await db
      .from('archivos')
      .select('*')
      .eq('materia_id', materiaId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  },

  async eliminarArchivo(id) {
    const { error } = await db.from('archivos').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }
};
