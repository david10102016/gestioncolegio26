# Guía de Importación con Especialidades Técnicas

## 📋 Formato del Archivo Excel

### ✅ **NUEVO: Importador Flexible**

El sistema ahora **lee los encabezados de columna**, por lo que:
- ✅ **Puede faltar columnas opcionales** (CI, RUDE, Teléfono)
- ✅ **No importa el orden** de las columnas
- ✅ **Acepta variaciones de nombres** (ej: "Apellido" o "Apellidos", "Cédula" o "CI")
- ❌ **Solo son OBLIGATORIOS:** Apellidos, Nombres, Paralelo
- ⚠️ **Especialidad OBLIGATORIA** solo para 4to/5to/6to secundaria

### Columnas Reconocidas

| Columna | Variaciones Aceptadas | Obligatorio | Observaciones |
|---------|----------------------|-------------|---------------|
| Apellidos | "Apellido", "Apellidos" | ✅ **SÍ** | Apellidos del estudiante |
| Nombres | "Nombre", "Nombres" | ✅ **SÍ** | Nombres del estudiante |
| CI | "CI", "Cédula", "Cedula" | ❌ No | Cédula de Identidad |
| RUDE | "RUDE" | ❌ No | Registro Único de Estudiantes |
| Teléfono | "Teléfono", "Telefono", "Celular" | ❌ No | Teléfono de contacto |
| Nivel | "Nivel" | ❌ No (default: "secundaria") | "primaria" o "secundaria" |
| Curso | "Curso", "Grado" | ❌ No (default: "6to") | Ejemplo: "4to", "5to", "6to" |
| Paralelo | "Paralelo", "Sección", "Seccion" | ✅ **SÍ** | A, B, C, D, etc. |
| Especialidad | "Especialidad", "Técnica", "Tecnica" | ⚠️ **Condicional** | **OBLIGATORIO** solo para 4to, 5to, 6to secundaria |

## Validaciones Automáticas

### Especialidad REQUERIDA para:
- 4to Secundaria
- 5to Secundaria  
- 6to Secundaria

### Especialidad OPCIONAL para:
- Primaria (todos los cursos)
- 1ro Secundaria
- 2do Secundaria
- 3ro Secundaria

## Especialidades Disponibles

1. **Sistemas Informáticos**
2. **Gastronomía**
3. **Construcción Civil**
4. **Mecánica Automotriz**
5. **Electrónica**
6. **Contabilidad**

## 📝 Ejemplo de Datos

### Formato Mínimo (Solo columnas obligatorias)

```excel
Apellidos     | Nombres  | Paralelo | Especialidad
------------- | -------- | -------- | ---------------------
García López  | Juan     | A        | Sistemas Informáticos
Pérez Ramos   | María    | A        | Gastronomía
```

### Formato Completo (Todas las columnas)

```excel
Apellidos     | Nombres  | CI       | RUDE    | Teléfono  | Nivel      | Curso | Paralelo | Especialidad
------------- | -------- | -------- | ------- | --------- | ---------- | ----- | -------- | ---------------------
García López  | Juan     | 12345678 | 123456A | 70123456  | secundaria | 6to   | A        | Sistemas Informáticos
Pérez Ramos   | María    | 87654321 | 654321B | 70987654  | secundaria | 6to   | A        | Gastronomía
```

### Sin columna CI (funciona perfectamente)

```excel
Apellidos     | Nombres  | RUDE    | Teléfono  | Nivel      | Curso | Paralelo | Especialidad
------------- | -------- | ------- | --------- | ---------- | ----- | -------- | ---------------------
García López  | Juan     | 123456A | 70123456  | secundaria | 6to   | A        | Sistemas Informáticos
```

## ⚠️ Errores Comunes y Soluciones

### ✅ Error 1: Columnas en desorden
**Antes:** Sistema fallaba si las columnas no estaban en orden exacto  
**Ahora:** ✅ Lee los encabezados, el orden no importa

### ✅ Error 2: Falta columna opcional (CI, RUDE)
**Antes:** Sistema se descuadraba y fallaba toda la importación  
**Ahora:** ✅ Detecta columnas faltantes y continúa con las demás

