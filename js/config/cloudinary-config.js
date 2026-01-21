// ============================================
// CONFIGURACIÓN DE CLOUDINARY
// ============================================

// 📝 INSTRUCCIONES DE CONFIGURACIÓN:
// 
// 1. Crear cuenta gratuita en: https://cloudinary.com/users/register/free
// 2. Una vez creada, ir al Dashboard: https://console.cloudinary.com/
// 3. Copiar estos valores:
//    - Cloud Name (ejemplo: "dxxxxxxxxx")
//    - API Key (ejemplo: "123456789012345")
// 4. Crear Upload Preset:
//    - Ir a Settings → Upload → Upload Presets
//    - Click "Add upload preset"
//    - Signing Mode: "Unsigned"
//    - Preset name: "colegio_actividades"
//    - Folder: "actividades"
//    - Configurar transformaciones (opcional):
//      * Max width: 1920
//      * Quality: auto:good
//      * Format: auto
// 5. Reemplazar los valores abajo con tus datos reales

export const CLOUDINARY_CONFIG = {
  // ✅ CONFIGURADO:
  cloudName: 'dy0ycxzhi',
  // Preset ya creado en Cloudinary (Unsigned)
  uploadPreset: 'colegio_actividades',
  uploadPresetHorarios: 'colegio_actividades',
  uploadPresetAvisos: 'colegio_actividades',
  
  // URLs base
  uploadUrl: 'https://api.cloudinary.com/v1_1/dy0ycxzhi/upload',
  
  // Configuración de archivos permitidos
  tiposPermitidos: {
    imagenes: ['image/jpeg', 'image/jpg', 'image/png', 'image/heic', 'image/webp'],
    documentos: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
  },
  
  // Tamaños máximos (en bytes)
  tamañoMaximo: {
    imagen: 10 * 1024 * 1024,  // 10 MB
    pdf: 5 * 1024 * 1024,       // 5 MB
    documento: 5 * 1024 * 1024  // 5 MB
  },
  
  // Parámetros de optimización automática para imágenes
  transformaciones: {
    consigna: 'w_1920,q_auto:good,f_auto',  // Ancho 1920px, calidad automática, formato automático
    thumbnail: 'w_400,h_300,c_fill,q_auto:low,f_auto'  // Thumbnail para previsualizaciones
  }
};

// Validar configuración
export function validarConfiguracion() {
  if (CLOUDINARY_CONFIG.cloudName === 'TU_CLOUD_NAME_AQUI') {
    console.error('❌ CLOUDINARY NO CONFIGURADO: Por favor configura tu Cloud Name en cloudinary-config.js');
    return false;
  }
  console.log('✅ Cloudinary configurado correctamente');
  return true;
}

// Construir URL de transformación
export function construirUrlTransformada(publicId, transformacion = 'consigna') {
  const cloudName = CLOUDINARY_CONFIG.cloudName;
  const trans = CLOUDINARY_CONFIG.transformaciones[transformacion];
  return `https://res.cloudinary.com/${cloudName}/image/upload/${trans}/${publicId}`;
}

console.log('✅ Módulo de Cloudinary cargado');
