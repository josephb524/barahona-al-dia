# Barahona al Día · Ronda 2

Dos propuestas nuevas sobre blanco. Una sola familia de sistema, noticias sin fotografías y fuentes presentes en cada fila. El punto de partida es un servicio de información local que se consulta a diario desde el teléfono.

**Recomendación: A · En claro.** Su lista continua es la opción más eficaz para encontrar una noticia, consultar su procedencia y seguir leyendo sin aprender una interfaz.

## Abrir las propuestas

Los seis archivos se abren directamente en el navegador, sin instalación ni conexión. Cada uno incluye sus estilos y, cuando corresponde, su pequeño script. Los enlaces a los medios requieren conexión; no se descarga ningún recurso externo al abrir las maquetas.

| Dirección | Portada | Noticia | Retirada, 404 y Acerca |
| --- | --- | --- | --- |
| A · En claro | [A-home.html](A-home.html) | [A-story.html](A-story.html) | [A-states.html](A-states.html) |
| B · Pulso local | [B-home.html](B-home.html) | [B-story.html](B-story.html) | [B-states.html](B-states.html) |

## A · En claro

### Concepto

Una interfaz de información precisa: texto oscuro, líneas finas, metadatos alineados y un violeta reservado para navegación y acciones. La marca tiene el tamaño de una herramienta cotidiana. Su pequeño símbolo geométrico representa bloques de información y funciona a una tinta; no recurre a olas ni a una cabecera de periódico.

La portada es una lista cronológica continua. En escritorio, categoría y hora, contenido y procedencia tienen columnas propias. En el teléfono se apilan en ese mismo orden; el nombre del medio queda visible al cerrar el resumen. El gesto principal es leer y abrir una noticia, sin paneles ni un bloque promocional inicial.

### Paleta

```css
:root {
  color-scheme: only light;
  --canvas: #FFFFFF;
  --ink: #20232B;
  --muted: #5B616D;
  --line: #E2E4E9;
  --surface: #F5F6F8;
  --accent: #583BC4;
  --accent-soft: #F3F0FF;
}
```

Blanco como fondo principal. Gris muy claro solo en etiquetas y fuentes móviles. Violeta en el símbolo, la categoría seleccionada, el foco y los enlaces de acción. `--accent-soft` queda reservado para futuras selecciones; no se extiende sobre el fondo de página. Sin sombras ni degradados decorativos; el pequeño fundido al final de la navegación indica que hay más categorías.

### Tipografía

