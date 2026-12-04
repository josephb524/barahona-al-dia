# Barahona al Día · Dos direcciones de diseño

Dos formas distintas de resolver el mismo servicio: **A, La Gaceta**, organiza la lectura como una publicación editorial; **B, El Malecón**, organiza la consulta como un servicio cotidiano. No cambian solo los colores: cambian la composición, la jerarquía tipográfica, el lugar de la navegación y la relación entre noticia y fuente.

| Dirección | Inicio | Noticia | Retirada, 404 y Acerca |
| --- | --- | --- | --- |
| A · La Gaceta | [A-home.html](A-home.html) | [A-story.html](A-story.html) | [A-states.html](A-states.html) |
| B · El Malecón | [B-home.html](B-home.html) | [B-story.html](B-story.html) | [B-states.html](B-states.html) |

Los seis archivos se pueden abrir directamente. Cada uno contiene su CSS y, cuando corresponde, un pequeño script propio. No requiere instalación, compilación ni conexión para mostrar su contenido. El modo se adapta a `prefers-color-scheme`.

## A · La Gaceta

### Concepto

Un periódico de provincia sereno, con una cabecera memorable y espacio para leer. El verde toma su tono de las montañas y del café de Polo; el papel claro y la tipografía serif aportan familiaridad sin simular un periódico antiguo. Las fechas viven en el margen y las fuentes ocupan una columna propia: antes de abrir una noticia ya se sabe quién la publicó. La identidad nace del nombre, las proporciones y las líneas editoriales, sin fotografía ni ornamentos costumbristas. Es una dirección especialmente adecuada para construir confianza y hábito entre lectores que regresan a consultar su provincia.

### Paleta

```css
:root {
  color-scheme: light dark;
  --bg: #f8f6ef;          /* papel */
  --surface: #fffef9;     /* superficie disponible */
  --ink: #202c28;         /* texto principal */
  --muted: #59645d;       /* entradillas, fechas y aclaraciones */
  --accent: #24614b;      /* fuentes, categorías y acción principal */
  --on-accent: #ffffff;   /* texto sobre la acción principal */
  --line: #c8cec2;        /* separadores secundarios */
  --soft: #e8eee3;        /* fondo de apoyo */
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #151d19;
    --surface: #1d2922;
    --ink: #f1f3e9;
    --muted: #b1bdb2;
    --accent: #a8d6b8;
    --on-accent: #13241b;
    --line: #3b4d41;
    --soft: #243a2c;
  }
}
```

El verde claro del modo oscuro actúa como tinta y como fondo de botones, con texto verde casi negro sobre estos últimos. No se invierte la página ni se reduce la opacidad del texto para simular el modo oscuro.

### Tipografía

Solo fuentes del sistema:

```css
--serif: ui-serif, Georgia, "Times New Roman", serif;
--sans: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
```

Tamaños en píxeles CSS; la segunda cifra es el interlineado multiplicador. Base del documento: `100%` y cuerpo de 18 px.

| Uso | Teléfono, 390 px | Escritorio, 1280 px | Familia / peso |
| --- | --- | --- | --- |
| Cabecera del inicio | 40 / 1,12 | 76 / 1,12 | Serif 700; «al Día» en cursiva 400 |
| Cabecera interior | 33 / 1,12 | 42 / 1,12 | Serif |
| Fecha de grupo | 30 / 1,15 | 36 / 1,15 | Serif 400 |
| Primer titular de Hoy | 31 / 1,18 | 37 / 1,16 | Serif 700 |
| Titular de fila | 25 / 1,25 | 27 / 1,25 | Serif 700 |
| Titular largo en mayúsculas | 21 / 1,40 | 24 / 1,35 | Serif 700 |
| Entradilla | 18 / 1,55 | 18 / 1,60 | Sans 400 |
| Titular de noticia | 39 / 1,12 | 60 / 1,08 | Serif 500 |
| Resumen de noticia | 19 / 1,70 | 21 / 1,75 | Sans 400 |
| Encabezado de fuentes | 28 / 1,60 | 32 / 1,60 | Serif 700 |
| Titulares originales en fuentes | 18 / 1,55 | 19 / 1,55 | Sans 400 |
| Fuente, hora y estado de lectura | 15 / 1,45–1,50 | 15 / 1,45–1,50 | Sans 400–600 |
| Botón principal | 17 / 1,50 | 17 / 1,50 | Sans 650 |
| Título de retirada y 404 | 36 / 1,20 | 48 / 1,15 | Serif 500 |

