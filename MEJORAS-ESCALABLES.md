# 🎓 Mejoras Escalables - Sistema Único Colegio (2026)

## 📊 **CONTEXTO DEL PROYECTO**

### **Situación Actual (2025)**
- ✅ Sistema probado en producción
- ✅ 3 colegios pequeños (~50-100 estudiantes c/u)
- ✅ 1 profesor (Juan David Uscamayta)
- ✅ 1 materia (Sistemas Informáticos)
- ✅ 1 curso (6to Secundaria)
- ✅ Funcionalidad básica completa

### **Objetivo 2026**
- 🎯 **1 solo colegio completo** (~1500-2000 estudiantes)
- 🎯 **Múltiples roles:** Director, Secretaria, Profesores (varios)
- 🎯 **Dos niveles educativos:**
  - **Primaria:** 1ro a 6to (6 cursos)
  - **Secundaria:** 1ro a 6to (6 cursos)
  - **Total:** 12 cursos
- 🎯 **Múltiples paralelos por curso:** A, B, C, D, etc.
- 🎯 **Múltiples materias por nivel:**
  - Primaria: ~8-10 materias
  - Secundaria: ~12-15 materias
- 🎯 **Escalabilidad:** Soportar hasta 2500 estudiantes

---

## 🚨 **PROBLEMAS CRÍTICOS A RESOLVER**

### **1. CURSO Y MATERIA HARDCODEADOS**

```javascript
// js/admin/crud-estudiantes.js - línea 51-52
curso: '6to Secundaria',              // ❌ FIJO
materia: 'Sistemas Informáticos',     // ❌ FIJO
```

**Impacto:**
- No se pueden crear estudiantes de otros cursos
- No se pueden asignar otras materias
- Sistema limitado a una sola clase

**Solución requerida:**
- Selector dinámico de cursos
- Selector dinámico de materias
- Campo "paralelo" (A, B, C)

---

### **2. SELECTOR DE COLEGIO (YA NO NECESARIO)**

```html
<!-- dashboard-admin.html - línea 54 -->
<select id="selectColegio" onchange="cambiarColegio()">
  <option value="">Todos los colegios</option>
  <option value="Campo Rosso 4 de Abril">Campo Rosso 4 de Abril</option>
  <option value="Juana Azurduy de Padilla">Juana Azurduy de Padilla</option>
  <option value="Buena Fe">Buena Fe</option>
</select>
```

**Solución:**
- Eliminar selector de colegio
- Campo `colegio` fijo: "Colegio Principal" o nombre del colegio
- Filtros por: Curso, Materia, Paralelo

---

### **3. UN SOLO USUARIO ADMIN**

```javascript
// js/auth/auth.js - línea 15
if (usuario === 'admin') {
  // Buscar admin en la colección usuarios_admin
  // ...
}
```

**Problema:**
- Solo existe 1 admin global
- No hay distinción de roles
- Todos los profesores tendrían que usar mismo usuario

**Solución requerida:**
```
Roles necesarios:
├─ DIRECTOR (acceso total, estadísticas globales)
├─ SECRETARIA (gestión estudiantes, reportes)
└─ PROFESOR (solo sus materias/cursos asignados)
```

---

### **4. PROFESOR HARDCODEADO EN MÚLTIPLES LUGARES**

```javascript
// dashboard-admin.html, reportes, notificaciones
"Prof. Juan David Uscamayta Ramos"
```

**Solución:**
- Obtener nombre de usuario actual desde sesión
- Campo `profesor` en actividades/calificaciones

---

### **5. SIN ASIGNACIÓN PROFESOR-MATERIA-CURSO**

Actualmente no existe relación:
- ¿Qué profesor enseña qué materia?
- ¿En qué cursos/paralelos?
- ¿Quién puede calificar a quién?

**Solución:** Sistema de asignaciones

---

### **6. ESTRUCTURA DE DATOS NO ESCALABLE PARA 1500 ESTUDIANTES**

```javascript
// Actual: Carga TODOS los estudiantes sin paginación
const estudiantes = await listarEstudiantes();
// Con 1500 estudiantes = 1500 lecturas de Firestore cada vez
```

**Problemas:**
- Página lenta (cargar 1500 registros)
- Consumo excesivo de Firestore (costo $$$)
- Experiencia de usuario pobre

**Solución:** Paginación + índices

---

### **7. FILTROS INSUFICIENTES**

Actualmente solo filtro por:
- Colegio (ya no aplica)
- Trimestre

**Necesario para 1500 estudiantes:**
- Por curso (1ro, 2do, 3ro, etc.)
- Por paralelo (A, B, C)
- Por materia
- Por profesor asignado
- Búsqueda por nombre/CI

---

## ✅ **ARQUITECTURA PROPUESTA**

### **NUEVA ESTRUCTURA DE DATOS**

