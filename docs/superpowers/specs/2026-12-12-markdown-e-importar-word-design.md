# Editor Markdown e importación de actividades desde Word

## Para qué
El docente arma las actividades desde su guía de didáctica (.docx) sin copiar y pegar, y les da formato.

## Qué hace
- Editor con barra (negrita, cursiva, título, listas, enlace, código) y pestañas Escribir / Vista previa en la descripción de la tarea y en "Crear rúbrica".
- El formato se ve donde se lee la tarea; los resúmenes recortados muestran texto sin marcas.
- "Importar desde Word": se elige una actividad y se llenan título y descripción (orientación, instrucciones, entregable, pregunta, materiales, participación). La tabla de evaluación se guarda como rúbrica en borrador y queda seleccionada.
- Fecha y curso los pone el docente. Nada se publica solo.

## No hace
No usa IA para leer el documento, no cambia el backend, no admite .doc ni PDF, no importa imágenes.

## Reglas
- Se guarda Markdown como texto plano. Las descripciones antiguas conservan sus saltos de línea.
- La rúbrica exige lo mismo que el backend: porcentajes que suman 100, hasta 12 criterios, 4 niveles. Si no, se importa solo título y descripción y se dice por qué.
- Niveles de AuraGrade: Excelente 4.5-5.0, Bueno 4.0-4.49, Aceptable 3.0-3.99, Insuficiente 0.0-2.99. La guía pone 4.5 en Bueno; manda AuraGrade.

## Enfoques
1. Leer el Word en el navegador (elegido): gratis, texto exacto, sin backend; depende de que cada actividad sea una tabla que empieza por "ACTIVIDAD N".
2. Que la IA lea el documento en el backend: admite otros formatos, cuesta y puede reescribir la rúbrica.
