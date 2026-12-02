🏗️ El Camino del Ingeniero — 3D Cyber Edition

Videojuego de acción, aventura y progresión narrativa desarrollado en TypeScript, React y arquitectura de renderizado 3D (meshFactory.ts / GameEngine.ts). Esta edición evoluciona el concepto original de superación personal y formación profesional de Santiago hacia un entorno tridimensional cibernético con mundo central (Hub), modos de historia, minijuegos, radar táctico y soporte multitáctil completo para iPad y escritorio.

📋 Tabla de Contenidos

Visión General del Proyecto

Arquitectura y Estructura del Repositorio

Sistemas y Mecánicas Principales

Interfaz y Modales de Usuario

Controles y Soporte Táctil (iPad / Escritorio)

Instalación y Ejecución Local

🎯 Visión General del Proyecto

Nombre del paquete: el-camino-del-ingeniero---3d-cyber-edition

Stack Tecnológico: React (TSX), TypeScript, Vite, Bun (bun.lock), CSS moderno y un servidor backend ligero (server.ts).

Motor Gráfico y de Juego: Motor 3D personalizado (src/game/GameEngine.ts) con fábrica procedural de mallas 3D (src/game/meshFactory.ts) y gestor de audio dedicado (src/audio/soundManager.ts).

📂 Arquitectura y Estructura del Repositorio

El proyecto está organizado en módulos desacoplados que separan la lógica del motor 3D, la gestión de estado/guardado, el sintetizador de audio y la capa de interfaz en React:

el-camino-del-ingeniero---3d-cyber-edition/
├── public/
│   └── assets/aistudio/          # Recursos gráficos e imágenes de referencia
├── src/
│   ├── audio/
│   │   └── soundManager.ts       # Motor de audio, efectos dinámicos y ambientación (71 KB)
│   ├── components/               # Componentes React de HUD, menús y modales interactivos
│   │   ├── AchievementsModal.tsx # Panel de logros desbloqueables
│   │   ├── CasinoModal.tsx       # Minijuego de casino / gestión de riesgo
│   │   ├── ContractsModal.tsx    # Sistema de contratos y misiones profesionales
│   │   ├── ControlsModal.tsx     # Guía interactiva de controles y mapeo
│   │   ├── GameOverModal.tsx     # Pantalla de derrota con retroalimentación
│   │   ├── HUD.tsx               # Interfaz en tiempo real (salud, recursos, estado)
│   │   ├── HubOverlay.tsx        # Interfaz del centro de operaciones (Hub)
│   │   ├── IntroCinematicModal.tsx # Cinemática de introducción narrativa
│   │   ├── NpcDialogModal.tsx    # Sistema de diálogos con personajes (NPCs)
│   │   ├── PauseModal.tsx        # Menú de pausa y configuración
│   │   ├── PortalModeModal.tsx   # Selector de portales y modos de juego
│   │   ├── RcGarageModal.tsx     # Garaje de vehículos RC / drones de ingeniería
│   │   ├── ShopModal.tsx         # Tienda de equipamiento, armas y trajes
│   │   ├── StoryArchiveModal.tsx # Archivo de historia, registros y lore
│   │   ├── StoryModeOverlay.tsx  # Superposición narrativa durante el modo historia
│   │   ├── TacticalRadar.tsx     # Minimapa y radar táctico en tiempo real
│   │   ├── TitleScreen.tsx       # Pantalla principal de inicio
│   │   ├── TouchPad.tsx          # Controles virtuales multitáctiles para iPad
│   │   ├── UpgradesModal.tsx     # Árbol y panel de mejoras de habilidades/equipo
│   │   └── VictoryModal.tsx      # Pantalla de victoria y cierre de etapa
│   ├── game/                     # Núcleo lógico, 3D y persistencia del juego
│   │   ├── GameEngine.ts         # Bucle principal, físicas 3D, IA y colisiones (461 KB)
│   │   ├── meshFactory.ts        # Generación de modelos 3D, escenarios y entidades (303 KB)
│   │   ├── constants.ts          # Balanceo, parámetros de armas, enemigos y niveles (66 KB)
│   │   ├── story.ts              # Guion, capítulos y progresión narrativa (20 KB)
│   │   ├── types.ts              # Definiciones de tipos e interfaces TypeScript (19 KB)
│   │   ├── achievements.ts       # Lógica y condiciones de logros (11 KB)
│   │   ├── profiles.ts           # Gestión de perfiles de jugador (7 KB)
│   │   ├── controls.ts           # Mapeo unificado de teclado, ratón y táctil (6.5 KB)
│   │   └── saves.ts              # Sistema de guardado y carga de partidas (5.8 KB)
│   ├── App.tsx                   # Orquestador principal de vistas y estado de la aplicación
│   ├── index.css                 # Estilos globales y utilidades visuales
│   └── main.tsx                  # Punto de entrada de React
├── server.ts                     # Servidor local / backend auxiliar
├── index.html                    # Documento HTML base
├── package.json                  # Dependencias y scripts del proyecto
├── tsconfig.json                 # Configuración del compilador TypeScript
├── vite.config.ts                # Configuración del empaquetador Vite
└── bun.lock                      # Archivo de bloqueo de dependencias (Bun)


⚙️ Sistemas y Mecánicas Principales

Motor 3D y Construcción Procedural (GameEngine.ts & meshFactory.ts):

Renderizado tridimensional de escenarios, personajes, enemigos, proyectiles y efectos visuales.

Gestión de cámaras, colisiones 3D, físicas de movimiento y combates contra enemigos y jefes finales.

Modo Historia y Exploración en Hub (story.ts, HubOverlay.tsx, PortalModeModal.tsx):

Navegación desde un centro de mando (Hub) con acceso a portales de misión, diálogos con NPCs (NpcDialogModal.tsx), cinemáticas (IntroCinematicModal.tsx) y un archivo de historia (StoryArchiveModal.tsx).

Economía, Contratos y Equipamiento (ShopModal.tsx, UpgradesModal.tsx, ContractsModal.tsx):

Sistema de contratos profesionales para obtener recursos, tienda de trajes/armas, mejoras permanentes y un garaje especializado (RcGarageModal.tsx).

Minijuego de Riesgo (CasinoModal.tsx):

Mecánica secundaria temática que contrasta la gestión responsable con los riesgos de la distracción y el azar.

Persistencia y Perfiles (saves.ts, profiles.ts, achievements.ts):

Guardado local de progreso, múltiples perfiles y seguimiento de logros desbloqueados.

Motor de Audio (soundManager.ts):

Sistema dedicado de efectos de sonido, retroalimentación de combate, interfaz y ambientación sonora.

🎮 Controles y Soporte Táctil (iPad / Escritorio)

El sistema (src/game/controls.ts y src/components/TouchPad.tsx) unifica las entradas para garantizar una experiencia fluida tanto en iPad como en PC:

iPad / Pantallas Táctiles: Interfaz TouchPad ergonómica con joysticks/crucetas virtuales y botones de acción rápida optimizados para multitáctil.

Teclado y Ratón: Soporte completo configurable y consultable desde ControlsModal.tsx.
