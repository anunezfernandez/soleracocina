# Cambios

## v2.1.1 — Diálogos propios

Las confirmaciones y avisos ya no usan las ventanas del navegador: ahora son diálogos de Solera, con su misma línea visual.

## Añadido
- Sistema de diálogos propio con tres tonos (información, aviso y peligro), tema claro y oscuro y versión móvil.
- Avisos de alergias e intolerancias con los iconos de los alérgenos afectados.
- Resumen en lista al importar una copia; errores de importación en un diálogo.

## Cambiado
- Todas las preguntas de la app usan el diálogo propio: taller, ficha de receta (también por encima de la ficha), Mi cocina, lista de la compra y Ajustes.

## Accesibilidad
- Foco inicial en la opción segura, Tab dentro del diálogo, Escape y clic fuera para cancelar y retorno del foco al cerrar.

## Corregido
- Plurales en el resumen de importación y al vaciar la lista.

# Cambios

## v2.1.1 — Ajustes de alineación y etiquetas más limpias

## Cambiado
- Ajustes: «Otros alimentos» y «No me gusta» son dos tarjetas gemelas con las filas alineadas. El selector «Alergia / Intolerancia» pasa a la cabecera.
- Recetas y Mis creaciones: las tarjetas ya no muestran etiquetas de lo que no te gusta (para eso está el filtro). Se mantienen alérgenos, intolerancias y «Revisa etiquetas».

## Corregido
- Leyenda del laboratorio y de Mi cocina: todas las entradas en la misma línea, centradas y con la misma separación.

# Cambios

## v2.1.0 — Alérgenos en Ajustes, como en las cartas de los restaurantes

## Cambiado
- Alergias e intolerancias sobre los 14 alérgenos oficiales (Reglamento UE 1169/2011), cada uno con su icono y descripción. «Lácteos» incluye la lactosa (como intolerancia aparece «Lactosa»); el marisco se divide en Crustáceos y Moluscos, como en la normativa.
- Las restricciones se configuran en Ajustes, en una sección propia: 14 alérgenos, otros alimentos y «No me gusta». Enlaces desde Recetas, Inicio y el pie.
- Explorador de ingredientes: solo un aviso con el icono del alérgeno cuando hay conflicto.
- Ficha de receta: alérgenos como fila de iconos, al estilo de una carta.
- Conversión automática de las restricciones guardadas por ingrediente a su alérgeno.

## Quitado
- Botón 🛡️ de la cabecera, editor de Mi cocina y botones de restricción del explorador.

# Cambios

## v2.0.0 — Alergias, intolerancias y descartes

Fase 3. Solera tiene en cuenta lo que no puedes o no quieres comer en toda la app.

## Añadido
- Tres niveles de restricción: ⛔ alergia y ⚠ intolerancia (la receta deja de ser apta) y 🚫 no me gusta (se avisa). Alergias e intolerancias admiten los 14 alérgenos de declaración obligatoria o ingredientes concretos.
- 🔎 «Revisa la etiqueta» para trazas y productos propios sin datos.
- Editor en Mi cocina, indicador 🛡️ en la cabecera y botones de restricción en el explorador de ingredientes.
- Recetas: «Solo recetas aptas para mí» (por defecto) y «Ocultar las que llevan algo que no me gusta», con contador de ocultas y botón «Mostrar». Tarjetas no aptas marcadas con el motivo.
- Ficha: aviso «No apta para ti» con sustituir o quitar, y bloque de alérgenos siempre visible.
- Laboratorio: nunca propone ingredientes restringidos; confirmación al añadirlos a mano.
- Lista de la compra e Inicio respetan las restricciones.

## Reglas
- Solo cuentan los ingredientes que se usan. Los opcionales restringidos se desmarcan solos y la receta sigue siendo apta.
- «Lo que tengo» ordena primero las recetas aptas.
- Las restricciones se incluyen en la copia de seguridad (mismo archivo).

# Cambios

## v1.5.4 — Estilo de cocina y alineación de las tarjetas

## Añadido
- Estilo de cocina en cada receta (Española y andaluza, Mediterránea, Asiática, Americana, Francesa y De diario), definido en `data/cuisines.js`.
- Filtro «Estilo de cocina» en Recetas, debajo de «Tiempo activo máximo».

## Cambiado
- Las tarjetas muestran el estilo de cocina en lugar del origen. El origen concreto se mantiene en la ficha; los genéricos ya no se muestran.
- La búsqueda también encuentra por estilo.

