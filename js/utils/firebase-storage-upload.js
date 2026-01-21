// ============================================
// SUBIDA DE ARCHIVOS A FIREBASE STORAGE
// ============================================

import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js';
import { alertaError, mostrarLoading, cerrarLoading } from './helpers.js';

const storage = getStorage();

// ============================================
// SUBIR PDF A FIREBASE STORAGE
// ============================================
export async function subirPDF(file, folder = 'pdfs') {
  try {
    // Validar que sea PDF
    if (file.type !== 'application/pdf') {
      throw new Error('Solo se permiten archivos PDF');
    }

    // Validar tamaño (máx 5MB)
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('El archivo no debe superar 5MB');
    }

    mostrarLoading('Subiendo PDF...');

    // Crear nombre único
    const timestamp = Date.now();
    const nombreArchivo = `${folder}/${timestamp}_${file.name}`;
    const storageRef = ref(storage, nombreArchivo);

    // Subir archivo
    const snapshot = await uploadBytes(storageRef, file, {
      contentType: 'application/pdf'
    });

    // Obtener URL de descarga
    const downloadURL = await getDownloadURL(snapshot.ref);

    cerrarLoading();

    console.log('✅ PDF subido a Firebase Storage:', downloadURL);

    return {
      url: downloadURL,
      publicId: snapshot.ref.fullPath,
      nombreOriginal: file.name,
      tipo: 'application/pdf',
      tamaño: file.size,
      fechaSubida: new Date().toISOString()
    };

  } catch (error) {
    cerrarLoading();
    console.error('Error al subir PDF:', error);
    alertaError(error.message || 'Error al subir el PDF');
    throw error;
  }
}

// ============================================
// ELIMINAR PDF DE FIREBASE STORAGE
// ============================================
export async function eliminarPDF(fullPath) {
  try {
    if (!fullPath) return;

    const fileRef = ref(storage, fullPath);
    await deleteObject(fileRef);
    console.log('✅ PDF eliminado de Firebase Storage');
  } catch (error) {
    console.error('Error al eliminar PDF:', error);
    // No lanzar error, solo loguearlo
  }
}

console.log('✅ Módulo de Firebase Storage cargado');
