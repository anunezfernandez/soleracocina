/* ==========================================================
   Solera · Datos del taller creativo (laboratorio)

   El taller sigue el método de trabajo de elBulli adaptado a casa:
   1. Producto     → se parte de un ingrediente.
   2. Asociar      → se combinan productos por afinidad (o por contraste).
   3. Técnica y concepto → se decide cómo se cocina cada parte y,
                     si se quiere, se aplica un concepto creativo.
   4. Ficha        → se documenta el plato: ingredientes, pasos y notas de cata.

   Todo lo que hay aquí son RECOMENDACIONES. El usuario puede añadir
   cualquier ingrediente a cualquier hueco y en la cantidad que quiera.
   ========================================================== */
window.SOLERA = window.SOLERA || {};

/* ---------- Huecos del plato ----------
   rec: número habitual de elementos [mínimo, máximo]. Es orientativo:
   superar el máximo solo muestra un aviso suave. */
SOLERA.labSlots = [
  { id: 'proteina', name: 'Proteína principal',      icon: '🍗', roles: ['proteina'], rec: [0, 1], hint: 'Vacío = plato vegetal.' },
  { id: 'base',     name: 'Base o acompañamiento',   icon: '🍚', roles: ['base'],     rec: [0, 1], hint: 'Lo que sostiene el plato.' },
  { id: 'verdura',  name: 'Verduras y complementos', icon: '🥬', roles: ['verdura'],  rec: [1, 3], hint: 'Color, textura y frescor.' },
  { id: 'salsa',    name: 'Salsa o perfil de sabor', icon: '🥫', roles: ['salsa'],    rec: [1, 2], hint: 'Mezcla con libertad: tomate y nata, soja y miel…' },
  { id: 'aroma',    name: 'Aromáticos y especias',   icon: '🧄', roles: ['aroma'],    rec: [1, 3], hint: 'La base de sabor del sofrito.' },
  { id: 'toque',    name: 'Toque final',             icon: '🌿', roles: ['toque'],    rec: [0, 2], hint: 'Lo que se añade al servir.' }
];

/* ---------- Atajos de sabor ----------
   Añaden varios ingredientes de golpe. No son cerrados: se pueden combinar
   entre sí y quitar o añadir lo que se quiera después. */
SOLERA.labProfiles = [
  { id: 'mediterraneo', name: 'Mediterráneo', icon: '🫒', ings: ['tomate_triturado', 'ajo', 'albahaca', 'oregano'] },
  { id: 'cremoso',      name: 'Cremoso',      icon: '🥛', ings: ['nata', 'cebolla', 'pimienta'] },
  { id: 'curry',        name: 'Curry',        icon: '🍛', ings: ['curry', 'leche_coco', 'cebolla', 'jengibre'] },
  { id: 'asiatico',     name: 'Asiático',     icon: '🥢', ings: ['soja', 'jengibre', 'miel', 'sesamo', 'cebolleta'] },
  { id: 'andaluz',      name: 'Andaluz',      icon: '☀️', ings: ['pimenton', 'ajo', 'vinagre', 'aceite'] },
  { id: 'mexicano',     name: 'Mexicano',     icon: '🌮', ings: ['lima', 'comino', 'cilantro', 'guindilla'] },
  { id: 'yogur_limon',  name: 'Yogur y limón',icon: '🍋', ings: ['yogur', 'limon', 'eneldo', 'comino'] },
  { id: 'ajillo',       name: 'Al ajillo',    icon: '🧄', ings: ['ajo', 'guindilla', 'perejil', 'aceite'] }
];

/* ---------- Conceptos creativos ----------
   Métodos de creatividad aplicados al plato en construcción. */
