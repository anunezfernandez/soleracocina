# Cambios

## v1.3.1 — Filtros de ingredientes y Mi cocina por categorías (fase 2a)

## Añadido
- Barra de filtros bajo «Todos los ingredientes»: búsqueda por nombre o sinónimo y desplegable de categorías con el color de cada familia y su número de ingredientes.
- Desplegable propio, accesible por teclado (flechas, Inicio, Fin, Intro, Escape y escritura de las primeras letras) y compatible con lector de pantalla.
- Contador de resultados y aviso cuando ningún ingrediente coincide.
- Categoría opcional para los productos propios. Los que no la tienen se agrupan en «Mis productos».

## Cambiado
- Mi cocina se organiza con las mismas categorías y en el mismo orden que el mapa de ingredientes, con la misma barra de filtros (antes, por secciones del súper).
- La búsqueda de Mi cocina pasa de la cabecera a la barra de filtros.
- La lista de la compra sigue ordenándose por secciones del súper.
- Nuevo texto de presentación en Ingredientes y laboratorio.

## Compatibilidad
- Sin cambios en el formato de datos ni de copia de seguridad. Los productos propios existentes aparecen en «Mis productos».

# Cambios

## v1.3.0 — Modelo de ingredientes y relaciones culinarias (fase 2a)

### Añadido
- Nuevo modelo de datos de ingredientes. Cada ingrediente indica su papel en el plato (proteína, base, verdura, salsa o perfil, aromático, toque final), su grupo culinario, los sustitutos con sentido culinario, los alérgenos, si es un producto elaborado, la conservación aproximada, el envase habitual y las equivalencias de unidades.
- 16 ingredientes nuevos: pavo, tofu, merluza, lentejas, champiñones, espinacas, calabacín, berenjena, brócoli, zanahoria, boniato, cuscús, quinoa, leche de coco, almendra y cacahuete (86 en total).
- Familias nuevas en el mapa de ingredientes: «Legumbres y proteína vegetal» y «Frutos secos».
- Sustituciones definidas para las proteínas, bases, salsas y verduras principales. Cada una indica si es directa o requiere ajustes, la proporción, el cambio en el tiempo de cocción y una nota explicativa.
- Alérgenos de los 14 de declaración obligatoria en la UE, distinguiendo lo que el ingrediente contiene de lo que puede contener según marca. Los productos elaborados quedan marcados para revisar siempre la etiqueta.
- Capa de consulta de relaciones entre ingredientes: sustitutos, ingredientes del mismo grupo, ingredientes por papel en el plato, alérgenos por receta, perecederos y conversión de unidades. Es la base del constructor de platos, las sustituciones en recetas, las restricciones alimentarias y los menús.
- Sinónimos de ingredientes: «batata», «champiñón», «cous cous», «beicon», «maní», etc. se reconocen al añadir productos.
- Número de versión visible en Datos y ajustes, para comunicar errores.

### Cambiado
- La lista de la compra suma un mismo ingrediente aunque las recetas usen unidades distintas (por ejemplo, tomate en gramos y en unidades, o aceite en ml y en cucharadas).
- Al añadir un producto propio en Mi cocina que ya existe en el catálogo (también por sinónimo), se marca el existente en lugar de crear un duplicado.
- Garbanzos pasan a la familia «Legumbres y proteína vegetal».
- Formato de datos guardados v2 y formato de copia de seguridad v2. Incluyen ya los espacios para preferencias alimentarias y la selección del laboratorio.

### Migración automática
- Los datos de versiones anteriores se convierten solos al abrir la aplicación. No hay que hacer nada.
- Los productos propios que ahora existen en el catálogo (por ejemplo, «Espinacas») se sustituyen por el ingrediente oficial en la despensa y en la lista de la compra.
- Las copias de seguridad anteriores siguen pudiéndose importar. Una copia de una versión futura se rechaza con un aviso.

### Corregido
- En móvil, al hacer scroll, el menú inferior saltaba a la parte superior de la pantalla.

## v1.2.2 — Ajustes
- Las tarjetas de «Tres caminos» no aparecían en Chrome y Edge.
- Red de seguridad para que ninguna animación de entrada deje contenido oculto.
- Las tres tarjetas ocupan todo el ancho en escritorio.
- Eliminado el contorno azul al cambiar de sección.
- Aviso «¡Estamos cocinando algo nuevo!» bajo el menú de navegación.

## v1.2.0 — Estabilidad y responsive
- Corregidos los enlaces internos, la inclinación 3D de tarjetas, favoritas en portada, temporizadores que se perdían en la ficha de receta, parpadeo de tarjetas y pastilla del menú.
- Lista de la compra sin duplicados entre productos manuales y de recetas; unidades en plural.
- Importación de copias con validación, resumen y confirmación.
- Responsive: una columna en móvil, menú inferior con las seis secciones, filtros plegables, ficha de receta ajustada a la pantalla, sin scroll horizontal.