```javascript
// ============================================
// COLECCIÓN: configuracion
// ============================================
configuracion/sistema
{
  nombreColegio: "Colegio [Nombre]",
  direccion: "...",
  telefono: "...",
  
  // ✅ NIVELES EDUCATIVOS
  niveles: ["Primaria", "Secundaria"],
  
  // ✅ CURSOS POR NIVEL
  cursos: {
    "Primaria": [
      "1ro Primaria",
      "2do Primaria",
      "3ro Primaria",
      "4to Primaria",
      "5to Primaria",
      "6to Primaria"
    ],
    "Secundaria": [
      "1ro Secundaria",
      "2do Secundaria",
      "3ro Secundaria",
      "4to Secundaria",
      "5to Secundaria",
      "6to Secundaria"
    ]
  },
  
  // ✅ PARALELOS (configurable)
  paralelos: ["A", "B", "C", "D"],
  
  // ✅ MATERIAS POR NIVEL
  materias: {
    "Primaria": [
      "Lenguaje y Comunicación",
      "Matemáticas",
      "Ciencias Naturales",
      "Ciencias Sociales",
      "Educación Física",
      "Artes Plásticas",
      "Música",
      "Valores y Espiritualidad",
      "Inglés"
    ],
    "Secundaria": [
      "Lengua y Literatura",
      "Matemáticas",
      "Física",
      "Química",
      "Biología",
  niveles: ["Secundaria"],              // Primaria, Secundaria o ambos
  materias: ["Sistemas Informáticos"],
  cursos: ["5to Secundaria", rafía",
      "Educación Cívica",
      "Filosofía",
      "Inglés",
      "Educación Física",
      "Sistemas Informáticos",
      "Artes Plásticas",
      "Música",
      "Técnica Tecnológica"
    ]
  },
  
  // Sistema de evaluación boliviano 2026
  // CAMBIO REGLAMENTO: DECIDIR eliminado, SER absorbe sus 5 puntos (ahora vale 10)
  sistemaPuntaje: {
    ser: 10,
    saber: 45,
    hacer: 40,
    autoevaluacion: 5,
    total: 100
  },
  
  gestionActual: 2026,
  trimestres: 3
}

// ============================================
//genero: "M" | "F",
  
  // ✅ NUEVO: Estructura académica completa
  nivel: "Secundaria",        // Primaria o Secundaria
  curso: "6to Secundaria",
  paralelo: "A",
  numeroLista: 15,             // Orden en lista de curso
  uid: "firebase_auth_uid",
  nombres: "JUAN DAVID",
  apellidos: "USCAMAYTA RAMOS",
  ci: "12345678",
  email: "juanuscamayta@gmail.com",
  telefono: "77123456",
  
  rol: "director" | "secretaria" | "profesor",
  
  // Solo si es profesor:
  materias: ["Sistemas Informáticos"],
  cursos: ["6to Secundaria"],
  paralelos: ["A", "B"],
  
  activo: true,
  fechaCreacion: "2026-01-10T10:00:00",
  
  // Permisos específicos
  permisos: {
    gestionarEstudiantes: true,
    calificar: true,
    cerrarTrimestres: false,  // Solo director
    gestionarProfesores: false, // Solo director
    exportarReportes: true,
    verEstadisticasGlobales: false // Solo director
  }
}
 completa
  nivel: "Secundaria",           // Primaria o Secundaria
// ============================================
// COLECCIÓN: estudiantes (MEJORADA)
// ============================================
estudiantes/{estudianteId}
{
  nombres: "JUAN CARLOS",
  apellidos: "PÉREZ LÓPEZ",
  ci: "12345678",
  rude: "123456789012",
  fechaNacimiento: "2008-05-15",
  
  // ✅ NUEVO: Estructura académica
  curso: "6to Secundaria",
  paralelo: "A",
  
  // Contacto
  telefono: "77654321",
  email: "juanperez@gmail.com",
  direccion: "Av. Siempre Viva 123",
  nombreTutor: "María López",
  telefonoTutor: "77123456",
  
  // Sistema
  password: "hash_sha256",
  gestion: 2026,
  activo: true,
  
  // Telegram (opcional)
  telegramChatId: null,
  
  fechaCreacion: "2026-01-10T10:00:00"
}

// ============================================
// COLECCIÓN: actividades (MEJORADA)
// ============================================
actividades/{actividadId}
{
  titulo: "Laboratorio 5 - Base de Datos",
  tipo: "hacer",
  puntajeMaximo: 4,
  descripcion: "Crear base de datos normalizada",
  fecha: "2026-03-15",
  
  // ✅ NUEVO: Asignación específica
  curso: "6to Secundaria",
  paralelo: "A",
  materia: "Sistemas Informáticos",
  profesorId: "prof_123",
  profesorNombre: "Juan Uscamayta",
  
  trimestre: 3,
  gestion: 2026,
  activa: true,
  
  fechaCreacion: "2026-03-01T10:00:00"
}

// ============================================
// COLECCIÓN: calificaciones (MEJORADA)
// ============================================
calificaciones/{calificacionId}
{
  estudianteId: "est_123",
  actividadId: "act_456",
  
  // ✅ NUEVO: Trazabilidad
  curso: "6to Secundaria",
  paralelo: "A",
  materia: "Sistemas Informáticos",
  profesorId: "prof_123",
  
  tipo: "hacer",
  nota: 3.5,
  entregado: true,
  observacion: "Buen trabajo",
  
  trimestre: 3,
  fechaCalificacion: "2026-03-20T15:30:00"
}

// ============================================
// COLECCIÓN: asistencias (IGUAL)
// ============================================
asistencias/{estudianteId}_{fecha}
{
  estudianteId: "est_123",
  fecha: "2026-03-15",
  estado: "A" | "F" | "R" | "L",
  
  // ✅ NUEVO: Contexto
  curso: "6to Secundaria",
  paralelo: "A",
  
  gestion: 2026,
  fechaRegistro: "2026-03-15T08:30:00"
}

// ============================================
// COLECCIÓN NUEVA: asignaciones
// ============================================
asignaciones/{asignacionId}
{
  profesorId: "prof_123",
  profesorNombre: "Juan Uscamayta",
  
  materia: "Sistemas Informáticos",
  curso: "6to Secundaria",
  paralelo: "A",
  
  gestion: 2026,
  activa: true,
  
  fechaCreacion: "2026-02-01T10:00:00"
}
```

// ============================================
// COLECCIÓN NUEVA: alertas_academicas (NUEVA - CRÍTICA)
// ============================================
alertas_academicas/{alertaId}
{
  estudianteId: "est_123",
  estudianteNombre: "PÉREZ LÓPEZ Juan Carlos",
  nivel: "Secundaria",
  curso: "6to Secundaria",
  paralelo: "A",
  
  trimestre: 3,
  gestion: 2026,
  
  // Promedio general del estudiante
  promedioGeneral: 45,
  estadoGeneral: "ED",
  
  // Materias en las que está mal (< 51)
  materiasEnRiesgo: [
    {
      materia: "Matemáticas",
      promedio: 40,
      estado: "ED",
      profesorId: "prof_123",
      profesorNombre: "María López",
      ultimaActividad: "Laboratorio 5",
      notaUltimaActividad: 0,
      puntajeMaximo: 10
    },
    {
      materia: "Física",
      promedio: 35,
      estado: "ED",
      profesorId: "prof_456",
      profesorNombre: "Carlos Rojas"
    },
    {
      materia: "Química",
      promedio: 48,
      estado: "ED",
      profesorId: "prof_789",
      profesorNombre: "Ana Pérez"
    }
  ],
  
  // Problemas de asistencia (si aplica)
  faltas: 5,
  retrasos: 3,
  porcentajeAsistencia: 82,
  
  // Nivel de alerta
  nivelRiesgo: "alto" | "medio" | "crítico",
  // alto: 36-50, medio: 51-60, crítico: < 36
  
  // Estado de seguimiento
  enSeguimiento: false,
  planRefuerzoCreado: false,
  reunionPadresRealizada: false,
  
  // Auditoría
  fechaDeteccion: "2026-11-15T10:00:00",
  fechaActualizacion: "2026-11-20T15:30:00"
}