SOLERA.labConcepts = [
  { id: 'clasico',        name: 'Clásico',           icon: '🍽️', desc: 'Sin concepto: el plato tal como lo has combinado.' },
  { id: 'asociacion',     name: 'Asociación',        icon: '🔗', desc: 'Busca un ingrediente que conecte con varios de los que ya tienes.' },
  { id: 'tecnica',        name: 'Cambio de técnica', icon: '🔥', desc: 'Cocina el ingrediente principal de una forma distinta a la habitual.' },
  { id: 'textura',        name: 'Dos texturas',      icon: '🫧', desc: 'Un mismo ingrediente servido de dos maneras: en crema y crujiente.' },
  { id: 'dulcesalado',    name: 'Dulce-salado',      icon: '🍯', desc: 'Un contrapunto dulce que sorprenda sin tapar el plato.' },
  { id: 'adaptacion',     name: 'Adaptación',        icon: '🌍', desc: 'Lleva el plato a otra cocina cambiando sus aromas.' },
  { id: 'deconstruccion', name: 'Deconstrucción',    icon: '🧩', desc: 'Cada componente se prepara y se sirve por separado en el mismo plato.' },
  { id: 'minimalismo',    name: 'Minimalismo',       icon: '◯',  desc: 'Quédate con lo esencial: menos ingredientes, más protagonismo.' }
];

/* Cocinas para el concepto «Adaptación» */
SOLERA.labKits = {
  'Andalucía': ['aceite', 'ajo', 'pimenton', 'vinagre'],
  'Japón': ['soja', 'jengibre', 'sesamo', 'cebolleta'],
  'México': ['lima', 'cilantro', 'comino', 'guindilla'],
  'India': ['curry', 'yogur', 'cilantro', 'jengibre'],
  'Italia': ['queso_curado', 'albahaca', 'ajo', 'aceite'],
  'Magreb': ['comino', 'canela', 'limon', 'pimenton']
};

/* ---------- Afinidades adicionales ----------
   «Afinidad» = dos ingredientes que suelen funcionar juntos en cocina.
   Estos pares completan las listas «Combina con» de cada ingrediente
   (se aplican en los dos sentidos). Son la base de las recomendaciones. */
