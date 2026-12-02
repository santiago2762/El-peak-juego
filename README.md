<div align="center">

# 🚀 VANGUARDIA CYBER: PROTOCOLO APEX

![Estado](https://img.shields.io/badge/ESTADO-3D%20CYBER%20EDITION-00f0ff?style=for-the-badge&logo=three.js&logoColor=white)
![Sectores](https://img.shields.io/badge/SECTORES-40%20HOSTILES-f43f5e?style=for-the-badge)
![Jefes](https://img.shields.io/badge/JEFES-8%20TIT%C3%81NICOS-f59e0b?style=for-the-badge)
![Modo Historia](https://img.shields.io/badge/HISTORIA-6%20CAP%C3%8DTULOS-10b981?style=for-the-badge)

<br>

<img src="public/assets/aistudio/IMG_0554_5a2f0dfb.png" alt="Captura del juego Vanguardia Cyber: Protocolo Apex" width="850" />

</div>

> **Simulación APEX-40:** Acción táctica 3D cyberpunk desarrollada con **React 19**, **Three.js**, **TypeScript**, **Tailwind CSS** y **Express**. Recorre la Plaza Orbital, mejora tus atributos en la Bio-Forja, compite en mini-juegos y vence a **Cronos Titan PM - Forma Absoluta** en el Sector 40 para despertar de la simulación[cite: 1].

---

## 🎨 Paleta de Colores por Sistema (Insignias y Resaltado)

* ![Combate](https://img.shields.io/badge/SECTOR%2040-CRONOS%20TITAN%20PM-ff0055?style=flat-square) — Enfrentamiento final y 8 jefes/mini-jefes de sector[cite: 1].
* ![Arsenal](https://img.shields.io/badge/ARSENAL-11%20ARMAS%20%7C%2023%20TRAJES-00f0ff?style=flat-square) — Pistola, Fusil Plasma, Subfusil, Escopeta, Railgun, Lanzacohetes, Arco Tesla, Cañón Dual de Plasma, Antimateria, drones y calzado táctico[cite: 1].
* ![Plaza](https://img.shields.io/badge/HUB%203D-PLAZA%20ORBITAL-a855f7?style=flat-square) — Bio-Forja, Casino Cyber-Royale, Pista RC, Hoverbike, Fútbol, Básquetbol, Contratos y Monumentos de Logros[cite: 1].
* ![Audio](https://img.shields.io/badge/VOZ%20IA-GEMINI%20TTS%20%26%20SFX-fbbf24?style=flat-square) — Actuación de voz en español vía `@google/genai` y audio procedural[cite: 1].

---

## ✨ Novedades y Estado del Proyecto

```diff
+ 40 sectores progresivos con mutadores de arena, portales y barriles reactivos
+ Modo Historia de 6 capítulos con Elena (enlace exterior) y El Arquitecto
+ Soporte multitáctil para iPad / móvil (Joystick o D-Pad) y perfiles con PIN local
! Requiere GEMINI_API_KEY en .env para activar las voces dinámicas del servidor (/api/tts)
```

---

## 🗂️ Arquitectura del Repositorio

* **Núcleo 3D y Juego (`src/game/`):** `GameEngine.ts`, `meshFactory.ts`, `constants.ts`, `story.ts`, `achievements.ts`, `controls.ts`, `profiles.ts` y `types.ts`[cite: 1].
* **Interfaz y Modales (`src/components/`):** 20 vistas y modales incluyendo `HUD.tsx`, `TouchPad.tsx`, `HubOverlay.tsx`, `ShopModal.tsx`, `UpgradesModal.tsx`, `CasinoModal.tsx`, `RcGarageModal.tsx`, `ContractsModal.tsx`, `AchievementsModal.tsx`, `StoryModeOverlay.tsx` y `IntroCinematicModal.tsx`[cite: 1].
* **Audio y Servidor (`src/audio/`, `server.ts`):** `soundManager.ts` y servidor Express + Vite con integración de Gemini TTS[cite: 1].
* **Recursos Visuales (`public/assets/aistudio/`):** `IMG_0554_5a2f0dfb.png`[cite: 1].

---

## ⚙️ Instalación y Ejecución

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env

# 3. Iniciar en modo desarrollo
npm run dev
```

---

## 🎮 Controles Rápidos

| Acción | Teclado (WASD) | iPad / Táctil |
| :--- | :--- | :--- |
| **Moverse** | `W` `A` `S` `D` | Joystick / D-Pad izquierdo[cite: 1] |
| **Saltar** | `Espacio` | Botón de Salto[cite: 1] |
| **Agacharse** | `C` | Botón Agacharse[cite: 1] |
| **Disparar** | `X` | Botón Disparo[cite: 1] |
| **Bomba** | `G` | Botón Bomba[cite: 1] |
| **Recargar** | `F` | Botón Recargar[cite: 1] |
| **Cambiar Arma** | `Q` | Botón Arma[cite: 1] |
| **Interactuar** | `E` | Botón Acción en Plaza[cite: 1] |


link del juego final: https://heroic-donut-64f6d7.netlify.app/
