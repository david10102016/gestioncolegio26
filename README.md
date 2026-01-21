# 🎓 Sistema de Gestión Educativa

Sistema web de gestión escolar para colegios en Bolivia. Permite administrar estudiantes, calificaciones, asistencias, actividades y generar reportes académicos.

## 📋 Descripción

Plataforma educativa diseñada para facilitar la gestión administrativa y académica de instituciones educativas. El sistema permite a profesores/administradores llevar un control completo de sus estudiantes y a los estudiantes consultar su información académica.

## ✨ Características Principales

### Para Administradores/Profesores
- 📚 **Gestión de Estudiantes**: CRUD completo con importación masiva desde Excel
- 📊 **Calificaciones**: Registro y seguimiento por trimestres
- ✅ **Asistencias**: Control diario de asistencia estudiantil
- 📝 **Actividades**: Creación y gestión de tareas/trabajos
- � **Seguimiento Pedagógico**: Sistema cualitativo de observación conductual con 8 indicadores
- �📈 **Estadísticas**: Análisis de rendimiento académico
- 📄 **Reportes**: Exportación a Excel y PDF
- 🏫 **Multi-colegio**: Gestión de múltiples instituciones
- 📲 **Notificaciones**: Integración con Telegram

### Para Estudiantes
- 👤 **Perfil Personal**: Visualización de datos personales
- 📊 **Notas**: Consulta de calificaciones por trimestre
- 📅 **Asistencias**: Historial de asistencia
- 📝 **Actividades**: Lista de tareas asignadas
- 📲 **Telegram**: Registro para recibir notificaciones

## 🛠️ Tecnologías Utilizadas

- **Frontend**:
  - HTML5, CSS3, JavaScript (ES6 Modules)
  - Tailwind CSS
  - SweetAlert2
  - Intro.js (tour guiado)

- **Backend/Base de datos**:
  - Firebase Authentication
  - Cloud Firestore

- **Librerías**:
  - SheetJS (XLSX) - Importación/Exportación Excel
  - jsPDF - Generación de PDFs
  - Telegram Bot API

## 📁 Estructura del Proyecto

```
sistema-colegios3version/
├── index.html                    # Página de login
├── dashboard-admin.html          # Panel de administrador
├── dashboard-estudiante.html     # Panel de estudiante
├── admin-migracion.html          # Herramienta de migración de datos
├── 404.html                      # Página de error
├── firebase.json                 # Configuración de Firebase Hosting
├── package.json                  # Dependencias del proyecto
├── css/
│   ├── login.css                # Estilos del login
│   ├── registro-telegram.css    # Estilos de registro Telegram
│   └── styles.css               # Estilos generales
├── js/
│   ├── config/
│   │   └── firebase-config.js   # Configuración de Firebase
│   ├── auth/
│   │   └── auth.js              # Autenticación de usuarios
│   ├── admin/
│   │   ├── asistencia.js        # Gestión de asistencias
│   │   ├── calificaciones.js    # Gestión de calificaciones
│   │   ├── crud-actividades.js  # CRUD de actividades
│   │   ├── crud-estudiantes.js  # CRUD de estudiantes
│   │   ├── dashboard-main.js    # Lógica principal del dashboard
│   │   ├── estadisticas.js      # Generación de estadísticas
│   │   ├── gestion-estado.js    # Gestión de estado de la aplicación
│   │   └── seguimiento-pedagogico.js # Sistema de seguimiento conductual
│   ├── estudiante/
│   │   ├── registro-telegram.js # Registro de Telegram
│   │   └── ver-datos.js         # Visualización de datos
│   ├── importador/
│   │   └── importar-excel.js    # Importación masiva de estudiantes
│   ├── notificaciones/
│   │   └── telegram.js          # Integración con Telegram
│   ├── reportes/
│   │   ├── exportar-excel.js    # Exportación a Excel
│   │   └── exportar-pdf.js      # Exportación a PDF
│   └── utils/
│       ├── calculos.js          # Cálculos académicos
│       ├── helpers.js           # Funciones auxiliares
│       ├── migracion.js         # Migración de datos
│       ├── seguridad.js         # Funciones de seguridad
│       └── validaciones.js      # Validaciones de datos
└── assets/                       # Recursos estáticos
```

