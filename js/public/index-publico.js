// ============================================
// INDEX PÚBLICO - Funcionalidad interactiva
// ============================================

// Importar función de login original
import { login } from '../auth/auth.js';

// Importar funciones de utilidad
import { alertaError, mostrarLoading, cerrarLoading } from '../utils/helpers.js';

// Importar funciones públicas de horarios y avisos
import { listarHorariosPublicos } from '../admin/gestion-horarios.js';
import { listarAvisosPublicos } from '../admin/gestion-avisos.js';
import { CLOUDINARY_CONFIG } from '../config/cloudinary-config.js';

// Helper: check a URL reachable with timeout (uses HEAD request)
async function checkUrlReachable(url, timeout = 3000) {
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    const resp = await fetch(url, { method: 'HEAD', mode: 'cors', signal: controller.signal });
    clearTimeout(id);
    return resp && resp.ok;
  } catch (e) {
    return false;
  }
}

// ============================================
// ELEMENTOS DEL DOM
// ============================================
const modalLogin = document.getElementById('modalLogin');
const btnOpenLogin = document.getElementById('btnOpenLogin');
const btnCloseLogin = document.getElementById('btnCloseLogin');
const formLogin = document.getElementById('formLogin');
const modalContacto = document.getElementById('modalContacto');
const modalMapa = document.getElementById('modalMapa');

// ============================================
// MODAL LOGIN
// ============================================
btnOpenLogin.addEventListener('click', () => {
  modalLogin.classList.add('active');
});

btnCloseLogin.addEventListener('click', () => {
  modalLogin.classList.remove('active');
});

// Cerrar modal al hacer clic fuera
modalLogin.addEventListener('click', (e) => {
  if (e.target === modalLogin) {
    modalLogin.classList.remove('active');
  }
});

// ============================================
// LOGIN
// ============================================
formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();

  const usuario = document.getElementById('usuario').value.trim();
  const password = document.getElementById('password').value;

  if (!usuario || !password) {
    alertaError('Completa todos los campos');
    return;
  }

  mostrarLoading('Iniciando sesión...');

  try {
    await login(usuario, password);
    // El login redirige automáticamente
  } catch (error) {
    cerrarLoading();
    console.error('Error en login:', error);
    alertaError(error.message || 'Usuario o contraseña incorrectos');
  }
});

// ============================================
// FUNCIONES PARA ABRIR SECCIONES
// ============================================

// Horarios
window.abrirHorarios = async function() {
  try {
    mostrarLoading('Cargando horarios...');
    const horarios = await listarHorariosPublicos('Colegio 1', 2026);
    cerrarLoading();
    
    if (!horarios.primaria && !horarios.secundaria) {
      Swal.fire({
        title: '📅 Horarios Escolares',
        text: 'No hay horarios disponibles en este momento.',
        icon: 'info',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#6366f1'
      });
      return;
    }
    
    let htmlContent = '<div style="text-align: left;">';
    
    // Primaria
    if (horarios.primaria && horarios.primaria.length > 0) {
      htmlContent += '<h3 style="color: #10b981; margin-bottom: 0.5rem;">🎒 Primaria</h3>';
      horarios.primaria.forEach(h => {
        htmlContent += `
          <div style="background: #f0fdf4; padding: 0.75rem; border-radius: 0.5rem; margin-bottom: 0.5rem;">
            <strong>${h.curso} - ${h.paralelo}</strong><br>
            <a href="${h.archivo.url}" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 0.5rem; color: #059669; text-decoration: none; background: #dcfce7; padding: 0.5rem 0.75rem; border-radius: 0.375rem; margin-top: 0.5rem;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
              </svg>
              Ver horario (${h.archivo.tipo === 'pdf' ? 'PDF' : 'Imagen'})
            </a>
          </div>
        `;
      });
    }
    
    // Secundaria
    if (horarios.secundaria && horarios.secundaria.length > 0) {
      htmlContent += '<h3 style="color: #3b82f6; margin-top: 1rem; margin-bottom: 0.5rem;">🎓 Secundaria</h3>';
      horarios.secundaria.forEach(h => {
        htmlContent += `
          <div style="background: #eff6ff; padding: 0.75rem; border-radius: 0.5rem; margin-bottom: 0.5rem;">
            <strong>${h.curso} - ${h.paralelo}</strong><br>
            <a href="${h.archivo.url}" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 0.5rem; color: #2563eb; text-decoration: none; background: #dbeafe; padding: 0.5rem 0.75rem; border-radius: 0.375rem; margin-top: 0.5rem;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
              </svg>
              Ver horario (${h.archivo.tipo === 'pdf' ? 'PDF' : 'Imagen'})
            </a>
          </div>
        `;
      });
    }
    
    htmlContent += '</div>';
    
    Swal.fire({
      title: '📅 Horarios Escolares',
      html: htmlContent,
      confirmButtonText: 'Cerrar',
      confirmButtonColor: '#6366f1',
      width: '600px'
    });
  } catch (error) {
    cerrarLoading();
    console.error('Error:', error);
    alertaError('Error al cargar horarios');
  }
};

