# Editor Markdown e importar Word — plan

> Ejecución: superpowers:executing-plans, en esta sesión.

**Goal:** editar descripciones en Markdown e importar actividades de la guía .docx con su rúbrica.
**Architecture:** funciones puras en `src/utils` (con pruebas) y componentes delgados. Solo frontend.
**Tech Stack:** mammoth, react-markdown, remark-gfm, remark-breaks.
**Spec:** docs/superpowers/specs/2026-12-12-markdown-e-importar-word-design.md

## Global Constraints
- Textos de interfaz en español. Sin cambios de backend. Sin HTML crudo en el render.

## Review Focus
- Importar sobre un formulario ya escrito: pide confirmación antes de reemplazar.
- Importar dos veces la misma actividad: reutiliza la rúbrica con ese título.
- Actividad sin rúbrica válida: no queda seleccionada una rúbrica anterior.
- Archivo que no es .docx o sin actividades: aviso claro, formulario intacto.
- Descripciones antiguas en texto plano: conservan sus líneas.

### Task 1: Importador
`src/utils/guideImport.ts`, prueba `scripts/guide-import.test.mjs`.
Produce `parseGuideHtml(html): GuideActivity[]` y `rubricProblem(criteria): string | null`.

### Task 2: Editor y vista
`src/utils/markdownText.ts` (`applyFormat`, `plainText`), prueba `scripts/markdown-text.test.mjs`,
`src/components/Common/{Markdown,MarkdownEditor}.tsx`, y las pantallas que muestran la descripción.

### Task 3: Conexión
`src/components/Teacher/GuideImport.tsx` y `AssignmentCreator.tsx`: rellena el formulario y guarda la rúbrica con `useRubrics().handleSaveRubric`.

### Task 4: Verificación
`pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, la guía real y el navegador.
