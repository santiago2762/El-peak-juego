# 🚀 Vanguardia Cyber: Protocolo Apex (El Camino del Ingeniero — 3D Cyber Edition)

Acción táctica 3D cyberpunk desarrollada con **React 19**, **Three.js**, **TypeScript**, **Tailwind CSS** y **Express**. Explora la Plaza Orbital, mejora tus atributos en la Bio-Forja, desafía mini-juegos deportivos y de carreras RC, y sobrevive a 40 sectores hostiles con 8 jefes titánicos para escapar de la simulación APEX-40.

---

## ✨ Características Principales

* **40 Sectores Progresivos + 8 Jefes y Mini-Jefes:** Combate táctico 3D con mutadores de arena (Gravedad Lunar, entre otros), plataformas elevadas, portales de teletransporte, barriles explosivos/criogénicos y enfrentamientos finales contra *Cronos Titan PM - Forma Absoluta* en el Sector 40.
* **Modo Historia (6 Capítulos):** Desbloquea la narrativa detrás de la prisión digital APEX-40 junto a Elena y enfréntate al Arquitecto del Sistema.
* **Modos Extra de Combate:** *Sector Campaign*, *Boss Rush* y *Survival* (oleadas infinitas).
* **Plaza Orbital Interactiva (Hub 3D):**
  * **Arsenal y Equipamiento:** 11 armas (Pistola Táctica, Fusil Plasma, Subfusil Pulso, Escopeta Wolframio, Railgun Gauss, Lanzacohetes, Arco Tesla, Cañón Dual de Plasma, Cañón Antimateria, entre otras), 23 trajes de ingeniería, calzado táctico y 6 drones compañeros mejorables.
  * **Bio-Forja (Upgrades):** Mejora Vitalidad, Escudo, Potencia de Fuego, Cadencia, Agilidad y Magnetismo.
  * **Estadio Deportivo 3D:** Mini-juegos de Penales de Fútbol y Tiros de Básquetbol.
  * **Pista RC & Hoverbike:** Carreras contra bots con mejoras de motor, nitro, manejo y chasis, además de circuito de aros aéreos y galería de tiro.
  * **Casino Cyber-Royale, Contratos y Salón de Logros:** Monumentos holográficos 3D desbloqueables en la plaza y misiones diarias.
* **Voces IA con Gemini TTS & Audio Procedural:** Sistema de actuación de voz en español mediante `@google/genai` (con perfiles para Comandante, Médica, Coach, DJ, Mecánico, Elena y El Arquitecto) y sintetizador de efectos sonoros integrado.
* **Soporte Multiplataforma y Táctil (iPad / Móvil / PC):** Controles táctiles personalizables (Joystick virtual o D-Pad, escalado especial para iPad y opacidad ajustable) además de perfiles de teclado configurables.

---

## 🛠️ Stack Tecnológico

* **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion.
* **Motor 3D:** Three.js (`three` + `@types/three`).
* **Backend & IA:** Node.js, Express, `@google/genai` (endpoint `/api/tts` para síntesis de voz).
* **Persistencia:** Sistema de perfiles de operador locales con PIN opcional de 4 dígitos (`localStorage`).

---

## 📂 Estructura del Proyecto

```text
├── public/assets/           # Recursos gráficos estáticos
├── src/
│   ├── audio/
│   │   └── soundManager.ts  # Sintetizador de audio y reproducción de voces
│   ├── components/          # 20 modales y pantallas (HUD, TouchPad, ShopModal, CasinoModal, HubOverlay, etc.)
│   ├── game/
│   │   ├── GameEngine.ts    # Motor principal 3D, físicas, IA de enemigos y colisiones
│   │   ├── meshFactory.ts   # Generación procedural de modelos 3D, armas, jefes y escenarios
│   │   ├── constants.ts     # Configuración de los 40 sectores, armas, trajes, drones y contratos
│   │   ├── story.ts         # Cinemática inicial y capítulos del Modo Historia
│   │   ├── achievements.ts  # Catálogo de logros y monumentos holográficos
│   │   ├── controls.ts      # Mapeo de teclado y configuración táctil para iPad/Móvil
│   │   ├── profiles.ts      # Gestión de cuentas de operador y guardado local
│   │   └── types.ts         # Definiciones de tipos TypeScript
│   ├── App.tsx              # Controlador principal de estados y vistas
│   └── main.tsx             # Punto de entrada de React
├── server.ts                # Servidor Express + integración con Gemini API TTS + Vite
├── package.json
└── .env.example
```

---

## 🚀 Instalación y Ejecución Local

### Requisitos previos
* **Node.js** (v18 o superior) o **Bun**.
* Una clave de API de Google Gemini (opcional, necesaria para habilitar las voces dinámicas de los personajes).

### Pasos
1. **Clona el repositorio:**
   ```bash
   git clone [https://github.com/TU_USUARIO/TU_REPOSITORIO.git](https://github.com/TU_USUARIO/TU_REPOSITORIO.git)
   cd TU_REPOSITORIO
   ```

2. **Instala las dependencias:**
   ```bash
   npm install
   # o si usas Bun:
   bun install
   ```

3. **Configura las variables de entorno:**
   Crea un archivo `.env` en la raíz del proyecto basado en `.env.example`:
   ```env
   GEMINI_API_KEY="TU_CLAVE_DE_GEMINI_AQUI"
   APP_URL="http://localhost:3000"
   ```

4. **Inicia el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abre `http://localhost:3000` en tu navegador.

---

## 🎮 Controles Rápidos

| Acción | Teclado (Estándar WASD) | iPad / Pantalla Táctil |
| :--- | :--- | :--- |
| **Moverse** | `W` `A` `S` `D` | Joystick Virtual / D-Pad izquierdo |
| **Saltar** | `Espacio` | Botón de Salto |
| **Agacharse / Esquivar** | `C` | Botón Agacharse |
| **Disparar** | `X` | Botón de Disparo |
| **Lanzar Bomba** | `G` | Botón de Bomba |
| **Recargar** | `F` | Botón de Recarga |
| **Cambiar Arma** | `Q` | Botón de Cambio de Arma |
| **Interactuar (Plaza)** | `E` | Botón Contextual de Acción |


link del juego final: https://heroic-donut-64f6d7.netlify.app/