SOLERA.pairsExtra = [
  ['pollo','champinones'],['pollo','arroz'],['pollo','cuscus'],['pollo','pimiento'],['pollo','cebolla'],['pollo','yogur'],['pollo','nata'],
  ['pollo','tomate_triturado'],['pollo','espinacas'],['pollo','calabacin'],['pollo','leche_coco'],['pollo','jengibre'],['pollo','pimenton'],
  ['pollo','patata'],['pollo','brocoli'],['pollo','almendra'],['pollo','mostaza'],['pollo','tortillas'],['pollo','romero'],
  ['pavo','espinacas'],['pavo','quinoa'],['pavo','boniato'],['pavo','yogur'],['pavo','nata'],['pavo','calabacin'],['pavo','arroz'],
  ['cerdo','patata'],['cerdo','boniato'],['cerdo','mostaza'],['cerdo','miel'],['cerdo','ajo'],['cerdo','pimiento'],['cerdo','soja'],['cerdo','jengibre'],['cerdo','cebolla'],
  ['ternera_picada','tomate_triturado'],['ternera_picada','pasta'],['ternera_picada','ajo'],['ternera_picada','comino'],['ternera_picada','pimiento'],
  ['ternera_picada','berenjena'],['ternera_picada','champinones'],['ternera_picada','tortillas'],
  ['salmon','espinacas'],['salmon','quinoa'],['salmon','arroz'],['salmon','eneldo'],['salmon','yogur'],['salmon','brocoli'],['salmon','aguacate'],['salmon','patata'],['salmon','sesamo'],
  ['merluza','espinacas'],['merluza','tomate_triturado'],['merluza','pimiento'],['merluza','aceite'],['merluza','calabacin'],['merluza','nata'],
  ['gambas','pasta'],['gambas','arroz'],['gambas','pimenton'],['gambas','tomate_triturado'],['gambas','aguacate'],['gambas','leche_coco'],['gambas','cilantro'],['gambas','calabacin'],['gambas','lima'],
  ['tofu','arroz'],['tofu','brocoli'],['tofu','fideos'],['tofu','champinones'],['tofu','cacahuete'],['tofu','leche_coco'],['tofu','pimiento'],['tofu','zanahoria'],['tofu','miel'],
  ['huevo','espinacas'],['huevo','champinones'],['huevo','tomate_triturado'],['huevo','pimiento'],['huevo','calabacin'],['huevo','aguacate'],['huevo','pan'],['huevo','arroz'],
  ['garbanzos','tomate_triturado'],['garbanzos','pimenton'],['garbanzos','cuscus'],['garbanzos','yogur'],['garbanzos','curry'],['garbanzos','leche_coco'],['garbanzos','berenjena'],['garbanzos','zanahoria'],['garbanzos','ajo'],
  ['lentejas','arroz'],['lentejas','curry'],['lentejas','leche_coco'],['lentejas','tomate_triturado'],['lentejas','pimenton'],['lentejas','boniato'],
  ['arroz','pimiento'],['arroz','champinones'],['arroz','tomate_triturado'],['arroz','zanahoria'],['arroz','cebolla'],['arroz','leche_coco'],['arroz','cebolleta'],['arroz','cacahuete'],
  ['pasta','champinones'],['pasta','nata'],['pasta','espinacas'],['pasta','calabacin'],['pasta','brocoli'],['pasta','tomate_triturado'],
  ['cuscus','pimiento'],['cuscus','zanahoria'],['cuscus','yogur'],
  ['quinoa','calabacin'],['quinoa','pimiento'],['quinoa','pepino'],['quinoa','garbanzos'],
  ['patata','yogur'],['patata','ajo'],
  ['boniato','espinacas'],['boniato','garbanzos'],['boniato','comino'],['boniato','cilantro'],
  ['champinones','soja'],['champinones','cebolla'],['champinones','espinacas'],['champinones','queso_curado'],['champinones','pimienta'],
  ['espinacas','nata'],['espinacas','pasta'],['espinacas','queso_curado'],
  ['calabacin','pimiento'],['calabacin','cebolla'],['calabacin','yogur'],['calabacin','berenjena'],
  ['berenjena','pimiento'],['berenjena','ajo'],['berenjena','cebolla'],['berenjena','soja'],
  ['brocoli','sesamo'],['zanahoria','cilantro'],
  ['tomate_triturado','albahaca'],['tomate_triturado','oregano'],['tomate_triturado','cebolla'],['tomate_triturado','pimiento'],['tomate_triturado','nata'],['tomate_triturado','pimenton'],
  ['nata','pimienta'],['nata','queso_curado'],
  ['yogur','limon'],['yogur','ajo'],
  ['leche_coco','cilantro'],['leche_coco','zanahoria'],['leche_coco','boniato'],
  ['soja','cebolleta'],['soja','brocoli'],['soja','arroz'],
  ['curry','cebolla'],['curry','espinacas'],
  ['pimenton','cebolla'],['pimenton','aceite'],
  ['cacahuete','cilantro'],['cacahuete','fideos'],
  ['queso_curado','albahaca'],['limon','perejil'],['aguacate','cilantro'],['jengibre','lima'],['jengibre','ajo']
];

/* ---------- Ración orientativa por persona ----------
   [cantidad, unidad]. 0 = al gusto. Si un ingrediente no aparece,
   se usa la ración por defecto de su papel en el plato. */