A 360 px la cabecera baja a 36 px, el primer titular a 29 y el titular interior a 36. Ningún cuerpo de lectura baja de 18 px. El rótulo geográfico de 12 px es secundario; fuentes, fechas y acciones usan tamaños mayores.

### Retícula

- Contenedor máximo de **1160 px**; a 1280 px deja **60 px** de margen a cada lado. Separación vertical basada en 8 px.
- Inicio: **156 px de fecha + 38 px de calle + 966 px de noticias**. Cada fila se divide en **754 px de texto + 28 px + 184 px de fuentes**.
- La primera noticia gana tamaño por ser la más reciente, no por una gravedad editorial inventada.
- Entre 761 y 1050 px, las fuentes bajan debajo del titular y se elimina el estrechamiento de las filas.
- A 760 px o menos, una sola columna con **20 px de margen**. Fecha encima de las filas; fuentes debajo. Todos los temas se muestran y envuelven en varias líneas.
- Noticia en escritorio: título de hasta 800 px; bloque inferior con margen editorial de 194 px, columna de lectura de 646 px, calle de 70 px y lateral de 250 px. En móvil, resumen, fuentes, compartir y relacionada se apilan en ese orden.

### Componentes

| Componente | Especificación |
| --- | --- |
| Masthead | Filete verde superior de 6 px, 4 px en móvil. Nombre serif grande; «al Día» en cursiva verde. Fecha de edición y actualización absolutas. Lema bajo la marca y navegación junto al borde inferior. Cabecera compacta en interiores. |
| Fila de noticia | Fondo continuo, sin caja. Separador fino, 24 px de espacio vertical. Categoría y hora arriba; titular completo; entradilla de dos líneas. La columna de fuentes permanece visible aunque el resumen esté cerrado. |
| Indicador de fuentes | Conteo textual, sin medallas ni puntuaciones de fiabilidad. «1 fuente», «2 fuentes» o «6 fuentes · 4 medios». Nombres verdes subrayados, cada uno con área táctil mínima de 44 px. Los medios repetidos se agrupan solo en la fila. |
| Chip de categoría | Píldora, borde de 1 px, 44 px de altura mínima. Activo en verde sólido con texto contrastado; `aria-pressed` comunica el estado sin depender del color. |
| Lista de fuentes | Seis entradas completas en una columna, conservando orden y titulares originales. Nombre del medio en sans de 16 px y titular debajo. Toda la entrada es un enlace. Separación de 24 px y filetes; sin recorte de texto. |
| Botón principal | Verde sólido, radio de 2 px, relleno 16 × 22 px. Texto de 17 px que puede envolver. «Leer la nota completa en Diario Libre». No se asigna una preferencia editorial: es la primera fuente del conjunto. |
| Compartir | Enlaces de WhatsApp y Facebook con iconos SVG pequeños, rótulo explícito y borde sencillo. Columna lateral en escritorio; fila flexible después de las fuentes en móvil. |
| Contacto | Enlace visible de 44 px mínimo después del aviso de IA. También aparece en retirada y Acerca. |

### Resolución de los casos límite

