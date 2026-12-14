/* ==========================================================
   Solera · Ingredientes y relaciones culinarias (modelo v2)

   Cada ingrediente:
     id, name, fam (familia del mapa), section (sección del súper),
     flavor (perfil), pairs (combina con), contrast (contrasta con)
   y además:
     star      básico recomendado
     roles     papel que puede cumplir en un plato (ver SOLERA.roles)
     group     grupo culinario (ver SOLERA.groups)
     al        alérgenos que CONTIENE (14 de declaración obligatoria en la UE)
     may       alérgenos que PUEDE contener según marca o trazas habituales
     compound  producto elaborado: su composición depende del fabricante.
               Solera nunca lo considerará «sin alérgenos» sin leer la etiqueta.
     subs      sustitutos: [id, proporción, encaje, nota, factor de tiempo]
               proporción 0 = la cantidad depende de la receta
               encaje 1 = directa · 2 = con ajustes
               factor de tiempo: multiplica el tiempo de cocción (1 = igual)
     shelf     días aproximados de conservación tras la compra
     pack      [cantidad, unidad, precio orientativo €] del envase habitual
     eq        equivalencias a la unidad del envase: { ud: 150 } = 1 ud son 150 g.
               Si el envase es en ml, cda (15 ml) y cdta (5 ml) se convierten solas.
     alias     otros nombres con los que el usuario puede escribirlo

   Precios y días de conservación son ORIENTATIVOS (España, 2026).
   Los alérgenos reflejan la composición habitual; la etiqueta del producto
   comprado es siempre la referencia.
   ========================================================== */
window.SOLERA = window.SOLERA || {};

SOLERA.families = {
  basicos:   { name: 'Básicos',            hue: 38 },
  aromaticos:{ name: 'Aromáticos',         hue: 28 },
  hierbas:   { name: 'Hierbas frescas',    hue: 95 },
  especias:  { name: 'Especias',           hue: 18 },
  acidos:    { name: 'Ácidos y cítricos',  hue: 55 },
  dulces:    { name: 'Dulces',             hue: 42 },
  lacteos:   { name: 'Lácteos y huevo',    hue: 48 },
  carnes:    { name: 'Carnes',             hue: 8 },
  mar:       { name: 'Del mar',            hue: 205 },
  legumbres: { name: 'Legumbres y proteína vegetal', hue: 70 },
  hidratos:  { name: 'Pan, pasta y grano', hue: 34 },
  verduras:  { name: 'Huerta',             hue: 110 },
  frutas:    { name: 'Fruta',              hue: 25 },
  frutos_secos: { name: 'Frutos secos',    hue: 30 },
  umami:     { name: 'Salsas y umami',     hue: 15 }
};

SOLERA.sections = ['Verdulería', 'Carnicería', 'Pescadería', 'Lácteos y huevos', 'Panadería', 'Despensa', 'Especias', 'Congelados', 'Otros'];

/* Papel en el plato (alimenta el constructor de platos del laboratorio) */
SOLERA.roles = {
  proteina: 'Proteína principal',
  base:     'Base o acompañamiento',
  verdura:  'Verduras y complementos',
  salsa:    'Salsa o perfil de sabor',
  aroma:    'Aromáticos y especias',
  toque:    'Toque final',
  basico:   'Básicos de despensa',
  dulce:    'Dulce y repostería'
};

/* Grupos culinarios: comparten uso en cocina, no necesariamente sustitución directa */
SOLERA.groups = {
  ave: 'Aves', cerdo: 'Cerdo', vacuno: 'Vacuno', curado: 'Curados', fiambre: 'Fiambres y embutidos',
  pescado_graso: 'Pescado azul', pescado_blanco: 'Pescado blanco', conserva_pescado: 'Conservas de pescado', marisco: 'Marisco',
  huevo: 'Huevos', legumbre: 'Legumbres', soja_derivado: 'Derivados de soja',
  cereal: 'Cereales y granos', pasta: 'Pasta y fideos', tuberculo: 'Tubérculos', pan: 'Panes y masas',
  seta: 'Setas', hoja: 'Hojas verdes', hortaliza: 'Hortalizas', encurtido: 'Encurtidos',
  aromatico: 'Aromáticos', hierba: 'Hierbas', especia: 'Especias', citrico: 'Cítricos', fruta: 'Fruta', fruto_seco: 'Frutos secos',
  salsa_tomate: 'Tomate cocinado', salsa_asiatica: 'Salsas asiáticas', condimento: 'Condimentos', caldo: 'Caldos', pasta_semillas: 'Cremas de semillas',
  grasa: 'Grasas', lacteo_graso: 'Bases cremosas', lacteo_fermentado: 'Lácteos fermentados', queso: 'Quesos',
  endulzante: 'Endulzantes', chocolate: 'Chocolate', harina: 'Harinas y levaduras', sal: 'Sal'
};

