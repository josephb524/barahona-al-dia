# Barahona al Día · Ronda 3

La ronda 3 conserva los diseños aprobados y les da una identidad cromática visible. A se reconoce por el azul del mar y el larimar; B por el verde de montaña con coral. El color ocupa la cabecera, las pequeñas etiquetas y las superficies de orientación. El área donde se leen las noticias sigue siendo blanca.

## Archivos

| Dirección | Portada | Noticia de seis fuentes | Páginas auxiliares |
| --- | --- | --- | --- |
| A · En claro | [A-home.html](A-home.html) | [A-story.html](A-story.html) | [A-states.html](A-states.html) |
| B · Pulso local | [B-home.html](B-home.html) | [B-story.html](B-story.html) | [B-states.html](B-states.html) |

Cada HTML contiene sus estilos y su script cuando corresponde. Se puede abrir directamente desde disco. Los dos archivos auxiliares conservan Acerca, retirada y 404 de la ronda 2 para mantener los destinos de navegación. No representan una retirada real.

## Qué se conserva

El texto visible y el CSS de estructura de los originales se conservan íntegros. Se mantienen tipografía, pesos, interlineados, anchos, márgenes, alturas, puntos de cambio, columnas, orden y componentes. La cabecera recibe un envoltorio de color sin alterar su tamaño. Las superficies añadidas mediante pseudoelementos ocupan espacio visual, sin desplazar el contenido.

A conserva su lista con columnas separadas de categoría/hora, noticia y fuentes, y su panel lateral de fuentes en el detalle. B conserva su cuadrícula de dos columnas, sus fuentes al pie de cada bloque y la noticia centrada. En teléfono ambas conservan la columna única y la navegación horizontal. No se añaden fotografías, ilustraciones ni adornos geográficos.

## A · En claro

Un azul mar medio, `#08758A`, identifica la marca desde la cabecera. Tiene suficiente presencia para que la portada deje de parecer monocroma, sin extender el azul oscuro al área de lectura. El símbolo geométrico se vuelve larimar claro; las bandas de día y las fuentes reciben azules muy pálidos. El verde se reserva para compartir y el coral para la explicación sobre IA.

### Sistema completo de color

Los tokens `--cat-*` sirven tanto para el texto de la categoría como para su barra y su selección. `--cat-*-bg` es su fondo claro. Los alias `--accent` y `--accent-soft` permiten conservar las reglas originales de la ronda 2.

```css
:root {
  color-scheme: only light;
  --canvas: #FFFFFF;
  --ink: #20323A;
  --muted: #53666E;
  --line: #CCDDE1;
  --surface: #F0F7F8;
  --brand: #08758A;
  --brand-hover: #075B6C;
  --brand-soft: #DDF1F4;
  --on-brand: #FFFFFF;
  --on-brand-muted: #E7F5F7;
  --masthead-line: #78BAC5;
  --larimar: #B8EBF1;
  --mountain: #356C54;
  --mountain-soft: #EBF3EC;
  --coral: #A4543D;
  --coral-soft: #FBEEE7;
  --nav-surface: #F0F8FA;
  --day-surface: #E3F3F6;
  --source-surface: #EDF7F8;
  --source-line: #B7D9DF;
  --disclosure-surface: #FBEEE7;
  --share-surface: #EBF3EC;
  --footer-surface: #DDF1F4;
  --focus: #075B6C;
  --accent: var(--brand);
  --accent-soft: var(--brand-soft);

  /* Sucesos: texto / fondo = 5.37:1 */
  --cat-sucesos: #4D6477;
  --cat-sucesos-bg: #EAF0F5;
  /* Política: texto / fondo = 5.32:1 */
  --cat-politica: #6E5591;
  --cat-politica-bg: #F0EBF6;
  /* Gobierno y obras: texto / fondo = 5.38:1 */
  --cat-gobierno: #246977;
  --cat-gobierno-bg: #E2F1F2;
  /* Economía: texto / fondo = 5.22:1 */
  --cat-economia: #805D22;
  --cat-economia-bg: #F6EFDC;
  /* Deportes: texto / fondo = 5.07:1 */
  --cat-deportes: #566D2F;
  --cat-deportes-bg: #EDF2DF;
  /* Educación: texto / fondo = 5.30:1 */
  --cat-educacion: #4B609A;
  --cat-educacion-bg: #EAEFFA;
  /* Salud: texto / fondo = 5.26:1 */
  --cat-salud: #256E59;
  --cat-salud-bg: #E3F2EB;
  /* Cultura: texto / fondo = 4.96:1 */
  --cat-cultura: #98533C;
  --cat-cultura-bg: #F9EBE4;
  /* Comunidad: texto / fondo = 5.19:1 */
  --cat-comunidad: #8B506B;
  --cat-comunidad-bg: #F6EAF0;
}
```

