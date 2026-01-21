// ============================================
// DASHBOARD ADMIN - MAIN
// ============================================

import { verificarSesion, logout } from '../auth/auth.js';
import { 
  listarEstudiantes, 
  crearEstudiante, 
  actualizarEstudiante, 
  eliminarEstudiante,
  buscarEstudiantes,
  resetearPassword
} from './crud-estudiantes.js';
import { crearActividad, editarActividad, eliminarActividad, listarActividades, obtenerTotalesDimension } from './crud-actividades.js';
import { guardarCalificacion, obtenerCalificacionesPorEstudiante, obtenerCalificacionesPorActividad } from './calificaciones.js';
import { registrarAsistenciaMasiva, obtenerAsistenciaPorFecha } from './asistencia.js';
import { obtenerEstadisticasGenerales } from './estadisticas.js';
import { exportarPlanillaExcel, exportarListaEstudiantes, exportarReporteAsistencia } from '../reportes/exportar-excel.js';
import { generarBoletinPDF, generarActaPDF } from '../reportes/exportar-pdf.js';
import { generarBoletinOficial } from '../reportes/boletin-oficial.js';
import { importarEstudiantesExcel } from '../importador/importar-excel.js';
// ✅ IMPORTAR CRUD MATERIAS
import { 
  crearMateria, 
  listarMaterias, 
  actualizarMateria, 
  eliminarMateria,
  inicializarMateriasBase as inicializarMateriasBaseFunc
} from './crud-materias.js';
// ✅ IMPORTAR CRUD USUARIOS
import {
  crearUsuario,
  listarUsuarios,
  obtenerUsuario,
  actualizarUsuario,
  desactivarUsuario,
  reactivarUsuario,
  cambiarPassword as cambiarPasswordUsuario,
  asignarMaterias,
  ROLES,
  PERMISOS,
  tienePermiso
} from './crud-usuarios.js';
// ✅ IMPORTAR SEGUIMIENTO PEDAGÓGICO
import {
  crearRegistroSeguimiento,
  listarRegistrosSeguimiento,
  obtenerHistorialEstudiante,
  calcularPromediosIndicadores,
  detectarAlertas,
  obtenerRadarCurso,
  INDICADORES,
  ESCALA_DESARROLLO,
  TIPOS_EVENTO
} from './seguimiento-pedagogico.js';
import { enviarNotificacionMultiple, notificarNotaBaja, notificarFalta } from '../notificaciones/telegram.js';
// ✅ IMPORTAR GESTIÓN DE HORARIOS Y AVISOS
import {
  subirHorario,
  listarHorarios,
  listarHorariosPublicos,
  eliminarHorario
} from './gestion-horarios.js';
import {
  crearAviso,
  listarAvisos,
  eliminarAviso
} from './gestion-avisos.js';
import { 
  alertaExito, 
  alertaError, 
  alertaAdvertencia,
  confirmarAccion, 
  mostrarLoading, 
  cerrarLoading 
} from '../utils/helpers.js';
// ✅ IMPORTAR CONFIGURACIÓN EDUCATIVA
import { 
  NIVELES_EDUCATIVOS, 
  PARALELOS,
  obtenerCursosPorNivel, 
  obtenerNombreCurso 
} from '../config/configuracion-educativa.js';
import { subirArchivo } from '../utils/cloudinary-upload.js';
import { db, GESTION_ACTUAL } from '../config/firebase-config.js';
import { collection, addDoc, getDocs } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// ============================================
// VERIFICAR SESIÓN
// ============================================
const sesion = verificarSesion();
if (!sesion || !sesion.esAdmin) {
  // Solo permitir acceso a roles administrativos
  window.location.href = 'index.html';

}

// ============================================
// VARIABLES GLOBALES
// ============================================
// ✅ REEMPLAZAR colegio por nivel/curso/paralelo
let colegioActual = 'Colegio 1'; // Mantener temporalmente para colegio único
let nivelActual = 'secundaria';
let cursoActual = '6to_secundaria';
let paraleloActual = 'A';
let trimestreActual = 1; // Se cargará desde Firestore
let estudiantesCache = [];
let actividadesCache = [];
// ...existing code...
function puedeVerPestana(pestana) {
  const permisos = obtenerPermisos();
  return permisos.pestanas.includes(pestana);
}

/**
 * Filtrar estudiantes según rol del usuario
 */
function filtrarEstudiantesPorRol(estudiantes) {
  const permisos = obtenerPermisos();
  
  // Admin y director ven todos
  if (permisos.verTodo) {
    return estudiantes;
  }
  
  // Profesor: solo estudiantes de sus cursos
  if (rolUsuario === 'profesor') {
    if (cursosAsignados.length === 0) {
      console.warn('⚠️ Profesor sin cursos asignados');
      return [];
    }
    return estudiantes.filter(est => cursosAsignados.includes(est.curso));
  }
  
  return estudiantes;
}

/**
 * Filtrar actividades según rol del usuario
 */
function filtrarActividadesPorRol(actividades) {
  const permisos = obtenerPermisos();
  
  // Admin y director ven todas
  if (permisos.verTodo) {
    return actividades;
  }
  
  // Profesor: solo actividades de sus materias
  if (rolUsuario === 'profesor') {
    if (materiasAsignadas.length === 0) {
      console.warn('⚠️ Profesor sin materias asignadas');
      return [];
    }
    return actividades.filter(act => materiasAsignadas.includes(act.materiaId) || materiasAsignadas.includes(act.materia));
  }
  
  return actividades;
}

/**
 * Ocultar pestañas según permisos del usuario
 */
function aplicarPermisosPestanas() {
  const pestanas = ['estudiantes', 'actividades', 'materias', 'asistencia', 'seguimiento', 'reportes', 'usuarios', 'importar'];
  
  pestanas.forEach(pestana => {
    const botonTab = document.getElementById(`tab${pestana.charAt(0).toUpperCase() + pestana.slice(1)}`);
    if (botonTab) {
      if (puedeVerPestana(pestana)) {
        botonTab.style.display = '';
      } else {
        botonTab.style.display = 'none';
      }
    }
  });
  
  // Ocultar panel de control de gestión si es profesor
  const panelGestion = document.getElementById('panelEstadoGestion');
  if (panelGestion && rolUsuario === 'profesor') {
    panelGestion.style.display = 'none';
  }
  
  // Ocultar botones de creación si no tiene permisos de edición
  const permisos = PERMISOS_ROL[rolUsuario] || PERMISOS_ROL.admin;
  if (!permisos.editarTodo) {
    const botonesCrear = ['btnNuevoEstudiante'];
    botonesCrear.forEach(btnId => {
      const boton = document.getElementById(btnId);
      if (boton) boton.style.display = 'none';
    });
  }
  
  // Profesores SÍ pueden crear actividades (de sus materias)
  // pero se valida la materia en el modal
  
  // Actualizar título del dashboard según rol
  const titulo = document.querySelector('title');
  if (titulo) {
    const roles = {
      admin: 'Administrador',
      director: 'Director',
      secretaria: 'Secretaría',
      profesor: 'Profesor'
    };
    titulo.textContent = `Dashboard - ${roles[rolUsuario] || 'Sistema'}`;
  }
  
  console.log(`✅ Permisos aplicados para rol: ${rolUsuario}`);
}

// ============================================
// PERMISOS Y UTILIDADES (fallbacks mínimos)
// ============================================
// Mapeo simple de permisos por rol para la UI
const PERMISOS_ROL = {
  admin: { nombre: 'Administrador', verTodo: true, editarTodo: true, pestanas: ['estudiantes','actividades','materias','asistencia','seguimiento','reportes','usuarios','importar'] },
  director: { nombre: 'Director', verTodo: true, editarTodo: true, pestanas: ['estudiantes','actividades','materias','asistencia','seguimiento','reportes','usuarios','importar'] },
  secretaria: { nombre: 'Secretaria', verTodo: false, editarTodo: false, pestanas: ['estudiantes','asistencia','reportes','importar'] },
  profesor: { nombre: 'Profesor', verTodo: false, editarTodo: false, pestanas: ['estudiantes','actividades','asistencia','seguimiento','reportes'] }
};

// Inicializar rol y asignaciones desde la sesión
let rolUsuario = (sesion && sesion.rol) || localStorage.getItem('rol') || 'admin';
let materiasAsignadas = (sesion && sesion.materiasAsignadas) || JSON.parse(localStorage.getItem('materiasAsignadas') || '[]');
let cursosAsignados = JSON.parse(localStorage.getItem('cursosAsignados') || '[]');

// Obtener permisos actuales (simple wrapper)
function obtenerPermisos() {
  return PERMISOS_ROL[rolUsuario] || PERMISOS_ROL.admin;
}

// ============================================
// CARGADORES BÁSICOS DE PESTAÑAS (evitan ReferenceError)
// Implementaciones mínimas que rellenan tablas/listas en el DOM
// ============================================
window.cargarMaterias = async function() {
  try {
    const nivel = document.getElementById('filtroNivelMaterias')?.value || '';
    const curso = document.getElementById('filtroCursoMaterias')?.value || '';
    const filtros = { colegio: colegioActual };
    if (nivel) filtros.nivel = nivel;
    if (curso) filtros.curso = curso;

    const materias = await listarMaterias(filtros);

    // Rellenar select de cursos según resultados
    const cursosSet = Array.from(new Set(materias.map(m => m.curso).filter(Boolean)));
    const selectCurso = document.getElementById('filtroCursoMaterias');
    if (selectCurso) {
      const current = selectCurso.value || '';
      selectCurso.innerHTML = `<option value="">Todos los cursos</option>` + cursosSet.map(c => `<option value="${c}" ${c===current?'selected':''}>${c}</option>`).join('');
    }

    const tbody = document.getElementById('tablaMaterias');
    if (!tbody) return;
    if (materias.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="px-4 py-8 text-center text-gray-500">No hay materias registradas</td></tr>`;
      return;
    }

    tbody.innerHTML = materias.map((m, i) => `
      <tr>
        <td class="px-3 py-2">${i+1}</td>
        <td class="px-3 py-2">${m.nombre}</td>
        <td class="px-3 py-2">${m.nivel}</td>
        <td class="px-3 py-2">${m.curso||'-'}</td>
        <td class="px-3 py-2 hidden md:table-cell">${m.descripcion||'-'}</td>
        <td class="px-3 py-2 text-center">
          <button onclick="editarMateria('${m.id}')" class="text-blue-600 mr-2">✏️</button>
          <button onclick="eliminarMateriaConfirmar('${m.id}')" class="text-red-600">🗑️</button>
        </td>
      </tr>
    `).join('');

  } catch (error) {
    console.error('Error al cargar materias:', error);
  }
};

window.cargarUsuarios = async function() {
  try {
    const rol = document.getElementById('filtroRolUsuarios')?.value || '';
    const estadoVal = document.getElementById('filtroEstadoUsuarios')?.value;
    const filtros = { colegio: colegioActual };
    if (rol) filtros.rol = rol;
    if (estadoVal !== undefined && estadoVal !== '') filtros.activo = estadoVal === 'true';

    const usuarios = await listarUsuarios(filtros);
    const tbody = document.getElementById('tablaUsuarios');
    if (!tbody) return;

    if (usuarios.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="px-4 py-8 text-center text-gray-500">No hay usuarios</td></tr>`;
      return;
    }

    tbody.innerHTML = usuarios.map((u, i) => `
      <tr>
        <td class="px-4 py-2">${i+1}</td>
        <td class="px-4 py-2">${u.nombre}</td>
        <td class="px-4 py-2">${u.usuario}</td>
        <td class="px-4 py-2">${u.rol}</td>
        <td class="px-4 py-2">${u.email||'-'}</td>
        <td class="px-4 py-2">${u.activo? 'Activo' : 'Inactivo'}</td>
        <td class="px-4 py-2 text-center">
          <button onclick="editarUsuario('${u.id}')" class="text-blue-600">✏️</button>
        </td>
      </tr>
    `).join('');

  } catch (error) {
    console.error('Error al cargar usuarios:', error);
  }
};