SOLERA.labPortions = {
  pollo: [150, 'g'], pavo: [150, 'g'], cerdo: [150, 'g'], ternera_picada: [125, 'g'], salmon: [1, 'lomo'], merluza: [150, 'g'],
  gambas: [100, 'g'], atun: [1, 'lata'], tofu: [125, 'g'], huevo: [2, 'ud'], garbanzos: [130, 'g'], lentejas: [130, 'g'],
  bacon: [40, 'g'], jamon_serrano: [30, 'g'], jamon_york: [50, 'g'], salchichas: [2, 'ud'],
  arroz: [75, 'g'], pasta: [90, 'g'], cuscus: [70, 'g'], quinoa: [70, 'g'], fideos: [80, 'g'], patata: [250, 'g'], boniato: [250, 'g'],
  pan: [60, 'g'], pan_molde: [2, 'ud'], pan_burger: [1, 'ud'], tortillas: [2, 'ud'],
  cebolla: [0.5, 'ud'], tomate: [1, 'ud'], pimiento: [0.5, 'ud'], pepino: [0.5, 'ud'], aguacate: [0.5, 'ud'], espinacas: [60, 'g'], champinones: [100, 'g'],
  nata: [60, 'ml'], leche_coco: [80, 'ml'], tomate_triturado: [100, 'g'], tomate_frito: [70, 'g'], yogur: [0.5, 'ud'], soja: [1, 'cda'], miel: [1, 'cdta'],
  mostaza: [1, 'cdta'], caldo: [100, 'ml'], tahini: [15, 'g'], queso_crema: [30, 'g'], cacahuete: [15, 'g'],
  ajo: [1, 'diente'], jengibre: [5, 'g'],
  queso_curado: [15, 'g'], almendra: [15, 'g'], mozzarella: [60, 'g'], queso_lonchas: [30, 'g'], limon: [0.25, 'ud'], lima: [0.25, 'ud']
};
SOLERA.labPortionByRole = { proteina: [150, 'g'], base: [80, 'g'], verdura: [100, 'g'] };

/* Nombres cortos para titular los platos */
SOLERA.labShort = {
  pollo: 'pollo', pavo: 'pavo', cerdo: 'cerdo', ternera_picada: 'ternera', salmon: 'salmón', merluza: 'merluza', gambas: 'gambas', atun: 'atún',
  huevo: 'huevo', garbanzos: 'garbanzos', lentejas: 'lentejas', tofu: 'tofu', bacon: 'bacon', jamon_serrano: 'jamón', jamon_york: 'jamón cocido',
  arroz: 'arroz', pasta: 'pasta', cuscus: 'cuscús', quinoa: 'quinoa', patata: 'patatas', boniato: 'boniato', fideos: 'fideos', pan: 'pan', tortillas: 'tortillas',
  tomate_triturado: 'tomate', tomate_frito: 'tomate', nata: 'nata', leche_coco: 'coco', yogur: 'yogur', soja: 'soja', curry: 'curry', pimenton: 'pimentón',
  champinones: 'champiñones', espinacas: 'espinacas', pimiento: 'pimiento', calabacin: 'calabacín', berenjena: 'berenjena', brocoli: 'brócoli',
  zanahoria: 'zanahoria', cebolla: 'cebolla', tomate: 'tomate', aguacate: 'aguacate', queso_curado: 'queso', queso_crema: 'queso crema', miel: 'miel',
  mostaza: 'mostaza', caldo: 'caldo', tahini: 'tahini', cacahuete: 'cacahuete', almendra: 'almendra'
};
/* Cómo se nombra la salsa cuando solo hay un ingrediente en ese hueco */
SOLERA.labSauceWord = {
  curry: 'al curry', soja: 'a la soja', yogur: 'con yogur', nata: 'a la crema', pimenton: 'al pimentón', miel: 'a la miel', mostaza: 'a la mostaza',
  leche_coco: 'al coco', tomate_triturado: 'con tomate', tomate_frito: 'con tomate', caldo: 'en caldo', tahini: 'con tahini', cacahuete: 'con cacahuete'
};

/* ---------- Preparación por grupo culinario ----------
   tech: técnica por defecto ('' = sin técnica de la escuela)
   note: cómo se prepara cuando no hay técnica o como matiz
   min:  minutos orientativos */