### Aplicación

| Tokens | Dónde se usan |
| --- | --- |
| `--brand`, `--on-brand`, `--on-brand-muted` | Cabecera azul completa; marca y navegación en blanco; lema, fecha y actualización en blanco azulado. Botón principal azul con texto blanco. Enlaces de resumen, volver y corrección. |
| `--brand-hover`, `--focus` | Botón al pasar el cursor; enlaces de fuentes; títulos de secciones; foco de teclado sobre superficies claras. Sobre la cabecera el foco es blanco. |
| `--brand-soft` | Fondo de interacción de fuentes, selección de Todas y pie mediante sus tokens semánticos. |
| `--larimar` | Símbolo geométrico sobre la cabecera. Color de apoyo gráfico, no texto pequeño. |
| `--mountain`, `--mountain-soft` | Enlaces de compartir y su fondo verde muy claro, asignado a `--share-surface`. |
| `--coral`, `--coral-soft` | Texto y línea fina del aviso de IA; fondo cálido asignado a `--disclosure-surface`. |
| `--canvas`, `--ink`, `--muted` | Fondo blanco de lectura; titulares y cuerpo; entradillas y metadatos. El matiz de los neutrales acompaña el azul. |
| `--line`, `--surface` | Separadores azul grisáceo y superficie neutra de apoyo heredada de la ronda 2. |
| `--nav-surface` | Fondo muy claro de las categorías. La selección mantiene el subrayado de 3 px y añade un pequeño apoyo de color claro. |
| `--day-surface` | Hoy, Ayer y fechas anteriores, con línea inferior azul. La superficie se extiende 12 px por lado, dentro de los márgenes existentes. |
| `--source-surface`, `--source-line` | Columna de procedencia en escritorio, chips de fuente en móvil y panel de seis referencias. También botones del archivo. |
| `--disclosure-surface`, `--share-surface`, `--footer-surface` | Fondos del aviso de IA, compartir y pie, respectivamente. El aviso conserva su posición y tamaño de letra. |
| `--masthead-line` | Separador disponible para la línea de edición; A mantiene la cabecera sin el separador que sí tiene B. |

### Categorías y contraste

| Categoría | Texto, barra y selección | Fondo de etiqueta | Contraste |
| --- | --- | --- | --- |
| Sucesos | `#4D6477` | `#EAF0F5` | 5.37:1 |
| Política | `#6E5591` | `#F0EBF6` | 5.32:1 |
| Gobierno y obras | `#246977` | `#E2F1F2` | 5.38:1 |
| Economía | `#805D22` | `#F6EFDC` | 5.22:1 |
| Deportes | `#566D2F` | `#EDF2DF` | 5.07:1 |
| Educación | `#4B609A` | `#EAEFFA` | 5.30:1 |
| Salud | `#256E59` | `#E3F2EB` | 5.26:1 |
| Cultura | `#98533C` | `#F9EBE4` | 4.96:1 |
| Comunidad | `#8B506B` | `#F6EAF0` | 5.19:1 |

A conserva el tamaño y la posición de sus categorías. La tinta clara del fondo se dibuja detrás de la etiqueta; no se añade relleno que cambie su ancho o su salto de línea. Cada fila lleva una barra de 3 × 24 px en el margen. Su categoría activa usa ese mismo color en texto y subrayado. «Todas» usa el azul de marca.