## Corregido
- Estilo, tiempo y dificultad alineados en las tarjetas, en las vistas de 2 y 4 columnas.
- La línea de datos queda a la misma altura en todas las tarjetas de una fila.

# Cambios

## v1.5.3 — Orden correcto en «Lo que tengo»

### Corregido
- El orden «Lo que tengo» de Recetas solo contaba los ingredientes que faltan e ignoraba los utensilios, así que una receta con todos los ingredientes pero sin el utensilio necesario aparecía delante de las que sí se pueden hacer. Ahora el orden usa la misma cuenta que la etiqueta de la tarjeta (ingredientes esenciales y utensilios): primero «✓ Puedes hacerla», después «Faltan 1», «Faltan 2», «Faltan 3»… Dentro de cada grupo, la más rápida primero y, a igual tiempo, por nombre.

# Cambios

## v1.5.2 — Quitar pasos, utensilios en desplegable y vista de 2 o 4 columnas

## Añadido
- Quitar pasos en «✎ Editar» (✕ en cada paso). Los pasos originales se recuperan con «↺ Recuperar los pasos quitados»; su tiempo se descuenta de la cocción. La receta conserva al menos un paso.
- Vista de Recetas en ordenador: cuadrícula de 2 o 4 columnas, con tarjetas compactas en la vista de 4. La elección se recuerda.

## Cambiado
- «Que use» pasa a ser un desplegable como «Con estos ingredientes», con los utensilios elegidos como chips.

## Corregido
- Editar un paso después de quitar otro podía modificar el paso equivocado.

# Cambios

## v1.5.1 — Quitar opcionales, dificultad editable y filtro de dificultad

## Añadido
- En «✎ Editar», los ingredientes opcionales también se pueden quitar del todo. Conviven con el desmarcado: desmarcar no cuenta como cambio; quitar sí, y el ingrediente desaparece de la versión guardada. Se recupera desde «Quitados».
- Dificultad editable en «✎ Editar»: «−» y «+» junto a las bolitas, entre 1 y 3. Se guarda con tu versión.
- Filtro de dificultad en Recetas: Fácil, Medio y Difícil, con sus bolitas. Combinables.

## Cambiado
- Las versiones de receta guardan su propia dificultad; las anteriores toman la de la receta original.

# Cambios

## v1.5.0 — Sustituciones y versiones de recetas

Fase 2c. Las recetas oficiales se mantienen intactas; cualquier modificación se guarda como versión propia en Mis creaciones.

## Añadido
- Ingredientes opcionales: no cuentan para «Puedes hacerla ya» ni «Faltan N». A la lista solo van los opcionales marcados.
- Sustituciones (⇄) agrupadas en directas y con ajustes. Ajustan cantidades, el texto de los pasos y los tiempos de cocción. Se pueden deshacer una a una.
- Modo edición: cantidades, quitar y añadir ingredientes, editar y añadir pasos.
- «Tu versión»: el primer cambio convierte la ficha en una versión propia que se guarda en Mis creaciones. «Añadir a la lista» con cambios guarda y añade a la vez.
- Aviso al salir con cambios sin guardar.
- Mis creaciones distingue platos del taller y versiones de recetas («Basada en…», con enlace a la original).
- Cálculo de alérgenos preparado para la fase 3 (solo esenciales y opcionales marcados).

## Cambiado
- Opcionales marcados en las 27 recetas oficiales (lista en CHANGELOG.md).
- Cuatro pasos oficiales reformulados para que las sustituciones se lean bien.
- Ficha de receta en `js/recipe.js` y `css/recipe.css`.
- Copia de seguridad formato 4, compatible con copias anteriores.

# Cambios

## v1.4.2 — Taller creativo más grande

## Cambiado
- El taller creativo mide como máximo dos veces el alto de la pantalla (antes, una). Por encima de ese límite, el contenido de la etapa se desplaza por dentro.
- Al llegar al principio o al final del taller, el scroll continúa con la página también en escritorio.
- El taller deja de quedarse fijo al hacer scroll en escritorio; el explorador sigue acompañando.

# Cambios

## v1.4.1 — Ajustes taller creativo

Ajustes de usabilidad sobre la v1.4.0. Cierra la fase 2b.

## Cambiado
- El taller creativo tiene scroll propio, independiente del de la página: título y etapas fijos, solo se desplaza el contenido de la etapa.
- El scroll del taller se conserva al añadir o quitar ingredientes y vuelve al principio al cambiar de etapa.
- En móvil, al llegar al final del taller el gesto continúa con la página.
- Mis creaciones: botones «🧺 Añadir», «Editar» y «Borrar». «Añadir» lleva a la lista de la compra lo que falta para ese plato; «Abrir» pasa a llamarse «Editar».
- Las tarjetas de Mis creaciones muestran las raciones.