SOLERA.labPrep = {
  ave:              { tech: 'maillard', min: 7,  note: 'en dados o tiras' },
  cerdo:            { tech: 'maillard', min: 8,  note: 'en dados o filetes finos' },
  vacuno:           { tech: 'maillard', min: 6,  note: 'desmenuzándola mientras se dora' },
  curado:           { tech: 'maillard', min: 4,  note: 'sin aceite, hasta que suelte la grasa' },
  fiambre:          { tech: 'maillard', min: 3,  note: '' },
  pescado_graso:    { tech: 'asar',     min: 9,  note: '' },
  pescado_blanco:   { tech: 'maillard', min: 4,  note: 'a la plancha, por la piel primero' },
  marisco:          { tech: 'maillard', min: 2,  note: 'salteado a fuego fuerte' },
  conserva_pescado: { tech: '',         min: 0,  note: 'Escurre y añade al final, sin cocinar.' },
  huevo:            { tech: 'escalfar', min: 3,  note: '' },
  legumbre:         { tech: '',         min: 5,  note: 'Escúrrelas y añádelas a la salsa solo para calentarlas.' },
  soja_derivado:    { tech: 'maillard', min: 6,  note: 'prensado 15 min y en dados' },
  cereal:           { tech: 'absorcion',min: 12, note: '' },
  pasta:            { tech: '',         min: 10, note: 'Cuece en agua abundante con sal el tiempo que indique el paquete.' },
  tuberculo:        { tech: 'asar',     min: 20, note: 'en dados' },
  pan:              { tech: '',         min: 3,  note: 'Tuesta o calienta en la sartén seca.' },
  hortaliza:        { tech: 'maillard', min: 6,  note: 'salteada a fuego fuerte' },
  hoja:             { tech: '',         min: 1,  note: 'Saltea un minuto al final, solo hasta que se ablande.' },
  seta:             { tech: 'maillard', min: 6,  note: 'en láminas' },
  aromatico:        { tech: 'sofreir',  min: 8,  note: '' },
  fruta:            { tech: '',         min: 0,  note: 'En crudo, en láminas o machacado con sal.' },
  encurtido:        { tech: '',         min: 0,  note: 'En crudo, picado.' }
};
/* Excepciones por ingrediente dentro de un grupo */
SOLERA.labPrepById = {
  cuscus: { tech: '', min: 5, note: 'Hidrata con el mismo volumen de agua o caldo hirviendo, tapa 5 minutos y suelta con un tenedor.' },
  quinoa: { tech: '', min: 14, note: 'Lávala y cuécela 12-15 minutos en el doble de agua; escurre.' },
  fideos: { tech: '', min: 3, note: 'Cuécelos según el paquete y escúrrelos.' },
  tortillas: { tech: '', min: 1, note: 'Calienta en la sartén seca.' },
  boniato: { tech: 'asar', min: 18, note: 'en dados, a 190 °C' }
};

/* Frase por técnica para los pasos orientativos */
SOLERA.labTechStep = {
  maillard:  'Dora en sartén muy caliente con un hilo de aceite, sin mover al principio',
  asar:      'Asa en el horno o la airfryer a 200 °C, dando la vuelta a mitad',
  confitar:  'Confita en aceite abundante a fuego bajo, sin que llegue a dorarse',
  freir:     'Fríe en aceite caliente (170-180 °C) y escurre sobre papel',
  marinar:   'Marina con parte de la salsa y los aromáticos al menos 30 minutos; después dora en sartén',
  glasear:   'Dora y, al final, glasea con la salsa hasta que quede brillante',
  escalfar:  'Escalfa en líquido a punto de hervir, sin borbotones',
  cuajar:    'Cuaja a fuego medio y retira un poco antes de que esté hecho',
  sofreir:   'Sofríe a fuego medio-bajo hasta que esté tierno',
  absorcion: 'Cuece con la cantidad justa de líquido, tapado, y deja reposar 10 minutos',
  emulsion:  'Liga con la salsa batiendo con un poco de grasa o agua de cocción',
  infusionar:'Infusiona en el líquido caliente y deja reposar tapado',
  bechamel:  'Liga con un roux de mantequilla y harina',
  desglasar: 'Dora y desglasa la sartén con un chorrito de caldo o agua para hacer la salsa'
};
/* Minutos orientativos cuando el usuario cambia la técnica por defecto */
SOLERA.labTechMin = { maillard: 6, asar: 15, confitar: 15, freir: 5, marinar: 36, glasear: 8, escalfar: 3, cuajar: 4, sofreir: 8, absorcion: 22, emulsion: 2, infusionar: 10, bechamel: 6, desglasar: 7 };