| Uso | Contraste |
| --- | --- |
| Texto principal / blanco | 13.30:1 |
| Texto secundario / blanco | 6.01:1 |
| Enlace de marca / blanco | 5.35:1 |
| Blanco / cabecera y botón | 5.35:1 |
| Texto secundario / cabecera | 4.79:1 |
| Blanco / botón al pasar el cursor | 7.71:1 |
| Fecha / banda de día | 5.27:1 |
| Aviso de IA / superficie coral | 4.72:1 |
| Texto secundario / pie | 5.14:1 |

## B · Pulso local

La cabecera verde `#356C54` remite a las montañas y al café. El símbolo de boletín recibe coral claro, y las bandas de los días un verde suave. El coral reaparece en el signo de abrir resumen, en el aviso de IA y en un filete del pie. El resultado conserva el carácter de boletín local y su cuadrícula abierta.

### Sistema completo de color

```css
:root {
  color-scheme: only light;
  --canvas: #FFFFFF;
  --ink: #26372E;
  --muted: #58665E;
  --line: #D3DFD5;
  --surface: #F1F6EF;
  --brand: #356C54;
  --brand-hover: #28523F;
  --brand-soft: #E4F0E2;
  --on-brand: #FFFFFF;
  --on-brand-muted: #EDF5E9;
  --masthead-line: #8EB8A0;
  --larimar: #CEEAE9;
  --mountain: #356C54;
  --mountain-soft: #EBF3EC;
  --coral: #A4543D;
  --coral-soft: #FFD2BC;
  --nav-surface: #F1F6EF;
  --day-surface: #E4F0E2;
  --source-surface: #EFF6F0;
  --source-line: #BFD7C5;
  --disclosure-surface: #FBEFE8;
  --share-surface: #EDF7F7;
  --footer-surface: #E4F0E2;
  --focus: #28523F;
  --accent: var(--brand);
  --accent-soft: var(--brand-soft);

  /* Sucesos: texto / fondo = 5.37:1 */
  --cat-sucesos: #4D6477;
  --cat-sucesos-bg: #EAF0F5;
  /* Política: texto / fondo = 5.32:1 */
  --cat-politica: #6E5591;
  --cat-politica-bg: #F0EBF6;
  /* Gobierno y obras: texto / fondo = 5.38:1 */
  --cat-gobierno: #246977;
  --cat-gobierno-bg: #E2F1F2;
  /* Economía: texto / fondo = 5.22:1 */
  --cat-economia: #805D22;
  --cat-economia-bg: #F6EFDC;
  /* Deportes: texto / fondo = 5.07:1 */
  --cat-deportes: #566D2F;
  --cat-deportes-bg: #EDF2DF;
  /* Educación: texto / fondo = 5.30:1 */
  --cat-educacion: #4B609A;
  --cat-educacion-bg: #EAEFFA;
  /* Salud: texto / fondo = 5.26:1 */
  --cat-salud: #256E59;
  --cat-salud-bg: #E3F2EB;
  /* Cultura: texto / fondo = 4.96:1 */
  --cat-cultura: #98533C;
  --cat-cultura-bg: #F9EBE4;
  /* Comunidad: texto / fondo = 5.19:1 */
  --cat-comunidad: #8B506B;
  --cat-comunidad-bg: #F6EAF0;
}
```

### Aplicación