| Caso | Decisión A |
| --- | --- |
| Sin resumen | Titular original, etiqueta «Titular del medio · Leer en la fuente», sin entradilla ni botón de resumen. El titular abre directamente la URL suministrada del medio. |
| Referencia sensible genérica | Solo «Sucesos en Vicente Noble: nota de N Digital», categoría, hora y fuente. Sin titular original, resumen, detalles del caso ni iconos de alarma. Enlace directo. |
| Una fuente | Se muestra «1 fuente» y el nombre completo, con la misma dignidad visual que varias fuentes; no se presenta como verificación independiente. |
| Seis fuentes | En el inicio, cuatro nombres distintos; en la noticia, las seis notas y sus seis titulares, incluidas las repeticiones de Diario Libre y Listín Diario. |
| Titular largo / mayúsculas | Serif de 21 px en teléfono y 24 en escritorio. Texto completo, sin elipsis ni altura fija. `overflow-wrap: anywhere` evita desbordamiento; solo este caso se convierte visualmente en mayúsculas. |
| Día vacío | El 30 de noviembre conserva su fecha y una caja de borde discontinuo: «No hay noticias para este día». Forma parte de la cronología, sin atribuir el vacío a una avería. |
| Retirada | Página sobria y espaciosa, sin titular anterior, motivos concretos, fuentes ni historias relacionadas. Ofrece contacto y regreso. No identifica a la familia ni al medio solicitante. |
| 404 | «No encontramos esta página», un 404 discreto, acceso a Hoy y al archivo. Conserva identidad y navegación; no parece una noticia retirada. |

### Prompt de imagen para compartir · 1200 × 630

> Diseña una tarjeta tipográfica editorial de 1200 × 630 px para «Barahona al Día». Fondo liso #f8f6ef, texto #202c28, acento #24614b. Márgenes seguros de 72 px. En la parte superior, nombre del sitio con serif de sistema y «al Día» en cursiva; debajo, un filete verde fino. Titular protagonista, con Georgia o una serif de sistema equivalente: «Incendio en los Barracones de Javi deja decenas de familias sin hogar». Dividir en cuatro líneas equilibradas, sin cambiar el texto. Pie en sans de sistema: «Comunidad · 12 de noviembre de 2026» y «6 fuentes · 4 medios». Jerarquía tranquila, mucho aire, ninguna estética de alarma. Sin fotos, personas, viviendas, llamas, logotipos de medios ni escenas reconstruidas. Usar solo los textos indicados y formas geométricas simples propias.

## B · El Malecón

### Concepto

Un servicio local claro y práctico: entrar, elegir un tema y saber de dónde viene cada noticia. La paleta de agua y larimar construye una identidad costera mediante color y espacio; una marca pequeña de líneas rectas y ondas alude al malecón sin convertirlo en una postal. La tipografía es completamente sans, la navegación vive a la izquierda y las noticias son unidades autónomas con una franja de procedencia. El lector puede explorar por temas con rapidez o recorrer el calendario sin perder la asociación entre cada resumen y sus fuentes. Es más cercano a una herramienta de consulta diaria que a una cabecera de periódico.

### Paleta

```css
:root {
  color-scheme: light dark;
  --bg: #f0f5f7;          /* plano general */
  --surface: #ffffff;     /* cabecera y tarjetas */
  --ink: #152f3a;         /* texto principal */
  --muted: #526870;       /* fechas y texto secundario */
  --accent: #00687a;      /* larimar profundo, enlaces y acción */
  --on-accent: #ffffff;
  --line: #b5c9d0;
  --soft: #dff1f3;        /* franja de procedencia */
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #101f27;
    --surface: #192e39;
    --ink: #edf5f7;
    --muted: #b0c6ce;
    --accent: #84dce8;
    --on-accent: #102b34;
    --line: #46616d;
    --soft: #213f4b;
  }
}
```

La franja de fuentes permanece distinguible en ambos modos. Los colores no codifican la gravedad de una noticia: Sucesos usa el mismo tratamiento que Educación o Comunidad.

### Tipografía

```css
--sans: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
```

El serif disponible en el CSS base no se emplea en esta dirección. Se combinan peso y tamaño de la misma familia para reducir cambios visuales.