Una sola pila en todos los elementos: `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.

Tamaños en píxeles CSS; las alturas de línea son relativas salvo donde se especifican como medida.

| Elemento | Teléfono | Escritorio | Peso |
| --- | --- | --- | --- |
| Marca | 27 / 1,1 | 32 / 1,1 | 780 |
| Grupo de día | 24 / 1,2 | 27 / 1,2 | 720 |
| Titular de fila | 22 / 1,25 | 24 / 1,25 | 720 |
| Titular original en mayúsculas | 20 / 1,35 | 21 / 1,4 | 650 |
| Titular de noticia | 32 / 1,2 | 44 / 1,2 | 750 |
| Entradilla de fila | 17 / 1,5 | 17 / 1,5 | 400 |
| Resumen en noticia | 18 / 1,65 | 19 / 1,65 | 400 |
| Categoría, hora, fuentes y acciones | 14 / 1,5 | 14 / 1,5 | 400–650 |
| Contador de fuentes | 12 / 1,5 | 12 / 1,5 | 650 |
| Títulos de estados | 30 / 1,15 | 38 / 1,15 | 720–750 |

Los pesos intermedios aprovechan la fuente del sistema cuando los soporta; en otros sistemas se usa el peso disponible más próximo. Los números de las horas tienen ancho tabular. Titulares con espaciado ligeramente cerrado; sin condensación artificial.

### Retícula y espaciado

- Escala: 4, 8, 12, 16, 24, 32, 48 y 64 px. Algunas alturas tipográficas y controles tienen medidas específicas.
- De 360 a 759 px: una columna, márgenes de 16 px. A 390 px quedan 358 px útiles. La navegación recorre una sola fila horizontal; nunca se reparte en varias líneas.
- Desde 760 px: márgenes mínimos de 48 px y ancho máximo de 1160 px. A 1280 px, márgenes de 60 px. Fila: 112 px para categoría/hora, columna flexible para texto y 226 px para fuentes, con separaciones de 24 px.
- Noticias separadas por una línea de 1 px. Relleno vertical de fila: 22 px móvil, 24 px escritorio. Los días se separan 32/40 px.
- Página de noticia desde 1024 px: texto flexible y panel de fuentes de 360 px, separados por 64 px. Hasta 1023 px las fuentes completas siguen al resumen y sus acciones.
- Estados: etiqueta lateral de 180 px en escritorio; contenido de hasta 760 px. En móvil, etiqueta y mensaje en una sola columna.

### Componentes

| Componente | Especificación |
| --- | --- |
| Cabecera | Marca compacta, lema de una línea cuando cabe, Archivo mensual y Acerca. Fecha fija y hora de actualización, sin hero. |
| Categorías | Texto de 15 px; selección con subrayado violeta de 3 px y `aria-pressed`. Botones de al menos 48 px de alto. Foco visible de 3 px. |
| Grupo de día | Hoy y Ayer junto a la fecha; días anteriores con fecha explícita y año. Línea oscura para separar la agrupación de las filas. |
| Resumen de fila | Dos líneas de entradilla. `details/summary` nativo para abrir el texto completo. El texto cerrado y el abierto proceden del mismo resumen original. |
| Fuentes | Contador visible; cada medio es un enlace. En móvil, superficies grises de radio 3 px y altura mínima de 44 px; en escritorio, enlaces alineados en la columna de procedencia. |
| Noticia | Categoría y fecha, titular, fuentes visibles, resumen, botón al primer medio del JSON, aviso de IA, corrección y compartir. Las seis notas se listan íntegramente. |
| Acciones | Botón principal violeta de al menos 48 px y radio 4 px. Los controles no dependen solo del color: borde de selección, texto, subrayado o foco. |
| Archivo | Índice mensual dentro de la maqueta, con enlaces a los grupos presentes de diciembre y noviembre. |

### Casos límite

| Caso | Solución de A |
| --- | --- |
| Solo titular | Fila de titular original, sin entradilla ni resumen inventados. Etiqueta «Titular original» y enlace directo al medio. |
| Titular largo en mayúsculas | Texto completo con `text-transform: uppercase`, tamaño 20/21 px y peso 650. Crece en altura sin elipsis ni límite de líneas. Conserva intacta la cadena original del JSON. |
| Fila sensible genérica | Solo «Sucesos en Vicente Noble: nota de N Digital», categoría, hora y fuente. Sin explicación adicional, titular oculto ni detalles personales. Enlace directo a N Digital. |
| Una fuente | «1 fuente» y nombre completo del medio, visibles sin abrir el resumen. |
| Dos fuentes | Ambos enlaces visibles. En móvil pasan a otra línea cuando hace falta; no hay un botón «+1». |
| Seis fuentes | «6 fuentes · 4 medios». Cuatro nombres únicos en el índice; seis notas, incluidos los títulos diferentes de medios repetidos, en la página de noticia. |
| Denuncia sobre la leche | Conserva el lenguaje atribuido del JSON. No transforma una denuncia en un hecho confirmado ni añade advertencias sensacionalistas. |
| Día vacío | El 30 de noviembre permanece en la cronología con «No hay noticias para este día», sin tarjeta gigante ni llamada a la acción. |
| Categoría sin resultados | Mensaje específico. Al filtrar desaparecen los días sin noticias coincidentes; al volver a Todas se recupera también el día vacío. |
| Retirada | Mensaje breve, sin titular, fuentes, nombres ni motivo específico. Dos salidas: volver y escribir. No se presupone quién solicitó la retirada. |
| 404 | Encabezado legible y accesos a noticias y archivo; el número es una etiqueta secundaria. |
| Acerca | Explica ámbito, frecuencia, agrupación, IA, fuentes y solicitudes de corrección o retirada. Los seis medios listados proceden del JSON. |

### Prompt para imagen compartida · 1200 × 630

> Diseña una imagen tipográfica de 1200 × 630 píxeles para «Barahona al Día», dirección «En claro». Fondo blanco puro #FFFFFF; texto #20232B; metadatos #5B616D; un único acento violeta #583BC4, usado en un pequeño símbolo de tres bloques rectangulares y una línea fina. Márgenes de 72 px. Marca de sistema sans-serif en la esquina superior izquierda, a 32 px y peso fuerte. Debajo, etiqueta «Comunidad · 12 de noviembre de 2026». Titular exacto, en tres o cuatro líneas, sans-serif de 52 px aproximadamente: «Incendio en los Barracones de Javi deja decenas de familias sin hogar». Pie separado por una línea gris: «6 fuentes · Diario Libre, Listín Diario, Infobae y El Nuevo Diario». Alineación izquierda impecable, mucho blanco, jerarquía clara a tamaño de teléfono. Sin fotografía, personas, llamas, iconos de alarma, texturas, sombras ni decoración tridimensional. No añadas cifras, nombres, logotipos de medios ni texto distinto del especificado.

## B · Pulso local

### Concepto

Un boletín digital de lectura abierta, con más presencia del titular y un ritmo de dos columnas en escritorio. Los días funcionan como bandas de orientación gris neutro. El cobre aparece en el pequeño símbolo de boletín, la selección y las acciones principales; el contenido se mantiene casi monocromo.

La diferencia con A es estructural: aquí cada noticia ocupa su propio bloque abierto dentro de una cuadrícula de lectura. No hay contenedor de tarjeta, sombra, borde exterior ni columna de fuentes lateral. La procedencia se lee debajo del contenido como una firma. En el teléfono se vuelve una lista de una sola columna. La página de noticia privilegia una columna central cómoda, con las seis fuentes completas después del texto.

### Paleta

```css
:root {
  color-scheme: only light;
  --canvas: #FFFFFF;
  --ink: #272725;
  --muted: #62625E;
  --line: #DFDFDB;
  --surface: #F5F5F3;
  --accent: #91501E;
  --accent-soft: #FBF3EC;
}
```

El fondo sigue siendo blanco. `--surface` es un gris casi neutro para las bandas de día, las pequeñas categorías y el pie. El cobre ocupa áreas pequeñas; `--accent-soft` se reserva como token y no tiñe las noticias. Sin azul marino, turquesa, verde, papel crema ni grandes masas oscuras.

### Tipografía

La misma pila sans-serif de sistema de A, con una jerarquía diferente.

| Elemento | Teléfono | Escritorio | Peso |
| --- | --- | --- | --- |
| Marca | 25 / 1,1 | 28 / 1,1 | 750 |
| Grupo de día | 20 / 1,2 | 23 / 1,2 | 720 |
| Titular de fila | 23 / 1,26 | 26 / 1,25 | 710 |
| Titular original en mayúsculas | 19 / 1,45 | 21 / 1,4 | 650 |
| Titular de noticia | 33 / 1,2 | 44 / 1,2 | 750 |
| Entradilla de fila | 17 / 1,5 | 17 / 1,5 | 400 |
| Resumen en noticia | 18 / 1,65 | 20 / 1,65 | 400 |
| Categoría y hora de fila | 13 / 1,4–1,5 | 13 / 1,4–1,5 | 400–600 |
| Fuente enlazada | 14 / 1,35 | 14 / 1,35 | 550 |
| Contador de fuentes | 12 / 1,5 | 12 / 1,5 | 500 |
| Títulos de estados | 32 / 1,15 | 42 / 1,15 | 720–750 |

### Retícula y espaciado

- Misma escala base de 4 px que A.
- De 360 a 759 px: una columna y márgenes de 16 px. A 390 px quedan 358 px de lectura.
- Desde 760 px: ancho máximo de 1088 px, margen mínimo de 48 px. A 1280 px, márgenes de 96 px. Dos columnas de 520 px, separadas por 48 px.
- Orden cronológico por filas: izquierda, derecha, siguiente fila. En móvil y para lectores de pantalla, el orden del documento ya es el correcto.
- Bandas de día de al menos 52 px; relleno de 12 × 16 px en móvil y 14 × 20 px en escritorio. Sin bandas oscuras.
- Filas con 24 px de relleno vertical móvil y 28/24 px escritorio. Fuentes al pie de cada bloque y separadores finos.
- Noticia: columna central de hasta 720 px. Las fuentes se distribuyen en dos columnas debajo; en móvil, una lista completa.
- Estados: columna central de hasta 800 px; rótulo con una pequeña línea cobre y mensaje alineado a la izquierda.

### Componentes

| Componente | Especificación |
| --- | --- |
| Cabecera | Marca compacta y símbolo de boletín cuadrado; lema y línea de edición. La fecha queda separada por una línea neutral. |
| Categorías | Franja gris de una sola fila desplazable. Segmento seleccionado blanco con subrayado cobre de 3 px. Controles de 54 px de alto. |
| Grupo de día | Banda gris con día a la izquierda y fecha a la derecha. La noticia empieza inmediatamente debajo. |
| Fila | Pequeña etiqueta neutra de categoría, hora alineada al extremo, titular y entradilla de dos líneas. Sin recuadro exterior. |
| Fuentes | Enlaces tipográficos subrayados, de al menos 44 px de alto, debajo de un contador discreto. El nombre nunca se abrevia. |
| Noticia | Titular y texto en columna central; cuatro medios visibles arriba; seis notas originales debajo. Botón cobre sin esquinas redondeadas. |
| Estados | Mensaje humano, espacio medido y botones oscuros de tamaño normal; sin ilustraciones vacías ni un «404» gigante. |

### Casos límite

| Caso | Solución de B |
| --- | --- |
| Solo titular | Bloque abierto, con titular original y fuente. Su altura se adapta al texto; no se rellena con un resumen ficticio. |
| Titular largo en mayúsculas | Todo visible, 19/21 px, peso 650 y mayor interlineado. En escritorio puede ampliar la altura de su fila compartida; la siguiente fila recupera la alineación. |
| Fila sensible genérica | La frase proporcionada, sin ampliación ni contexto inferido. Tipografía algo más discreta y acceso directo al medio. |
| Una fuente | Firma de medio visible debajo del contador. |
| Dos fuentes | Dos enlaces subrayados, con salto de línea natural si hace falta. No se oculta la segunda fuente. |
| Seis fuentes | Cuatro nombres únicos en el índice y seis referencias completas en una cuadrícula 2 × 3 en escritorio, una columna en móvil. Se mantiene el orden del JSON. |
| Denuncia sobre la leche | El texto atribuido permanece intacto; categoría Educación sin tratamiento de alarma. |
| Día vacío | Banda del 30 de noviembre seguida de una línea de texto y un pequeño calendario neutral; ocupa el ancho completo de la retícula. |
| Categoría sin resultados | Mensaje claro dentro de la misma lista. Navegación y posibilidad de volver a Todas siempre disponibles. |
| Retirada | Mensaje centrado en una columna, sin volver a publicar información retirada. El motivo no se inventa. |
| 404 | «No encontramos esta página» y accesos a portada y archivo. |
| Acerca | Misma información factual que A, en bloques de lectura amplios y una lista de enlaces a los medios presentes en los datos. |

### Prompt para imagen compartida · 1200 × 630

> Diseña una imagen tipográfica de 1200 × 630 píxeles para «Barahona al Día», dirección «Pulso local». Fondo blanco #FFFFFF, texto #272725, texto secundario #62625E, líneas #DFDFDB, una sola pequeña intervención cobre #91501E. Retícula de 1056 px con márgenes de 72 px. Marca sans-serif de sistema arriba a la izquierda y símbolo cuadrado de boletín con tres líneas; no imites ningún logotipo real. Una banda gris muy claro #F5F5F3 contiene «Comunidad · 12 de noviembre de 2026». Titular exacto en negro, 50–54 px aproximadamente y peso 700: «Incendio en los Barracones de Javi deja decenas de familias sin hogar». Pie: «6 fuentes · Diario Libre, Listín Diario, Infobae y El Nuevo Diario». Composición editorial contemporánea, luminosa y sobria; todo legible al reducir la imagen a 390 px de ancho. Sin fotografías, personas, representaciones del incendio, tarjetas, degradados, papel, textura ni números añadidos.

## Contenido e interacción: decisiones comunes

- **Reloj fijo:** 4 de diciembre de 2026, 17:30, Santo Domingo (`-04:00`). Las horas de noticia se toman del JSON, sin convertirlas a la zona del dispositivo. Hoy y Ayer son 4 y 3 de diciembre.
- **Orden:** descendente por `publishedAt`, también dentro del día. El archivo de entrada no está totalmente ordenado; por ejemplo, las 09:36 aparecen antes de las 09:28.
- **Texto:** todas las noticias, titulares, resúmenes, nombres de medios y enlaces proceden de `sample-stories.json`. El texto de servicio se deriva del brief. No se agregan noticias ni datos sobre los hechos.
- **Mayúsculas:** el titular de `headline_only` tiene 140 caracteres y comienza «POLICIA NACIONAL»; el resto viene en caja mixta. La maqueta lo muestra íntegramente en mayúsculas mediante CSS para probar el caso solicitado, sin reescribir el original.
- **Conteo de fuentes:** el incendio contiene seis notas de cuatro medios. La interfaz conserva ambos conceptos. No presenta seis medios distintos.
- **Relacionadas:** solo hay otra noticia de Comunidad en el JSON: las luces de Navidad del Parque Central. Se muestra esa única noticia, con su fuente. No se inventa una segunda relacionada.
- **Resúmenes:** la portada permite abrir los resúmenes mediante controles nativos. La noticia del incendio abre el HTML de detalle. Las filas de titular original y sensible van directamente al medio. Ninguna noticia distinta enlaza por error a la página del incendio.
- **Archivo:** las maquetas incluyen un índice de los meses presentes y saltos a los grupos existentes; no simulan un archivo histórico completo. Los enlaces de mes restablecen Todas antes de saltar al grupo.
- **Enlaces originales:** el JSON contiene portadas de medios como sustitutos de URL de artículos. Se conservan exactamente, incluido el botón «Leer la nota completa». Para producción se necesitan las URL reales de cada nota.
- **Correo:** no se ha proporcionado una dirección de contacto. Los enlaces usan `mailto:` con asunto y sin destinatario, sin inventar una dirección. Antes de publicar hay que completar el destinatario en los tres enlaces de corrección, consulta y retirada.
- **Compartir:** enlaces sencillos a WhatsApp y Facebook, sin SDK. Un script añade la URL de la página abierta; al abrir desde disco se trata de una URL `file:`, útil solo como maqueta. Para compartir públicamente se necesita la URL publicada; no se inventa un dominio.
- **Estados:** los tres bloques se apilan en cada `X-states.html` para revisión. No se afirma que haya una retirada real ni una petición de una familia concreta. Un HTML de maqueta no cambia el estado HTTP del servidor: en producción, 404 y retirada necesitan la configuración de rutas correspondiente.

## Accesibilidad, rendimiento y comprobación

- `<html lang="es">`, metadato `color-scheme="light"`, CSS `color-scheme: only light` y fondos explícitos blancos. No hay reglas que activen un tema oscuro.
- Cuerpo de texto de al menos 17 px en móvil; 18 px en la noticia. El texto pequeño se reserva a metadatos y acciones.
- Enlaces de fuente y controles de al menos 44 px de alto; categorías de 48 px en A y 54 px en B. Foco visible, enlace para saltar al contenido, anuncios accesibles del filtro y controles nativos para los resúmenes.
- Ningún titular se trunca. Solo las entradillas tienen un límite de dos líneas, con acceso al texto completo. Los nombres de los medios pueden ocupar varias líneas.
- Solo HTML, CSS y un script pequeño de filtros/compartir. Sin fuentes web, imágenes remotas, bibliotecas, analítica ni solicitudes de red al cargar. Los símbolos son SVG en línea.
- La implementación contempla 360, 390 y 1280 px. **La comprobación visual en navegador queda pendiente:** el entorno denegó la apertura del servidor local y el host del visor no está disponible. Las medidas de retícula, contraste y contenido se comprobaron de forma estática; no se presentan capturas ni se afirma una inspección visual que no se pudo realizar.
- El generador reproducible está en `.review/build_mockups.py`. El informe de comprobaciones está en `.review/checks.json`.
- Comprobaciones superadas: integridad de las 17 noticias, orden temporal, seis referencias del incendio, destinos internos, ausencia de recursos externos, estructura HTML y paleta AA. El contraste mínimo de los pares de texto comprobados es 5,75:1 en A y 5,61:1 en B. Cada archivo pesa menos de 43 KB.
- Los filtros de las diez categorías, el restablecimiento desde el archivo, el estado sin resultados y la construcción de enlaces de compartir se ejecutaron en un entorno de documento simulado con Node. Esto verifica su lógica y sintaxis; no sustituye la revisión visual, de teclado o de tacto en un navegador real. Para repetir: `python3 .review/check_mockups.py` y después `node .review/check_interactions.cjs`.

## Recomendación final

**Elegir A · En claro.** La lectura lineal funciona especialmente bien para quien llega desde WhatsApp, usa un teléfono sencillo o quiere revisar rápidamente varias noticias. La columna de fuentes da orden al escritorio y se convierte en enlaces accesibles en móvil. El blanco dominante, la cabecera compacta, la sans-serif segura y el acento violeta medido responden directamente a «más moderno y profesional».

B es una alternativa real cuando se busca una portada con más ritmo editorial y mayor protagonismo del titular. Su cuadrícula aprovecha mejor el ancho, pero exige un poco más de recorrido visual. Para este público y este producto, la claridad sostenida de A es la ventaja más importante.