window.cargarHorarios = async function() {
  try {
    const agrupados = await listarHorariosPublicos ? await listarHorariosPublicos(colegioActual, GESTION_ACTUAL) : await listarHorarios(colegioActual, nivelActual, cursoActual, paraleloActual);
    // listarHorariosPublicos devuelve {primaria, secundaria}
    const cont = document.getElementById('listaHorarios');
    if (!cont) return;
    cont.innerHTML = '';

    if (Array.isArray(agrupados)) {
      // Vieja forma: lista simple
      agrupados.forEach(h => {
        const el = document.createElement('div');
        el.className = 'p-2 bg-white rounded shadow';
        el.innerHTML = `<div class="flex justify-between items-center"><div><strong>${h.curso} - ${h.paralelo}</strong><div class="text-sm text-gray-600">${h.nombreOriginal||''}</div></div><div><a href="${h.archivo?.url||'#'}" target="_blank" class="text-blue-600">Ver</a></div></div>`;
        cont.appendChild(el);
      });
    } else {
      // Forma agrupada
      const primaria = agrupados.primaria || [];
      const secundaria = agrupados.secundaria || [];

      const renderList = (arr) => {
        if (arr.length === 0) return '<p class="text-center text-gray-500 py-4">No hay horarios registrados</p>';
        return arr.map(h => `
          <div class="p-2 bg-white rounded shadow flex justify-between items-center">
            <div><strong>${h.curso||'-'} - ${h.paralelo||'-'}</strong><div class="text-sm text-gray-600">${h.nombreOriginal||''}</div></div>
            <div><a href="${h.archivo?.url||'#'}" target="_blank" class="text-blue-600">Ver</a></div>
          </div>
        `).join('');
      };

      cont.innerHTML = `${renderList(primaria)}${renderList(secundaria)}`;
    }

  } catch (error) {
    console.error('Error al cargar horarios:', error);
  }
};

// Actualizar el texto informativo del bloque de horarios (colegio - nivel - curso - paralelo)
window.actualizarInfoHorario = function() {
  const el = document.getElementById('infoHorario');
  if (!el) return;
  const nivelTexto = nivelActual ? (nivelActual.charAt(0).toUpperCase() + nivelActual.slice(1)) : '';
  const cursoTexto = obtenerNombreCurso ? (obtenerNombreCurso(cursoActual) || cursoActual) : cursoActual;
  el.textContent = `${colegioActual} - ${nivelTexto} - ${cursoTexto} - ${paraleloActual}`;
};

// Wrapper global para el input onchange en dashboard-admin.html
// Este wrapper toma el archivo del input #archivoHorario y llama a la función
// `subirHorario` importada desde `gestion-horarios.js` con los parámetros actuales.
window.subirHorario = async function() {
  try {
    const input = document.getElementById('archivoHorario');
    if (!input) {
      alertaError('No se encontró el campo de archivo de horario');
      return;
    }
    const file = input.files && input.files[0];
    if (!file) {
      alertaError('No se seleccionó ningún archivo.');
      return;
    }

    mostrarLoading('Subiendo horario...');

    // Llamar a la función del módulo que sube el archivo y guarda el registro
    const resultado = await subirHorario(file, colegioActual, nivelActual, cursoActual, paraleloActual, GESTION_ACTUAL);

    cerrarLoading();
    if (resultado) {
      alertaExito('Horario subido correctamente');
      // Recargar la lista de horarios en pantalla
      if (typeof window.cargarHorarios === 'function') await window.cargarHorarios();
      if (typeof window.actualizarInfoHorario === 'function') window.actualizarInfoHorario();
      // limpiar input
      input.value = '';
    }
  } catch (err) {
    cerrarLoading();
    console.error('Error en wrapper subirHorario:', err);
    alertaError(err.message || 'Error al subir el horario');
  }
};

// Abrir modal para crear nuevo aviso
window.abrirModalNuevoAviso = function() {
  const modal = document.getElementById('modalNuevoAviso');
  if (!modal) return;
  // Limpiar campos del formulario
  const form = document.getElementById('formNuevoAviso');
  if (form) form.reset();
  modal.classList.remove('hidden');
};

// Cerrar modal de aviso
window.cerrarModalAviso = function() {
  const modal = document.getElementById('modalNuevoAviso');
  if (!modal) return;
  modal.classList.add('hidden');
};

// Guardar aviso desde el modal (handler para onsubmit)
window.guardarAviso = async function(event) {
  event.preventDefault();
  try {
    const titulo = document.getElementById('tituloAviso')?.value?.trim();
    const descripcion = document.getElementById('descripcionAviso')?.value?.trim();
    const fecha = document.getElementById('fechaAviso')?.value;
    const destacado = document.getElementById('avisoDestacado')?.checked || false;
    const urgente = document.getElementById('avisoUrgente')?.checked || false;
    const archivoInput = document.getElementById('documentoAviso');
    const archivo = archivoInput && archivoInput.files && archivoInput.files[0] ? archivoInput.files[0] : null;

    const datos = {
      colegio: colegioActual,
      titulo,
      descripcion,
      fecha,
      destacado,
      urgente
    };

    mostrarLoading('Publicando aviso...');
    const resultado = await crearAviso(datos, archivo);
    cerrarLoading();
    if (resultado) {
      alertaExito('Aviso publicado correctamente');
      window.cerrarModalAviso();
      if (typeof window.cargarAvisos === 'function') window.cargarAvisos();
    }
  } catch (err) {
    cerrarLoading();
    console.error('Error al guardar aviso:', err);
    alertaError(err.message || 'Error al publicar aviso');
  }
};

window.cargarAvisos = async function() {
  try {
    const avisos = await listarAvisos(colegioActual);
    const cont = document.getElementById('listaAvisos');
    if (!cont) return;
    if (!avisos || avisos.length === 0) {
      cont.innerHTML = '<p class="text-center text-gray-500 py-4">No hay avisos registrados</p>';
      return;
    }

    cont.innerHTML = avisos.map(a => `
      <div class="p-3 bg-white rounded shadow">
        <div class="flex justify-between items-start">
          <div>
            <h4 class="font-semibold">${a.titulo}</h4>
            <p class="text-sm text-gray-600">${new Date(a.fecha).toLocaleDateString()}</p>
            <p class="text-sm mt-2 text-gray-700">${a.descripcion}</p>
          </div>
          <div>
            ${a.documento ? `<a href="${a.documento.url}" target="_blank" class="bg-blue-600 text-white px-3 py-2 rounded">Ver Documento</a>` : ''}
          </div>
        </div>
      </div>
    `).join('');

  } catch (error) {
    console.error('Error al cargar avisos:', error);
  }
};