| Tokens | Dónde se usan |
| --- | --- |
| `--brand`, `--on-brand`, `--on-brand-muted` | Cabecera verde; marca y navegación blancas; lema, fecha y actualización en blanco verdoso. Botón y enlaces principales verdes. |
| `--brand-hover`, `--focus` | Botón al pasar el cursor, títulos de secciones, nombres de medios en el detalle y foco sobre fondos claros. Foco blanco en la cabecera. |
| `--brand-soft` | Selección de Todas, interacción del archivo y fondo verde del pie mediante sus tokens semánticos. |
| `--mountain`, `--mountain-soft` | Referencias de la familia verde; `--mountain` coincide con la marca y `--mountain-soft` conserva el tono de apoyo común con A. |
| `--coral`, `--coral-soft` | Signo de abrir resumen y texto del aviso de IA; símbolo de boletín y filete superior del pie en coral claro. El coral claro no lleva texto encima. |
| `--larimar` | Filete del área de compartir, sobre un fondo azul muy claro. |
| `--canvas`, `--ink`, `--muted` | Lectura en blanco; titulares y cuerpo con tinta de matiz verde; entradillas, títulos originales en el panel de fuentes y metadatos. |
| `--line`, `--surface` | Separadores suaves y superficie neutra verdosa de apoyo. |
| `--nav-surface` | Franja de categorías. La activa conserva su segmento y subrayado de 3 px, ahora con el par de color de su categoría. |
| `--day-surface` | Bandas de día verdes con filete lateral de marca. Conservan sus dimensiones y sus dos alineaciones. |
| `--source-surface`, `--source-line` | Panel de fuentes y enlaces del archivo. Los nombres de medios debajo de cada noticia conservan su formato tipográfico, ahora verdes y con subrayado verde claro. |
| `--disclosure-surface` | Fondo coral pálido del aviso de IA. |
| `--share-surface`, `--footer-surface` | Compartir en azul muy claro; pie en verde claro. |
| `--masthead-line` | Línea que separa la edición del bloque de marca. |

### Categorías y contraste

| Categoría | Texto, barra y selección | Fondo de etiqueta | Contraste |
| --- | --- | --- | --- |
| Sucesos | `#4D6477` | `#EAF0F5` | 5.37:1 |
| Política | `#6E5591` | `#F0EBF6` | 5.32:1 |
| Gobierno y obras | `#246977` | `#E2F1F2` | 5.38:1 |
| Economía | `#805D22` | `#F6EFDC` | 5.22:1 |
| Deportes | `#566D2F` | `#EDF2DF` | 5.07:1 |
| Educación | `#4B609A` | `#EAEFFA` | 5.30:1 |
| Salud | `#256E59` | `#E3F2EB` | 5.26:1 |
| Cultura | `#98533C` | `#F9EBE4` | 4.96:1 |
| Comunidad | `#8B506B` | `#F6EAF0` | 5.19:1 |

Las nueve categorías conservan el mismo significado cromático en A y B. En B se colorea la etiqueta existente, se añade una barra de 3 × 24 px en el margen y la pestaña activa recibe su fondo claro y su subrayado. «Todas» usa el verde de marca. Las categorías inactivas siguen en un color secundario uniforme: no hay una fila de nueve botones saturados.

| Uso | Contraste |
| --- | --- |
| Texto principal / blanco | 12.59:1 |
| Texto secundario / blanco | 6.04:1 |
| Enlace de marca / blanco | 6.13:1 |
| Blanco / cabecera y botón | 6.13:1 |
| Texto secundario / cabecera | 5.50:1 |
| Blanco / botón al pasar el cursor | 8.86:1 |
| Fecha / banda de día | 5.14:1 |
| Aviso de IA / superficie coral | 4.76:1 |
| Texto secundario / pie | 5.14:1 |

## Reglas del sistema

- **Sucesos es azul pizarra.** No se utilizan rojo de alarma, fondos de advertencia ni tratamiento de urgencia.
- La categoría se identifica siempre con texto. Su color es una ayuda; no sustituye el nombre. La selección también tiene subrayado y `aria-pressed`.
- El fondo de lectura es blanco en las dos direcciones. Se conserva `color-scheme: only light` y el metadato de tema claro. No hay reglas de modo oscuro.
- Las nueve parejas de etiquetas superan 4,5:1 con texto de tamaño normal. El mínimo entre ellas es Cultura, 4,96:1. Las cifras se calculan con luminancia relativa sRGB y se redondean a dos decimales; el verificador comprueba el valor sin redondear.
- Los colores claros de larimar y coral son apoyos gráficos. Para texto se usan las variantes oscuras indicadas, con su fondo comprobado.
- La categoría activa recibe sus variables mediante `.categories [data-category="…"]`; la fila y el detalle mediante `[data-topic="…"]`. Así el mismo color llega a etiqueta, barra y selección sin JavaScript adicional.

## Contenido y casos conservados