/* 14 alérgenos de declaración obligatoria (Reglamento UE 1169/2011, anexo II) */
SOLERA.allergens = {
  gluten: 'Gluten', crustaceos: 'Crustáceos', huevo: 'Huevo', pescado: 'Pescado', cacahuete: 'Cacahuete',
  soja: 'Soja', leche: 'Leche', frutos_cascara: 'Frutos de cáscara', apio: 'Apio', mostaza: 'Mostaza',
  sesamo: 'Sésamo', sulfitos: 'Sulfitos', altramuces: 'Altramuces', moluscos: 'Moluscos'
};

(function () {
  const I = (id, name, fam, section, flavor, pairs, contrast, x = {}) => ({ id, name, fam, section, flavor, pairs, contrast, ...x });

  SOLERA.ingredients = [
    /* --- Básicos --- */
    I('sal','Sal','basicos','Despensa','Realza cualquier sabor',[],[],
      { star:1, roles:['basico'], group:'sal', shelf:9999, pack:[1000,'g',0.4] }),
    I('aceite','Aceite de oliva virgen extra','basicos','Despensa','Afrutado, con un punto amargo',['ajo','tomate','pan','limon','naranja'],['miel'],
      { star:1, roles:['basico','toque'], group:'grasa', shelf:540, pack:[1000,'ml',8],
        subs:[['mantequilla',1.2,2,'Solo para saltear a fuego medio: la mantequilla se quema antes y aporta sabor lácteo.',1]] }),
    I('pimienta','Pimienta negra','especias','Especias','Picante y aromática',['huevo','queso_curado','ternera_picada','pasta'],['fresa'],
      { star:1, roles:['aroma','basico'], group:'especia', shelf:730, pack:[50,'g',2] }),
    I('vinagre','Vinagre de Jerez','acidos','Despensa','Ácido, con notas de madera',['tomate','aceite','cebolla'],['miel'],
      { star:1, roles:['basico','toque'], group:'condimento', al:['sulfitos'], shelf:1000, pack:[500,'ml',3] }),
    I('harina','Harina de trigo','basicos','Despensa','Neutra; espesa y reboza',['mantequilla','leche','huevo'],[],
      { star:1, roles:['basico'], group:'harina', al:['gluten'], shelf:240, pack:[1000,'g',0.9], eq:{ cda:10, cdta:3 } }),
    I('azucar','Azúcar','dulces','Despensa','Dulce limpio; carameliza',['canela','limon','leche'],['sal'],
      { star:1, roles:['dulce','basico'], group:'endulzante', shelf:9999, pack:[1000,'g',1.2], eq:{ cda:12, cdta:4 },
        subs:[['miel',0.8,2,'Más húmeda y con aroma floral: en repostería reduce un poco el líquido.',1]] }),
    I('azucar_glace','Azúcar glas','dulces','Despensa','Dulce fino para acabados',['limon','yogur'],[],
      { roles:['dulce'], group:'endulzante', shelf:730, pack:[250,'g',1.2], alias:['azucar glace','azucar glas'] }),
    I('levadura','Levadura química','basicos','Despensa','Esponja masas',['harina','huevo'],[],
      { roles:['basico'], group:'harina', compound:true, may:['gluten'], shelf:365, pack:[80,'g',1.2], alias:['polvo de hornear','impulsor'] }),

    /* --- Aromáticos --- */
    I('ajo','Ajo','aromaticos','Verdulería','Punzante en crudo, dulce al confitarse',['aceite','perejil','gambas','pimenton','guindilla'],['miel','limon'],
      { star:1, roles:['aroma'], group:'aromatico', shelf:60, pack:[3,'cabeza',1.5], alias:['ajos'] }),
    I('cebolla','Cebolla','aromaticos','Verdulería','Dulce al pocharse',['ternera_picada','huevo','patata','tomate'],['vinagre'],
      { star:1, roles:['aroma','verdura'], group:'aromatico', shelf:30, pack:[1000,'g',1.6], eq:{ ud:150 }, alias:['cebollas'],
        subs:[['cebolleta',1,1,'Más suave y tierna: pocha menos tiempo.',0.8]] }),
    I('cebolleta','Cebolleta','aromaticos','Verdulería','Fresca y suave',['soja','huevo','fideos'],['lima'],
      { roles:['aroma','toque'], group:'aromatico', shelf:7, pack:[1,'manojo',1.2], alias:['cebolla tierna'],
        subs:[['cebolla',1,1,'Más intensa: pícala muy fina o pócha un poco más.',1.2]] }),
    I('jengibre','Jengibre','aromaticos','Verdulería','Picante cítrico',['soja','miel','pollo','salmon'],['naranja'],
      { roles:['aroma'], group:'aromatico', shelf:21, pack:[150,'g',1.2] }),
    I('guindilla','Guindilla','especias','Especias','Picor seco',['ajo','gambas','aceite'],['chocolate','miel'],
      { roles:['aroma','toque'], group:'especia', shelf:365, pack:[20,'g',1.5], alias:['cayena','chile seco'] }),

    /* --- Hierbas --- */
    I('perejil','Perejil','hierbas','Verdulería','Herbal y fresco',['ajo','limon','gambas'],['pimenton'],
      { roles:['toque','aroma'], group:'hierba', shelf:5, pack:[1,'manojo',0.8],
        subs:[['cilantro',0.5,2,'Sabor mucho más marcado: empieza por la mitad.',1]] }),
    I('cilantro','Cilantro','hierbas','Verdulería','Cítrico y jabonoso',['lima','aguacate','pollo','curry'],['jengibre'],
      { roles:['toque','aroma'], group:'hierba', shelf:5, pack:[1,'manojo',1],
        subs:[['perejil',1,1,'Pierde el toque cítrico: añade un poco de ralladura de lima.',1]] }),
    I('albahaca','Albahaca','hierbas','Verdulería','Anisada',['tomate','mozzarella','pasta'],['naranja'],
      { roles:['toque','aroma'], group:'hierba', shelf:5, pack:[1,'maceta',2],
        subs:[['perejil',1,2,'Pierde el aroma anisado; el plato queda más neutro.',1]] }),
    I('romero','Romero','hierbas','Verdulería','Resinoso',['patata','cerdo','limon'],['miel'],
      { roles:['aroma'], group:'hierba', shelf:10, pack:[1,'manojo',1] }),
    I('oregano','Orégano seco','especias','Especias','Terroso',['tomate','queso_lonchas','atun'],[],
      { roles:['aroma'], group:'especia', shelf:365, pack:[15,'g',1.3] }),
    I('eneldo','Eneldo','hierbas','Verdulería','Anisado y fresco',['salmon','pepino','yogur'],['limon'],
      { roles:['toque','aroma'], group:'hierba', shelf:5, pack:[1,'manojo',1.2] }),

    /* --- Especias --- */
    I('pimenton','Pimentón de la Vera','especias','Especias','Ahumado y dulce',['patata','huevo','gambas','cerdo'],['naranja'],
      { star:1, roles:['aroma','salsa'], group:'especia', shelf:365, pack:[75,'g',2.2], eq:{ cda:7, cdta:2.5 } }),
    I('comino','Comino','especias','Especias','Cálido y terroso',['garbanzos','cerdo','tomate','pollo'],['yogur'],
      { star:1, roles:['aroma'], group:'especia', shelf:365, pack:[40,'g',1.5] }),
    I('curry','Curry en polvo','especias','Especias','Especiado y cálido',['pollo','nata','arroz'],['lima','yogur'],
      { roles:['salsa','aroma'], group:'especia', compound:true, may:['mostaza','apio','gluten'], shelf:365, pack:[40,'g',1.8],
        subs:[
          ['tomate_triturado',0,2,'Cambia a perfil mediterráneo: sofrito de tomate con comino y pimentón en lugar de curry y nata.',1],
          ['soja',0,2,'Cambia a perfil asiático: soja, jengibre y un punto de miel. Quita la nata y reduce la sal.',0.8],
          ['pimenton',1,2,'Cambia a perfil ahumado: pimentón con una pizca de comino.',1]
        ] }),
    I('canela','Canela','especias','Especias','Dulce y cálida',['leche','azucar','naranja'],['cerdo'],
      { roles:['aroma','dulce'], group:'especia', shelf:365, pack:[30,'g',1.5] }),
    I('sazonador','Sazonador de pollo','especias','Especias','Ajo, pimentón y hierbas',['pollo','patata'],[],
      { roles:['aroma'], group:'especia', compound:true, may:['apio','mostaza','gluten'], shelf:365, pack:[60,'g',1.8] }),
    I('sesamo','Sésamo','especias','Especias','Tostado',['soja','miel','salmon'],['lima'],
      { roles:['toque'], group:'especia', al:['sesamo'], shelf:180, pack:[100,'g',1.6], alias:['ajonjoli'] }),

    /* --- Ácidos y cítricos --- */
    I('limon','Limón','acidos','Verdulería','Ácido y aromático',['aceite','pollo','pasta','gambas'],['miel','queso_curado'],
      { star:1, roles:['toque'], group:'citrico', shelf:21, pack:[1000,'g',2], eq:{ ud:130, piel:130 }, alias:['limones'],
        subs:[['lima',1,1,'Más floral; misma cantidad.',1]] }),
    I('lima','Lima','acidos','Verdulería','Ácida y floral',['cilantro','aguacate','pollo'],['chocolate'],
      { roles:['toque'], group:'citrico', shelf:21, pack:[4,'ud',1.8], alias:['limas'],
        subs:[['limon',1,1,'Menos aromático; misma cantidad.',1]] }),

    /* --- Fruta --- */
    I('naranja','Naranja','frutas','Verdulería','Dulce y ácida',['aceite','canela','chocolate'],['sal','pimenton'],
      { roles:['dulce','toque'], group:'citrico', shelf:21, pack:[2000,'g',2.5], alias:['naranjas'] }),
    I('aguacate','Aguacate','frutas','Verdulería','Graso y suave',['lima','tomate','huevo'],['guindilla'],
      { roles:['verdura','toque'], group:'fruta', shelf:4, pack:[2,'ud',2.5], alias:['aguacates','palta'] }),
    I('fresa','Fresa','frutas','Verdulería','Dulce ácida',['yogur','nata','azucar'],['pimienta','vinagre'],
      { roles:['dulce'], group:'fruta', shelf:3, pack:[500,'g',2.5], alias:['fresas','freson'] }),

    /* --- Dulces --- */
    I('miel','Miel','dulces','Despensa','Dulce floral',['soja','limon','yogur'],['guindilla','queso_curado'],
      { roles:['dulce','salsa'], group:'endulzante', shelf:730, pack:[500,'g',5], eq:{ cda:21, cdta:7 },
        subs:[['azucar',0.8,2,'Sin el aroma floral: disuélvelo antes en un poco de líquido caliente.',1]] }),
    I('chocolate','Chocolate negro','dulces','Despensa','Amargo y profundo',['naranja','nata','canela'],['sal','guindilla'],
      { roles:['dulce'], group:'chocolate', compound:true, may:['leche','frutos_cascara','soja'], shelf:365, pack:[100,'g',1.8] }),
    I('tahini','Tahini','umami','Despensa','Sésamo tostado, graso',['garbanzos','limon','ajo'],['miel'],
      { roles:['salsa'], group:'pasta_semillas', al:['sesamo'], shelf:180, pack:[300,'g',4.5], alias:['tahina','crema de sesamo'] }),

    /* --- Lácteos y huevo --- */
    I('leche','Leche','lacteos','Lácteos y huevos','Suave',['canela','harina','azucar'],[],
      { roles:['basico','dulce'], group:'lacteo_graso', al:['leche'], shelf:5, pack:[1000,'ml',1] }),
    I('nata','Nata para cocinar','lacteos','Lácteos y huevos','Grasa y cremosa',['curry','pasta','chocolate'],['limon'],
      { roles:['salsa'], group:'lacteo_graso', al:['leche'], shelf:4, pack:[200,'ml',1.1], alias:['crema de leche'],
        subs:[
          ['leche_coco',1,1,'Aporta dulzor y aroma a coco; funciona muy bien en currys.',1],
          ['yogur',1,2,'Añádelo fuera del fuego o a fuego mínimo: si hierve, se corta. Resultado más ácido.',1]
        ] }),
    I('mantequilla','Mantequilla','lacteos','Lácteos y huevos','Láctea y tostada',['limon','pan','harina'],['miel'],
      { star:1, roles:['basico'], group:'grasa', al:['leche'], shelf:30, pack:[250,'g',2.8],
        subs:[['aceite',0.8,2,'Sin el sabor tostado. No sirve 1:1 en repostería ni en salsas montadas.',1]] }),
    I('huevo','Huevos','lacteos','Lácteos y huevos','Neutro; liga y emulsiona',['patata','jamon_serrano','pimenton','queso_curado'],['soja'],
      { roles:['proteina'], group:'huevo', al:['huevo'], shelf:28, pack:[12,'ud',3], alias:['huevos','huevo'] }),
    I('queso_curado','Parmesano o queso curado','lacteos','Lácteos y huevos','Salado y umami',['pasta','pimienta','huevo'],['miel','fresa'],
      { star:1, roles:['toque'], group:'queso', al:['leche'], shelf:30, pack:[150,'g',3.5], alias:['parmesano','queso curado','grana padano'] }),
    I('queso_lonchas','Queso en lonchas','lacteos','Lácteos y huevos','Suave y fundente',['jamon_york','pan_molde'],['mostaza'],
      { roles:['toque'], group:'queso', al:['leche'], compound:true, shelf:10, pack:[200,'g',2.2], alias:['queso de sandwich','lonchas de queso'] }),
    I('queso_crema','Queso crema','lacteos','Lácteos y huevos','Ácido y cremoso',['azucar','fresa','salmon'],['pimienta'],
      { roles:['salsa','dulce'], group:'lacteo_fermentado', al:['leche'], shelf:10, pack:[200,'g',2], alias:['philadelphia','queso de untar'] }),
    I('mozzarella','Mozzarella','lacteos','Lácteos y huevos','Láctea y fundente',['tomate','albahaca'],['aceite'],
      { roles:['toque'], group:'queso', al:['leche'], shelf:4, pack:[125,'g',1.2] }),
    I('yogur','Yogur natural','lacteos','Lácteos y huevos','Ácido y fresco',['miel','pepino','comino'],['curry'],
      { roles:['salsa','dulce'], group:'lacteo_fermentado', al:['leche'], shelf:14, pack:[4,'ud',1.3], alias:['yogurt','yogur griego'],
        subs:[
          ['nata',1,2,'Más grasa y sin acidez: añade unas gotas de limón.',1],
          ['queso_crema',0.7,2,'Rebájalo con un poco de leche o agua.',1]
        ] }),

    /* --- Carnes --- */
    I('pollo','Pechuga o contramuslo de pollo','carnes','Carnicería','Neutro, absorbe marinadas',['limon','soja','curry','ajo'],['miel'],
      { star:1, roles:['proteina'], group:'ave', shelf:2, pack:[500,'g',3.5], alias:['pechuga de pollo','contramuslo','pollo'],
        subs:[
          ['pavo',1,1,'Igual de magro y mismos tiempos. Algo más seco: no lo pases de punto.',1],
          ['tofu',0.8,2,'Usa tofu firme y prénsalo 15 min. Dóralo antes de añadir la salsa; necesita menos tiempo.',0.6],
          ['cerdo',1,2,'Mejor lomo o presa en dados. Necesita un poco más de cocción.',1.2],
          ['garbanzos',0.8,2,'Versión vegetal: añádelos cocidos al final, solo para calentar en la salsa.',0.3]
        ] }),
    I('pavo','Pechuga de pavo','carnes','Carnicería','Magro y suave',['limon','romero','mostaza','champinones'],['miel'],
      { roles:['proteina'], group:'ave', shelf:2, pack:[500,'g',4.2], alias:['pavo','pechuga de pavo'],
        subs:[
          ['pollo',1,1,'Mismos tiempos; el contramuslo queda más jugoso.',1],
          ['tofu',0.8,2,'Tofu firme prensado; dóralo antes y reduce el tiempo de cocción.',0.6]
        ] }),
    I('cerdo','Lomo o presa de cerdo','carnes','Carnicería','Graso y sabroso',['pimenton','comino','romero'],['naranja'],
      { roles:['proteina'], group:'cerdo', shelf:3, pack:[500,'g',4.5], alias:['lomo de cerdo','presa','secreto'],
        subs:[
          ['pollo',1,2,'Cocina menos tiempo y vigila que no se seque.',0.8],
          ['pavo',1,2,'Mucho más magro: reduce el tiempo y añade un poco de grasa.',0.8]
        ] }),
    I('ternera_picada','Carne picada de ternera','carnes','Carnicería','Intensa',['cebolla','queso_lonchas','mostaza'],['pepinillo'],
      { star:1, roles:['proteina'], group:'vacuno', shelf:1, pack:[500,'g',4.8], alias:['carne picada','picada de ternera'],
        subs:[
          ['pavo',1,2,'Picada de pavo: más magra; añade un hilo de aceite y no la aplastes tanto.',0.9],
          ['lentejas',0.7,2,'Solo para salsas y rellenos (boloñesa, tacos). No sirve para hamburguesas sin aglutinante.',0.5]
        ] }),
    I('bacon','Guanciale o bacon','carnes','Carnicería','Salado y ahumado',['huevo','pasta','queso_curado'],['miel'],
      { roles:['proteina','toque'], group:'curado', compound:true, shelf:14, pack:[150,'g',2.2], alias:['beicon','panceta','guanciale'],
        subs:[['jamon_serrano',0.8,2,'Más salado y menos graso: añádelo al final o dóralo apenas.',0.5]] }),
    I('jamon_serrano','Jamón serrano','carnes','Carnicería','Curado y salino',['tomate','huevo','pan'],['naranja'],
      { roles:['toque','proteina'], group:'curado', shelf:30, pack:[100,'g',2.5], alias:['jamon','jamon iberico'],
        subs:[['bacon',1,2,'Necesita dorarse antes: crudo no funciona igual.',1]] }),
    I('jamon_york','Jamón cocido','carnes','Carnicería','Suave',['queso_lonchas','pan_molde'],['mostaza'],
      { roles:['proteina'], group:'fiambre', compound:true, may:['leche','soja','gluten'], shelf:7, pack:[200,'g',2.5], alias:['jamon york','jamon cocido'] }),
    I('salchichas','Salchichas','carnes','Carnicería','Ahumado suave',['mostaza','patata'],[],
      { roles:['proteina'], group:'fiambre', compound:true, may:['gluten','leche','soja','mostaza'], shelf:14, pack:[6,'ud',2.2] }),

    /* --- Del mar --- */
    I('gambas','Gambas peladas','mar','Congelados','Dulce y yodado',['ajo','guindilla','limon'],['naranja'],
      { roles:['proteina'], group:'marisco', al:['crustaceos'], shelf:90, pack:[400,'g',6.5], alias:['langostinos','gambas'],
        subs:[
          ['pollo',1,2,'Tiras finas de pollo: cocina 4-5 min en lugar de 1-2.',2.5],
          ['champinones',1,2,'Versión vegetal: láminas gruesas, bien doradas antes.',2]
        ] }),
    I('salmon','Lomo de salmón sin espinas','mar','Pescadería','Graso',['soja','limon','jengibre'],['miel'],
      { roles:['proteina'], group:'pescado_graso', al:['pescado'], shelf:2, pack:[2,'lomo',6], alias:['salmon'],
        subs:[['merluza',1,2,'Más delicada: menos tiempo y dale la vuelta una sola vez.',0.8]] }),
    I('merluza','Filetes de merluza','mar','Pescadería','Blanco y delicado',['limon','perejil','ajo','patata'],['pimenton'],
      { roles:['proteina'], group:'pescado_blanco', al:['pescado'], shelf:2, pack:[400,'g',6], alias:['merluza','pescado blanco'],
        subs:[['salmon',1,2,'Más graso: aguanta un poco más de cocción.',1.2]] }),
    I('atun','Atún en lata','mar','Despensa','Salino',['tomate_frito','pasta','huevo'],['limon'],
      { roles:['proteina'], group:'conserva_pescado', al:['pescado'], shelf:1000, pack:[3,'lata',3.5], alias:['atun en conserva','bonito'] }),

    /* --- Legumbres y proteína vegetal --- */
    I('garbanzos','Garbanzos cocidos','legumbres','Despensa','Terrosos',['comino','tahini','limon','espinacas'],['naranja'],
      { roles:['proteina','base'], group:'legumbre', compound:true, may:['sulfitos'], shelf:730, pack:[400,'g',1.1], alias:['garbanzo','garbanzos de bote'],
        subs:[['lentejas',1,1,'Se deshacen antes: añádelas al final.',0.7]] }),
    I('lentejas','Lentejas cocidas','legumbres','Despensa','Terrosas y suaves',['comino','zanahoria','cebolla','espinacas'],['vinagre'],
      { roles:['proteina','base'], group:'legumbre', compound:true, may:['sulfitos'], shelf:730, pack:[400,'g',1.1], alias:['lenteja','lentejas de bote'],
        subs:[['garbanzos',1,1,'Más enteros y firmes; mismos tiempos.',1]] }),
    I('tofu','Tofu firme','legumbres','Otros','Neutro; absorbe sabores',['soja','jengibre','sesamo','cebolleta','curry'],['lima'],
      { roles:['proteina'], group:'soja_derivado', al:['soja'], shelf:7, pack:[400,'g',2.5],
        subs:[
          ['pollo',1.2,2,'Necesita cocción completa: sin zonas rosadas en el centro.',1.6],
          ['pavo',1.2,2,'Cocción completa; queda más seco que el tofu.',1.6]
        ] }),

    /* --- Pan, pasta y grano --- */
    I('pan','Barra de pan','hidratos','Panadería','Tostado',['tomate','aceite','ajo'],[],
      { roles:['base'], group:'pan', al:['gluten'], compound:true, may:['sesamo','soja'], shelf:1, pack:[250,'g',1.1], eq:{ barra:250, ud:250, rebanada:30 }, alias:['baguette','barra'] }),
    I('pan_molde','Pan de molde','hidratos','Panadería','Blando y dulce',['mantequilla','queso_lonchas'],[],
      { roles:['base'], group:'pan', al:['gluten'], compound:true, may:['leche','soja','sesamo'], shelf:7, pack:[16,'ud',1.8], alias:['pan bimbo','pan de sandwich'] }),
    I('pan_burger','Pan de hamburguesa','hidratos','Panadería','Brioche suave',['ternera_picada','queso_lonchas'],[],
      { roles:['base'], group:'pan', al:['gluten'], compound:true, may:['huevo','leche','sesamo','soja'], shelf:5, pack:[4,'ud',1.8], alias:['pan brioche'] }),
    I('tortillas','Tortillas de trigo','hidratos','Despensa','Neutras',['pollo','lima','aguacate'],[],
      { star:1, roles:['base'], group:'pan', al:['gluten'], compound:true, shelf:14, pack:[8,'ud',1.8], alias:['wraps','tortitas mexicanas','fajitas'] }),
    I('pasta','Pasta seca','hidratos','Despensa','Neutra',['tomate','queso_curado','ajo'],['limon'],
      { roles:['base'], group:'pasta', al:['gluten'], compound:true, may:['huevo'], shelf:730, pack:[500,'g',1.1], alias:['espaguetis','macarrones','penne'],
        subs:[
          ['arroz',1,2,'Cambia la técnica: arroz por absorción (12 min + reposo).',1.2],
          ['fideos',1,2,'Para platos con caldo o salsa asiática.',0.4]
        ] }),
    I('fideos','Fideos de ramen','hidratos','Despensa','Elásticos',['soja','huevo','cebolleta'],[],
      { roles:['base'], group:'pasta', al:['gluten'], compound:true, may:['huevo','soja'], shelf:365, pack:[250,'g',2], alias:['ramen','fideos chinos'],
        subs:[['pasta',1,2,'Espaguetis finos: cuécelos según el paquete; quedan menos elásticos.',3]] }),
    I('arroz','Arroz','hidratos','Despensa','Neutro',['curry','soja','ajo'],[],
      { star:1, roles:['base'], group:'cereal', shelf:730, pack:[1000,'g',1.6], alias:['arroz largo','arroz redondo','basmati'],
        subs:[
          ['cuscus',1,2,'Cambia la técnica: hidrata con el mismo volumen de agua o caldo hirviendo, tapa 5 min y suelta con un tenedor.',0.4],
          ['quinoa',1,2,'Lávala bien. Cuece 12-15 min en el doble de agua y escurre.',1.2],
          ['pasta',1,2,'Cocción en agua abundante con sal, según el paquete.',0.9],
          ['patata',2,2,'En dados, salteada o asada 20-25 min.',2]
        ] }),
    I('cuscus','Cuscús','hidratos','Despensa','Ligero y neutro',['comino','garbanzos','pollo','calabacin','limon'],['naranja'],
      { roles:['base'], group:'cereal', al:['gluten'], shelf:365, pack:[500,'g',1.5], alias:['cuscus','cous cous','couscous'],
        subs:[
          ['arroz',1,2,'Necesita cocción completa por absorción: 12 min + reposo.',3],
          ['quinoa',1,2,'Necesita cocción: 12-15 min.',3]
        ] }),
    I('quinoa','Quinoa','hidratos','Despensa','Terrosa, con textura',['aguacate','limon','espinacas','tomate'],['miel'],
      { roles:['base'], group:'cereal', compound:true, may:['gluten'], shelf:365, pack:[500,'g',3.2], alias:['quinua'],
        subs:[
          ['arroz',1,2,'Arroz por absorción; textura más blanda.',1],
          ['cuscus',1,2,'Solo se hidrata: mucho más rápido.',0.3]
        ] }),
    I('patata','Patatas','hidratos','Verdulería','Harinosa y dulce',['huevo','pimenton','romero'],['vinagre'],
      { star:1, roles:['base'], group:'tuberculo', shelf:30, pack:[2000,'g',2.5], alias:['patatas','papa','papas'],
        subs:[
          ['boniato',1,2,'Más dulce y se dora antes: baja 10 °C el horno o la airfryer.',0.85],
          ['arroz',0.5,2,'Cambia el plato: arroz por absorción como acompañamiento.',0.6]
        ] }),
    I('boniato','Boniato','hidratos','Verdulería','Dulce y cremoso',['romero','pimenton','miel','yogur'],['lima'],
      { roles:['base','verdura'], group:'tuberculo', shelf:21, pack:[1000,'g',2.2], alias:['batata','boniatos'],
        subs:[['patata',1,2,'Menos dulce; necesita algo más de tiempo para dorarse.',1.15]] }),

    /* --- Huerta --- */
    I('tomate','Tomate maduro','verduras','Verdulería','Dulce y ácido',['aceite','ajo','albahaca','pan'],['fresa'],
      { roles:['verdura','salsa'], group:'hortaliza', shelf:6, pack:[1000,'g',2.2], eq:{ ud:150 }, alias:['tomates'],
        subs:[['tomate_triturado',0.8,2,'Solo en cocinados. En crudo (salmorejo, tostadas) no funciona igual.',1]] }),
    I('pimiento','Pimiento rojo','verduras','Verdulería','Dulce al asarse',['ajo','cebolla','huevo'],['comino'],
      { roles:['verdura'], group:'hortaliza', shelf:7, pack:[1000,'g',2.8], eq:{ ud:200 }, alias:['pimientos'],
        subs:[
          ['calabacin',1,2,'Suelta más agua: saltéalo a fuego fuerte.',0.8],
          ['zanahoria',1,2,'Más dura: córtala fina o cuécela antes.',1.5]
        ] }),
    I('pepino','Pepino','verduras','Verdulería','Fresco y acuoso',['yogur','eneldo','tomate'],['guindilla'],
      { roles:['verdura'], group:'hortaliza', shelf:6, pack:[1,'ud',0.6], alias:['pepinos'] }),
    I('calabacin','Calabacín','verduras','Verdulería','Suave y tierno',['tomate','queso_curado','albahaca','ajo'],['limon'],
      { roles:['verdura'], group:'hortaliza', shelf:6, pack:[1000,'g',1.8], alias:['calabacines','zucchini'],
        subs:[
          ['berenjena',1,2,'Tarda más y absorbe más aceite.',1.4],
          ['champinones',1,2,'Láminas a fuego fuerte para que no suelten agua.',1]
        ] }),
    I('berenjena','Berenjena','verduras','Verdulería','Carnosa, absorbe sabores',['tomate','miel','comino','yogur'],['lima'],
      { roles:['verdura'], group:'hortaliza', shelf:6, pack:[1000,'g',2], alias:['berenjenas'],
        subs:[['calabacin',1,2,'Se hace antes y absorbe menos aceite.',0.7]] }),
    I('brocoli','Brócoli','verduras','Verdulería','Verde y algo amargo',['ajo','soja','queso_curado','almendra'],['limon'],
      { roles:['verdura'], group:'hortaliza', shelf:5, pack:[500,'g',1.8], alias:['brocoli','brecol'],
        subs:[
          ['calabacin',1,2,'Se hace antes: reduce el tiempo.',0.6],
          ['espinacas',0.7,2,'Añádelas al final: se cocinan en un minuto.',0.2]
        ] }),
    I('zanahoria','Zanahoria','verduras','Verdulería','Dulce y crujiente',['comino','miel','jengibre','naranja'],['yogur'],
      { roles:['verdura'], group:'hortaliza', shelf:21, pack:[1000,'g',1.2], alias:['zanahorias'],
        subs:[['pimiento',1,2,'Se hace antes y aporta un dulzor distinto.',0.7]] }),
    I('espinacas','Espinacas frescas','verduras','Verdulería','Verde y mineral',['garbanzos','ajo','huevo','queso_crema','almendra'],['naranja'],
      { roles:['verdura'], group:'hoja', shelf:4, pack:[250,'g',1.6], alias:['espinaca','espinacas','espinacas baby'],
        subs:[['brocoli',1.4,2,'Cambia el plato: en ramilletes pequeños, 4-5 min más.',5]] }),
    I('champinones','Champiñones','verduras','Verdulería','Terroso y umami',['ajo','perejil','nata','pollo','huevo'],['limon'],
      { roles:['verdura'], group:'seta', shelf:4, pack:[250,'g',1.5], alias:['champinon','setas','hongos'],
        subs:[
          ['calabacin',1,2,'Suelta agua: saltéalo a fuego fuerte.',1],
          ['berenjena',1,2,'Necesita más tiempo y más aceite.',1.4]
        ] }),
    I('pepinillo','Pepinillos','verduras','Despensa','Ácido y crujiente',['ternera_picada','mostaza'],[],
      { roles:['toque'], group:'encurtido', compound:true, may:['mostaza','sulfitos'], shelf:365, pack:[345,'g',1.8], alias:['pepinillo','encurtidos'] }),

    /* --- Frutos secos --- */
    I('almendra','Almendra','frutos_secos','Despensa','Dulce y tostada',['ajo','pan','miel','espinacas'],['chocolate'],
      { roles:['toque'], group:'fruto_seco', al:['frutos_cascara'], shelf:180, pack:[200,'g',3], alias:['almendras','almendra marcona'],
        subs:[['cacahuete',1,2,'Sabor más intenso. Atención: el cacahuete es un alérgeno distinto.',1]] }),
    I('cacahuete','Cacahuete','frutos_secos','Despensa','Tostado y graso',['soja','lima','pollo','guindilla'],['miel'],
      { roles:['toque','salsa'], group:'fruto_seco', al:['cacahuete'], may:['frutos_cascara'], shelf:180, pack:[200,'g',1.8], alias:['cacahuetes','mani','manises'],
        subs:[['almendra',1,2,'Más suave. Atención: la almendra es un alérgeno distinto (frutos de cáscara).',1]] }),

    /* --- Salsas y umami --- */
    I('tomate_frito','Tomate frito','umami','Despensa','Dulce y redondo',['atun','pasta','huevo'],[],
      { roles:['salsa'], group:'salsa_tomate', compound:true, may:['gluten'], shelf:365, pack:[400,'g',1.2],
        subs:[['tomate_triturado',1,2,'Sofríelo antes con aceite y una pizca de azúcar.',1.5]] }),
    I('tomate_triturado','Tomate triturado','umami','Despensa','Ácido y limpio',['comino','huevo','ajo'],[],
      { star:1, roles:['salsa'], group:'salsa_tomate', shelf:730, pack:[400,'g',0.9], alias:['tomate natural triturado'],
        subs:[
          ['tomate',1.2,1,'Tomate fresco rallado, sin piel. Cocina unos minutos más para reducir el agua.',1.3],
          ['tomate_frito',1,2,'Más dulce y ya cocinado: reduce el tiempo y no añadas azúcar.',0.5]
        ] }),
    I('soja','Salsa de soja','umami','Despensa','Salada y umami',['miel','jengibre','ajo'],['limon'],
      { roles:['salsa'], group:'salsa_asiatica', al:['soja','gluten'], compound:true, shelf:730, pack:[250,'ml',2.2], alias:['salsa de soja'] }),
    I('mostaza','Mostaza','umami','Despensa','Picante ácida',['miel','ternera_picada','salchichas'],['nata'],
      { star:1, roles:['salsa','toque'], group:'condimento', al:['mostaza'], compound:true, may:['sulfitos'], shelf:365, pack:[200,'g',1.5], eq:{ cda:15, cdta:5 }, alias:['mostaza de dijon','dijon'] }),
    I('caldo','Caldo de pollo','umami','Despensa','Sabroso',['fideos','arroz','soja'],[],
      { roles:['salsa'], group:'caldo', compound:true, may:['apio','gluten','leche'], shelf:365, pack:[1000,'ml',1.6], alias:['caldo','fondo de pollo'] }),
    I('leche_coco','Leche de coco','umami','Despensa','Cremosa y dulce',['curry','lima','jengibre','pollo'],['guindilla'],
      { roles:['salsa'], group:'lacteo_graso', compound:true, may:['sulfitos'], shelf:730, pack:[400,'ml',1.8], alias:['leche de coco'],
        subs:[
          ['nata',1,1,'Sin aroma a coco; resultado más neutro.',1],
          ['yogur',1,2,'Añádelo fuera del fuego para que no se corte.',1]
        ] })
  ];
})();

SOLERA.defaultPantry = ['pasta','leche','aceite','miel','soja','pimienta','perejil','curry','sazonador','sal','salchichas','huevo','azucar_glace','pan_molde','jamon_york','queso_lonchas','tomate_frito','nata','atun'];

SOLERA.tools = [
  ['olla','Olla',1],['sarten','Sartén',1],['airfryer','Airfryer',1],['microondas','Microondas',1],
  ['horno','Horno',1],['vitro','Vitrocerámica',1],['grill','Grill / sandwichera',1],
  ['cuchillo','Cuchillo de cocinero',1],['tabla','Tabla de cortar',1],['bol','Bol grande',1],
  ['cazo','Cazo',0],['batidora','Batidora de mano',0],['varillas','Varillas',0],
  ['rallador','Rallador',0],['molde','Molde de horno',0],['colador','Colador',0]
];
