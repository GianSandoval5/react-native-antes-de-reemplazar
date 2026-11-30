<!-- mobile-factory:hero -->
<div align="center">

# ↻ Antes de Reemplazar

### Observa, intenta y decide con evidencia.

[![CI](https://github.com/GianSandoval5/react-native-antes-de-reemplazar/actions/workflows/ci.yml/badge.svg)](https://github.com/GianSandoval5/react-native-antes-de-reemplazar/actions/workflows/ci.yml)
[![Expo](https://img.shields.io/badge/Expo-57-000020?logo=expo)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.86-61DAFB?logo=react)](https://reactnative.dev)
[![MIT](https://img.shields.io/badge/licencia-MIT-255B4D.svg)](LICENSE)

[Problema](#qué-resuelve) · [Funciones](#funciones) · [Instalación](#instalación) · [MobileLab](#mobilelab-y-sqlite) · [Calidad](#calidad-y-pruebas) · [Arquitectura](#arquitectura)

</div>

**Antes de Reemplazar** es un diario local de decisiones sobre objetos averiados. Registra el problema observado, los intentos realizados, sus costos declarados y el resultado final. No diagnostica equipos, no indica reparaciones y no inventa ahorro ni impacto ambiental.

> Las semillas son sintéticas. Si existe riesgo eléctrico, térmico, químico o mecánico, no manipules el objeto y busca ayuda profesional.

## Qué resuelve

La reparación y la reutilización pueden extender la vida útil de productos. La app lleva esa idea a un flujo personal: **observar → registrar intento → documentar resultado → decidir → aprender**. No es un marketplace, una agenda de técnicos ni un asistente de reparación.

## Funciones

| Pantalla | Flujo completo                                                        |
| -------- | --------------------------------------------------------------------- |
| Inicio   | Carga, error recuperable, vacío y lista de casos.                     |
| Editor   | Nombre, categoría, problema y fecha con validación.                   |
| Detalle  | Advertencia, conteos, historial, edición y eliminación confirmada.    |
| Intento  | Acción, fecha, costo, nota y resultado observable.                    |
| Cierre   | Reparado, reutilizado, reemplazado o descartado con reglas.           |
| Balance  | Casos abiertos, recuperados e intentos, sin equivalencias inventadas. |

La interfaz usa contraste propio, roles accesibles, etiquetas de campos, desplazamiento y estados de carga/error/vacío.

## Stack verificado

| Componente   | Versión/contrato               |
| ------------ | ------------------------------ |
| Expo         | `~57.0.33`                     |
| React Native | `0.86.3`                       |
| React        | `19.2.3`                       |
| TypeScript   | `~6.0.3`, estricto             |
| MobileLab    | `1.1.0`, Data API SQLite local |

Las versiones exactas resueltas quedan fijadas en `package-lock.json` durante la publicación.

## Instalación

Requisitos: Node.js compatible con Expo 57, npm, Android Studio o Xcode, Python 3 y MobileLab 1.1.0.

```bash
git clone https://github.com/GianSandoval5/react-native-antes-de-reemplazar.git
cd react-native-antes-de-reemplazar
npm ci
```

Descarga MobileLab desde sus [releases oficiales](https://github.com/GianSandoval5/MobileLab/releases/tag/v1.1.0). El publicador verifica el binario Linux x64 con SHA-256 antes de ejecutar la integración.

```bash
mobilelab start
```

En otra terminal:

```bash
npm start
```

## MobileLab y SQLite

[`mobilelab.yaml`](mobilelab.yaml) configura el proceso local y [`mobilelab/data.yaml`](mobilelab/data.yaml) declara únicamente `/api/repair-cases`. La semilla es demostrativa.

| Operación        | Endpoint                        |
| ---------------- | ------------------------------- |
| Listar           | `GET /api/repair-cases`         |
| Crear/reemplazar | `PUT /api/repair-cases/{id}`    |
| Eliminar         | `DELETE /api/repair-cases/{id}` |

MobileLab es un **sandbox de desarrollo y CI**, no un backend alojado. No requiere cuentas ni SDK para CRUD, pero su proceso debe permanecer en ejecución. React Native usa HTTP normal; los SDK de eventos de MobileLab no son clientes de base de datos. SQLite conserva casos, intentos y cierres tras reiniciar.

### URL por plataforma

| Entorno             | URL                                                         |
| ------------------- | ----------------------------------------------------------- |
| Android Emulator    | `http://10.0.2.2:4566`                                      |
| iOS Simulator       | `http://127.0.0.1:4566`                                     |
| Android físico USB  | `adb reverse tcp:4566 tcp:4566` y loopback                  |
| Dispositivo por LAN | `http://IP_DEL_EQUIPO:4566`, con host/firewall restringidos |

```bash
EXPO_PUBLIC_MOBILELAB_URL=http://127.0.0.1:4566 npm start
```

Nunca confirmes `*.db`, `*.db-*`, `.state.json`, claves, números de serie ni información personal real.

## Calidad y pruebas

```bash
npx prettier --check .
npm run typecheck
npm test -- --runInBand --coverage
npx expo export --platform android --output-dir dist
python3 scripts/verify_mobilelab.py
```

Las pruebas cubren reglas de cierre, costos, fechas, DTO, HTTP simulado, rutas, timeout, errores, estado observable y flujos de componentes. `auth.enabled: false`, por lo que no se inventaron contratos ni pruebas de autenticación.

`verify_mobilelab.py` crea un directorio y puerto temporales, ejecuta el adaptador TypeScript real, reinicia MobileLab, comprueba persistencia SQLite y elimina solo el caso sintético. GitHub Actions repite formato, tipos, Jest con cobertura, compatibilidad Expo, auditoría/licencias, MobileLab y exportación Metro para Android.

> La exportación de Expo es un **bundle JavaScript Android**, no un APK nativo.

## Arquitectura

```text
src/features/repairs/
├── domain/        # entidades, reglas y RepairRepository
├── data/          # DTO y adaptador HTTP inyectable
└── presentation/  # RepairStore y seis pantallas
```

`App.tsx` resuelve la URL e inyecta `MobileLabRepairRepository`. La presentación no conoce `fetch`; las pruebas usan memoria o transporte HTTP simulado. Consulta la [guía remota](docs/integracion-remota.md).

## Límites y hoja de ruta

- No diagnostica fallas, evalúa seguridad ni reemplaza a un técnico.
- No calcula huella, ahorro, durabilidad ni éxito probable.
- No incluye cámara, IA, marketplace, mapas, nube ni notificaciones.
- MobileLab necesita proceso local y no debe exponerse como backend productivo.
- Próximos pasos: adjuntos seguros, exportación accesible y adaptador remoto multiusuario.

El [registro de ideas](docs/registro.md) documenta fuentes y deduplicación.

## Autor, comunidad y licencia

**Gian Sandoval — Arquitecto Mobile.** Si el proyecto te resulta útil, déjale una ⭐.

[GitHub](https://github.com/GianSandoval5) · [LinkedIn](https://www.linkedin.com/in/giansandoval/) · [Web](https://giansandoval.com)

Código original bajo [MIT](LICENSE). Avisos en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Consulta [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) y [SECURITY.md](SECURITY.md).


## Conecta con Gian Sandoval

Si este proyecto te sirve, deja una ⭐ en el repositorio para apoyar la serie de proyectos abiertos.

- GitHub: https://github.com/GianSandoval5
- LinkedIn: https://www.linkedin.com/in/giansandoval/
- Web: https://giansandoval.com

**Gian Sandoval — Arquitecto Mobile**
