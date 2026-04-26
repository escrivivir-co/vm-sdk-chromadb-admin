# Integración con ALEPH Scriptorium

> ⚠️ **Submódulo para usuarios avanzados**. Este paquete forma parte del ecosistema de integración del Scriptorium y asume familiaridad con Git, Chroma y el flujo de notebooks de `VectorMachineSDK`.

## Arquitectura del Submódulo

`VectorMachineUI` es una aplicación **Next.js + React + TypeScript** que actúa como interfaz de administración para colecciones de Chroma usadas por `VectorMachineSDK`.

Desde 2026-04-26 vive como submódulo raíz del Scriptorium (`VectorMachineUI/`), separado del core vectorial para poder operarse y versionarse como pieza propia del workspace.

### Capas principales

1. **UI / navegación**
   - `/setup`
   - `/collections`
   - `/collections/[name]`
   - componentes de búsqueda, paginación y acciones sobre registros

2. **API routes internas**
   - `/api/collections`
   - `/api/collections/[collectionName]/records`
   - `/api/embedding`

3. **Capa server de Chroma**
   - `src/lib/server/chroma.ts` — conexión Chroma v3
   - `src/lib/server/db.ts` — lectura, query, rename y delete
   - `src/lib/server/embedding/localDefaultEmbedding.ts` — embedding local compatible con notebooks

4. **Divergencia específica del fork**
   - query semántica local sin URL externa obligatoria
   - compatibilidad con `chromadb@^3.4.3`
   - uso de `VectorMachineSDK/.model-cache` como cache del modelo local

## Tecnologías

- Next.js 14
- React 18
- TypeScript
- Mantine UI
- `chromadb@^3.4.3`
- `@xenova/transformers`
- `@chroma-core/default-embed` (compatibilidad/runtime del stack Chroma)
- Node.js / npm

## Mapeo Ontológico

| Submódulo | Scriptorium |
|-----------|-------------|
| Admin UI de colecciones Chroma | `plugin_ox_vectormachine` (bridge futuro) |
| Documentación técnica del fork | `@ox` |
| Planificación / backlog de integración | `@scrum` |
| Orquestación operativa en workspace | `@aleph` |

## Dependencias Externas

- **Chroma HTTP Server** activo (normalmente `http://localhost:8000`)
- Colecciones previamente ingestadas por notebooks o pipelines compatibles
- Acceso de escritura a `VectorMachineSDK/.model-cache` para la primera descarga del modelo
- Node.js / npm para desarrollo local

## Divergencia respecto al fork original

Este submódulo diverge del upstream `flanker/chromadb-admin` en los siguientes puntos operativos:

1. **Migración a Chroma v3**
   - el upstream de esta base estaba sobre `chromadb` v2
   - este fork se alinea con `chromadb@^3.4.3`

2. **Query semántica local**
   - `Test Query` puede funcionar sin `Embedding Model URL`
   - se usa `collection.query({ queryTexts })` con una embedding function local compatible con los notebooks

3. **Compatibilidad con notebooks de VectorMachineSDK**
   - modelo: `Xenova/all-MiniLM-L6-v2`
   - `pooling: 'mean'`
   - `normalize: true`
   - cache: `VectorMachineSDK/.model-cache`

4. **Fallback a providers externos**
   - `Embedding Model URL` y `Embedding Model Name` se conservan como modo opcional para LM Studio / Ollama / OpenAI-compatible APIs

5. **Build estable en Next**
   - imports dinámicos server-side y paquetes externalizados para evitar problemas de bundling con el stack Chroma/Transformers

Ver también: `CHANGELOG.md`.

## Dependencia semántica crítica

La query local sólo es fiable si la colección fue generada con el **mismo pipeline de embeddings** que reproduce este fork.

En la práctica, para los corpus actuales del workspace, eso significa:

- `Xenova/all-MiniLM-L6-v2`
- `pooling: 'mean'`
- `normalize: true`
- colecciones con espacio compatible con cosine

## Supuestos y Gaps

- Se asume que las colecciones objetivo ya existen y fueron ingeridas con el pipeline de `VectorMachineSDK`.
- No hay todavía test E2E automatizado del flujo UI → API → Chroma.
- La integración del Scriptorium se resuelve bajo el plugin existente `vector-machine`; en v1 no hay bridge dedicado solo para la UI.
- El soporte de autenticación actual cubre los casos básicos del admin, pero puede requerir adaptación si el despliegue remoto de Chroma usa cabeceras no estándar.

## Estado actual

Validado en este fork:

- `npm run lint` ✅
- `npm run build` ✅
- validación manual del usuario: query semántica funcionando ✅

## Referencias

- Upstream: `https://github.com/flanker/chromadb-admin`
- Chroma docs: `https://docs.trychroma.com`
- Divergencia del fork: `CHANGELOG.md`
- Documento principal del submódulo: `README.md`
