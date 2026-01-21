// ============================================
// IMPORTADOR DE EXCEL
// ============================================

import { crearEstudiante } from '../admin/crud-estudiantes.js';

// ============================================
// IMPORTAR DESDE ARCHIVO EXCEL
// ============================================
export async function importarEstudiantesExcel(archivo, colegio) {
  try {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = async function(e) {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          
          const primeraHoja = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[primeraHoja];
          
          // ✅ Leer con encabezados para flexibilidad
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          
          if (jsonData.length === 0) {
            throw new Error('El archivo Excel está vacío o no tiene datos');
          }

          // ✅ Detectar nombres de columnas (case-insensitive)
          const primeraFila = jsonData[0];
          const columnas = Object.keys(primeraFila).map(k => k.toLowerCase());
          
          // Verificar que tenga al menos apellidos y nombres
          const tieneApellidos = columnas.some(c => c.includes('apellido'));
          const tieneNombres = columnas.some(c => c.includes('nombre'));
          
          if (!tieneApellidos || !tieneNombres) {
            throw new Error('El archivo debe tener columnas "Apellidos" y "Nombres"');
          }

          const resultados = {
            exitosos: 0,
            fallidos: 0,
            conAdvertencias: 0,
            errores: []
          };

          // ✅ Procesar cada fila como objeto
          for (let i = 0; i < jsonData.length; i++) {
            const fila = jsonData[i];
            
            // Función auxiliar para obtener valor de columna (case-insensitive)
            const getValor = (nombres) => {
              for (const nombre of nombres) {
                const key = Object.keys(fila).find(k => k.toLowerCase().includes(nombre.toLowerCase()));
                if (key && fila[key]) return fila[key].toString().trim();
              }
              return '';
            };

            // ✅ Leer columnas de forma flexible
            const apellidos = getValor(['apellido']).toUpperCase();
            const nombres = getValor(['nombre']).toUpperCase();
            const ci = getValor(['ci', 'cedula']);
            const rude = getValor(['rude']);
            const telefono = getValor(['telefono', 'teléfono', 'celular']);
            const nivel = getValor(['nivel']).toLowerCase() || 'secundaria';
            const cursoTexto = getValor(['curso', 'grado']) || '6to';
            const paralelo = getValor(['paralelo', 'seccion', 'sección']).toUpperCase() || 'A';
            const especialidad = getValor(['especialidad', 'tecnica', 'técnica']) || null;
            
            // ✅ CAMPOS OPCIONALES DE APODERADO
            const nombreApoderado = getValor(['nombre_apoderado', 'apoderado', 'padre', 'madre', 'tutor']) || null;
            const telefonoApoderado = getValor(['telefono_apoderado', 'tel_apoderado', 'celular_padre']) || null;
            const relacionApoderado = getValor(['relacion_apoderado', 'parentesco', 'relacion']) || 'Padre/Madre';

            // Validar campos OBLIGATORIOS
            if (!apellidos || !nombres) {
              resultados.fallidos++;
              resultados.errores.push({
                fila: i + 2, // +2 porque Excel empieza en 1 y hay encabezado
                error: 'Falta apellidos o nombres (obligatorios)'
              });
              continue;
            }

            if (!paralelo) {
              resultados.fallidos++;
              resultados.errores.push({
                fila: i + 2,
                nombre: `${apellidos} ${nombres}`,
                error: 'Falta paralelo (obligatorio)'
              });
              continue;
            }

            // Convertir curso a formato sistema (1ro → 1ro_secundaria)
            const cursoId = `${cursoTexto}_${nivel}`;

            // ✅ Validar especialidad SOLO para 4to, 5to, 6to secundaria
            const cursosConEspecialidad = ['4to', '5to', '6to'];
            const requiereEspecialidad = nivel === 'secundaria' && cursosConEspecialidad.includes(cursoTexto);

            if (requiereEspecialidad && !especialidad) {
              resultados.fallidos++;
              resultados.errores.push({
                fila: i + 2,
                nombre: `${apellidos} ${nombres}`,
                error: `Falta especialidad (obligatoria para ${cursoTexto} secundaria)`
              });
              continue;
            }

            try {
              await crearEstudiante({
                apellidos,
                nombres,
                ci,
                rude,
                telefono,
                colegio,
                nivel,
                curso: cursoId,
                paralelo,
                especialidad: especialidad || null,
                // ✅ DATOS APODERADO (OPCIONALES)
                nombreApoderado: nombreApoderado || null,
                telefonoApoderado: telefonoApoderado || null,
                relacionApoderado: relacionApoderado || null
              });

              // Advertencia si faltan datos opcionales
              if (!ci || !rude) {
                resultados.conAdvertencias++;
              }

              resultados.exitosos++;

            } catch (error) {
              resultados.fallidos++;
              resultados.errores.push({
                fila: i + 2,
                nombre: `${apellidos} ${nombres}`,
                error: error.message
              });
            }
          }

          resolve(resultados);

        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = function() {
        reject(new Error('Error al leer el archivo'));
      };

      reader.readAsArrayBuffer(archivo);
    });

  } catch (error) {
    console.error('Error en importación:', error);
    throw error;
  }
}

// ============================================
// VALIDAR FORMATO DE EXCEL
// ============================================
export function validarFormatoExcel(archivo) {
  const extensionesValidas = ['.xlsx', '.xls', '.csv'];
  const nombre = archivo.name.toLowerCase();
  
  return extensionesValidas.some(ext => nombre.endsWith(ext));
}