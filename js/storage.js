// ============================================
// STORAGE (storage.js)
// Subir archivos al bucket privado 'material-estudio',
// generar enlaces firmados temporales y eliminar archivos.
// Ruta en el bucket:  materia_id/nombre_con_timestamp
// ============================================

const AppStorage = {

  // Sube el archivo y devuelve la ruta dentro del bucket
  async subir(materiaId, file) {
    const nombreUnico = Date.now() + '-' + file.name;
    const ruta = materiaId + '/' + nombreUnico;
    const { data, error } = await db.storage
      .from(CONFIG.BUCKET)
      .upload(ruta, file, { cacheControl: '3600', upsert: false });
    if (error) throw new Error(error.message);
    return data.path;
  },

  // Genera una URL temporal (por defecto válida 1 hora)
  // para poder ver el archivo en el navegador
  async urlFirmada(ruta, segundos) {
    const { data, error } = await db.storage
      .from(CONFIG.BUCKET)
      .createSignedUrl(ruta, segundos || 3600);
    if (error) throw new Error(error.message);
    return data.signedUrl;
  },

  // Borra el archivo del bucket
  async eliminar(ruta) {
    const { error } = await db.storage.from(CONFIG.BUCKET).remove([ruta]);
    if (error) throw new Error(error.message);
  }
};