// ============================================
// COLECCIÓN NUEVA: planes_refuerzo (NUEVA - OPCIONAL)
// ============================================
planes_refuerzo/{planId}
{
  estudianteId: "est_123",
  alertaId: "alert_456",
  
  materiasRefuerzo: ["Matemáticas", "Física"],
  profesoresInvolucrados: ["prof_123", "prof_456"],
  
  acciones: [
    {
      tipo: "clases_apoyo",
      descripcion: "3 clases semanales de Matemáticas",
      horario: "Lunes y Miércoles 15:00-16:00",
      responsable: "Prof. López"
    },
    {
      tipo: "tareas_refuerzo",
      descripcion: "Ejercicios adicionales",
      fechaEntrega: "2026-11-30"
    }
  ],
  
  fechaInicio: "2026-11-20",
  fechaFinEstimada: "2026-12-15",
  
  estado: "activo" | "completado" | "cancelado",
  
  resultados: {
    promedioAntes: 40,
    promedioDespues: 58,
    mejoroRendimiento: true
  }
}

---

## 🔐 **SISTEMA DE ROLES Y PERMISOS**

### **ROL: DIRECTOR**
```javascript
Acceso: TOTAL
Permisos:
✅ Ver estadísticas globales (todo el colegio)
✅ Gestionar profesores (CRUD)
✅ Gestionar estudiantes (CRUD)
✅ Ver todas las calificaciones
✅ Cerrar/abrir trimestres
✅ Exportar reportes globales
✅ Configurar sistema (materias, cursos)
✅ Ver logs de auditoría
```

### **ROL: SECRETARIA**
```javascript
Acceso: Administrativo
Peniveles: ["Primaria", "Secundaria"],
  cursos: {
    "Primaria": [
      "1ro Primaria", "2do Primaria", "3ro Primaria",
      "4to Primaria", "5to Primaria", "6to Primaria"
    ],
    "Secundaria": [
      "1ro Secundaria", "2do Secundaria", "3ro Secundaria",
      "4to Secundaria", "5to Secundaria", "6to Secundaria"
    ]
  },
  paralelos: ["A", "B", "C", "D"],
  materias: {
    "Primaria": [
      "Lenguaje y Comunicación", "Matemáticas", "Ciencias Naturales",
      "Ciencias Sociales", "Educación Física", "Artes Plásticas",
      "Música", "Valores y Espiritualidad", "Inglés"
    ],
    "Secundaria": [
      "Lengua y Literatura", "Matemáticas", "Física", "Química",
      "Biología", "Historia", "Geografía", "Educación Cívica",
      "Filosofía", "Inglés", "Educación Física", "Sistemas Informáticos",
      "Artes Plásticas", "Música", "Técnica Tecnológica"
    ]
  }
### **ROL: PROFESOR**
```javascript
Acceso: Solo sus asignaciones
Permisos:
✅ Ver estudiantes de SUS cursos/paralelos
✅ Calificar EN SUS materias
✅ Registrar asistencia EN SUS cursos
✅ Crear actividades EN SUS materias
✅ Exportar reportes de SUS estudiantes
✅ Ver estadísticas de SUS cursos
✅ 🚨 Ver SUS estudiantes en riesgo académico
✅ 🚨 Ver qué otros profesores tienen problemas con el mismo estudiante
✅ 🚨 Crear plan de refuerzo para su materia
✅ 🚨 Marcar estudiantes en seguimiento
❌ NO ver otros cursos/materias
❌ NO gestionar estudiantes (solo lectura)
❌ NO cerrar trimestres

Filtros automáticos:
- Listar estudiantes → WHERE curso IN profesorCursos AND paralelo IN profesorParalelos
- Ver calificaciones → WHERE materia = profesorMateria
- 🚨 Ver alertas → WHERE materia = profesorMateria OR estudianteId IN profesorEstudiantes
```
niveles
export async function cargarSelectorNiveles(selectId) {
  const config = await obtenerConfiguracion();
  const select = document.getElementById(selectId);
  
  select.innerHTML = '<option value="">Selecciona nivel</option>';
  config.niveles.forEach(nivel => {
    select.innerHTML += `<option value="${nivel}">${nivel}</option>`;
  });
}

// Cargar selector de cursos según nivel seleccionado
export async function cargarSelectorCursos(selectId, nivel = null) {
  const config = await obtenerConfiguracion();
  const select = document.getElementById(selectId);
  
  if (!nivel) {
    // Cargar todos los cursos
    select.innerHTML = '<option value="">Selecciona un curso</option>';
    Object.values(config.cursos).flat().forEach(curso => {
      select.innerHTML += `<option value="${curso}">${curso}</option>`;
    });
  } else {
    // Cargar solo cursos del nivel seleccionado
    select.innerHTML = '<option value="">Selecciona un curso</option>';
    config.cursos[nivel].forEach(curso => {
      select.innerHTML += `<option value="${curso}">${curso}</option>`;
    });
  }
}

// Cargar selector de materias según nivel
export async function cargarSelectorMaterias(selectId, nivel = null) {
  const config = await obtenerConfiguracion();
  const select = document.getElementById(selectId);
  
  if (!nivel) {
    select.innerHTML = '<option value="">Primero selecciona un nivel</option>';
    return;
  }
  
  select.innerHTML = '<option value="">Selecciona una materia</option>';
  config.materias[nivel].forEach(materia => {
    select.innerHTML += `<option value="${materia}">${materia}</option>`;
  });
}

// Cargar selector de paralelos
export async function cargarSelectorParalelos(selectId) {
  cogenero: datos.genero || '',
    
    // ✅ NUEVO: Campos académicos completos
    nivel: datos.nivel,          // Primaria o Secundaria
    curso: datos.curso,
    paralelo: datos.paralelo,
    numeroLista: datos.numeroLista || nulln value="">Todos</option>';
  config.paralelos.forEach(paralelo => {
    select.innerHTML += `<option value="${paralelo}">${paralelo}</option>`;
  });

export const NOMBRE_COLEGIO = "Colegio [Nombre]";

// Configuración por defecto (si no existe en Firestore)
export const CONFIG_DEFAULT = {
  cursos: [
    "1ro Secundaria", "2do Secundaria", "3ro Secundaria",
    "4to Secundaria", "5to Secundaria", "6to Secundaria"
  ],
  paralelos: ["A", "B", "C"],
  materias: [
    "Matemáticas", "Física", "Química", "Biología",
    "Historia", "Geografía", "Lengua y Literatura",
    "Inglés", "Educación Física", "Sistemas Infornivel/curso/paralelo
export async function listarEstudiantes(filtros = {}) {
  let q = query(
    collection(db, 'estudiantes'),
    where('gestion', '==', GESTION_ACTUAL),
    where('activo', '==', true)
  );
  
  // Aplicar filtros
  if (filtros.nivel) {
    q = query(q, where('nivel', '==', filtros.nivel));
  }
  if (filtros.curso) {
    q = query(q, where('curso', '==', filtros.curso));
  }
  if (filtros.paralelo) {
    q = query(q, where('paralelo', '==', filtros.paralelo));
  }
  
  const snapshot = await getDocs(q);
  
  // Ordenar por numeroLista si existe
  const estudiantes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  return estudiantes.sort((a, b) => {
    if (a.numeroLista && b.numeroLista) {
      return a.numeroLista - b.numeroLista;
    }
    return a.apellidos.localeCompare(b.apellidos);
  }
  
  if (docSnap.exists()) {
    return docSnap.data();
  } else {
    // Crear configuración por defecto
    const configDefault = {
      nombreColegio: "Colegio Principal",
      cursos: ["1ro Secundaria", "2do Secundaria", /*...*/],
      paralelos: ["A", "B", "C"],
      materias: ["Matemáticas", "Física", /*...*/],
      gestionActual: 2026
    };
    await setDoc(docRef, configDefault);
    return configDefault;
    if (!datos.niveles || datos.niveles.length === 0) {
      throw new Error('Profesor debe tener al menos un nivel asignado');
    }
  }
  
  const nuevoUsuario = {
    nombres: datos.nombres.toUpperCase(),
    apellidos: datos.apellidos.toUpperCase(),
    ci: datos.ci,
    email: datos.email,
    telefono: datos.telefono || '',
    
    rol: datos.rol,
    
    // Solo si es profesor
    niveles: datos.niveles || [],      // ["Primaria"], ["Secundaria"] o ambos
}

// Similar para materias y paralelos
export async function cargarSelectorMaterias(selectId) { /*...*/ }
export async function cargarSelectorParalelos(selectId) { /*...*/ }
```

