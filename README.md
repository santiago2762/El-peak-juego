# El Camino del Ingeniero

Videojuego retro de plataformas en 2D desarrollado como un archivo HTML autocontenido (`HTML5 Canvas`, `CSS3`, `JavaScript` y `Web Audio API`), diseñado con soporte multitáctil para iPad y controles de teclado.

## Características principales

* **5 niveles de progresión:** Atraviesa etapas inspiradas en formación académica, estabilidad personal y metas profesionales hasta llegar al jefe final **Solicitud de Empleo** en el nivel 5.
* **Arsenal y habilidades:** Cambia entre distintas armas (*Nivelador Láser*, *Cañón de Concreto* y *Plasma de Planos*), activa el escudo *Apoyo Emocional*, usa el impulso (*Dash*), lanza bombas y abre la tienda para revisar el equipamiento.
* **Controles para iPad y teclado:** Botones táctiles en pantalla con bloqueo de gestos accidentales (`touch-action: none`) junto con atajos de teclado.
* **Audio sintético integrado:** Efectos de sonido generados en tiempo real mediante `Web Audio API` sin depender de archivos externos.

## Controles

| Acción | Teclado | iPad / Táctil |
| :--- | :--- | :--- |
| Mover izquierda / derecha | `A` / `D` o `Flechas` | `◀` / `▶` |
| Saltar | `Espacio`, `W` o `Flecha arriba` | `▲` |
| Disparar | `X` o `L` | `🔫` |
| Escudo | `Z` o `J` | `🛡️` |
| Bomba | `G` | `💣` |
| Impulso (Dash) | `Shift` | `⚡` |
| Cambiar arma | `Q` o `E` | `🔄` |
| Tienda | `S` | Botón TIENDA (S) |

## Cómo ejecutarlo en iPad

1. Copia el código HTML completo del juego.
2. Pégalo en un archivo `juego.html` dentro de una app editora HTML/JS en el iPad o sepáralo en las pestañas **HTML**, **CSS** y **JS** de [CodePen](https://codepen.io/).
3. Abre la vista previa en horizontal para jugar con los controles táctiles.
