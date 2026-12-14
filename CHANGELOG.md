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

## v0.2.2 — Ajustes
- Las tarjetas de «Tres caminos» no aparecían en Chrome y Edge.
- Red de seguridad para que ninguna animación de entrada deje contenido oculto.
- Aviso «¡Estamos cocinando algo nuevo!» bajo el menú de navegación.

## v0.2.0 — Estabilidad y responsive
- Correcciones de navegación, favoritas, temporizadores y lista de la compra.
- Importación de copias con validación y confirmación.
- Responsive: una columna en móvil, menú inferior con seis secciones, filtros plegables.