### **3. Refactorizar crud-estudiantes.js**

```javascript
// js/admin/crud-estudiantes.js

// ANTES:
export async function crearEstudiante(datos) {
  const nuevoEstudiante = {
    nombres: datos.nombres.toUpperCase(),
    apellidos: datos.apellidos.toUpperCase(),
    ci: datos.ci || '',
    rude: datos.rude || '',
    telefono: datos.telefono || '',
    colegio: datos.colegio,              // ❌ ELIMINAR
    curso: '6to Secundaria',             // ❌ HARDCODED
    materia: 'Sistemas Informáticos',    // ❌ HARDCODED
    // ...
  };
}

// DESPUÉS:
export async function crearEstudiante(datos) {
  // Validar campos obligatorios
  if (!datos.curso || !datos.paralelo) {
    throw new Error('Curso y paralelo son obligatorios');
  }
  
  const nuevoEstudiante = {
    nombres: datos.nombres.toUpperCase(),
    apellidos: datos.apellidos.toUpperCase(),
    ci: datos.ci || '',
    rude: datos.rude || '',
    fechaNacimiento: datos.fechaNacimiento || '',
    
    // ✅ NUEVO: Campos académicos
    curso: datos.curso,
    paralelo: datos.paralelo,
    
    // Contacto
    telefono: datos.telefono || '',
    email: datos.email || '',
    direccion: datos.direccion || '',
    nombreTutor: datos.nombreTutor || '',
    telefonoTutor: datos.telefonoTutor || '',
    
    // Sistema
    password: await hashPassword(passwordOriginal),
    gestion: GESTION_ACTUAL,
    activo: true,
    fechaCreacion: new Date().toISOString()
  };
  
  const docRef = await addDoc(collection(db, 'estudiantes'), nuevoEstudiante);
  return { success: true, id: docRef.id };
}

// ACTUALIZAR listarEstudiantes para filtrar por curso/paralelo
export async function listarEstudiantes(filtros = {}) {
  let q = query(
    collection(db, 'estudiantes'),
    where('gestion', '==', GESTION_ACTUAL),
    where('activo', '==', true)
  );
  
  // Aplicar filtros
  if (filtros.curso) {
    q = query(q, where('curso', '==', filtros.curso));
  }
  if (filtros.paralelo) {
    q = query(q, where('paralelo', '==', filtros.paralelo));
  }
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}
```

### **4. Crear módulo de gestión de usuarios**