### ❌ Error 3: Falta especialidad en 6to
```excel
García López | Juan | secundaria | 6to | A | [VACÍO]
```
**Error:** "Falta especialidad (obligatoria para 6to secundaria)"  
**Solución:** Completar columna de Especialidad con una opción válida

### ❌ Error 4: Falta apellidos o nombres
```excel
[VACÍO] | Juan | secundaria | 6to | A | Sistemas Informáticos
```
**Error:** "Falta apellidos o nombres (obligatorios)"  
**Solución:** Apellidos y Nombres son SIEMPRE obligatorios

### ❌ Error 5: Falta paralelo
```excel
García López | Juan | secundaria | 6to | [VACÍO] | Sistemas Informáticos
```
**Error:** "Falta paralelo (obligatorio)"  
**Solución:** Agregar paralelo (A, B, C, D...)

## Resultado de la Importación

El sistema retorna un objeto con:

```javascript
{
  exitosos: 25,          // Estudiantes importados correctamente
  fallidos: 2,           // Estudiantes con errores críticos
  conAdvertencias: 3,    // Estudiantes con datos incompletos pero importados
  errores: [             // Detalle de cada error
    {
      fila: 5,
      nombre: "García López Juan",
      error: "Falta especialidad (obligatoria para 6to secundaria)"
    }
  ]
}
```

## Caso de Uso Real

### Escenario: 6to Secundaria con Especialidades

**Contexto:** El colegio tiene 28 estudiantes en 6to A, distribuidos en 2 especialidades.

#### Importación:

| Fila | Apellidos | Nombres | Paralelo | Especialidad |
|------|-----------|---------|----------|--------------|
| 2 | García | Juan | A | Sistemas Informáticos |
| 3 | Pérez | María | A | Sistemas Informáticos |
| ... | ... | ... | A | Sistemas Informáticos |
| 16 | (15 estudiantes en total) | | | |
| 17 | López | Carlos | A | Gastronomía |
| 18 | Ramos | Ana | A | Gastronomía |
| ... | ... | ... | A | Gastronomía |
| 29 | (13 estudiantes en total) | | | |

#### Resultado en el Sistema:

1. **Vista de Estudiantes:** Muestra los 28 estudiantes de 6to A con su especialidad en una columna.

2. **Creación de Materia Técnica:**
   - Nombre: "Programación Web"
   - Nivel: Secundaria
   - Curso: 6to
   - ✅ Es Materia Técnica
   - Especialidad Requerida: "Sistemas Informáticos"

3. **Calificación de Actividad:**
   - Al calificar una actividad de "Programación Web"
   - El sistema filtra automáticamente SOLO los 15 estudiantes con especialidad "Sistemas Informáticos"
   - Muestra: "📚 Materia técnica: Sistemas Informáticos (15 estudiantes)"

## 📂 Formatos de Archivo Soportados

### ✅ **Excel (.xlsx, .xls)**
- Formato principal de importación
- Lee encabezados automáticamente
- Soporta múltiples hojas (usa la primera)

### ❌ **PDF**
- **No soportado** para importación
- PDF es solo para **exportación** (boletines individuales)
- Para importar desde PDF: convertir primero a Excel

### ✅ **CSV (alternativa)**
Si tienes CSV, puedes:
1. Abrirlo en Excel
2. Guardar como .xlsx
3. Importar normalmente

## 📊 Flujo de Trabajo Recomendado

1. **Preparar datos** en Excel con encabezados
2. **Importar** archivo .xlsx al sistema
3. **Revisar resultados** (exitosos, fallidos, advertencias)
4. **Corregir errores** manualmente si es necesario
5. **Exportar** reportes en Excel o PDF

## Beneficios del Sistema

✅ **Flexibilidad:** Estudiantes del mismo paralelo pueden tener diferentes especialidades
✅ **Precisión:** Las calificaciones se asignan solo a estudiantes de la especialidad correcta
✅ **Realismo:** Refleja la estructura real de educación técnica en Bolivia
✅ **Corrección Manual:** Si la importación falla, el admin puede crear/editar manualmente

## Soporte

Si tienes dudas sobre la importación:
1. Verifica que tu Excel tenga exactamente 9 columnas
2. Revisa que la especialidad esté escrita correctamente
3. Confirma que 4to/5to/6to secundaria tengan especialidad
4. Si persisten errores, crea manualmente el estudiante desde el formulario