| Caso | Resultado |
| --- | --- |
| Datos | Las 17 noticias del JSON, ordenadas por fecha y hora descendentes; ninguna noticia inventada. |
| Reloj | 4 de diciembre de 2026, 17:30, Santo Domingo; no se utiliza la zona del dispositivo. |
| Solo titular | Titular original completo y enlace directo al medio; sin resumen ni página ficticia. |
| Titular largo | La cadena original permanece intacta. `text-transform: uppercase` conserva el caso de prueba en mayúsculas, sin truncarlo. |
| Fila sensible | Solo «Sucesos en Vicente Noble: nota de N Digital», con su categoría, hora y fuente. |
| Una y dos fuentes | Nombres visibles y enlaces individuales. Se conservan las dos fuentes de Política y de la denuncia de Canoa. |
| Seis fuentes | «6 fuentes · 4 medios» en portada y noticia; las seis notas originales, incluidas las de medios repetidos, en el detalle. |
| Día vacío | 30 de noviembre, con el mismo mensaje y calendario discreto. |
| Relacionadas | La noticia de las luces del Parque Central, única relacionada de Comunidad en los datos. |
| Interacciones | Resúmenes nativos, filtros, anuncio de resultados y saltos del archivo conservan el script aprobado. |
| IA, corrección y compartir | Se conservan el aviso, el correo y los enlaces sencillos a WhatsApp y Facebook, sin widgets. |
| Acerca, retirada y 404 | Se mantienen en las páginas auxiliares con la nueva paleta, sin ampliar el contenido editorial. |

El destinatario de corrección y consultas se completa con `eltercerelias3@hotmail.com`, facilitado en AGENTS.md. Las URL de los medios siguen siendo las portadas que contiene el JSON. El comportamiento de compartir sigue usando la dirección del documento abierto: un enlace `file:` es solo una maqueta y no una noticia pública. No se inventan URL de artículos ni se cambia ninguna ruta de producción.

## Verificación y entrega técnica

El CSS original se mantiene como base y la capa de color se añade al final. Esto permite revisar por separado los cambios cromáticos. El generador está en [.review/build_round3.py](.review/build_round3.py); los valores de color, en [.review/palette.json](.review/palette.json).

Comprobación estática completada con [.review/check_round3.py](.review/check_round3.py): integridad de los textos, CSS original sin cambios, script original intacto, orden cronológico, fuentes, casos especiales, enlaces internos, ausencia de recursos remotos y 95 pares de texto/fondo con contraste de al menos 4,5:1. El mínimo de esos pares es 4,58:1. Los resultados completos están en [.review/checks.json](.review/checks.json). Las huellas de los archivos confirman que `approved-layout/` no se modificó.

**La verificación visual a 390 y 1280 px queda pendiente.** Se intentó usar el capturador Playwright del proyecto, pero el sandbox impidió iniciar Chromium (`MachPortRendezvous: Permission denied`). El host de acceso al navegador tampoco estuvo disponible y el acceso a Chrome mediante control de interfaz no estaba autorizado. No se generaron capturas ni se afirma haber revisado las páginas renderizadas. Se preservan las reglas adaptables originales: una columna hasta 759 px, retículas de escritorio desde 760 px y panel lateral de A desde 1024 px; también se conserva el soporte desde 360 px.

Para capturar cuando el entorno permita iniciar el navegador, desde esta carpeta:

```sh
node ../../../tools/shoot.cjs screens 390 844 2 --suffix=phone A-home.html A-story.html B-home.html B-story.html
node ../../../tools/shoot.cjs screens 1280 800 1 --suffix=desktop A-home.html A-story.html B-home.html B-story.html
```

## Recomendación

**A · En claro.** El azul mar y el larimar dan una identidad reconocible desde la cabecera, y la columna de fuentes sigue haciendo visible la promesa del producto. Los acentos de categoría ayudan a recorrer la lista sin competir con los titulares. B es una alternativa cálida y sólida si se prefiere el ritmo de dos columnas; A mantiene la lectura más directa para quien llega desde WhatsApp o Facebook y quiere saber qué pasó y quién lo publicó.