```javascript
// js/admin/gestion-usuarios.js (NUEVO)

import { db } from '../config/firebase-config.js';
import { collection, addDoc, getDocs, query, where } from 'firebase-firestore';
import { hashPassword } from '../utils/seguridad.js';

// Crear usuario (director/secretaria/profesor)
export async function crearUsuario(datos) {
  // Validar rol
  const rolesValidos = ['director', 'secretaria', 'profesor'];
  if (!rolesValidos.includes(datos.rol)) {
    throw new Error('Rol inválido');
  }
  
  // Si es profesor, validar asignaciones
  if (datos.rol === 'profesor') {
    if (!datos.materias || datos.materias.length === 0) {
      throw new Error('Profesor debe tener al menos una materia');
    }
  }
  
  const nuevoUsuario = {
    nombres: datos.nombres.toUpperCase(),
    apellidos: datos.apellidos.toUpperCase(),
    ci: datos.ci,
    email: datos.email,
    telefono: datos.telefono || '',
    
    rol: datos.rol,
    
    // Solo si es profesor
    materias: datos.materias || [],
    cursos: datos.cursos || [],
    paralelos: datos.paralelos || [],
    
    // Permisos según rol
    permisos: generarPermisos(datos.rol),
    
    password: await hashPassword(datos.password || generarPasswordTemporal()),
    activo: true,
    fechaCreacion: new Date().toISOString()
  };
  
  const docRef = await addDoc(collection(db, 'usuarios'), nuevoUsuario);
  return { success: true, id: docRef.id };
}

function generarPermisos(rol) {
  const permisos = {
    director: {
      gestionarEstudiantes: true,
      gestionarProfesores: true,
      calificar: true,
      cerrarTrimestres: true,
      exportarReportes: true,
      verEstadisticasGlobales: true
    },
    secretaria: {
      gestionarEstudiantes: true,
      gestionarProfesores: false,
      calificar: false,
      cerrarTrimestres: false,
      exportarReportes: true,
      verEstadisticasGlobales: true
    },
    profesor: {
      gestionarEstudiantes: false,
      gestionarProfesores: false,
      calificar: true,
      cerrarTrimestres: false,
      exportarReportes: true,
      verEstadisticasGlobales: false
    }
  };
  
  return permisos[rol];
}

// Listar usuarios
export async function listarUsuarios(rolFiltro = null) {
  let q = query(
    collection(db, 'usuarionivel, curso, paralelo, materia -->

<div class="bg-white shadow-md sticky top-16 z-40">
  <div class="container mx-auto px-4 py-4">
    <div class="flex flex-col md:flex-row gap-4 items-center flex-wrap">
      
      <!-- Filtro por Nivel -->
      <div class="flex items-center gap-2">
        <label class="font-semibold text-gray-700">Nivel:</label>
        <select id="selectNivel" onchange="cambiarNivel()" class="border rounded px-4 py-2">
          <option value="">Todos</option>
          <option value="Primaria">Primaria</option>
          <option value="Secundaria">Secundaria</option>
        </select>
      </div>
      
      <!-- Filtro por Curso -->
      <div class="flex items-center gap-2">
        <label class="font-semibold text-gray-700">Curso:</label>
        <select id="selectCurso" onchange="aplicarFiltros()" class="border rounded px-4 py-2">
          <option value="">Todos los cursos</option>
          <!-- Se carga dinámicamente según nivel -->
        </select>
      </div>
      
      <!-- Filtro por Paralelo -->
      <div class="flex items-center gap-2">
        <label class="font-semibold text-gray-700">Paralelo:</label>
        <select id="selectParalelo" onchange="aplicarFiltros()" class="border rounded px-4 py-2">
          <option value="">Todos</option>
          <!-- Se carga dinámicamente -->
        </select>
      </div>
      
      <!-- Filtro por Materia (solo si es director/secretaria) -->
      <div class="flex items-center gap-2" id="filtroMateria">
        <label class="font-semibold text-gray-700">Materia:</label>
        <select id="selectMateria" onchange="aplicarFiltros()" class="border rounded px-4 py-2">
          <option value="">Todas</option>
          <!-- Se carga dinámicamente según nivel -->
        </select>
      </div
// js/auth/auth.js

export async function login(usuario, password) {
  try {
    // Buscar en colección usuarios (director/secretaria/profesor)
    const q = query(
      collection(db, 'usuarios'),
      where('ci', '==', usuario),
      where('activo', '==', true)
    );
    
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) { con nivel
let filtrosActuales = {
  nivel: '',
  curso: '',
  paralelo: '',
  materia: '',
  trimestre: 3
};

// Función para cambiar nivel (recarga cursos y materias)
window.cambiarNivel = async function() {
  const nivel = document.getElementById('selectNivel').value;
  filtrosActuales.nivel = nivel;
  
  // Recargar selectores dependientes
  await cargarSelectorCursos('selectCurso', nivel || null);
  
  if (nivel) {
    await cargarSelectorMaterias('selectMateria', nivel);
  } else {
    document.getElementById('selectMateria').innerHTML = '<option value="">Selecciona nivel primero</option>';
  }
  
  // Resetear curso y materia
  filtrosActuales.curso = '';
  filtrosActuales.materia = '';
  
  await aplicarFiltros();
};nivelesProfesor = JSON.parse(localStorage.getItem('niveles') || '[]');
      const cursosProfesor = JSON.parse(localStorage.getItem('cursos') || '[]');
      const paralelosProfesor = JSON.parse(localStorage.getItem('paralelos') || '[]');
      
      // Validar acceso a nivel
      if (filtrosActuales.nivel && !nivelesProfesor.includes(filtrosActuales.nivel)) {
        alertaAdvertencia('No tienes acceso a este nivel');
        return;
      }
      
      // Validar acceso a curso
      if (filtrosActuales.curso && !cursosProfesor.includes(filtrosActuales.curso)
      
      // Guardar sesión
      localStorage.setItem('rol', usuarioData.rol);
      localStorage.setItem('usuarioId', usuarioData.id);
      localStorage.setItem('nombreUsuario', `${usuarioData.nombres} ${usuarioData.apellidos}`);
      localStorage.setItem('permisos', JSON.stringify(usuarioData.permisos));
      
      // Si es profesor, guardar asignaciones
      if (usuarioData.rol === 'profesor') {
        localStorage.setItem('materias', JSON.stringify(usuarioData.materias));
        localStorage.setItem('cursos', JSON.stringify(usuarioData.cursos));
        localStorage.setItem('paralelos', JSON.stringify(usuarioData.paralelos));
      }
      
      await registrarLNiveles('selectNivel');
  await cargarSelectorCursos('selectCurso');  // Todos inicialmente
  await cargarSelectorParalelos('selectParalelo');
  
  const rol = localStorage.getItem('rol');
  
  // Si es profesor, configurar según sus asignaciones
  if (rol === 'profesor') {
    const niveles = JSON.parse(localStorage.getItem('niveles') || '[]');
    const cursos = JSON.parse(localStorage.getItem('cursos') || '[]');
    const materias = JSON.parse(localStorage.getItem('materias') || '[]');
    
    // Si solo tiene un nivel, pre-seleccionarlo
    if (niveles.length === 1) {
      document.getElementById('selectNivel').value = niveles[0];
      await cambiarNivel();
    }
    
    // Ocultar filtro de materia si no es director/secretaria
    document.getElementById('filtroMateria').style.display = 'none';
  }
  
  // Si es director/secretaria, cargar todas las materias
  if (rol === 'director' || rol === 'secretaria') {
    // Materias se cargan cuando se seleccione nivelno es usuario del sistema, buscar en estudiantes
    const qEst = query(
      collection(db, 'estudiantes'),
      where('ci', '==', usuario),
      where('activo', '==', true)
    );
    
    const snapshotEst = await getDocs(qEst);
    
    if (snapshotEst.empty) {
      throw new Error('Usuario no encontrado');
    }
    
    const estudianteDoc = snapshotEst.docs[0];
    const estudiante = { id: estudianteDoc.id, ...estudianteDoc.data() };
    
    // Verificar contraseña
    const passwordValida = await verificarPassword(password, estudiante.password);
    if (!passwordValida) {
      throw new Error('Contraseña incorrecta');
    }
    
    // Guardar sesión
    localStorage.setItem('rol', 'estudiante');
    localStorage.setItem('estudianteId', estudiante.id);
    localStorage.setItem('nombreUsuario', `${estudiante.nombres} ${estudiante.apellidos}`);
    
    window.location.href = 'dashboard-estudiante.html';
    return { success: true, rol: 'estudiante' };
    
  } catch (error) {
    console.error('Error en login:', error);
    throw error;
  }
}

// Función auxiliar para verificar permisos
export function tienePermiso(permiso) {
  const permisos = JSON.parse(localStorage.getItem('permisos') || '{}');
  return permisos[permiso] === true;
}
```