| Uso | Teléfono, 390 px | Escritorio, 1280 px | Peso |
| --- | --- | --- | --- |
| Marca | 27 / 1,20 | 28 / 1,20 | 800 |
| Introducción del inicio | 33 / 1,15 | 42 / 1,10 | 700 |
| Fecha de grupo | 25 / 1,30 | 26 / 1,30 | 700 |
| Primer titular de Hoy | 27 / 1,25 | 32 / 1,24 | 700 |
| Titular de tarjeta | 24 / 1,30 | 27 / 1,30 | 700 |
| Titular largo en mayúsculas | 21 / 1,40 | 24 / 1,35 | 700 |
| Entradilla | 18 / 1,55 | 18 / 1,60 | 400 |
| Titular de noticia | 36 / 1,18 | 54 / 1,12 | 700 |
| Resumen de noticia | 19 / 1,70 | 20 / 1,75 | 400 |
| Nombre de fuente | 15–16 / 1,45–1,50 | 15–16 / 1,45–1,50 | 600–700 |
| Titulares originales en fuentes | 18 / 1,55 | 18 / 1,55 | 400 |
| Categoría en tarjeta | 14 / 1,50 | 14 / 1,50 | 700 |
| Botón principal | 17 / 1,50 | 17 / 1,50 | 650 |
| Título de retirada y 404 | 32 / 1,20 | 44 / 1,15 | 750 |

A 360 px, marca de 25 px, introducción de 31 y titular interior de 33. Cuerpos de lectura de 18 px o más; fechas y fuentes siempre tienen texto explícito.

### Retícula

- Contenedor máximo de **1160 px**, márgenes de **60 px a 1280** y **20 px en teléfono**.
- Inicio en escritorio: **230 px de navegación + 40 px de calle + 890 px de noticias**. Navegación adhesiva a 24 px del borde superior; tarjetas en una sola columna para preservar el orden temporal.
- Cabecera compacta sobre blanco; introducción y fecha de actualización en una banda abierta, sin caja promocional.
- Tarjeta con 26 px de relleno horizontal y 24 px arriba, radio de 12 px y borde de 1 px. Franja de fuentes con 12 px verticales. Espacio entre tarjetas de 18 px.
- Entre 761 y 1000 px, navegación de 190 px y calle de 24 px.
- A 760 px o menos desaparece el lateral. Los chips forman una **fila con desplazamiento horizontal contenido**, sin hacer desbordar la página. También se recorren con Tab. La primera noticia sube en pantalla; no hay carrusel de noticias.
- Artículo: contenedor de 920 px, texto de 652 px, calle de 38 px y lateral de 230 px. En móvil se apila y las tarjetas usan 18–20 px de relleno.

### Componentes

| Componente | Especificación |
| --- | --- |
| Masthead | Marca sans de peso 800, SVG propio de 43 px —37 en móvil— y navegación a la derecha. Superficie independiente con borde inferior. «al Día» usa el acento, sin cursiva. |
| Fila de noticia | Tarjeta con categoría arriba a la izquierda, hora a la derecha, titular sin truncar y entradilla de dos líneas. El último bloque es siempre la franja de fuentes. El borde del primer artículo usa el acento para orientar el inicio de lectura. |
| Indicador de fuentes | Conteo encima de nombres enlazados dentro de una franja azul clara u oscura. El contenido se envuelve y la altura crece; nunca se ocultan medios detrás de «+3». |
| Chip de categoría | Radio de 8 px y estado activo sólido. En escritorio, 46 px de altura y todo el ancho del lateral; en móvil, 44 px y ancho natural en una fila desplazable. |
| Lista de fuentes | Seis tarjetas separadas, radio de 10 px, 22 px de relleno. Medio y titular completo. Una tarjeta equivale a una nota, aunque el medio se repita. No hay logotipos de terceros. |
| Botón principal | Radio de 8 px, color larimar profundo o claro según el modo. Texto de 17 px, sin icono ambiguo y sin ancho fijo que recorte el nombre del medio. |
| Compartir | Panel compacto con los dos enlaces e iconos propios. En móvil, los controles se ponen en fila y envuelven cuando hace falta. |
| Contacto | Enlace textual bajo el aviso de IA y en las páginas de ayuda; conserva el mismo acento que las fuentes. |

### Resolución de los casos límite