# Cambios

## v1.4.0 — Taller creativo del laboratorio

Fase 2b. El laboratorio pasa de generar ideas sueltas a construir platos completos, siguiendo el método de trabajo de elBulli: producto, asociación, técnica y concepto, y ficha.

## Añadido
- Taller creativo en cuatro etapas: Producto, Asociar, Técnica y Ficha.
- Ingrediente de partida por búsqueda, desde tu cocina, con «Sorpréndeme» o con «＋ Al taller» desde el explorador.
- Seis huecos (proteína, base, verduras, salsa o perfil, aromáticos, toque final) con propuestas por afinidad y por lo que tienes en casa. Las cantidades recomendadas son orientativas: cualquier ingrediente puede ir en cualquier hueco.
- Atajos de sabor combinables y aviso de contrastes.
- Técnica propuesta por componente, modificable.
- Ocho conceptos creativos aplicados al plato: clásico, asociación, cambio de técnica, dos texturas, dulce-salado, adaptación, deconstrucción y minimalismo.
- Ficha con nombre automático editable, raciones, cantidades orientativas, pasos generados y editables, valoración y cuaderno de cata.
- Añadir a la lista de la compra lo que falta en casa.
- Mis creaciones: guardar, reabrir, editar y borrar platos.
- Unos 170 pares de afinidad nuevos entre ingredientes (375 en total).

## Cambiado
- Los métodos del generador de ideas pasan a ser los conceptos creativos del taller.
- En escritorio, el explorador acompaña al taller al hacer scroll.
- Copia de seguridad formato 3: un único archivo que incluye las creaciones. Compatible con copias anteriores.

## Corregido
- Panel del laboratorio en azul claro con tema automático y sistema en modo oscuro.

# Cambios

## v1.3.1 — Filtros de ingredientes y Mi cocina por categorías

### Añadido
- Barra de filtros bajo «Todos los ingredientes»: búsqueda por nombre o sinónimo y desplegable de categorías con el color de cada familia y el número de ingredientes.
- Desplegable propio, accesible por teclado (flechas, Inicio, Fin, Intro, Escape y escritura de las primeras letras) y con lector de pantalla.
- Mensaje cuando ningún ingrediente coincide con el filtro.
- Categoría opcional para los productos propios de Mi cocina. Los que no la tienen se agrupan en «Mis productos».

### Cambiado
- Mi cocina se organiza con las mismas categorías y en el mismo orden que el mapa de ingredientes, con la misma barra de filtros. Antes se organizaba por secciones del súper.
- La lista de la compra sigue ordenándose por secciones del súper.
- Nuevo texto de presentación en Ingredientes y laboratorio.

## v1.3.0 — Modelo de ingredientes y relaciones culinarias (fase 2a)

### Añadido
- Nuevo modelo de datos de ingredientes: papel en el plato, grupo culinario, sustitutos, alérgenos, producto elaborado, conservación aproximada, envase habitual y equivalencias de unidades.
- 16 ingredientes nuevos (86 en total) y familias «Legumbres y proteína vegetal» y «Frutos secos».
- Sustituciones con sentido culinario, directas o con ajustes, con proporción, cambio de tiempo y nota.
- Alérgenos (14 de declaración obligatoria en la UE): «contiene» y «puede contener».
- Capa de consulta de relaciones entre ingredientes.
- Sinónimos de ingredientes al añadir productos.
- Versión visible en Datos y ajustes.

### Cambiado
- La lista de la compra suma un mismo ingrediente aunque llegue en unidades distintas.
- Mi cocina no duplica productos que ya existen en el catálogo.
- Formato de datos y de copia de seguridad v2, con migración automática.

### Corregido
- En móvil, el menú inferior saltaba a la parte superior al hacer scroll.

## v1.2.2 — Ajustes
- Las tarjetas de «Tres caminos» no aparecían en Chrome y Edge.
- Red de seguridad para que ninguna animación de entrada deje contenido oculto.
- Aviso «¡Estamos cocinando algo nuevo!» bajo el menú de navegación.

## v1.2.0 — Estabilidad y responsive
- Correcciones de navegación, favoritas, temporizadores y lista de la compra.
- Importación de copias con validación y confirmación.
- Responsive: una columna en móvil, menú inferior con seis secciones, filtros plegables.
