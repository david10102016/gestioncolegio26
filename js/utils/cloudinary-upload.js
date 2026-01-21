// ============================================
// MÓDULO DE SUBIDA DE ARCHIVOS A CLOUDINARY
// ============================================

import { CLOUDINARY_CONFIG, validarConfiguracion, construirUrlTransformada } from '../config/cloudinary-config.js';
import { alertaError, alertaExito, mostrarLoading, cerrarLoading } from './helpers.js';

// ============================================
// SUBIR ARCHIVO A CLOUDINARY
// ============================================
export async function subirArchivo(file, folder = 'actividades') {
  try {
    // Validar configuración
    if (!validarConfiguracion()) {
      alertaError('Cloudinary no está configurado. Contacta al administrador.');
      return null;
    }
    
    // Validar tipo de archivo
    const esImagen = CLOUDINARY_CONFIG.tiposPermitidos.imagenes.includes(file.type);
    const esDocumento = CLOUDINARY_CONFIG.tiposPermitidos.documentos.includes(file.type);
    
    if (!esImagen && !esDocumento) {
      alertaError('Tipo de archivo no permitido. Solo imágenes (JPG, PNG) y PDFs.');
      return null;
    }
    
    // Validar tamaño
    const limiteSize = esImagen 
      ? CLOUDINARY_CONFIG.tamañoMaximo.imagen 
      : CLOUDINARY_CONFIG.tamañoMaximo.pdf;
    
    if (file.size > limiteSize) {
      const limiteMB = limiteSize / (1024 * 1024);
      alertaError(`El archivo es muy pesado. Tamaño máximo: ${limiteMB} MB`);
      return null;
    }
    
    mostrarLoading('Subiendo archivo...');
    
    // Preparar FormData - SOLO parámetros permitidos en unsigned upload
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    
    // Usar preset específico según tipo de archivo desde la configuración
    const preset = esImagen ? CLOUDINARY_CONFIG.uploadPreset : (CLOUDINARY_CONFIG.uploadPresetAvisos || CLOUDINARY_CONFIG.uploadPreset);
    formData.append('upload_preset', preset);
    
    // Usar el endpoint correcto según tipo
    const resourceType = esImagen ? 'image' : 'raw';
    const uploadUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/${resourceType}/upload`;
    
    console.log('🔵 Subiendo a:', uploadUrl);
    console.log('🔵 Preset:', preset);
    console.log('🔵 Tipo de archivo:', esImagen ? 'Imagen' : 'PDF');
    console.log('🔵 Carpeta:', folder);
    console.log('🔵 Resource type:', resourceType);
    
    const response = await fetch(uploadUrl, {
      method: 'POST',
      body: formData
    });
    
    console.log('🔵 Status:', response.status, response.statusText);
    
    const data = await response.json();
    console.log('🔵 Respuesta completa Cloudinary:', JSON.stringify(data, null, 2));
    
    if (!response.ok) {
      console.error('❌ Error de Cloudinary:', data);
      const errorMsg = data.error?.message || 'Error al subir archivo a Cloudinary';
      // Mostrar mensaje más claro si el preset es inválido o el upload fue rechazado
      if (errorMsg.toLowerCase().includes('preset') || errorMsg.toLowerCase().includes('upload preset')) {
        alertaError('Error de configuración de Cloudinary: revisa el upload preset (admin).');
      } else {
        alertaError(`Error: ${errorMsg}`);
      }
      throw new Error(`Cloudinary: ${errorMsg}`);
    }
    
    cerrarLoading();
    
    // URL final - SIEMPRE usar secure_url que viene de Cloudinary
    const urlFinal = data.secure_url;
    
    console.log('✅ URL FINAL:', urlFinal);
    console.log('✅ Public ID:', data.public_id);
    
    // Verificar que la URL es válida
    if (!urlFinal || !urlFinal.startsWith('https://')) {
      throw new Error('URL inválida recibida de Cloudinary');
    }
    
    // Retornar información del archivo subido
    // Mostrar la URL pública en un alert para depuración
    alertaExito(`URL pública del PDF:<br><a href='${urlFinal}' target='_blank'>${urlFinal}</a>`);
    return {
      url: urlFinal,
      publicId: data.public_id,
      nombreOriginal: file.name,
      tipo: file.type,
      formato: data.format || null,
      resource_type: data.resource_type || null,
      tamaño: formatearTamaño(file.size),
      esImagen: esImagen,
      thumbnail: esImagen ? construirUrlTransformada(data.public_id, 'thumbnail') : null,
      fechaSubida: new Date().toISOString()
    };
    
  } catch (error) {
    cerrarLoading();
    console.error('Error al subir archivo:', error);
    alertaError('Error al subir el archivo. Intenta nuevamente.');
    return null;
  }
}

// ============================================
// ELIMINAR ARCHIVO DE CLOUDINARY
// ============================================
export async function eliminarArchivo(publicId) {
  try {
    // Nota: Para eliminar archivos en Cloudinary necesitas hacer una petición
    // firmada desde el backend. Como estamos en frontend, no podemos eliminar.
    // Los archivos quedarán en Cloudinary. 
    // Alternativa: Implementar Cloud Function o backend para eliminación.
    
    console.warn('⚠️ Eliminación de archivos requiere backend. El archivo permanecerá en Cloudinary.');
    
    // Por ahora solo retornamos true para no bloquear el flujo
    return true;
    
  } catch (error) {
    console.error('Error al eliminar archivo:', error);
    return false;
  }
}

// ============================================
// FORMATEAR TAMAÑO DE ARCHIVO
// ============================================
function formatearTamaño(bytes) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// ============================================
// CREAR INPUT DE ARCHIVO PERSONALIZADO
// ============================================
export function crearInputArchivo(callback) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = [
    ...CLOUDINARY_CONFIG.tiposPermitidos.imagenes,
    ...CLOUDINARY_CONFIG.tiposPermitidos.documentos
  ].join(',');
  
  input.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      const resultado = await subirArchivo(file);
      if (resultado && callback) {
        callback(resultado);
      }
    }
  });
  
  input.click();
}

// ============================================
// RENDERIZAR VISTA PREVIA DE ARCHIVO
// ============================================
export function renderizarVistaPrevia(archivoInfo, contenedorId) {
  const contenedor = document.getElementById(contenedorId);
  if (!contenedor || !archivoInfo) return;
  const esImagen = archivoInfo.esImagen;
  contenedor.innerHTML = `
    <div class="bg-blue-50 border-2 border-blue-300 rounded-lg p-4 mt-3">
      <div class="flex items-start gap-3">
        ${esImagen ? `
          <img src="${archivoInfo.thumbnail || archivoInfo.url}" 
               alt="Vista previa" 
               class="w-24 h-24 object-cover rounded">
        ` : `
          <div class="w-24 h-24 bg-red-100 rounded flex items-center justify-center">
            <span class="text-4xl">📄</span>
          </div>
        `}
        <div class="flex-1">
          <p class="font-semibold text-gray-800">${archivoInfo.nombreOriginal}</p>
          <p class="text-sm text-gray-600">Tamaño: ${archivoInfo.tamaño}</p>
          <p class="text-sm text-gray-600">Tipo: ${esImagen ? 'Imagen' : 'Documento PDF'}</p>
          <div class="flex gap-2 mt-2">
            ${!esImagen ? `
              <a href="https://docs.google.com/viewer?url=${encodeURIComponent(archivoInfo.url)}&embedded=true" target="_blank" class="text-green-600 hover:text-green-800 text-sm font-semibold">
                👁️ Ver PDF
              </a>
            ` : `
              <a href="${archivoInfo.url}" target="_blank" class="text-blue-600 hover:text-blue-800 text-sm font-semibold">
                🔗 Ver archivo
              </a>
            `}
            <button onclick="eliminarArchivoAdjunto()" 
                    class="text-red-600 hover:text-red-800 text-sm font-semibold">
              🗑️ Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

console.log('✅ Módulo de subida de archivos cargado');