| Caso | Decisión B |
| --- | --- |
| Sin resumen | La tarjeta pierde entradilla y control desplegable. Quedan titular original, destino explícito y franja de fuente. El enlace va al medio. |
| Referencia sensible genérica | Una tarjeta normal, sin una categoría visual de peligro ni iconografía sensacionalista. Solo la línea genérica suministrada, categoría, hora y N Digital. |
| Una fuente | «1 fuente» y su nombre en la franja; sin relleno artificial ni una falsa segunda opinión. |
| Seis fuentes | La franja de inicio envuelve los cuatro nombres. La página interior ofrece seis tarjetas de fuente: conservar varias notas del mismo medio permite ver la evolución de su cobertura. |
| Titular largo / mayúsculas | Tamaño contenido, caja de altura libre y corte de palabras de emergencia. Todo el titular aparece, incluso con ampliación de texto. No cambia de color por estar en mayúsculas. |
| Día vacío | El 30 de noviembre mantiene encabezado y tarjeta de borde discontinuo con la misma frase neutral de A. No incluye una ilustración festiva o un falso llamado a suscribirse. |
| Retirada | Una tarjeta amplia con símbolo abstracto de documento, mensaje respetuoso, contacto y regreso. No reutiliza la tarjeta original ni conserva sus datos. |
| 404 | Tarjeta propia, símbolo de búsqueda, rótulo «Error 404» y dos salidas concretas. Tiene lenguaje y estructura distintos de la retirada. |

### Prompt de imagen para compartir · 1200 × 630

> Crea una tarjeta gráfica propia, 1200 × 630 px, para «Barahona al Día». Fondo #f0f5f7. En el margen superior izquierdo, una marca geométrica de cuatro trazos: dos horizontales y dos ondas muy suaves, en #00687a; al lado, «Barahona al Día» en sans de sistema, peso 800. Márgenes seguros de 64 px. Bloque central blanco de esquinas discretamente redondeadas; arriba, «Comunidad». Titular en #152f3a y sans grande: «Incendio en los Barracones de Javi deja decenas de familias sin hogar». Mantenerlo completo, con tres o cuatro líneas. Franja inferior #dff1f3 con «6 fuentes · 4 medios» y «12 de noviembre de 2026». Composición clara de servicio público, sin sombreado volumétrico, degradados, ilustraciones de incendios, fotos ni personas. No añadir cifras, testimonios, logotipos de medios ni afirmaciones nuevas.

## Comportamiento común, contenido y límites de la muestra