### **6. Actualizar dashboard-admin.html**

```html
<!-- ELIMINAR selector de colegio -->
<!-- AGREGAR selectorenivel, curso y paralelo
Collection: estudiantes
Fields:
  - gestion (Ascending)
  - activo (Ascending)
  - nivellass="flex flex-col md:flex-row gap-4 items-center">
      
      <!-- Filtro por Curso -->
      <label class="font-semibold text-gray-700">Curso:</label>
      <select id="selectCurso" onchange="aplicarFiltros()" class="border rounded px-4 py-2">
        <option value="">Todos los cursos</option>
        <!-- Se carga dinámicamente -->
      </select>
      
      <!-- Filtro por Paralelo -->
      <label class="font-semibold text-gray-700">Paralelo:</label>
      <select id="selectParalelo" onchange="aplicarFiltros()" class="border rounded px-4 py-2">
        <option value="">Todos</option>
        <option value="A">A</option>
        <option value="B">B</option>
        <option value="C">C</option>
      </select>
      nivel, materia y curso
Collection: actividades
Fields:
  - nivel (Ascending)label class="font-semibold text-gray-700">Materia:</label>
      <select id="selectMateria" onchange="aplicarFiltros()" class="border rounded px-4 py-2">
        <option value="">Todas</option>
        <!-- Se carga dinámicamente -->
      </select>
      
      <!-- Trimestre -->
      <label class="font-semibold text-gray-700">Trimestre:</label>
      <select id="selectTrimestre" onchange="cambiarTrimestre()" class="border rounded px-4 py-2">
        <option value="1">Q1 (1er-Tri)</option>
        <option value="2">Q2 (2do-Tri)</option>
        <option value="3" selected>Q3 (3er-Tri)</option>
      </select>
      
      <span class="bg-blue-600 text-white px-4 py-2 rounded-full font-bold">
        📍 TRABAJANDO EN Q3
      </span>
      
      <span id="totalEstudiantes" class="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">
        0 estudiantes
      </span>
    </div>
  </div>
</div>
```

### **7. Actualizar dashboard-main.js**

```javascript
// js/admin/dashboard-main.js

// ELIMINAR variable colegioActual
// AGREGAR variables de filtro
let filtrosActuales = {
  curso: '',
  paralelo: '',
  materia: '',
  trimestre: 3
};

// Función para aplicar filtros
window.aplicarFiltros = async function() {
  filtrosActuales.curso = document.getElementById('selectCurso').value;
  filtrosActuales.paralelo = document.getElementById('selectParalelo').value;
  filtrosActuales.materia = document.getElementById('selectMateria')?.value || '';
  niveles/cursos
    function profesorTieneAcceso(nivel, curso, paralelo) {
      let userData = getUserData();
      return isProfesor() && 
             nivel in userData.niveles &&

// Cargar estudiantes con filtros
async function cargarEstudiantes() {
  mostrarLoading('Cargando estudiantes...');
  
  try {
    // Aplicar filtros del rol
    const rol = localStorage.getItem('rol');
    
    if (rol === 'profesor') {
      // Profesor solo ve sus asignaciones
      const cursosProfesor = JSON.parse(localStorage.getItem('cursos') || '[]');
      const paralelospProfesor = JSON.parse(localStorage.getItem('paralelos') || '[]');
      
      // Filtrar solo por sus cursos/paralelos
      if (!cursosProfesor.includes(filtrosActuales.curso) && filtrosActuales.curso) {
        alertaAdvertencia('No tienes acceso a este curso');
        return;
      }
    }Acceso(resource.data.nivel, 
    
    const estudiantes = await listarEstudiantes(filtrosActuales);
    estudiantesCache = estudiantes;
    renderizarEstudiantes(estudiantes);
    
    document.getElementById('totalEstudiantes').textContent = `${estudiantes.length} estudiantes`;
    cerrarLoading();
  } catch (error) {
    cerrarLoading();
    alertaError('Error al cargar estudiantes');
    console.error(error);
  }
}

// Inicialización
window.addEventListener('DOMContentLoaded', async () => {
  // Cargar selectores dinámicamente
  await cargarSelectorCursos('selectCurso');
  await cargarSelectorMaterias('selectMateria');
  
  // Si es profesor, precargar sus filtros
  const rol = localStorage.getItem('rol');
  if (rol === 'profesor') {
    const cursos = JSON.parse(localStorage.getItem('cursos') || '[]');
    const paralelos = JSON.parse(localStorage.getItem('paralelos') || '[]');
    
    // Filtrar select de cursos solo a los asignados
    // ...
  }
  
  // Cargar datos iniciales
  await aplicarFiltros();
});
```

### **8. Implementar paginación**

```javascript
// js/utils/paginacion.js (NUEVO)

export class Paginador {
  constructor(items, itemsPorPagina = 50) {
    this.items = items;
    this.itemsPorPagina = itemsPorPagina;
    this.paginaActual = 1;
  }
  
  get totalPaginas() {
    return Math.ceil(this.items.length / this.itemsPorPagina);
  }
  
  get itemsPaginaActual() {
    const inicio = (this.paginaActual - 1) * this.itemsPorPagina;
    const fin = inicio + this.itemsPorPagina;
    return this.items.slice(inicio, fin);
  }
  
  irAPagina(numero) {
    if (numero >= 1 && numero <= this.totalPaginas) {
      this.paginaActual = numero;
      return true;
    }
    return false;
  }
  
  siguiente() {
    return this.irAPagina(this.paginaActual + 1);
  }
  
  anterior() {
    return this.irAPagina(this.paginaActual - 1);
  }
}

// USO:
// const paginador = new Paginador(estudiantes, 50);
// renderizarEstudiantes(paginador.itemsPaginaActual);
```

---

## 📊 **ÍNDICES NECESARIOS EN FIRESTORE**

Para 1500 estudiantes, crear estos índices compuestos:

```javascript
// Firestore Console → Indexes → Create Index

// 1. Estudiantes por curso y paralelo
Collection: estudiantes
Fields:
  - gestion (Ascending)
  - activo (Ascending)
  - curso (Ascending)
  - paralelo (Ascending)

// 2. Calificaciones por estudiante y trimestre
Collection: calificaciones
Fields:
  - estudianteId (Ascending)
  - trimestre (Ascending)
  - materia (Ascending)

// 3. Asistencias por fecha
Collection: asistencias
Fields:
  - estudianteId (Ascending)
  - fecha (Descending)
  - curso (Ascending)

// 4. Actividades por materia y curso
Collection: actividades
Fields:
  - materia (Ascending)
  - curso (Ascending)
  - trimestre (Ascending)
  - activa (Ascending)
```

---

## 🔥 **FIRESTORE SECURITY RULES**

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Funciones auxiliares
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function getUserData() {
      return get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data;
    }
    
    function isDirector() {
      return isAuthenticated() && getUserData().rol == 'director';
    }
    
    function isSecretaria() {
      return isAuthenticated() && getUserData().rol == 'secretaria';
    }
    
    function isProfesor() {
      return isAuthenticated() && getUserData().rol == 'profesor';
    }
    
    function isEstudiante(estudianteId) 2000 ESTUDIANTES - COLEGIO COMPLETO
      return isAuthenticated() && request.auth.uid == estudianteId;
    }
    
    // Director y secretaria pueden ver/editar
    function canManageEstudiantes() {
  2000 estudiantes x 20 veces/día x 30 días = 1,200,000 lecturas/mes
- Con paginación (50/página): 240,000 lecturas reales
- Costo: $0.36 por millón = $0.09/mes

Escritura de documentos:
- 2000 estudiantes x 3 calificaciones/día x 30 días = 180,000 escrituras/mes
- Costo: $1.08 por millón = $0.19/mes

Almacenamiento:
- Primaria: 1000 estudiantes x 100 docs = 100,000 docs
- Secundaria: 1000 estudiantes x 150 docs = 150,000 docs
- Total: ~250,000 documentos x 5KB = 1.25GB
- Costo: $0.18/GB/mes = $0.23
    
    // ===== CONFIGURACIÓN =====
    match /configuracion/{document} {
      allow read: if isAuthenticated();
      allow write: i50 - $6.00 USD/mes

(Para 2000 estudiantes de colegio completo, muy económico)

NOTA: Con buena paginación y caché, puede reducirse a ~$1.00/mes
    // ===== USUARIOS =====
    match /usuarios/{userId} {
      allow read: if isAuthenticated();
      allow create, update, delete: if isDirector();
    }
    
    // ===== ESTUDIANTES =====
    match /estudiantes/{estudianteId} {
      allow read: if isAuthenticated() &&
                     (canManageEstudiantes() ||
                      profesorTieneCurso(resource.data.curso, resource.data.paralelo) ||
                      isEstudiante(estudianteId));
                      
      allow create, update: if canManageEstudiantes();
      allow delete: if isDirector();
    }
    
    // ===== CALIFICACIONES =====
    match /calificaciones/{calificacionId} {
      allow read: if isAuthenticated();
      allow write: if isDirector() || isProfesor();
      // TODO: Validar que profesor solo califique su materia
    }
    
    // ===== ASISTENCIAS =====
    match /asistencias/{asistenciaId} {
      allow read: if isAuthenticated();
      allow write: if canManageEstudiantes() || isProfesor();
    }
    
    // ===== ACTIVIDADES =====
    match /actividades/{actividadId} {
      allow read: if isAuthenticated();
      allow create, update: if isDirector() || isProfesor();
      allow delete: if isDirector();
    }
    
    // ===== LOGS DE SEGURIDAD =====
    match /logs_seguridad/{logId} {
      allow read: if isDirector();
      allow write: if isAuthenticated();
    }
  }
}
```

---

## 📅 **PLAN DE IMPLEMENTACIÓN**

### **FASE 1: PREPARACIÓN (3 días)**
- [x] Crear nuevo Firebase project
- [ ] Configurar Security Rules básicas
- [ ] Actualizar GESTION_ACTUAL a 2026
- [ ] Crear documento de configuración inicial
- [ ] Crear índices en Firestore

### **FASE 2: SISTEMA DE ROLES (1 semana)**
- [ ] Crear colección `usuarios`
- [ ] Implementar `gestion-usuarios.js`
- [ ] Actualizar `auth.js` para múltiples roles
- [ ] Crear usuarios iniciales (director, secretaria, profesores)
- [ ] Testing de roles

### **FASE 3: MÓDULO DE CONFIGURACIÓN (3 días)**
- [ ] Crear `configuracion.js`
- [ ] Implementar selectores dinámicos
- [ ] Panel de configuración para director
- [ ] Cargar cursos/materias/paralelos desde Firestore

### **FASE 4: REFACTORIZACIÓN ESTUDIANTES (1 semana)**
- [ ] Actualizar `crud-estudiantes.js`
- [ ] Agregar campos: curso, paralelo, datosContacto
- [ ] Eliminar campo `colegio`
- [ ] Actualizar formularios HTML
- [ ] Implementar filtros avanzados

### **FASE 5: REFACTORIZACIÓN ACTIVIDADES/CALIFICACIONES (1 semana)**
- [ ] Actualizar `crud-actividades.js` (agregar curso/paralelo/materia)
- [ ] Actualizar `calificaciones.js`
- [ ] Filtrar actividades por asignación de profesor
- [ ] Validar permisos al calificar

### **FASE 6: PAGINACIÓN Y OPTIMIZACIÓN (3 días)**
- [ ] Implementar `paginacion.js`
- [ ] Aplicar paginación en tablas
- [ ] Optimizar consultas Firestore
- [ ] Caché inteligente

### **FASE 7: DASHBOARDS POR ROL (1 semana)**
- [ ] Dashboard Director (estadísticas globales)
- [ ] Dashboard Secretaria (gestión administrativa)
- [ ] Dashboard Profesor (solo sus cursos)
- [ ] Ocultar/mostrar funciones según rol

### **FASE 8: MIGRACIÓN DE DATOS (2-3 días)**
- [ ] Script de migración datos 2025
- [ ] Limpiar referencias a colegios antiguos
- [ ] Asignar cursos/paralelos a estudiantes existentes
- [ ] Validación de integridad

### **FASE 9: TESTING COMPLETO (1 semana)**
- [ ] Testing funcional por rol
- [ ] Testing de permisos
- [ ] Testing con 500+ estudiantes dummy
- [ ] Optimización de rendimiento

### **FASE 10: DEPLOY Y CAPACITACIÓN (3 días)**
- [ ] Deploy a producción
- [ ] Capacitación a director
- [ ] Capacitación a secretaria
- [ ] Capacitación a profesores
- [ ] Documentación de usuario

**TIEMPO TOTAL ESTIMADO: 6-7 semanas**

---

## 💰 **ESTIMACIÓN DE COSTOS FIRESTORE (1500 ESTUDIANTES)**

```
Firestore (plan Blaze):

