# SVGizer

Imagen → SVG limpio, pensado para modelar e imprimir en 3D (Fusion 360 / CAD).
Corre 100% en el navegador, sin instalar nada.

## Uso

Abrí `index.html` con doble clic (Chrome/Edge/Firefox). Cargá una imagen arrastrándola, con clic o pegándola con Ctrl+V.

Si preferís servirla localmente:

```
python -m http.server 8765
```

y abrí http://localhost:8765

## Modos

- **Negro**: silueta en un solo color con umbral (e *Invertir* para logos claros sobre fondo oscuro).
- **2 colores**: reduce a 2 tintas.
- **Auto**: detecta los colores reales de la imagen; el slider *Cantidad de colores* permite reducirlos.

El fondo se detecta solo (color dominante en los bordes, o transparencia) y se excluye; *Quitar fondo* lo vuelve a incluir.
Si la detección se equivoca, **hacé clic sobre el color de fondo en la imagen original** para elegirlo a mano.

Las muestras de color muestran % de área y nodos; **clic en una muestra la oculta del SVG** (sin recalcular).

## Presets

| Preset | Para qué |
| --- | --- |
| Logo nítido | Logos e íconos planos (valores por defecto) |
| Line art | Dibujos/escaneos: modo Negro, algo de limpieza |
| JPG ruidoso | Imágenes comprimidas: más limpieza y tolerancias más altas |

Los ajustes se recuerdan entre sesiones; *Restablecer ajustes* vuelve a los valores por defecto.

## Salida

- Un único SVG en píxeles (u opcionalmente en **mm**, indicando el ancho), con un `<g id="color-N-rrggbb">` por color.
- Solo rellenos (sin strokes), paths cerrados, `fill-rule="evenodd"`.
- Las formas de distintos colores **no se solapan**: cada color ocupa exactamente su zona, así en Fusion cada uno es un perfil independiente para extruir como cuerpo separado.

## Sliders

| Slider | Qué hace |
| --- | --- |
| Suavizado | Bajo = más esquinas vivas, alto = más curvas (alphamax de Potrace) |
| Tolerancia de curva | Más alto = menos nodos, curvas más simplificadas |
| Eliminar manchas | Descarta islas menores a N px² (en píxeles de la imagen original) |
| Limpieza previa | Desenfoque leve antes de trazar, útil para JPG comprimidos |
| Tolerancia de color | Qué tan parecidos deben ser dos colores para tratarse como uno |
| Umbral | (modo Negro) nivel de gris que separa tinta de fondo |

## Cómo funciona

1. La imagen se reescala internamente (~1400 px) para obtener bordes más suaves.
2. Los colores se detectan como picos del histograma en espacio Lab; se descartan los degradados de antialiasing.
3. Cada píxel se asigna a su color, con un filtro de mayoría que limpia bordes.
4. Cada color se vectoriza con Potrace (port JS incluido en `js/potrace.js`) y las coordenadas se devuelven a la escala original.

Todo el cálculo corre en un Web Worker (armado desde un Blob para que funcione también con `file://`),
así la interfaz no se congela; si el navegador no permite el worker, se usa el hilo principal.

Avisos: imágenes con demasiados colores (fotos), exceso de nodos para Fusion, resultado vacío,
e imágenes de entrada mayores a 12000 px por lado.

## Archivos

- `js/potrace.js`: motor de trazado
- `js/imaging.js`: limpieza, detección de colores/fondo, máscaras
- `js/engine.js`: pipeline completo + Web Worker con respaldo
- `js/app.js`: interfaz, ajustes, visor, exportación

## Licencia

SVGizer — Copyright (C) 2026 nikairo

Este programa es software libre: puede redistribuirlo y/o modificarlo bajo los términos de la
**Licencia Pública General GNU, versión 2** (GPL-2.0-only), publicada por la Free Software Foundation.
El texto completo está en [LICENSE](LICENSE).

Se distribuye con la esperanza de que sea útil, pero **SIN NINGUNA GARANTÍA**; ni siquiera la garantía
implícita de COMERCIABILIDAD o IDONEIDAD PARA UN PROPÓSITO PARTICULAR.

### Componentes de terceros

| Componente | Autor | Licencia | Uso |
| --- | --- | --- | --- |
| [Potrace](https://potrace.sourceforge.net) | Copyright (C) 2001-2019 Peter Selinger | GPL v2 o posterior | Algoritmo de trazado; `js/potrace.js` es un trabajo derivado |
| [potrace (port JS)](https://github.com/kilobtye/potrace) | kilobtye | GPL-2.0 | Referencia para la estructura del port en JavaScript |

`js/potrace.js` fue modificado respecto de esas fuentes (ver el encabezado del archivo, con fecha y
descripción de los cambios). El proyecto se publica como GPL-2.0-only para ser compatible con ambas.

No se usan otras librerías, fuentes ni recursos externos.

### Archivos SVG generados

Los SVG que produce la herramienta son el resultado de procesar **tus** imágenes y no contienen código
de este programa, por lo que la GPL no se aplica a ellos: son tuyos y podés usarlos libremente
(incluso con fines comerciales). Tené en cuenta que los derechos sobre la imagen original
(por ejemplo, un logo de terceros) siguen siendo de su titular.