- **Reloj fijo:** 4 de diciembre de 2026, 17:30, Santo Domingo (`-04:00`). No se usa la hora del dispositivo. Las horas de publicación conservan el desfase suministrado; no se convierten a Nueva York. Las filas se ordenan de más reciente a más antigua, incluso donde el JSON no venía ordenado.
- **Hoy / Ayer / fechas:** están presentes las 17 historias del JSON, el 30 de noviembre vacío y el incendio del 12 de noviembre. El archivo permite saltar a diciembre o noviembre dentro de la muestra. No se inventan meses ni noticias fuera de ella.
- **Filtros:** las diez opciones —Todas y las nueve categorías— funcionan localmente. `aria-pressed` señala la activa y un estado `aria-live` anuncia el resultado. Al filtrar se ocultan días sin coincidencias; el día vacío se muestra con Todas. Los enlaces del archivo restauran Todas antes de saltar a una fecha. Un estado de cero coincidencias queda implementado aunque todas las categorías del JSON tengan contenido.
- **Resúmenes en el inicio:** para que los seis archivos sean navegables sin destinos ficticios, las noticias resumidas abren un `details` nativo con el resumen íntegro y sus titulares originales. El incendio abre la página de noticia específica. Los casos `headline_only` y `sensitive_row` van siempre a la fuente, sin página intermedia. El texto de entradilla se limita visualmente a dos líneas; ningún titular se limita.
- **Las seis fuentes son seis notas de cuatro medios.** No se presenta una mayor diversidad de medios de la que realmente existe. Los enlaces de las filas agrupan nombres repetidos; la lista interior no elimina artículos.
- **Cifras divergentes:** el resumen del incendio conserva la diferencia entre más de 20 viviendas y más de 60 casas, con sus atribuciones. No se reconcilian esas cifras, no se inventa una cifra propia y no se afirma una causa.
- **Relacionadas:** se muestra la noticia de las luces del Parque Central, la única otra historia de Comunidad en el conjunto. El rótulo «También en Comunidad» funciona con una sola relacionada. No se agregan historias de otra categoría para completar una cuadrícula.
- **Titular largo:** el dato real tiene **140 caracteres** y solo «POLICIA NACIONAL» llega en mayúsculas. Se mantiene exactamente ese texto en el HTML y se aplica `text-transform: uppercase` a ese caso para probar la presentación enteramente en mayúsculas solicitada. No se alarga, corrige ni reescribe la fuente.
- **Contenido sensible resumido:** la denuncia de la leche de Canoa conserva su resumen y sus dos atribuciones, tal como corresponde a su estado `summarized`. No se convierte toda historia con `sensitive: true` en una referencia genérica. Solo `sensitive_row` recibe ese tratamiento.
- **Retirada y 404:** son estados de diseño apilados, sin vincularlos artificialmente a una noticia real ni simular una respuesta HTTP 404. La retirada no afirma quién la solicitó, por qué o cuándo. Acerca ofrece texto suficiente para entender el servicio, las fuentes, la IA y el procedimiento de contacto.
- **Correo pendiente:** no hay dirección de contacto en el material. Los enlaces `mailto:` abren un borrador con asunto y destinatario vacío. Antes de publicar hay que completar el correo real. No se inventó una dirección ni se implementó un formulario que aparente enviar mensajes.
- **Enlaces de fuentes:** se conservan exactamente las portadas suministradas. Aunque el botón tiene el texto final solicitado, esta muestra no dispone de las URL individuales de los artículos. Deben reemplazarse por las URL reales en producción.
- **Compartir:** enlaces simples, sin SDK, widgets ni carga de servicios externos. Un script breve añade la URL actual a WhatsApp y Facebook. En un archivo local esa URL no es pública; compartir un enlace útil requiere servir la página desde su dirección definitiva. Abrir una fuente o compartir exige una acción del lector.
- **Accesibilidad:** `lang="es-DO"`, regiones semánticas, enlace para saltar al contenido, fechas `time`, foco visible de 3 px y objetivos de interacción de al menos 44 px. El color se acompaña de texto o estado accesible. Sin animaciones; desplazamiento suave desactivado cuando se solicita movimiento reducido. Las franjas y bordes suaves son separadores, no el único indicador de un control.
- **Carga:** cero imágenes remotas, fuentes externas, analítica, peticiones de datos o dependencias. SVG pequeños incrustados y contenido presente sin JavaScript. El script solo filtra, anuncia resultados y prepara enlaces de compartir. No requiere persistencia ni cookies.

### Verificación

Se comprobaron contenido contra el JSON, cronología, destinos internos, ausencia de recursos remotos, sintaxis de los scripts y contrastes de las combinaciones de texto. La retícula y los puntos de ruptura están definidos para 360, 390 y 1280 px.

| Paleta | Menor contraste de texto calculado |
| --- | --- |
| A · Claro | 5,22:1 |
| A · Oscuro | 6,29:1 |
| B · Claro | 5,04:1 |
| B · Oscuro | 6,29:1 |

Se midieron texto principal, secundario y acento sobre los tres fondos, además del texto de botón sobre el acento. Todas esas parejas superan 4,5:1. Los archivos pesan entre 20 y 48 kB sin compresión.

**Límite de verificación:** no se pudo realizar inspección visual en navegador: el entorno rechazó el inicio del servidor local y no autorizó el acceso a Chrome. La respuesta adaptable y el modo oscuro están implementados, pero no se presentan como comprobados mediante capturas. Se recomienda una revisión visual final a 390 y 1280 px, en ambos modos, con las fuentes del dispositivo de destino.

El generador local [.review/build.py](.review/build.py) conserva una única fuente de contenido y genera los seis HTML independientes a partir del JSON. Es solo una herramienta de edición; no forma parte de la carga del sitio.

## Dirección recomendada

**A · La Gaceta es la propuesta más fuerte.** Una cabecera reconocible, titulares serif y fuentes al margen construyen una identidad editorial propia sin depender de fotografías. La lectura abierta y la ausencia de cajas repetitivas favorecen el tono tranquilo y familiar del brief; en móvil, las fuentes permanecen cerca del titular y todas las categorías están visibles. B ofrece una alternativa claramente distinta y útil cuando la prioridad es consultar por tema, pero A tiene más posibilidades de convertirse en una publicación local reconocible y digna de confianza.