window.cargarSeguimiento = async function() {
  try {
    const estudianteId = document.getElementById('filtroEstudianteSeguimiento')?.value || '';
    const evento = document.getElementById('filtroEvento')?.value || '';
    const dias = parseInt(document.getElementById('filtroDias')?.value || '30', 10);

    const filtros = { colegio: colegioActual, limite: 500 };
    if (estudianteId) filtros.estudianteId = estudianteId;
    if (evento) filtros.evento = evento;

    const registros = await listarRegistrosSeguimiento(filtros);

    // Mostrar en la tabla historial
    const tbody = document.getElementById('tablaHistorialSeguimiento');
    if (!tbody) return;
    if (!registros || registros.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="px-4 py-8 text-center text-gray-500">No hay registros</td></tr>`;
      return;
    }

    tbody.innerHTML = registros.map(r => `
      <tr>
        <td class="px-4 py-2">${new Date(r.fecha).toLocaleDateString()}</td>
        <td class="px-4 py-2">${r.estudianteNombre}</td>
        <td class="px-4 py-2">${JSON.stringify(r.indicadores)}</td>
        <td class="px-4 py-2">${r.observacion}</td>
        <td class="px-4 py-2">${r.profesorNombre || '-'}</td>
        <td class="px-4 py-2 text-center"><button onclick="verDetalleSeguimiento('${r.id}')" class="text-blue-600">👁️</button></td>
      </tr>
    `).join('');

  } catch (error) {
    console.error('Error al cargar seguimiento:', error);
  }
};

// ============================================
// INICIALIZACIÓN
// ============================================
window.addEventListener('DOMContentLoaded', async () => {
  // ✅ Aplicar permisos por rol
  obtenerPermisos();
  aplicarPermisosPestanas();
  
  // ✅ Cargar trimestre activo desde Firestore
  try {
    const { obtenerTrimestreActivo } = await import('./gestion-estado.js');
    trimestreActual = await obtenerTrimestreActivo();
    document.getElementById('selectTrimestre').value = trimestreActual;
    document.getElementById('badgeTrimestre').textContent = `📍 TRABAJANDO EN Q${trimestreActual}`;
    console.log(`✅ Trimestre activo cargado: Q${trimestreActual}`);
  } catch (error) {
    console.error('Error al cargar trimestre activo:', error);
    trimestreActual = 1; // Fallback a Q1
  }
  
  // ✅ INICIALIZAR SELECTORES DINÁMICOS
  cargarOpcionesCurso();
  
  // Cargar datos del curso por defecto
  await cargarEstudiantes();
  await cargarEstadisticas();
  await cargarActividades();
});

// ============================================
// FUNCIONES DE SELECTORES DINÁMICOS
// ============================================

/**
 * Cargar opciones de curso según nivel seleccionado
 */
function cargarOpcionesCurso() {
  const nivel = document.getElementById('selectNivel').value;
  const selectCurso = document.getElementById('selectCurso');
  
  const cursos = obtenerCursosPorNivel(nivel);
  
  selectCurso.innerHTML = cursos.map(curso => 
    `<option value="${curso.id}" ${curso.id === cursoActual ? 'selected' : ''}>${curso.nombre}</option>`
  ).join('');
}

/**
 * Manejar cambio de nivel
 */
window.cambiarNivel = async function() {
  nivelActual = document.getElementById('selectNivel').value;
  cargarOpcionesCurso();
  cursoActual = document.getElementById('selectCurso').value;
  await recargarDatos();
};

/**
 * Manejar cambio de curso
 */
window.cambiarCurso = async function() {
  cursoActual = document.getElementById('selectCurso').value;
  await recargarDatos();
};

/**
 * Manejar cambio de paralelo
 */
window.cambiarParalelo = async function() {
  paraleloActual = document.getElementById('selectParalelo').value;
  await recargarDatos();
};

/**
 * Recargar datos después de cambiar filtros
 */
async function recargarDatos() {
  mostrarLoading('Cargando datos...');
  try {
    await cargarEstudiantes();
    await cargarEstadisticas();
    await cargarActividades();
    cerrarLoading();
  } catch (error) {
    cerrarLoading();
    alertaError('Error al recargar datos');
  }
}

// ============================================
// TABS
// ============================================
// Definir una única función global para que los `onclick` inline la encuentren
window.cambiarTab = function(tab) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.tab-button').forEach(el => {
    el.classList.remove('active', 'border-blue-500', 'text-blue-600');
    el.classList.add('text-gray-600');
  });

  const content = document.getElementById(`contenido${tab.charAt(0).toUpperCase() + tab.slice(1)}`);
  if (content) content.classList.remove('hidden');

  const btn = document.getElementById(`tab${tab.charAt(0).toUpperCase() + tab.slice(1)}`);
  if (btn) {
    btn.classList.add('active', 'border-blue-500', 'text-blue-600');
    btn.classList.remove('text-gray-600');
  }

  // Cargar datos según el tab
  if (tab === 'actividades') {
    cargarActividades();
  } else if (tab === 'materias') {
    cargarMaterias();
  } else if (tab === 'usuarios') {
    cargarUsuarios();
  } else if (tab === 'seguimiento') {
    cargarSeguimiento();
  } else if (tab === 'horarios') {
    cargarHorarios();
    actualizarInfoHorario();
  } else if (tab === 'avisos') {
    cargarAvisos();
  }
};

// Asignar listeners dinámicos a los botones de pestañas (garantizado)
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab-button').forEach(btn => {
    btn.onclick = null; // Elimina cualquier onclick residual
    btn.addEventListener('click', () => {
      const tab = btn.id.replace('tab', '').toLowerCase();
      window.cambiarTab(tab);
    });
  });
});

// ============================================
// ESTADÍSTICAS
// ============================================
async function cargarEstadisticas() {
  try {
    const stats = await obtenerEstadisticasGenerales(colegioActual, trimestreActual);
    
    document.getElementById('statTotal').textContent = stats.totalEstudiantes;
    document.getElementById('statPromedio').textContent = stats.promedioGeneral;
    document.getElementById('statAprobados').textContent = stats.aprobados;
    document.getElementById('statRiesgo').textContent = stats.reprobados + stats.conProblemasAsistencia;

    if (stats.estudiantesIncompletos > 0) {
      const badge = document.getElementById('estudiantesIncompletos');
      badge.textContent = `${stats.estudiantesIncompletos} incompletos`;
      badge.classList.remove('hidden');
    }
  } catch (error) {
    console.error('Error al cargar estadísticas:', error);
  }
}

// ============================================
// CAMBIAR TRIMESTRE
// ============================================
window.cambiarTrimestre = async function() {
  trimestreActual = parseInt(document.getElementById('selectTrimestre').value);
  
  // Actualizar badge visual
  document.getElementById('badgeTrimestre').textContent = `📍 TRABAJANDO EN Q${trimestreActual}`;
  
  await cargarEstadisticas();
  await cargarEstudiantes();
  if (document.getElementById('tabActividades').classList.contains('active')) {
    await cargarActividades();
  }
};

// ============================================
// ESTUDIANTES
// ============================================
async function cargarEstudiantes() {
  mostrarLoading('Cargando estudiantes...');
  
  try {
    // ✅ USAR FILTROS DINÁMICOS
    const filtros = {
      colegio: colegioActual,
      nivel: nivelActual,
      curso: cursoActual,
      paralelo: paraleloActual
    };
    
    let estudiantes = await listarEstudiantes(filtros);
    
    // ✅ FILTRAR POR ROL
    estudiantes = filtrarEstudiantesPorRol(estudiantes);
    
    estudiantesCache = estudiantes;
    renderizarEstudiantes(estudiantes);
    
    // Mostrar curso actual en lugar de colegio
    const nombreCurso = obtenerNombreCurso(cursoActual);
    document.getElementById('totalEstudiantes').textContent = `${estudiantes.length} estudiantes - ${nombreCurso} ${paraleloActual}`;
    cerrarLoading();
  } catch (error) {
    cerrarLoading();
    alertaError('Error al cargar estudiantes');
    console.error(error);
  }
}

function renderizarEstudiantes(estudiantes) {
  const tbody = document.getElementById('tablaEstudiantes');
  
  if (estudiantes.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="px-4 py-8 text-center text-gray-500">
          No hay estudiantes registrados
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = estudiantes.map((est, index) => {
    const incompleto = !est.ci || !est.rude || !est.telefono;
    const badgeClass = incompleto ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800';
    const badgeText = incompleto ? 'Incompleto' : 'Completo';
    
    // ✅ Mostrar especialidad si existe
    const especialidadTexto = est.especialidad || '-';

    return `
      <tr class="hover:bg-gray-50">
        <td class="px-4 py-3 text-sm">${index + 1}</td>
        <td class="px-4 py-3">
          <div class="font-medium">${est.apellidos} ${est.nombres}</div>
          <div class="text-xs text-gray-500 md:hidden">${est.colegio}</div>
        </td>
        <td class="px-4 py-3 text-sm hidden md:table-cell">${est.ci || '-'}</td>
        <td class="px-4 py-3 text-sm hidden md:table-cell">${est.rude || '-'}</td>
        <td class="px-4 py-3 text-sm hidden lg:table-cell">${est.colegio}</td>
        <td class="px-4 py-3 text-sm hidden xl:table-cell">
          ${est.especialidad ? `<span class="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">${especialidadTexto}</span>` : '-'}
        </td>
        <td class="px-4 py-3 hidden lg:table-cell">
          <span class="px-2 py-1 text-xs rounded-full ${badgeClass}">${badgeText}</span>
        </td>
        <td class="px-4 py-3">
          <div class="flex justify-center gap-2">
            ${PERMISOS_ROL[rolUsuario]?.editarTodo ? `<button onclick="editarEstudiante('${est.id}')" class="text-blue-600 hover:text-blue-800" title="Editar">✏️</button>` : ''}
            <button onclick="verDetalleEstudiante('${est.id}')" class="text-green-600 hover:text-green-800" title="Ver detalle">👁️</button>
            <button onclick="descargarBoletinOficial('${est.id}')" class="text-purple-600 hover:text-purple-800" title="Boletín Oficial">📄</button>
            ${PERMISOS_ROL[rolUsuario]?.editarTodo ? `<button onclick="resetearPasswordEstudiante('${est.id}')" class="text-yellow-600 hover:text-yellow-800" title="Resetear contraseña">🔑</button>` : ''}
            ${PERMISOS_ROL[rolUsuario]?.editarTodo ? `<button onclick="eliminarEstudianteConfirmar('${est.id}')" class="text-red-600 hover:text-red-800" title="Eliminar">🗑️</button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ============================================
// MODAL NUEVO ESTUDIANTE
// ============================================
window.mostrarModalNuevoEstudiante = function() {
  document.getElementById('modalNuevoEstudiante').classList.remove('hidden');
  document.getElementById('formNuevoEstudiante').reset();
  if (colegioActual) {
    // El colegio se toma del selector global
  }
};

window.cerrarModalEstudiante = function() {
  document.getElementById('modalNuevoEstudiante').classList.add('hidden');
};

// ============================================
// MATERIAS: MODAL Y ACCIONES
// ============================================
window.abrirModalMateria = function() {
  const modal = document.getElementById('modalMateria');
  document.getElementById('formMateria').reset();
  document.getElementById('materiaId').value = '';
  document.getElementById('tituloModalMateria').textContent = 'Nueva Materia';
  document.getElementById('campoEspecialidadMateria').classList.add('hidden');
  modal.classList.remove('hidden');
};

window.cerrarModalMateria = function() {
  const modal = document.getElementById('modalMateria');
  modal.classList.add('hidden');
};

window.mostrarCampoEspecialidadMateria = function() {
  const checkbox = document.getElementById('esMateriaTecnica');
  const campo = document.getElementById('campoEspecialidadMateria');
  if (checkbox.checked) campo.classList.remove('hidden'); else campo.classList.add('hidden');
};

window.editarMateria = async function(id) {
  try {
    mostrarLoading('Cargando materia...');
    const materias = await listarMaterias({ colegio: colegioActual });
    const materia = materias.find(m => m.id === id);
    if (!materia) {
      cerrarLoading();
      alertaError('Materia no encontrada');
      return;
    }

    document.getElementById('materiaId').value = materia.id;
    document.getElementById('nombreMateria').value = materia.nombre || '';
    document.getElementById('nivelMateria').value = materia.nivel || '';
    document.getElementById('cursoMateria').value = materia.curso || '';
    document.getElementById('descripcionMateria').value = materia.descripcion || '';
    document.getElementById('esMateriaTecnica').checked = !!materia.esMateriaTecnica;
    if (materia.esMateriaTecnica) {
      document.getElementById('campoEspecialidadMateria').classList.remove('hidden');
      document.getElementById('especialidadRequeridaMateria').value = materia.especialidadRequerida || '';
    } else {
      document.getElementById('campoEspecialidadMateria').classList.add('hidden');
      document.getElementById('especialidadRequeridaMateria').value = '';
    }

    document.getElementById('tituloModalMateria').textContent = 'Editar Materia';
    cerrarLoading();
    document.getElementById('modalMateria').classList.remove('hidden');
  } catch (error) {
    cerrarLoading();
    console.error('Error al cargar materia para editar:', error);
    alertaError('Error al cargar materia');
  }
};

document.getElementById('formMateria').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('materiaId').value;
  const datos = {
    nombre: document.getElementById('nombreMateria').value.trim(),
    colegio: colegioActual,
    nivel: document.getElementById('nivelMateria').value,
    curso: document.getElementById('cursoMateria').value || null,
    descripcion: document.getElementById('descripcionMateria').value.trim() || '',
    esMateriaTecnica: document.getElementById('esMateriaTecnica').checked,
    especialidadRequerida: document.getElementById('especialidadRequeridaMateria')?.value || null
  };

  mostrarLoading(id ? 'Actualizando materia...' : 'Creando materia...');
  try {
    if (id) {
      await actualizarMateria(id, datos);
      alertaExito('Materia actualizada');
    } else {
      await crearMateria(datos);
      alertaExito('Materia creada');
    }
    cerrarLoading();
    cerrarModalMateria();
    await cargarMaterias();
  } catch (error) {
    cerrarLoading();
    console.error('Error al guardar materia:', error);
    alertaError('Error al guardar materia');
  }
});

window.eliminarMateriaConfirmar = async function(id) {
  const materias = await listarMaterias({ colegio: colegioActual });
  const materia = materias.find(m => m.id === id);
  if (!materia) return;

  const result = await confirmarAccion(`Se eliminará la materia ${materia.nombre}`, '¿Confirmar eliminación?');
  if (!result.isConfirmed) return;

  mostrarLoading('Eliminando materia...');
  try {
    await eliminarMateria(id);
    cerrarLoading();
    alertaExito('Materia eliminada');
    await cargarMaterias();
  } catch (error) {
    cerrarLoading();
    console.error('Error al eliminar materia:', error);
    alertaError('Error al eliminar materia');
  }
};

window.resetearMaterias = async function() {
  const confirmarReset = await confirmarAccion('Se eliminarán (soft) todas las materias del colegio y se cargarán las oficiales. ¿Continuar?', 'Resetear Materias');
  if (!confirmarReset.isConfirmed) return;

  mostrarLoading('Reseteando materias...');
  try {
    const materias = await listarMaterias({ colegio: colegioActual });
    for (const m of materias) {
      await eliminarMateria(m.id);
    }

    // Cargar materias base oficiales
    await inicializarMateriasBaseFunc(colegioActual);

    cerrarLoading();
    alertaExito('Materias reseteadas y oficiales cargadas');
    await cargarMaterias();
  } catch (error) {
    cerrarLoading();
    console.error('Error al resetear materias:', error);
    alertaError('Error al resetear materias');
  }
};

document.getElementById('formNuevoEstudiante').addEventListener('submit', async (e) => {
  e.preventDefault();

  const datos = {
    nombres: document.getElementById('nombres').value.trim(),
    apellidos: document.getElementById('apellidos').value.trim(),
    ci: document.getElementById('ci').value.trim(),
    rude: document.getElementById('rude').value.trim(),
    telefono: document.getElementById('telefono').value.trim(),
    colegio: colegioActual,
    // ✅ AGREGAR CAMPOS DE NIVEL/CURSO/PARALELO
    nivel: document.getElementById('nivelEstudiante').value,
    curso: document.getElementById('cursoEstudiante').value,
    paralelo: document.getElementById('paraleloEstudiante').value,
    // ✅ AGREGAR ESPECIALIDAD (si aplica)
    especialidad: document.getElementById('especialidadEstudiante').value || null,
    // ✅ DATOS DEL APODERADO (opcionales)
    nombreApoderado: document.getElementById('nombreApoderado').value.trim() || null,
    telefonoApoderado: document.getElementById('telefonoApoderado').value.trim() || null,
    relacionApoderado: document.getElementById('relacionApoderado').value || null
  };

  mostrarLoading('Guardando estudiante...');

  try {
    const resultado = await crearEstudiante(datos);
    cerrarLoading();
    
    await Swal.fire({
      icon: 'success',
      title: '¡Estudiante creado!',
      html: `
        <p><strong>Contraseña generada:</strong></p>
        <p class="text-2xl font-bold text-blue-600">${resultado.password}</p>
        <p class="text-sm text-gray-600 mt-2">Guarda esta contraseña y compártela con el estudiante</p>
      `,
      confirmButtonText: 'Copiar contraseña',
      showCancelButton: true,
      cancelButtonText: 'Cerrar'
    }).then((result) => {
      if (result.isConfirmed) {
        navigator.clipboard.writeText(resultado.password);
        alertaExito('Contraseña copiada al portapapeles');
      }
    });

    window.cerrarModalEstudiante();
    await cargarEstudiantes();
    await cargarEstadisticas();
  } catch (error) {
    cerrarLoading();
    alertaError(error.message || 'Error al guardar');
  }
});

// ============================================
// EDITAR ESTUDIANTE
// ============================================
window.editarEstudiante = async function(id) {
  const estudiante = estudiantesCache.find(e => e.id === id);
  if (!estudiante) return;

  document.getElementById('editarEstudianteId').value = id;
  document.getElementById('editarNombres').value = estudiante.nombres;
  document.getElementById('editarApellidos').value = estudiante.apellidos;
  document.getElementById('editarCi').value = estudiante.ci || '';
  document.getElementById('editarRude').value = estudiante.rude || '';
  document.getElementById('editarTelefono').value = estudiante.telefono || '';
  // El colegio del estudiante es fijo
  
  // ✅ Cargar nivel, curso, paralelo
  document.getElementById('editarNivel').value = estudiante.nivel || '';
  await cargarCursosEditar(); // Cargar cursos según nivel
  document.getElementById('editarCurso').value = estudiante.curso || '';
  document.getElementById('editarParalelo').value = estudiante.paralelo || 'A';
  
  // ✅ Cargar especialidad si existe
  const selectEspecialidad = document.getElementById('editarEspecialidad');
  if (selectEspecialidad) {
    selectEspecialidad.value = estudiante.especialidad || '';
  }
  
  // ✅ Cargar datos de apoderado
  document.getElementById('editarNombreApoderado').value = estudiante.nombreApoderado || '';
  document.getElementById('editarTelefonoApoderado').value = estudiante.telefonoApoderado || '';
  document.getElementById('editarRelacionApoderado').value = estudiante.relacionApoderado || 'Padre';
  
  // Mostrar campo especialidad si corresponde
  mostrarCampoEspecialidadEditar();

  document.getElementById('modalEditarEstudiante').classList.remove('hidden');
};

window.cerrarModalEditarEstudiante = function() {
  document.getElementById('modalEditarEstudiante').classList.add('hidden');
};

document.getElementById('formEditarEstudiante').addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = document.getElementById('editarEstudianteId').value;
  const datos = {
    nombres: document.getElementById('editarNombres').value.trim(),
    apellidos: document.getElementById('editarApellidos').value.trim(),
    ci: document.getElementById('editarCi').value.trim(),
    rude: document.getElementById('editarRude').value.trim(),
    telefono: document.getElementById('editarTelefono').value.trim(),
    colegio: estudiante.colegio, // Mantener colegio original del estudiante
    // ✅ Agregar nivel, curso, paralelo, especialidad
    nivel: document.getElementById('editarNivel').value,
    curso: document.getElementById('editarCurso').value,
    paralelo: document.getElementById('editarParalelo').value,
    especialidad: document.getElementById('editarEspecialidad').value || null,
    // ✅ Datos del apoderado (opcionales)
    nombreApoderado: document.getElementById('editarNombreApoderado').value.trim() || null,
    telefonoApoderado: document.getElementById('editarTelefonoApoderado').value.trim() || null,
    relacionApoderado: document.getElementById('editarRelacionApoderado').value || null
  };

  mostrarLoading('Actualizando...');

  try {
    await actualizarEstudiante(id, datos);
    cerrarLoading();
    alertaExito('Estudiante actualizado correctamente');
    window.cerrarModalEditarEstudiante();
    await cargarEstudiantes();
  } catch (error) {
    cerrarLoading();
    alertaError(error.message || 'Error al actualizar');
  }
});

// ============================================
// ELIMINAR ESTUDIANTE
// ============================================
window.eliminarEstudianteConfirmar = async function(id) {
  const estudiante = estudiantesCache.find(e => e.id === id);
  if (!estudiante) return;

  const result = await confirmarAccion(
    `Se eliminará a ${estudiante.nombres} ${estudiante.apellidos}`,
    '¿Estás seguro?'
  );

  if (result.isConfirmed) {
    mostrarLoading('Eliminando...');
    try {
      await eliminarEstudiante(id);
      cerrarLoading();
      alertaExito('Estudiante eliminado');
      await cargarEstudiantes();
      await cargarEstadisticas();
    } catch (error) {
      cerrarLoading();
      alertaError('Error al eliminar');
    }
  }
};

// ============================================
// RESETEAR CONTRASEÑA
// ============================================
window.resetearPasswordEstudiante = async function(id) {
  const result = await confirmarAccion(
    'Se generará una nueva contraseña para este estudiante',
    '¿Resetear contraseña?'
  );

  if (result.isConfirmed) {
    mostrarLoading('Reseteando contraseña...');
    try {
      const resultado = await resetearPassword(id);
      cerrarLoading();
      
      await Swal.fire({
        icon: 'success',
        title: 'Contraseña reseteada',
        html: `
          <p><strong>Nueva contraseña:</strong></p>
          <p class="text-2xl font-bold text-blue-600">${resultado.password}</p>
        `,
        confirmButtonText: 'Copiar',
        showCancelButton: true,
        cancelButtonText: 'Cerrar'
      }).then((result) => {
        if (result.isConfirmed) {
          navigator.clipboard.writeText(resultado.password);
          alertaExito('Contraseña copiada');
        }
      });
    } catch (error) {
      cerrarLoading();
      alertaError('Error al resetear');
    }
  }
};

// ============================================
// BUSCAR ESTUDIANTES
// ============================================
window.buscarEstudiantes = async function() {
  const termino = document.getElementById('buscarEstudiante').value.trim();
  
  if (termino === '') {
    renderizarEstudiantes(estudiantesCache);
    return;
  }

  try {
    const resultados = await buscarEstudiantes(termino, colegioActual, trimestreActual);
    renderizarEstudiantes(resultados);
  } catch (error) {
    console.error('Error en búsqueda:', error);
  }
};

// ============================================
// CAMBIAR COLEGIO
// ============================================
window.cambiarColegio = async function() {
  colegioActual = document.getElementById('selectColegio').value;
  await cargarEstudiantes();
  await cargarEstadisticas();
};

// ============================================
// ACTIVIDADES
// ============================================
async function cargarActividades() {
  mostrarLoading('Cargando actividades...');

  try {
    // ✅ USAR FILTROS DINÁMICOS
    const filtros = {
      colegio: colegioActual,
      nivel: nivelActual,
      curso: cursoActual,
      paralelo: paraleloActual,
      trimestre: trimestreActual
    };
    
    let actividades = await listarActividades(filtros);
    
    // ✅ FILTRAR POR ROL
    actividades = filtrarActividadesPorRol(actividades);
    
    const totales = await obtenerTotalesDimension(filtros);
    
    actividadesCache = actividades;

    const disponibleSer = document.getElementById('disponibleSer');
    const disponibleSaber = document.getElementById('disponibleSaber');
    const disponibleHacer = document.getElementById('disponibleHacer');
    const disponibleAuto = document.getElementById('disponibleAuto');
    
    if (disponibleSer) disponibleSer.textContent = totales.disponibles.ser;
    if (disponibleSaber) disponibleSaber.textContent = totales.disponibles.saber;
    if (disponibleHacer) disponibleHacer.textContent = totales.disponibles.hacer;
    if (disponibleAuto) disponibleAuto.textContent = totales.disponibles.autoevaluacion;

    renderizarActividades(actividades);
    cerrarLoading();
  } catch (error) {
    cerrarLoading();
    console.log('No se pudieron cargar actividades:', error);
    // Mostrar lista vacía en lugar de error
    renderizarActividades([]);
  }
}

function renderizarActividades(actividades) {
  const container = document.getElementById('listaActividades');
  
  if (actividades.length === 0) {
    container.innerHTML = `
      <p class="text-center text-gray-500 py-8">No hay actividades registradas</p>
    `;
    return;
  }

  container.innerHTML = actividades.map(act => {
    const colorClass = {
      ser: 'blue',
      saber: 'green',
      hacer: 'yellow'
    }[act.tipo];
    
    // ✅ Obtener información de la materia
    const materia = act.materiaId ? materiasCache.find(m => m.id === act.materiaId) : null;
    const infoMateria = materia ? 
      (materia.esMateriaTecnica ? 
        `📚 ${materia.nombre} (Técnica: ${materia.especialidadRequerida})` : 
        `📚 ${materia.nombre}`) : 
      '';

    return `
      <div class="bg-white border-l-4 border-${colorClass}-500 p-4 rounded shadow hover:shadow-md transition">
        <div class="flex justify-between items-start">
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-2">
              <span class="bg-${colorClass}-100 text-${colorClass}-800 px-2 py-1 rounded text-xs font-semibold uppercase">
                ${act.tipo}
              </span>
              <span class="text-gray-600 text-sm">${act.fecha.split('-').reverse().join('/')}</span>
            </div>
            <h4 class="font-bold text-lg">${act.titulo}</h4>
            ${infoMateria ? `<p class="text-xs text-gray-600 mb-1">${infoMateria}</p>` : ''}
            <p class="text-sm text-gray-600">${act.descripcion || ''}</p>
            <p class="text-sm font-semibold mt-2">Puntaje: ${act.puntajeMaximo} puntos</p>
          </div>
          <div class="flex gap-2">
            <button onclick="editarActividadModal('${act.id}')" class="text-yellow-600 hover:text-yellow-800" title="Editar">✏️</button>
            <button onclick="calificarActividad('${act.id}')" class="text-green-600 hover:text-green-800" title="Calificar">📝</button>
            <button onclick="verNotasActividad('${act.id}')" class="text-blue-600 hover:text-blue-800" title="Ver Notas">👁️</button>
            <button onclick="notificarTareasNoEntregadas('${act.id}')" class="text-purple-600 hover:text-purple-800" title="Notificar no entregadas">📢</button>
            <button onclick="eliminarActividadConfirmar('${act.id}')" class="text-red-600 hover:text-red-800" title="Eliminar">🗑️</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ============================================
// CALIFICAR ACTIVIDAD
// ============================================
window.calificarActividad = async function(actividadId) {
  const actividad = actividadesCache.find(a => a.id === actividadId);
  if (!actividad) {
    alertaError('Actividad no encontrada');
    return;
  }

  // ✅ Obtener materia para saber si es técnica
  let materia = null;
  let estudiantesFiltrados = estudiantesCache.filter(e => e.colegio === colegioActual);
  
  if (actividad.materiaId) {
    materia = materiasCache.find(m => m.id === actividad.materiaId);
    
    // Si es materia técnica, filtrar por especialidad en lugar de paralelo
    if (materia && materia.esMateriaTecnica && materia.especialidadRequerida) {
      estudiantesFiltrados = estudiantesCache.filter(e => 
        e.colegio === colegioActual && 
        e.especialidad === materia.especialidadRequerida
      );
    }
  }

  const { value: formValues } = await Swal.fire({
    title: `Calificar: ${actividad.titulo}`,
    html: `
      ${materia?.esMateriaTecnica ? `
        <p class="text-sm text-blue-600 mb-2">
          📚 Materia técnica: ${materia.especialidadRequerida} 
          (${estudiantesFiltrados.length} estudiantes)
        </p>
      ` : ''}
      <div style="max-height: 400px; overflow-y: auto;">
        ${estudiantesFiltrados.map(est => `
          <div class="mb-4 p-2 border-b">
            <strong>${est.apellidos} ${est.nombres}</strong>
            ${materia?.esMateriaTecnica ? `<span class="text-xs text-gray-500">(${est.paralelo})</span>` : ''}
            <input type="number" id="nota_${est.id}" min="0" max="${actividad.puntajeMaximo}" class="w-full border rounded px-2 py-1 mt-1" placeholder="Nota 0-${actividad.puntajeMaximo}">
            <textarea id="obs_${est.id}" class="w-full border rounded px-2 py-1 mt-1" placeholder="Observación (opcional)"></textarea>
          </div>
        `).join('')}
      </div>
    `,
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: 'Guardar Calificaciones',
    preConfirm: () => {
      const calificaciones = estudiantesFiltrados.map(est => {
        const nota = document.getElementById(`nota_${est.id}`).value;
        const obs = document.getElementById(`obs_${est.id}`).value;
        if (nota !== '' && parseInt(nota) >= 0) {
          return { estudianteId: est.id, actividadId, nota: parseInt(nota), observacion: obs || '', tipo: actividad.tipo, trimestre: trimestreActual };
        }
        return null;
      }).filter(c => c);

      if (calificaciones.length === 0) {
        Swal.showValidationMessage('Ingresa al menos una nota válida');
        return false;
      }
      return calificaciones;
    }
  });

  if (formValues) {
    mostrarLoading('Guardando calificaciones...');
    try {
      for (const calif of formValues) {
        await guardarCalificacion(calif);
      }
      cerrarLoading();
      alertaExito('Calificaciones guardadas con éxito');
      await cargarActividades();
      await cargarEstadisticas();
    } catch (error) {
      cerrarLoading();
      alertaError('Error al guardar calificaciones: ' + error.message);
      console.error(error);
    }
  }
};

// ============================================
// EDITAR CALIFICACIÓN INDIVIDUAL
// ============================================
window.editarCalificacionIndividual = async function(calificacionId) {
  try {
    // Cerrar cualquier modal existente
    Swal.close();
    
    // Pequeña pausa
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const { obtenerCalificacionPorId, editarCalificacion } = await import('./calificaciones.js');
    const calificacion = await obtenerCalificacionPorId(calificacionId);
    const actividad = actividadesCache.find(a => a.id === calificacion.actividadId);
    const estudiante = estudiantesCache.find(e => e.id === calificacion.estudianteId);

    if (!actividad || !estudiante) {
      alertaError('No se pudo encontrar los datos necesarios');
      return;
    }

    const { value: result } = await Swal.fire({
      title: `Editar nota de ${estudiante.apellidos}`,
      html: `
        <div class="text-left space-y-3">
          <div>
            <label class="block text-sm font-medium mb-1">Actividad:</label>
            <p class="font-semibold">${actividad.titulo}</p>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Nota actual:</label>
            <p class="font-semibold">${calificacion.nota} / ${actividad.puntajeMaximo}</p>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Nueva nota:</label>
            <input 
              type="number" 
              id="nuevaNotaInput" 
              min="0" 
              max="${actividad.puntajeMaximo}" 
              value="${calificacion.nota}"
              class="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-blue-500"
              required
            >
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Observación:</label>
            <textarea 
              id="nuevaObservacionInput" 
              class="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-blue-500"
              rows="2"
              placeholder="Observación opcional..."
            >${calificacion.observacion || ''}</textarea>
          </div>
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      preConfirm: () => {
        const notaInput = document.getElementById('nuevaNotaInput');
        const nota = parseFloat(notaInput.value);
        
        if (isNaN(nota) || nota < 0 || nota > actividad.puntajeMaximo) {
          Swal.showValidationMessage(`Ingresa una nota válida entre 0 y ${actividad.puntajeMaximo}`);
          return false;
        }
        
        const observacion = document.getElementById('nuevaObservacionInput').value;
        return { nota, observacion };
      }
    });

    if (result) {
      mostrarLoading('Actualizando calificación...');
      await editarCalificacion(calificacionId, result);
      cerrarLoading();
      alertaExito('Calificación actualizada correctamente');
      
      // Recargar actividades si estamos en esa pestaña
      if (document.getElementById('tabActividades').classList.contains('active')) {
        await cargarActividades();
      }
    }

  } catch (error) {
    cerrarLoading();
    console.error('Error al editar calificación:', error);
    alertaError('Error al editar: ' + error.message);
  }
};

// ============================================
// VER NOTAS DE ACTIVIDAD (ACTUALIZADA CON EDICIÓN)
// ============================================
window.verNotasActividad = async function(actividadId) {
  mostrarLoading('Cargando notas...');
  try {
    const calificaciones = await obtenerCalificacionesPorActividad(actividadId);
    const actividad = actividadesCache.find(a => a.id === actividadId);

    if (!calificaciones || calificaciones.length === 0) {
      cerrarLoading();
      alertaAdvertencia('No hay calificaciones registradas para esta actividad');
      return;
    }

    const html = `
      <div style="max-height: 500px; overflow-y: auto;">
        <h3 class="text-lg font-bold mb-3">${actividad.titulo} - Notas</h3>
        <table class="w-full text-sm border-collapse border">
          <thead>
            <tr class="bg-gray-100">
              <th class="px-3 py-2 border text-left">Estudiante</th>
              <th class="px-3 py-2 border text-center">Nota</th>
              <th class="px-3 py-2 border text-left">Observación</th>
              <th class="px-3 py-2 border text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${calificaciones.map(c => {
              const estudiante = estudiantesCache.find(e => e.id === c.estudianteId);
              return `
                <tr class="hover:bg-gray-50">
                  <td class="px-3 py-2 border">${estudiante ? `${estudiante.apellidos} ${estudiante.nombres}` : 'Desconocido'}</td>
                  <td class="px-3 py-2 border text-center font-semibold">${c.nota !== null && c.nota !== undefined ? c.nota : 0}/${actividad.puntajeMaximo}</td>
                  <td class="px-3 py-2 border">${c.observacion || '-'}</td>
                  <td class="px-3 py-2 border text-center">
                    <button onclick="editarCalificacionIndividual('${c.id}')" 
                            class="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
                            title="Editar esta calificación">
                      ✏️ Editar
                    </button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
        <p class="text-xs text-gray-500 mt-3">💡 Haz clic en "Editar" para modificar cualquier calificación</p>
      </div>
    `;

    await Swal.fire({
      title: `Notas de ${actividad.titulo}`,
      html: html,
      width: '900px',
      confirmButtonText: 'Cerrar',
      showCancelButton: false
    });

    cerrarLoading();
  } catch (error) {
    cerrarLoading();
    alertaError('Error al cargar notas: ' + error.message);
    console.error(error);
  }
};

// ============================================
// MODAL NUEVA ACTIVIDAD
// ============================================
window.mostrarModalNuevaActividad = function() {
  if (!colegioActual) {
    alertaAdvertencia('Selecciona un colegio primero');
    return;
  }

  document.getElementById('modalNuevaActividad').classList.remove('hidden');
  document.getElementById('formNuevaActividad').reset();
  // El colegio se toma del selector global
  document.getElementById('fechaActividad').valueAsDate = new Date();
  
  // ✅ Cargar cursos y materias al abrir modal
  cargarCursosActividad();
  cargarMateriasActividad();
};

window.cerrarModalActividad = function() {
  document.getElementById('modalNuevaActividad').classList.add('hidden');
};

window.actualizarLimiteActividad = function() {
  const tipo = document.getElementById('tipoActividad').value;
  const limites = { ser: 10, saber: 45, hacer: 40, autoevaluacion: 5 };
  
  if (tipo) {
    document.getElementById('puntajeActividad').max = limites[tipo];
    if (tipo === 'autoevaluacion') {
      document.getElementById('infoDisponible').textContent = 'Fijo: 5 puntos (por estudiante)';
    } else {
      document.getElementById('infoDisponible').textContent = `Máximo: ${limites[tipo]} puntos`;
    }
  }
};
//
document.getElementById('formNuevaActividad').addEventListener('submit', async (e) => {
  e.preventDefault();

  const modo = e.target.dataset.modo || 'crear';
  const actividadId = e.target.dataset.actividadId;

  const datos = {
    titulo: document.getElementById('tituloActividad').value.trim(),
    tipo: document.getElementById('tipoActividad').value,
    puntajeMaximo: parseInt(document.getElementById('puntajeActividad').value),
    fecha: document.getElementById('fechaActividad').value,
    colegio: colegioActual,
    descripcion: document.getElementById('descripcionActividad').value.trim(),
    trimestre: trimestreActual,
    // ✅ AGREGAR CAMPOS DE NIVEL/CURSO/PARALELO
    nivel: document.getElementById('nivelActividad').value,
    curso: document.getElementById('cursoActividad').value,
    paralelo: document.getElementById('paraleloActividad').value,
    // ✅ AGREGAR MATERIA ID
    materiaId: document.getElementById('materiaActividad').value || null,
    // ✅ INCLUIR ARCHIVO DE CONSIGNA (si fue adjuntado)
    archivoConsigna: window.obtenerArchivoConsignaActual ? window.obtenerArchivoConsignaActual() : null
  };

  // ✅ CONFIRMACIÓN ANTES DE CREAR/EDITAR
  const confirmar = await Swal.fire({
    icon: 'question',
    title: modo === 'editar' ? '¿Confirmar actualización?' : '¿Confirmar creación?',
    html: `
      <div class="text-left">
        <p><strong>Actividad:</strong> ${datos.titulo}</p>
        <p><strong>Fecha:</strong> ${datos.fecha}</p>
        <p class="text-xl mt-3 text-center">
          📌 ${modo === 'editar' ? 'Pertenece a' : 'Se guardará en'}: 
          <span class="text-blue-600 font-bold">TRIMESTRE ${datos.trimestre}</span>
        </p>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: modo === 'editar' ? 'Sí, actualizar' : 'Sí, crear',
    cancelButtonText: 'Cancelar'
  });

  if (!confirmar.isConfirmed) return;

  if (modo === 'editar') {
    // MODO EDITAR
    mostrarLoading('Actualizando actividad...');
    try {
      const { editarActividad } = await import('./crud-actividades.js');
      await editarActividad(actividadId, datos);
      cerrarLoading();
      
      // ✅ FEEDBACK POST-ACTUALIZACIÓN
      await Swal.fire({
        icon: 'success',
        title: 'Actividad actualizada',
        html: `<p>✅ En <strong>TRIMESTRE ${datos.trimestre}</strong></p>`,
        timer: 2000,
        showConfirmButton: false
      });
      
      window.cerrarModalActividadNuevo();
      await cargarActividades();
    } catch (error) {
      cerrarLoading();
      alertaError(error.message || 'Error al actualizar actividad');
    }
  } else {
    // MODO CREAR
    mostrarLoading('Creando actividad...');
    try {
      await crearActividad(datos);
      cerrarLoading();
      
      // ✅ FEEDBACK POST-CREACIÓN
      await Swal.fire({
        icon: 'success',
        title: 'Actividad creada',
        html: `<p>✅ Guardada en <strong>TRIMESTRE ${datos.trimestre}</strong></p>`,
        timer: 2000,
        showConfirmButton: false
      });
      
      window.cerrarModalActividad();
      await cargarActividades();
    } catch (error) {
      cerrarLoading();
      alertaError(error.message || 'Error al crear actividad');
    }
  }
});
// ============================================
// CAPTURAR AUTOEVALUACION
// ============================================
window.capturarAutoEvaluacion = async function() {
  if (!colegioActual) {
    alertaAdvertencia('Selecciona un colegio primero');
    return;
  }

  const { value: formValues } = await Swal.fire({
    title: 'Capturar Autoevaluaciones',
    html: `
      <div id="autoForm" style="max-height: 400px; overflow-y: auto;">
        ${estudiantesCache.filter(e => e.colegio === colegioActual).map(est => `
          <div class="mb-4 p-2 border-b">
            <strong>${est.apellidos} ${est.nombres}</strong>
            <input type="number" id="auto_${est.id}" min="0" max="5" class="w-full border rounded px-2 py-1 mt-1" placeholder="Nota 0-5">
            <textarea id="obs_${est.id}" class="w-full border rounded px-2 py-1 mt-1" placeholder="Reflexión (opcional)"></textarea>
          </div>
        `).join('')}
      </div>
    `,
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: 'Guardar',
    preConfirm: () => {
      const datosAuto = estudiantesCache.filter(e => e.colegio === colegioActual).map(est => {
        const nota = document.getElementById(`auto_${est.id}`).value;
        const obs = document.getElementById(`obs_${est.id}`).value;
        if (nota > 0) {
          return { estudianteId: est.id, tipo: 'autoevaluacion', nota, observacion: obs, trimestre: trimestreActual };
        }
        return null;
      }).filter(d => d);

      if (datosAuto.length === 0) {
        Swal.showValidationMessage('Ingresa al menos una nota');
        return false;
      }

      return datosAuto;
    }
  });

  if (formValues) {
    mostrarLoading('Guardando autoevaluaciones...');
    try {
      for (const dato of formValues) {
        await guardarCalificacion(dato);
      }
      cerrarLoading();
      alertaExito('Autoevaluaciones guardadas');
      await cargarActividades();
      await cargarEstadisticas();
    } catch (error) {
      cerrarLoading();
      alertaError('Error al guardar');
    }
  }
};
// ============================================
// CAPTURAR SER (✅ NUEVO)
// ============================================
window.capturarSer = async function() {
  if (!colegioActual) {
    alertaAdvertencia('Selecciona un colegio primero');
    return;
  }

  const { value: formValues } = await Swal.fire({
    title: 'Calificar SER (Valores y Actitudes)',
    html: `
      <div style="max-height: 400px; overflow-y: auto;">
        ${estudiantesCache.filter(e => e.colegio === colegioActual).map(est => `
          <div class="mb-4 p-2 border-b">
            <strong>${est.apellidos} ${est.nombres}</strong>
            <input type="number" id="ser_${est.id}" min="0" max="5" step="0.5" class="w-full border rounded px-2 py-1 mt-1" placeholder="Nota 0-5">
            <textarea id="obs_ser_${est.id}" class="w-full border rounded px-2 py-1 mt-1" placeholder="Observación (opcional)"></textarea>
          </div>
        `).join('')}
      </div>
    `,
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: 'Guardar',
    preConfirm: () => {
      const datosSer = estudiantesCache.filter(e => e.colegio === colegioActual).map(est => {
        const nota = document.getElementById(`ser_${est.id}`).value;
        const obs = document.getElementById(`obs_ser_${est.id}`).value;
        if (nota && parseFloat(nota) >= 0) {
          return { 
            estudianteId: est.id, 
            tipo: 'ser', 
            nota: parseFloat(nota), 
            observacion: obs || '', 
            trimestre: trimestreActual 
          };
        }
        return null;
      }).filter(d => d);

      if (datosSer.length === 0) {
        Swal.showValidationMessage('Ingresa al menos una nota');
        return false;
      }

      return datosSer;
    }
  });

  if (formValues) {
    mostrarLoading('Guardando calificaciones SER...');
    try {
      for (const dato of formValues) {
        await guardarCalificacion(dato);
      }
      cerrarLoading();
      alertaExito('Calificaciones SER guardadas correctamente');
      await cargarActividades();
      await cargarEstadisticas();
    } catch (error) {
      cerrarLoading();
      alertaError('Error al guardar: ' + error.message);
    }
  }
};

// ============================================
// ASISTENCIA
// ============================================
window.verificarDiaHabil = function() {
  const fecha = document.getElementById('fechaAsistencia').value;
  if (!fecha) return;

  const fechaObj = new Date(fecha + 'T00:00:00');
  const diaSemana = fechaObj.getDay();
  if (diaSemana === 0) {
    alertaAdvertencia('Los domingos no son días hábiles');
    document.getElementById('fechaAsistencia').value = '';
  }
};

window.cargarAsistencia = async function() {
  const fecha = document.getElementById('fechaAsistencia').value;
  const colegio = colegioActual;

  if (!fecha) {
    alertaAdvertencia('Selecciona una fecha');
    return;
  }

  mostrarLoading('Cargando estudiantes...');

  try {
    const estudiantes = await listarEstudiantes(colegio, trimestreActual);
    const asistenciasGuardadas = await obtenerAsistenciaPorFecha(fecha, colegio);
    
    generarListaAsistencia(estudiantes, asistenciasGuardadas);
    
    if (asistenciasGuardadas.length > 0) {
      alertaExito(`✅ Ya existe registro del ${new Date(fecha).toLocaleDateString('es-BO')}. Puedes modificarlo.`);
    }
    
    cerrarLoading();
  } catch (error) {
    cerrarLoading();
    console.error('Error detallado:', error);
    alertaError('Error al cargar: ' + (error.message || ''));
  }
};

function generarListaAsistencia(estudiantes, asistenciasGuardadas = []) {
  const container = document.getElementById('listaAsistencia');
  
  if (estudiantes.length === 0) {
    container.innerHTML = '<p class="text-center text-gray-500 py-8">No hay estudiantes</p>';
    return;
  }

  container.innerHTML = estudiantes
  .map((est, index) => {
    const asistenciaPrevia = asistenciasGuardadas.find(a => a.estudianteId === est.id);
    const estadoGuardado = asistenciaPrevia ? asistenciaPrevia.estado : null;
    
    return `
      <div class="bg-white border rounded p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div class="flex-1">
          <span class="font-semibold">${index + 1}. ${est.apellidos} ${est.nombres}</span>
        </div>
        <div class="flex gap-2">
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="asistencia_${est.id}" value="A" ${estadoGuardado === 'A' ? 'checked' : ''} class="form-radio text-green-600">
            <span class="text-sm font-semibold text-green-600">A</span>
          </label>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="asistencia_${est.id}" value="F" ${estadoGuardado === 'F' ? 'checked' : ''} class="form-radio text-red-600">
            <span class="text-sm font-semibold text-red-600">F</span>
          </label>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="asistencia_${est.id}" value="R" ${estadoGuardado === 'R' ? 'checked' : ''} class="form-radio text-yellow-600">
            <span class="text-sm font-semibold text-yellow-600">R</span>
          </label>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="asistencia_${est.id}" value="L" ${estadoGuardado === 'L' ? 'checked' : ''} class="form-radio text-blue-600">
            <span class="text-sm font-semibold text-blue-600">L</span>
          </label>
        </div>
      </div>
    `;
  }).join('');
}

window.guardarAsistencia = async function() {
  const fecha = document.getElementById('fechaAsistencia').value;
  const colegio = colegioActual;

  if (!fecha) {
    alertaAdvertencia('Selecciona una fecha');
    return;
  }

  const estudiantes = estudiantesCache
    .filter(e => e.colegio === colegio)
    .map(est => {
      const radio = document.querySelector(`input[name="asistencia_${est.id}"]:checked`);
      return {
        id: est.id,
        estado: radio ? radio.value : 'A'
      };
    });

  const result = await confirmarAccion(
    `Se guardará la asistencia de ${estudiantes.length} estudiantes`,
    '¿Confirmar registro?'
  );

  if (!result.isConfirmed) return;

  mostrarLoading('Guardando asistencia...');

  try {
    await registrarAsistenciaMasiva(estudiantes, fecha, colegio);
    cerrarLoading();
    alertaExito('Asistencia guardada correctamente');
    
    document.getElementById('fechaAsistencia').value = '';
    document.getElementById('listaAsistencia').innerHTML = '<p class="text-center text-gray-500 py-8">Selecciona fecha para continuar</p>';
  } catch (error) {
    cerrarLoading();
    console.error('Error detallado al guardar asistencia:', error);
    alertaError('Error al guardar asistencia: ' + (error.message || 'Intenta de nuevo'));
  }
};

// ============================================
// REPORTES
// ============================================
window.exportarPlanilla = async function() {
  if (!colegioActual) {
    alertaAdvertencia('Selecciona un colegio primero');
    return;
  }

  mostrarLoading('Generando Excel...');

  try {
    const filtros = {
      colegio: colegioActual,
      nivel: nivelActual,
      curso: cursoActual,
      paralelo: paraleloActual,
      trimestre: trimestreActual
    };
    await exportarPlanillaExcel(filtros);
    cerrarLoading();
    alertaExito('Archivo descargado correctamente');
  } catch (error) {
    cerrarLoading();
    alertaError('Error al exportar');
    console.error(error);
  }
};

window.exportarActa = async function() {
  if (!colegioActual) {
    alertaAdvertencia('Selecciona un colegio primero');
    return;
  }

  mostrarLoading('Generando PDF...');

  try {
    const filtros = {
      colegio: colegioActual,
      nivel: nivelActual,
      curso: cursoActual,
      paralelo: paraleloActual,
      trimestre: trimestreActual
    };
    await generarActaPDF(filtros);
    cerrarLoading();
    alertaExito('PDF descargado correctamente');
  } catch (error) {
    cerrarLoading();
    alertaError('Error al generar PDF');
    console.error(error);
  }
};

window.exportarLista = async function() {
  if (!colegioActual) {
    alertaAdvertencia('Selecciona un colegio primero');
    return;
  }

  mostrarLoading('Generando lista...');

  try {
    await exportarListaEstudiantes(colegioActual);
    cerrarLoading();
    alertaExito('Lista exportada correctamente');
  } catch (error) {
    cerrarLoading();
    alertaError('Error al exportar');
  }
};

window.exportarAsistencias = async function() {
  if (!colegioActual) {
    alertaAdvertencia('Selecciona un colegio primero');
    return;
  }

  mostrarLoading('Generando reporte...');

  try {
    await exportarReporteAsistencia(colegioActual, trimestreActual);
    cerrarLoading();
    alertaExito('Reporte exportado');
  } catch (error) {
    cerrarLoading();
    alertaError('Error al exportar');
  }
};

window.generarBoletines = async function() {
  alertaAdvertencia('Funcionalidad en desarrollo', 'Próximamente');
};

// ============================================
// IMPORTAR EXCEL
// ============================================
window.procesarExcel = async function() {
  const colegio = colegioActual;
  const archivo = document.getElementById('archivoExcel').files[0];

  if (!colegio) {
    alertaAdvertencia('Selecciona el colegio primero');
    document.getElementById('archivoExcel').value = '';
    return;
  }

  if (!archivo) return;

  mostrarLoading('Importando estudiantes...');

  try {
    const resultados = await importarEstudiantesExcel(archivo, colegio);
    cerrarLoading();

    const html = `
      <div class="text-left">
        <p class="mb-2">✅ <strong>Importados exitosamente:</strong> ${resultados.exitosos}</p>
        <p class="mb-2">❌ <strong>Fallidos:</strong> ${resultados.fallidos}</p>
        ${resultados.errores.length > 0 ? `
          <div class="mt-4 max-h-48 overflow-y-auto">
            <p class="font-bold mb-2">Errores:</p>
            <ul class="text-sm space-y-1">
              ${resultados.errores.map(e => `
                <li class="text-red-600">Fila ${e.fila}: ${e.nombre} - ${e.error}</li>
              `).join('')}
            </ul>
          </div>
        ` : ''}
      </div>
    `;

    await Swal.fire({
      icon: resultados.fallidos > 0 ? 'warning' : 'success',
      title: 'Importación completada',
      html: html,
      confirmButtonText: 'Aceptar'
    });

    document.getElementById('archivoExcel').value = '';
    // Selector de archivo

    await cargarEstudiantes();
    await cargarEstadisticas();
  } catch (error) {
    cerrarLoading();
    alertaError('Error al importar archivo');
    console.error(error);
  }
};

// ============================================
// TOUR GUIADO (EDUCATIVO PASO A PASO)
// ============================================
window.iniciarTour = function() {
  introJs().setOptions({
    nextLabel: 'Siguiente →',
    prevLabel: '← Anterior',
    doneLabel: '✅ Finalizar',
    skipLabel: 'Saltar Tour',
    showProgress: true,
    showBullets: false,
    exitOnOverlayClick: false,
    scrollToElement: true,
    scrollPadding: 100,
    disableInteraction: false,
    tooltipClass: 'custom-tour-tooltip',
    highlightClass: 'custom-tour-highlight'
  }).start();
};

// ============================================
// CERRAR SESIÓN
// ============================================
window.cerrarSesion = function() {
  logout();
};

// ============================================
// NOTIFICAR ESTUDIANTES EN RIESGO
// Escanea estudiantes del colegio y envía notificaciones a quienes tengan alertas.
// ============================================
window.notificarEstudiantesEnRiesgo = async function() {
  const confirmar = await confirmarAccion('Se enviarán notificaciones a estudiantes en riesgo. ¿Continuar?', 'Notificar ahora');
  if (!confirmar.isConfirmed) return;

  mostrarLoading('Detectando estudiantes en riesgo...');
  try {
    const estudiantes = await listarEstudiantes({ colegio: colegioActual });
    let total = 0;
    let enviados = 0;

    for (const est of estudiantes) {
      total++;
      const alertas = await detectarAlertas(est.id);
      // También podríamos revisar asistencia/anotaciones aquí
      if (alertas && alertas.length > 0) {
        const resumen = alertas.slice(0,3).map(a => `- ${a.mensaje || a.tipo}`).join('\n');
        const mensaje = `⚠️ *Alerta de Riesgo*\n\nEstudiante: ${est.apellidos} ${est.nombres}\nColegio: ${est.colegio}\n\n${resumen}\n\nPor favor, tomar acciones. `;
        const resultado = await enviarNotificacionMultiple(est, mensaje).catch(e => ({ success: false }));
        if (resultado && resultado.success) enviados += resultado.enviados || 0;
      }
    }

    cerrarLoading();
    await Swal.fire({ icon: 'success', title: 'Notificaciones enviadas', html: `Se procesaron ${total} estudiantes.<br>Mensajes enviados: ${enviados}` });
  } catch (error) {
    cerrarLoading();
    console.error('Error al notificar estudiantes en riesgo:', error);
    alertaError('Error al notificar. Revisa la consola.');
  }
};

// ============================================
// VER DETALLES DE ESTUDIANTE
// ============================================
// ============================================
// VER DETALLES DE ESTUDIANTE (✅ CON PROMEDIOS Y TOTALES)
// ============================================
window.verDetalleEstudiante = async function(id) {
  const estudiante = estudiantesCache.find(e => e.id === id);
  if (!estudiante) {
    alertaError('Estudiante no encontrado');
    return;
  }

  mostrarLoading('Cargando detalles...');

  try {
    // Importar función de cálculo
    const { calcularPromedioTrimestral } = await import('./calificaciones.js');
    
    // Cargar actividades de TODOS los trimestres
    const actividadesT1 = await listarActividades(estudiante.colegio, 1);
    const actividadesT2 = await listarActividades(estudiante.colegio, 2);
    const actividadesT3 = await listarActividades(estudiante.colegio, 3);
    const todasActividades = [...actividadesT1, ...actividadesT2, ...actividadesT3];
    
    // Obtener todas las calificaciones
    const calificaciones = await obtenerCalificacionesPorEstudiante(id, null);

    let calificacionesHtml = '<p class="text-center text-gray-500">No hay calificaciones registradas</p>';
    
    if (calificaciones && calificaciones.length > 0) {
      // Agrupar por trimestre
      const califPorTrimestre = {
        1: calificaciones.filter(c => c.trimestre === 1),
        2: calificaciones.filter(c => c.trimestre === 2),
        3: calificaciones.filter(c => c.trimestre === 3)
      };

      // Calcular promedios por trimestre
      const promedios = {};
      for (let trim = 1; trim <= 3; trim++) {
        if (califPorTrimestre[trim].length > 0) {
          promedios[trim] = await calcularPromedioTrimestral(id, {
            colegio: estudiante.colegio,
            nivel: estudiante.nivel,
            curso: estudiante.curso,
            paralelo: estudiante.paralelo,
            trimestre: trim
          });
        }
      }

      // Calcular nota anual si hay los 3 trimestres
      let notaAnual = null;
      if (promedios[1] && promedios[2] && promedios[3]) {
        const promedioAnual = Math.round(
          (promedios[1].promedioTrimestral + promedios[2].promedioTrimestral + promedios[3].promedioTrimestral) / 3
        );
        notaAnual = promedioAnual;
      }

      calificacionesHtml = '';
      
      // Generar HTML para cada trimestre
      [1, 2, 3].forEach(trim => {
        if (califPorTrimestre[trim].length > 0) {
          const promedio = promedios[trim];
          const esActual = trim === trimestreActual;
          
          calificacionesHtml += `
            <div class="mb-6 border-2 ${esActual ? 'border-blue-500' : 'border-gray-200'} rounded-lg p-4">
              <h4 class="font-bold text-lg mb-3 flex items-center justify-between">
                <span>Trimestre ${trim} ${esActual ? '(ACTUAL)' : ''}</span>
                ${promedio ? `<span class="text-2xl ${promedio.promedioTrimestral >= 51 ? 'text-green-600' : 'text-red-600'}">${promedio.promedioTrimestral}/100</span>` : ''}
              </h4>
              
              ${promedio ? `
                <div class="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
                  <div class="bg-blue-50 p-2 rounded text-center">
                    <p class="text-xs text-gray-600">SER</p>
                    <p class="font-bold text-blue-600">${promedio.ser}/10</p>
                  </div>
                  <div class="bg-green-50 p-2 rounded text-center">
                    <p class="text-xs text-gray-600">SABER</p>
                    <p class="font-bold text-green-600">${promedio.saber}/45</p>
                  </div>
                  <div class="bg-yellow-50 p-2 rounded text-center">
                    <p class="text-xs text-gray-600">HACER</p>
                    <p class="font-bold text-yellow-600">${promedio.hacer}/40</p>
                  </div>
                  <div class="bg-red-50 p-2 rounded text-center">
                    <p class="text-xs text-gray-600">AUTO</p>
                    <p class="font-bold text-red-600">${promedio.autoevaluacion}/5</p>
                  </div>
                </div>
                <div class="bg-gray-100 p-2 rounded text-center mb-3">
                  <p class="font-semibold">Estado: <span class="${
                    promedio.promedioTrimestral >= 85 ? 'text-green-600' :
                    promedio.promedioTrimestral >= 69 ? 'text-blue-600' :
                    promedio.promedioTrimestral >= 51 ? 'text-yellow-600' : 'text-red-600'
                  }">${promedio.estado}</span></p>
                </div>
              ` : ''}
              
              <details class="mt-2">
                <summary class="cursor-pointer font-semibold text-sm text-gray-700 hover:text-blue-600">
                  📋 Ver desglose de actividades
                </summary>
                <table class="w-full text-xs mt-2">
                  <thead>
                    <tr class="bg-gray-50">
                      <th class="px-2 py-1 border text-left">Actividad</th>
                      <th class="px-2 py-1 border text-center">Tipo</th>
                      <th class="px-2 py-1 border text-center">Nota</th>
                      <th class="px-2 py-1 border text-left">Observación</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${califPorTrimestre[trim].map(c => {
                      const actividad = todasActividades.find(a => a.id === c.actividadId);
                      return `
                        <tr class="hover:bg-gray-50">
                          <td class="px-2 py-1 border text-xs">${actividad ? actividad.titulo : c.tipo.toUpperCase()}</td>
                          <td class="px-2 py-1 border text-center">
                            <span class="px-2 py-1 rounded text-xs ${
                              c.tipo === 'ser' ? 'bg-blue-100 text-blue-800' :
                              c.tipo === 'saber' ? 'bg-green-100 text-green-800' :
                              c.tipo === 'hacer' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }">${c.tipo.toUpperCase()}</span>
                          </td>
                          <td class="px-2 py-1 border text-center font-semibold">${c.nota !== null && c.nota !== undefined ? c.nota : 0}</td>
                          <td class="px-2 py-1 border text-xs">${c.observacion || '-'}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </details>
            </div>
          `;
        }
      });

      // Nota anual
      if (notaAnual) {
        calificacionesHtml += `
          <div class="bg-gradient-to-r from-blue-500 to-purple-500 text-white p-4 rounded-lg text-center mt-4">
            <p class="text-lg font-semibold">🏆 NOTA ANUAL</p>
            <p class="text-4xl font-bold">${notaAnual}/100</p>
            <p class="text-sm mt-1">${
              notaAnual >= 85 ? 'DP (Desarrollo Pleno)' :
              notaAnual >= 69 ? 'DO (Desarrollo Óptimo)' :
              notaAnual >= 51 ? 'DA (Desarrollo Aceptable)' : 'ED (En Desarrollo)'
            }</p>
          </div>
        `;
      } else if (califPorTrimestre[3].length > 0) {
        calificacionesHtml += `
          <div class="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded text-center mt-4">
            <p class="font-semibold text-yellow-800">📝 Nota Anual: En proceso...</p>
            <p class="text-sm text-yellow-700 mt-1">Falta completar ${!promedios[1] ? 'Q1' : !promedios[2] ? 'Q2' : 'Q3'}</p>
          </div>
        `;
      }
    }

    cerrarLoading();

    const html = `
      <div style="max-height: 500px; overflow-y: auto;">
        <h3 class="text-xl font-bold mb-3">${estudiante.apellidos} ${estudiante.nombres}</h3>
        
        <!-- DATOS DEL ESTUDIANTE -->
        <div class="bg-blue-50 border-l-4 border-blue-500 p-3 mb-4 rounded">
          <h4 class="font-semibold text-blue-900 mb-2">👤 Datos Personales</h4>
          <div class="grid grid-cols-2 gap-2 text-sm">
            <p><strong>CI:</strong> ${estudiante.ci || '-'}</p>
            <p><strong>RUDE:</strong> ${estudiante.rude || '-'}</p>
            <p><strong>Teléfono:</strong> ${estudiante.telefono || '-'}</p>
            <p><strong>Colegio:</strong> ${estudiante.colegio}</p>
            <p><strong>Nivel:</strong> ${estudiante.nivel || '-'}</p>
            <p><strong>Curso:</strong> ${obtenerNombreCurso(estudiante.curso) || '-'}</p>
            <p><strong>Paralelo:</strong> ${estudiante.paralelo || '-'}</p>
            ${estudiante.especialidad ? `<p><strong>Especialidad:</strong> <span class="text-blue-600">${estudiante.especialidad}</span></p>` : ''}
          </div>
        </div>
          
        <!-- ✅ DATOS DEL APODERADO -->
        <div class="bg-blue-50 border-l-4 border-blue-500 p-3 rounded mb-4">
          <h5 class="font-semibold text-blue-800 mb-2">👨‍👩‍👦 Datos del Apoderado</h5>
          ${estudiante.nombreApoderado ? `
            <div class="grid grid-cols-2 gap-2 text-sm">
              <p><strong>Nombre:</strong> ${estudiante.nombreApoderado}</p>
              <p><strong>Relación:</strong> ${estudiante.relacionApoderado || 'Padre/Madre'}</p>
              <p><strong>Teléfono:</strong> ${estudiante.telefonoApoderado || '-'}</p>
            </div>
          ` : `
            <p class="text-sm text-gray-500">No registrado</p>
          `}
        </div>
        
        <hr class="my-4">
        <h4 class="font-bold text-lg mb-3">📊 Calificaciones</h4>
        ${calificacionesHtml}
      </div>
    `;

    await Swal.fire({
      title: 'Detalles del Estudiante',
      html: html,
      width: '900px',
      confirmButtonText: 'Cerrar',
      showCancelButton: false
    });

  } catch (error) {
    cerrarLoading();
    console.error('Error al cargar detalles:', error);
    alertaError('Error al cargar detalles: ' + error.message);
  }
};

// ============================================
// DESCARGAR BOLETÍN OFICIAL DEL MINISTERIO
// ============================================
window.descargarBoletinOficial = async function(estudianteId) {
  const estudiante = estudiantesCache.find(e => e.id === estudianteId);
  if (!estudiante) {
    alertaError('Estudiante no encontrado');
    return;
  }

  mostrarLoading('Generando boletín oficial del Ministerio de Educación...');

  try {
    await generarBoletinOficial(estudiante);
    cerrarLoading();
    alertaExito('Boletín oficial generado correctamente');
  } catch (error) {
    cerrarLoading();
    console.error('Error al generar boletín oficial:', error);
    alertaError('Error al generar boletín oficial: ' + error.message);
  }
};

// `cambiarTab` ya está definido más arriba como `window.cambiarTab`.
//# sourceMappingURL=dashboard-main.js.map