## 🚀 Instalación

1. **Clonar el repositorio**
```bash
git clone <url-del-repositorio>
cd sistema-colegios3version
```

2. **Instalar dependencias** (si es necesario)
```bash
npm install
```

3. **Configurar Firebase**
   - Crear un proyecto en [Firebase Console](https://console.firebase.google.com/)
   - Habilitar Authentication (Email/Password)
   - Crear una base de datos Firestore
   - Copiar las credenciales en `js/config/firebase-config.js`

4. **Configurar Telegram Bot** (opcional)
   - Crear un bot con @BotFather en Telegram
   - Obtener el token del bot
   - Configurar en `js/notificaciones/telegram.js`

## ⚙️ Configuración

### Firebase
Editar el archivo `js/config/firebase-config.js`:

```javascript
const firebaseConfig = {
  apiKey: "TU_API_KEY",
  authDomain: "TU_AUTH_DOMAIN",
  projectId: "TU_PROJECT_ID",
  storageBucket: "TU_STORAGE_BUCKET",
  messagingSenderId: "TU_MESSAGING_SENDER_ID",
  appId: "TU_APP_ID"
};
```

### Gestión Actual
Actualizar el año de gestión en `js/config/firebase-config.js`:

```javascript
export const GESTION_ACTUAL = 2026;
```

## 📖 Uso

### Primer Uso

1. **Crear usuario administrador**:
   - Usuario: `admin`
   - Contraseña: (definir en Firebase Authentication)

2. **Agregar colegios**:
   - Desde el dashboard de administrador
   - Opción "Gestión de Colegios"

3. **Importar estudiantes**:
   - Preparar archivo Excel con formato requerido
   - Usar la opción "Importar Excel"

### Login

- **Administrador**: usuario `admin` + contraseña
- **Estudiante**: CI + contraseña (CI por defecto)

### Gestión de Estudiantes

1. Seleccionar colegio y trimestre
2. Ver lista de estudiantes
3. Opciones disponibles:
   - Registrar calificaciones
   - Marcar asistencias
   - Asignar actividades
   - Editar datos

### Reportes

- **Excel**: Exporta listados con toda la información
- **PDF**: Genera reportes individuales o por colegio

## 🔐 Seguridad

- Autenticación mediante Firebase Authentication
- Validación de sesión en cada página
- Roles de usuario (admin/estudiante)
- Reglas de seguridad en Firestore

## 📊 Estructura de Datos (Firestore)

### Colección: `estudiantes`
```javascript
{
  ci: String,
  nombre: String,
  apellido: String,
  colegio: String,
  grado: String,
  seccion: String,
  gestion: Number,
  telefono: String,
  email: String,
  telegramId: String,
  calificaciones: Object,
  asistencias: Array,
  estado: String
}
```

### Colección: `actividades`
```javascript
{
  titulo: String,
  descripcion: String,
  trimestre: String,
  colegio: String,
  fechaCreacion: Timestamp,
  fechaEntrega: Date
}
```

### Colección: `seguimiento_pedagogico`
```javascript
{
  estudianteId: String,
  estudianteNombre: String,
  colegio: String,
  nivel: String,
  curso: String,
  paralelo: String,
  especialidad: String,
  fecha: String,
  evento: String, // clase_regular | incidente | logro_destacado | alerta
  profesorId: String,
  profesorNombre: String,
  indicadores: {
    puntualidad: Number, // 1-4 (opcional)
    atencion: Number,
    responsabilidad: Number,
    cooperacion: Number,
    participacion: Number,
    respeto: Number,
    comunicacion: Number,
    autocontrol: Number
  },
  observacion: String, // Obligatorio
  fechaRegistro: Timestamp
}
```

## 🤝 Contribuir

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -m 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Abre un Pull Request

## 📝 Licencia

Este proyecto es de código abierto y está disponible bajo la licencia MIT.

## 👨‍💻 Autor

**Prof. Juan David Uscamayta Ramos**

## 📞 Soporte

Para reportar bugs o solicitar nuevas características, por favor crear un issue en el repositorio.

---

**Gestión Actual**: 2025  
**Versión**: 3.0  
**Última actualización**: Enero 2026