// Avisos
window.abrirAvisos = async function() {
  try {
    mostrarLoading('Cargando avisos...');
    const avisos = await listarAvisosPublicos('Colegio 1', 10);
    cerrarLoading();
    
    if (avisos.length === 0) {
      Swal.fire({
        title: '📢 Avisos Oficiales',
        text: 'No hay avisos publicados en este momento.',
        icon: 'info',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#6366f1'
      });
      return;
    }
    
    let htmlContent = '<div style="text-align: left; max-height: 500px; overflow-y: auto;">';
    
    avisos.forEach(aviso => {
      console.log('📢 Aviso documento:', aviso.documento);
      // Fallback local mapping: si el aviso tiene este public_id bloqueado en Cloudinary,
      // usar un archivo local dentro de assets/avisos. Ajusta según el archivo que copies.
      try {
        const docUrl = aviso.documento && aviso.documento.url ? aviso.documento.url : '';
        if (docUrl.includes('gdnplab1ql45j57yqwhc.pdf')) {
          aviso.documento.url = '/assets/avisos/organigrama-david.pdf';
        }
      } catch (e) {
        // ignore
      }
      const fecha = new Date(aviso.fecha).toLocaleDateString('es-BO', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
      
      const borderColor = aviso.urgente ? '#ef4444' : aviso.destacado ? '#f59e0b' : '#3b82f6';
      const bgColor = aviso.urgente ? '#fef2f2' : aviso.destacado ? '#fffbeb' : '#eff6ff';
      
      htmlContent += `
        <div style="border-left: 4px solid ${borderColor}; background: ${bgColor}; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem;">
          <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
            ${aviso.urgente ? '<span style="background: #dc2626; color: white; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-size: 0.75rem;">🔴 URGENTE</span>' : ''}
            ${aviso.destacado ? '<span style="background: #f59e0b; color: white; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-size: 0.75rem;">⭐ DESTACADO</span>' : ''}
            <span style="color: #64748b; font-size: 0.875rem;">${fecha}</span>
          </div>
          <h4 style="margin: 0.5rem 0; color: #1e293b;">${aviso.titulo}</h4>
          <p style="color: #64748b; font-size: 0.9rem; margin: 0.5rem 0;">${aviso.descripcion}</p>
            ${aviso.documento ? `
              <button onclick="verPDFEnModal('${encodeURIComponent(aviso.documento.url)}','${encodeURIComponent(aviso.documento.publicId || '')}')" style="display: inline-flex; align-items: center; gap: 0.5rem; color: white; background: #2563eb; padding: 0.5rem 1rem; border-radius: 0.375rem; margin-top: 0.5rem; text-decoration: none; font-size: 0.9rem; font-weight: 600; border: none; cursor: pointer;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                </svg>
                Ver PDF
              </button>
            ` : ''}
        </div>
      `;
    });
    // ============================================
    // FUNCIÓN PARA VISUALIZAR PDF EN MODAL (GOOGLE DOCS VIEWER)
    // ============================================
    window.verPDFEnModal = async function(urlEncoded, publicIdEncoded) {
      const url = decodeURIComponent(urlEncoded);
      const publicId = publicIdEncoded ? decodeURIComponent(publicIdEncoded) : null;
      console.log('🔎 verPDFEnModal URL:', url);

        // Si es un asset local, abrir directo en iframe (evita Google Viewer que lanza 401)
        if (url.startsWith('/assets/') || url.startsWith('./assets/')) {
          Swal.fire({
            title: '📄 Visualizador de PDF',
            html: `<div style="width:100%;height:70vh;max-width:900px;margin:0 auto;">
                     <iframe src="${url}" width="100%" height="100%" style="border:none;"></iframe>
                   </div>
                   <div style='margin-top:0.5rem;font-size:0.9rem;color:#64748b;'>Si no se visualiza, abre el archivo en una nueva pestaña para descargarlo.</div>`,
            showConfirmButton: true,
            confirmButtonText: 'Cerrar',
            confirmButtonColor: '#6366f1',
            width: '950px',
            background: '#f8fafc',
            customClass: { popup: 'swal2-pdf-modal' }
          });
          return;
        }

        // Si el recurso está en Cloudinary, preferimos usar el `secure_url` directo
        // Esto evita depender del proxy local o no desplegado.
        if (url && (url.includes('res.cloudinary.com') || url.includes('cloudinary.com'))) {
          Swal.fire({
            title: '📄 Visualizador de PDF',
            html: `<div style="width:100%;height:70vh;max-width:900px;margin:0 auto;">
                     <iframe src="${url}" width="100%" height="100%" style="border:none;"></iframe>
                   </div>
                   <div style='margin-top:0.5rem;font-size:0.9rem;color:#64748b;'>Si no se visualiza, abre el archivo en una nueva pestaña para descargarlo.</div>`,
            showConfirmButton: true,
            confirmButtonText: 'Cerrar',
            confirmButtonColor: '#6366f1',
            width: '950px',
            background: '#fff'
          });
          return;
        }

        // Si no tenemos una URL pero sí un publicId, construimos una URL directa a la
        // ruta raw de Cloudinary y la intentamos (esto funciona en producción si el
        // recurso no está bloqueado por la cuenta). Requiere `CLOUDINARY_CONFIG.cloudName`.
        if (!url && publicId && CLOUDINARY_CONFIG && CLOUDINARY_CONFIG.cloudName) {
          const built = `https://res.cloudinary.com/${CLOUDINARY_CONFIG.cloudName}/raw/upload/${publicId}`;
          Swal.fire({
            title: '📄 Visualizador de PDF',
            html: `<div style="width:100%;height:70vh;max-width:900px;margin:0 auto;">
                     <iframe src="${built}" width="100%" height="100%" style="border:none;"></iframe>
                   </div>
                   <div style='margin-top:0.5rem;font-size:0.9rem;color:#64748b;'>Si no se visualiza, abre el archivo en una nueva pestaña para descargarlo.</div>`,
            showConfirmButton: true,
            confirmButtonText: 'Cerrar',
            confirmButtonColor: '#6366f1',
            width: '950px',
            background: '#fff'
          });
          return;
        }

        // If we have a Cloudinary publicId but didn't already open a Cloudinary URL,
        // try the proxy (this requires the proxy server to be running or deployed).
        if (publicId) {
          const proxyUrl = `/api/proxy/pdf?public_id=${encodeURIComponent(publicId)}`;
          // Check proxy availability first (short timeout). If proxy is down
          // or blocked, fallback to direct Cloudinary URL (or open in new tab).
          const ok = await checkUrlReachable(proxyUrl, 3000);
          if (ok) {
            Swal.fire({
              title: '📄 Visualizador de PDF',
              html: `<div style="width:100%;height:70vh;max-width:900px;margin:0 auto;">
                       <iframe src="${proxyUrl}" width="100%" height="100%" style="border:none;"></iframe>
                     </div>
                     <div style='margin-top:0.5rem;font-size:0.9rem;color:#64748b;'>Si el proxy no carga, abre el archivo en una nueva pestaña para descargarlo.</div>`,
              showConfirmButton: true,
              confirmButtonText: 'Cerrar',
              confirmButtonColor: '#6366f1',
              width: '950px',
              background: '#fff'
            });
            return;
          }

          // Proxy not available: try direct cloudinary raw URL (if possible),
          // otherwise open the original `url` in a new tab as fallback.
          const built = CLOUDINARY_CONFIG && CLOUDINARY_CONFIG.cloudName
            ? `https://res.cloudinary.com/${CLOUDINARY_CONFIG.cloudName}/raw/upload/${publicId}`
            : null;
          const openTarget = built || url;
          window.open(openTarget, '_blank', 'noopener,noreferrer');
          Swal.fire({
            icon: 'info',
            title: 'Archivo abierto en nueva pestaña',
            text: 'El visor no estuvo disponible. Se abrió el archivo en una nueva pestaña para descargarlo.',
            timer: 3000,
            showConfirmButton: false
          });
          return;
        }

        // Para otros hosts desconocidos, abrir en nueva pestaña (fallback)
        window.open(url, '_blank', 'noopener,noreferrer');
        Swal.fire({
          icon: 'info',
          title: 'Archivo abierto',
          text: 'El PDF se abrió en una nueva pestaña. Puedes descargarlo desde ahí.',
          timer: 3000,
          showConfirmButton: false
        });
    };
    
    htmlContent += '</div>';
    
    Swal.fire({
      title: '📢 Avisos Oficiales',
      html: htmlContent,
      confirmButtonText: 'Cerrar',
      confirmButtonColor: '#6366f1',
      width: '700px'
    });
  } catch (error) {
    cerrarLoading();
    console.error('Error:', error);
    alertaError('Error al cargar avisos');
  }
};

// Especialidades
window.abrirEspecialidades = function() {
  Swal.fire({
    title: '🔧 Especialidades Técnicas',
    html: `
      <div style="text-align: left; margin-top: 1rem;">
        <h3 style="color: #6366f1; margin-bottom: 0.5rem;">💻 Sistemas Informáticos</h3>
        <p style="color: #94a3b8; font-size: 0.9rem; margin-bottom: 1rem;">
          Programación, bases de datos, redes, desarrollo web y aplicaciones.
        </p>

        <h3 style="color: #ec4899; margin-bottom: 0.5rem;">🍳 Gastronomía</h3>
        <p style="color: #94a3b8; font-size: 0.9rem; margin-bottom: 1rem;">
          Cocina nacional e internacional, pastelería, panadería y servicio.
        </p>

        <h3 style="color: #06b6d4; margin-bottom: 0.5rem;">🏗️ Construcción Civil</h3>
        <p style="color: #94a3b8; font-size: 0.9rem; margin-bottom: 1rem;">
          Lectura de planos, albañilería, topografía y estructuras.
        </p>

        <h3 style="color: #8b5cf6; margin-bottom: 0.5rem;">🔧 Mecánica Automotriz</h3>
        <p style="color: #94a3b8; font-size: 0.9rem;">
          Mecánica básica, electricidad automotriz, sistemas de inyección.
        </p>
      </div>
    `,
    width: 600,
    confirmButtonText: 'Cerrar',
    confirmButtonColor: '#6366f1'
  });
};

// Contacto
window.abrirContacto = function() {
  modalContacto.classList.add('active');
};

window.cerrarContacto = function() {
  modalContacto.classList.remove('active');
};

// Cerrar modal contacto al hacer clic fuera
modalContacto.addEventListener('click', (e) => {
  if (e.target === modalContacto) {
    modalContacto.classList.remove('active');
  }
});

// Mapa
window.abrirMapa = function() {
  modalMapa.classList.add('active');
};

window.cerrarMapa = function() {
  modalMapa.classList.remove('active');
};

// Cerrar modal mapa al hacer clic fuera
modalMapa.addEventListener('click', (e) => {
  if (e.target === modalMapa) {
    modalMapa.classList.remove('active');
  }
});

// Cerrar modales con tecla ESC
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    modalLogin.classList.remove('active');
    modalContacto.classList.remove('active');
    modalMapa.classList.remove('active');
  }
});

