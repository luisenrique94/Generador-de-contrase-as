# Plan de implementación y tareas concluidas

Proyecto: **Generador de contraseñas**  
Referencia de requisitos: [AGENTS.md](./AGENTS.md)  
Fecha: 25 de diciembre de 2026

## 1. Objetivo

Construir una aplicación web ligera, moderna, clara, minimalista y responsive en español que permita generar contraseñas aleatorias y seguras directamente en el navegador, sin dependencias externas ni frameworks.

## 2. Estructura de archivos del proyecto

Se respetó exactamente la estructura indicada en `AGENTS.md` (incluido el nombre de carpeta `assests`):

```text
Generador-contraseñas/
├── AGENTS.md
├── PLAN_IMPLEMENTACION.md
├── index.html
└── assests/
    ├── css/
    │   └── styles.css
    ├── img/
    │   ├── favicon.svg
    │   └── shield-lock.svg
    └── js/
        └── app.js
```

## 3. Plan de implementación

1. **Preparación de estructura y recursos gráficos**
   - Crear las carpetas `assests/css`, `assests/js` y `assests/img`.
   - Generar iconos SVG locales (`favicon.svg` y `shield-lock.svg`) para evitar dependencias o CDNs externos.

2. **Maquetación HTML5 semántica (`index.html`)**
   - Configurar idioma `lang="es"`, metadatos básicos y enlace al favicon, hoja de estilos y script con `defer`.
   - Estructurar la interfaz con etiquetas semánticas (`header`, `main`, `section`, `form`, `fieldset`, `legend`, `footer`).
   - Incluir controles accesibles (`aria-label`, `aria-pressed`, `aria-describedby`, `role="meter"`, `role="status"`, `aria-live="polite"`).
   - Definir iconos SVG interactivos (mostrar/ocultar, copiar/confirmación, regenerar) dentro del HTML para poder alternarlos sin `innerHTML`.

3. **Estilos CSS3 nativos y responsive (`assests/css/styles.css`)**
   - Configurar `html { font-size: 10px; }` y usar `rem` para tipografía, espaciados, bordes y radios.
   - Aplicar una paleta clara de colores azules y fríos mediante variables CSS en `:root`.
   - Usar tipografías nativas del sistema (`system-ui` y monoespaciada) para mantener cero dependencias externas.
   - Maquetar con Flexbox y CSS Grid (cuadrícula de 2 columnas para opciones en escritorio, 1 columna en pantallas estrechas).
   - Añadir estilos de foco visible (`:focus-visible`), deslizador personalizado, interruptores tipo switch y soporte para `prefers-reduced-motion`.

4. **Lógica JavaScript vanilla (`assests/js/app.js`)**
   - Generar contraseñas con `window.crypto.getRandomValues` usando muestreo por rechazo (sin sesgo de módulo).
   - Garantizar al menos un carácter de cada conjunto activo y mezclar el resultado con Fisher-Yates.
   - Sincronizar el deslizador (`range`) y el campo numérico (`number`) con límites de `6` a `64` caracteres (`16` por defecto).
   - Evitar que se desactive el último tipo de carácter activo y mostrar aviso visual en el DOM.
   - Implementar botón para mostrar/ocultar la contraseña (`type="text"` / `type="password"`).
   - Implementar copia al portapapeles con `navigator.clipboard.writeText` y respaldo con `document.execCommand("copy")` en un `textarea` temporal.
   - Calcular y mostrar fortaleza en 4 barras, etiqueta descriptiva (`Muy débil` a `Muy fuerte`) y entropía estimada en bits.
   - Insertar mensajes de feedback visual únicamente con `document.createElement` + `textContent` + `appendChild` (sin `innerHTML`, `alert`, `confirm` ni `prompt`).
   - Prevenir el comportamiento por defecto (`event.preventDefault()`) en `submit` y `click`.

5. **Verificación y auditoría**
   - Comprobar la estructura final de archivos y ausencia de patrones prohibidos o URLs/CDNs externos.
   - Validar sintaxis JavaScript.
   - Probar las funciones principales con un entorno Node y DOM simulado.

## 4. Tareas concluidas

- [x] Creación de estructura de carpetas (`assests/css`, `assests/js`, `assests/img`).
- [x] Creación de activos gráficos locales ([favicon.svg](./assests/img/favicon.svg) y [shield-lock.svg](./assests/img/shield-lock.svg)).
- [x] Implementación de HTML5 semántico y accesible en español ([index.html](./index.html)).
- [x] Implementación de CSS3 nativo, claro, minimalista y responsive con base `10px` / `rem` y tonos azules/fríos ([styles.css](./assests/css/styles.css)).
- [x] Implementación de generación aleatoria segura con `crypto.getRandomValues` y mezcla Fisher-Yates ([app.js](./assests/js/app.js)).
- [x] Selector de longitud sincronizado (deslizador y número, rango `6`–`64`).
- [x] Interruptores para activar/desactivar mayúsculas, minúsculas, números y caracteres especiales (protegiendo la última opción activa).
- [x] Botón de mostrar/ocultar contraseña.
- [x] Botón de copiar al portapapeles con feedback visual en el DOM.
- [x] Indicador visual de fortaleza de la contraseña y cálculo de entropía en bits.
- [x] Prevención de eventos por defecto (`event.preventDefault()`) en `submit` y `click`.
- [x] Auditoría estática: cero `innerHTML`, `outerHTML`, `document.write`, `alert`, `confirm`, `prompt` y cero dependencias externas/CDNs.
- [x] Validación de sintaxis de `assests/js/app.js` mediante `vm.Script` (`Syntax OK`).
- [x] Pruebas funcionales en Node con DOM simulado:
  - Generación inicial de 16 caracteres con los 4 tipos activos.
  - Alternancia ocultar/mostrar contraseña.
  - Regeneración mediante evento `submit` con `preventDefault()`.
  - Generación filtrada (solo números, longitud 8).
  - Protección al intentar desactivar la última opción activa con mensaje en el DOM.
  - Ajuste automático a límites mínimo (`6`) y máximo (`64`).
  - Copia al portapapeles y actualización del estado visual (`Copiado`).

## 5. Verificación opcional pendiente

- [ ] Revisión visual directa en navegador (escritorio y móvil), ya que el acceso por protocolo `file://` estuvo bloqueado en la herramienta de navegador automatizado.