Lectura de documentos:
- 1500 estudiantes x 20 veces/día x 30 días = 900,000 lecturas/mes
- Costo: $0.36 por millón = $0.32/mes

Escritura de documentos:
- 1500 estudiantes x 3 calificaciones/día x 30 días = 135,000 escrituras/mes
- Costo: $1.08 por millón = $0.15/mes

Almacenamiento:
- ~10,000 documentos x 5KB promedio = 50MB
- Costo: $0.18/GB/mes = $0.01/mes

Authentication:
- Usuarios ilimitados = GRATIS

Hosting:
- 10GB transferencia = $0.15/GB = $1.50/mes

TOTAL ESTIMADO: ~$2.00 - $5.00 USD/mes

(Para 1500 estudiantes, muy económico)
```

---

## ✅ **CHECKLIST DE VALIDACIÓN**

Antes de ir a producción, verificar:

### **Funcionalidades**
- [ ] Director puede ver todos los estudiantes
- [ ] Secretaria puede gestionar estudiantes
- [ ] Profesor solo ve sus cursos asignados
- [ ] Estudiantes solo ven sus datos
- [ ] Filtros por curso/paralelo funcionan
- [ ] Selectores son dinámicos (no hardcodeados)
- [ ] Paginación funciona con 1500+ registros
- [ ] Calificaciones se guardan con materia/curso/paralelo
- [ ] Reportes generan correctamente
- [ ] Importación masiva funciona

### **Seguridad**
- [ ] Firestore Rules implementadas
- [ ] No hay rutas hardcodeadas
- [ ] Permisos por rol funcionan
- [ ] Logs de auditoría activos
- [ ] Contraseñas hasheadas
- [ ] Sesiones expiran correctamente

### **Rendimiento**
- [ ] Índices creados en Firestore
- [ ] Paginación reduce lecturas
- [ ] Caché funciona correctamente
- [ ] Página carga en < 3 segundos

### **Configuración**
- [ ] GESTION_ACTUAL = 2026
- [ ] Nombre del colegio correcto
- [ ] Cursos configurados
- [ ] Materias configuradas
- [ ] Paralelos configurados
- [ ] Usuarios iniciales creados

---

## 📚 **DOCUMENTACIÓN ADICIONAL NECESARIA**

Crear estos documentos:

1. **MANUAL-DIRECTOR.md**
   - Gestión de profesores
   - Asignación de materias
   - Cierre de trimestres
   - Estadísticas globales

2. **MANUAL-SECRETARIA.md**
   - Alta de estudiantes
   - Importación masiva
   - Generación de reportes

3. **MANUAL-PROFESOR.md**
   - Registro de calificaciones
   - Control de asistencia
   - Creación de actividades

4. **MANUAL-MIGRACION.md**
   - Cómo migrar datos 2025 → 2026
   - Limpieza de datos antiguos

---

## � **SISTEMA DE RECONOCIMIENTOS (NUEVO 2026)**

### **Estudiantes Sobresalientes (96-100 puntos)**

El sistema ahora identifica automáticamente estudiantes con rendimiento excepcional:

**Niveles de Excelencia:**
- 🏆 **PERFECTO** (100 puntos): Rendimiento máximo
- ⭐ **SOBRESALIENTE** (98-99 puntos): Desempeño excepcional
- 🌟 **EXCELENTE** (96-97 puntos): Muy destacado

**Funcionalidades implementadas:**

```javascript
// Identificar estudiantes sobresalientes
const sobresalientes = await identificarEstudiantesSobresalientes(trimestre, {
  nivel: 'Secundaria',
  curso: '6to',
  paralelo: 'A'
});

// Obtener estadísticas de excelencia
const stats = await obtenerEstadisticasSobresalientes(trimestre);
// Retorna: total, porNivel, porCurso, promedioGeneral, lista

// Exportar reporte para ceremonias
const reporte = await exportarReporteSobresalientes({ trimestre: 3 });
```

**Reconocimientos automáticos:**
- 🏆 Diploma al Mérito Académico (100 puntos)
- ⭐ Reconocimiento Sobresaliente (98-99)
- 🌟 Cuadro de Honor (96-100)
- 📜 Carta de felicitación a padres
- 🎤 Mención en acto cívico

**Dashboard del estudiante:**
- Tarjeta animada con gradiente dorado/morado
- Visualización del promedio actual
- Desglose por trimestre
- Lista de reconocimientos merecidos
- Mensaje motivacional para padres

**Colección Firestore:**
```javascript
// reconocimientos/{estudianteId}_reconocimiento_T{trimestre}
{
  estudianteId: "doc123",
  estudiante: "PÉREZ LÓPEZ MARÍA",
  nivel: "Secundaria",
  curso: "6to",
  paralelo: "A",
  promedio: 98,
  nivelExcelencia: "sobresaliente",
  reconocimiento: "Estudiante Sobresaliente",
  desglose: { ser: 10, saber: 44, hacer: 39, autoevaluacion: 5 },
  asistencia: { porcentaje: 100, asistencias: 180, faltas: 0 },
  fechaIdentificacion: "2026-01-10T...",
  gestion: 2026,
  trimestre: 3
}
```

**Contraste con alertas académicas:**
- Alertas rojas para < 51 puntos (riesgo)
- Reconocimientos dorados para >= 96 puntos (excelencia)
- Sistema balanceado que motiva y alerta

---

## 🎯 **PRÓXIMOS PASOS INMEDIATOS**

1. **Actualizar GESTION_ACTUAL a 2026** ✅ COMPLETADO
2. **Crear estructura de configuración en Firestore**
3. **Implementar selectores dinámicos**
4. **Crear usuarios del sistema (director, secretaria, profesores)**
5. **Refactorizar CRUD de estudiantes**
6. **Implementar sistema de reconocimientos en dashboard administrativo**

---

## 📞 **CONTACTO Y SOPORTE**

Para implementación, consultar con el desarrollador original o equipo de desarrollo.

**Última actualización:** 10 de enero de 2026 - Sistema de Reconocimientos Implementado
