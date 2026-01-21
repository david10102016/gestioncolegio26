// ============================================
// CRUD DE MATERIAS (SISTEMA DINÁMICO)
// ============================================
// El profesor puede agregar ILIMITADAS materias según lo que enseña su colegio
// Ejemplo: 10, 15, 20+ materias (Matemática, Lenguaje, Sistemas, Contabilidad, etc.)

import { db, GESTION_ACTUAL } from '../config/firebase-config.js';
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc,
  query,
  where,
  orderBy
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// ============================================
// CREAR MATERIA
// ============================================
export async function crearMateria(datos) {
  try {
    // Validar campos obligatorios
    if (!datos.nombre || !datos.colegio || !datos.nivel) {
      throw new Error('Nombre, colegio y nivel son obligatorios');
    }

    const nuevaMateria = {
      nombre: datos.nombre.trim().toUpperCase(),
      colegio: datos.colegio,
      nivel: datos.nivel, // primaria o secundaria
      curso: datos.curso || null, // Opcional: específica para un curso
      descripcion: datos.descripcion || '',
      // ✅ NUEVO: Materias técnicas (mezclan paralelos por especialidad)
      esMateriaTecnica: datos.esMateriaTecnica || false,
      especialidadRequerida: datos.especialidadRequerida || null,
      activa: true,
      gestion: GESTION_ACTUAL,
      fechaCreacion: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'materias'), nuevaMateria);

    console.log('✅ Materia creada:', { id: docRef.id, nombre: datos.nombre });
    return { success: true, id: docRef.id };

  } catch (error) {
    console.error('Error al crear materia:', error);
    throw error;
  }
}

// ============================================
// LISTAR MATERIAS
// ============================================
export async function listarMaterias(filtros = {}) {
  try {
    // Query simple sin índices compuestos
    const q = query(
      collection(db, 'materias'),
      where('gestion', '==', GESTION_ACTUAL)
    );
    
    const querySnapshot = await getDocs(q);
    let materias = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Filtrado en cliente (no requiere índices)
      if (data.activa !== false) {
        materias.push({
          id: doc.id,
          ...data
        });
      }
    });

    // Aplicar filtros en cliente
    if (filtros.colegio) {
      materias = materias.filter(m => m.colegio === filtros.colegio);
    }
    if (filtros.nivel) {
      materias = materias.filter(m => m.nivel === filtros.nivel);
    }
    if (filtros.curso) {
      materias = materias.filter(m => m.curso === filtros.curso);
    }

    // Ordenar en cliente
    materias.sort((a, b) => a.nombre.localeCompare(b.nombre));

    return materias;

  } catch (error) {
    console.error('Error al listar materias:', error);
    throw error;
  }
}

// ============================================
// ACTUALIZAR MATERIA
// ============================================
export async function actualizarMateria(id, datos) {
  try {
    const docRef = doc(db, 'materias', id);

    const datosActualizados = {
      nombre: datos.nombre.trim().toUpperCase(),
      descripcion: datos.descripcion || '',
      fechaModificacion: new Date().toISOString()
    };

    await updateDoc(docRef, datosActualizados);

    console.log('✅ Materia actualizada:', { id, nombre: datos.nombre });
    return { success: true };

  } catch (error) {
    console.error('Error al actualizar materia:', error);
    throw error;
  }
}

// ============================================
// ELIMINAR MATERIA (SOFT DELETE)
// ============================================
export async function eliminarMateria(id) {
  try {
    const docRef = doc(db, 'materias', id);

    await updateDoc(docRef, {
      activa: false,
      fechaEliminacion: new Date().toISOString()
    });

    console.log('✅ Materia eliminada:', { id });
    return { success: true };

  } catch (error) {
    console.error('Error al eliminar materia:', error);
    throw error;
  }
}

// ============================================
// INICIALIZAR MATERIAS BASE (PRIMERA VEZ)
// ============================================
export async function inicializarMateriasBase(colegio) {
  try {
    const { MATERIAS_BASE_PRIMARIA, MATERIAS_BASE_SECUNDARIA } = await import('../config/configuracion-educativa.js');
    
    const materiasExistentes = await listarMaterias({ colegio });
    if (materiasExistentes.length > 0) {
      console.log('⚠️ Ya existen materias registradas para este colegio');
      return { success: false, mensaje: 'Ya existen materias' };
    }

    // Crear materias base para primaria
    for (const nombre of MATERIAS_BASE_PRIMARIA) {
      await crearMateria({
        nombre,
        colegio,
        nivel: 'primaria',
        descripcion: 'Materia base del currículo boliviano'
      });
    }

    // Crear materias base para secundaria
    for (const nombre of MATERIAS_BASE_SECUNDARIA) {
      await crearMateria({
        nombre,
        colegio,
        nivel: 'secundaria',
        descripcion: 'Materia base del currículo boliviano'
      });
    }

    console.log('✅ Materias base inicializadas');
    return { success: true, mensaje: 'Materias base creadas correctamente' };

  } catch (error) {
    console.error('Error al inicializar materias base:', error);
    throw error;
  }
}
