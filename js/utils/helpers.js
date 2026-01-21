// ============================================
// FUNCIONES AUXILIARES
// ============================================

// ============================================
// MOSTRAR LOADING
// ============================================
export function mostrarLoading(mensaje = 'Cargando...') {
  Swal.fire({
    title: mensaje,
    allowOutsideClick: false,
    allowEscapeKey: false,
    didOpen: () => {
      Swal.showLoading();
    }
  });
}

// ============================================
// CERRAR LOADING
// ============================================
export function cerrarLoading() {
  Swal.close();
}

// ============================================
// ALERTA DE ÉXITO
// ============================================
export function alertaExito(mensaje, titulo = '¡Éxito!') {
  return Swal.fire({
    icon: 'success',
    title: titulo,
    text: mensaje,
    confirmButtonColor: '#10b981'
  });
}

// ============================================
// ALERTA DE ERROR
// ============================================
export function alertaError(mensaje, titulo = 'Error') {
  return Swal.fire({
    icon: 'error',
    title: titulo,
    text: mensaje,
    confirmButtonColor: '#ef4444'
  });
}

// ============================================
// ALERTA DE ADVERTENCIA
// ============================================
export function alertaAdvertencia(mensaje, titulo = 'Advertencia') {
  return Swal.fire({
    icon: 'warning',
    title: titulo,
    text: mensaje,
    confirmButtonColor: '#f59e0b'
  });
}

// ============================================
// CONFIRMAR ACCIÓN
// ============================================
export function confirmarAccion(mensaje, titulo = '¿Estás seguro?') {
  return Swal.fire({
    title: titulo,
    text: mensaje,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Sí, continuar',
    cancelButtonText: 'Cancelar'
  });
}

// ============================================
// DEBOUNCE (para búsquedas)
// ============================================
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// ============================================
// COPIAR AL PORTAPAPELES
// ============================================
export async function copiarAlPortapapeles(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    alertaExito('Copiado al portapapeles');
  } catch (error) {
    alertaError('No se pudo copiar');
  }
}

// ============================================
// DESCARGAR ARCHIVO
// ============================================
export function descargarArchivo(contenido, nombreArchivo, tipo = 'text/plain') {
  const blob = new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nombreArchivo;
  link.click();
  URL.revokeObjectURL(url);
}