// ============================================
// FUNCIÓN PARA DESCARGAR PDF DESDE CLOUDINARY
// ============================================
window.descargarPDF = async function(url, nombreArchivo) {
  try {
    console.log('📥 Intentando descargar:', url);
    mostrarLoading('Descargando archivo...');
    
    // Opción 1: Intentar descarga con fetch (puede fallar por CORS)
    try {
      const response = await fetch(url, {
        mode: 'cors',
        credentials: 'omit'
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const urlTemporal = window.URL.createObjectURL(blob);
        
        const enlace = document.createElement('a');
        enlace.href = urlTemporal;
        enlace.download = nombreArchivo;
        enlace.style.display = 'none';
        document.body.appendChild(enlace);
        enlace.click();
        
        setTimeout(() => {
          document.body.removeChild(enlace);
          window.URL.revokeObjectURL(urlTemporal);
        }, 100);
        
        cerrarLoading();
        alertaExito('Archivo descargado');
        return;
      }
    } catch (corsError) {
      console.warn('⚠️ CORS bloqueado, intentando método alternativo...');
    }
    
    // Opción 2: Abrir en nueva pestaña (siempre funciona)
    cerrarLoading();
    window.open(url, '_blank', 'noopener,noreferrer');
    
    Swal.fire({
      icon: 'info',
      title: 'Archivo abierto',
      text: 'El PDF se abrió en una nueva pestaña. Puedes descargarlo desde ahí.',
      timer: 3000,
      showConfirmButton: false
    });
    
  } catch (error) {
    cerrarLoading();
    console.error('❌ Error al descargar:', error);
    alertaError('No se pudo acceder al archivo. Verifica que esté subido correctamente.');
  }
};
