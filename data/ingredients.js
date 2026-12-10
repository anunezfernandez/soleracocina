/* Solera · Ingredientes
   [id, nombre, familia, sección del súper, perfil de sabor, combina con[], contraste con[], básico recomendado(★)] */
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
  hidratos:  { name: 'Pan, pasta y grano', hue: 34 },
  verduras:  { name: 'Huerta',             hue: 110 },
  frutas:    { name: 'Fruta',              hue: 25 },
  umami:     { name: 'Salsas y umami',     hue: 15 }
};

SOLERA.sections = ['Verdulería', 'Carnicería', 'Pescadería', 'Lácteos y huevos', 'Panadería', 'Despensa', 'Especias', 'Congelados', 'Otros'];

SOLERA.ingredients = [
  ['sal','Sal','basicos','Despensa','Realza cualquier sabor',[],[],1],
  ['aceite','Aceite de oliva virgen extra','basicos','Despensa','Afrutado, con un punto amargo',['ajo','tomate','pan','limon','naranja'],['miel'],1],
  ['pimienta','Pimienta negra','especias','Especias','Picante y aromática',['huevo','queso_curado','ternera_picada','pasta'],['fresa'],1],
  ['vinagre','Vinagre de Jerez','acidos','Despensa','Ácido, con notas de madera',['tomate','aceite','cebolla'],['miel'],1],
  ['harina','Harina de trigo','basicos','Despensa','Neutra; espesa y reboza',['mantequilla','leche','huevo'],[],1],
  ['azucar','Azúcar','dulces','Despensa','Dulce limpio; carameliza',['canela','limon','leche'],['sal'],1],
  ['azucar_glace','Azúcar glas','dulces','Despensa','Dulce fino para acabados',['limon','yogur'],[],0],
  ['levadura','Levadura química','basicos','Despensa','Esponja masas',['harina','huevo'],[],0],

  ['ajo','Ajo','aromaticos','Verdulería','Punzante en crudo, dulce al confitarse',['aceite','perejil','gambas','pimenton','guindilla'],['miel','limon'],1],
  ['cebolla','Cebolla','aromaticos','Verdulería','Dulce al pocharse',['ternera_picada','huevo','patata','tomate'],['vinagre'],1],
  ['cebolleta','Cebolleta','aromaticos','Verdulería','Fresca y suave',['soja','huevo','fideos'],['lima'],0],
  ['jengibre','Jengibre','aromaticos','Verdulería','Picante cítrico',['soja','miel','pollo','salmon'],['naranja'],0],
  ['guindilla','Guindilla','especias','Especias','Picor seco',['ajo','gambas','aceite'],['chocolate','miel'],0],

  ['perejil','Perejil','hierbas','Verdulería','Herbal y fresco',['ajo','limon','gambas'],['pimenton'],0],
  ['cilantro','Cilantro','hierbas','Verdulería','Cítrico y jabonoso',['lima','aguacate','pollo','curry'],['jengibre'],0],
  ['albahaca','Albahaca','hierbas','Verdulería','Anisada',['tomate','mozzarella','pasta'],['naranja'],0],
  ['romero','Romero','hierbas','Verdulería','Resinoso',['patata','cerdo','limon'],['miel'],0],
  ['oregano','Orégano seco','especias','Especias','Terroso',['tomate','queso_lonchas','atun'],[],0],

  ['pimenton','Pimentón de la Vera','especias','Especias','Ahumado y dulce',['patata','huevo','gambas','cerdo'],['naranja'],1],
  ['comino','Comino','especias','Especias','Cálido y terroso',['garbanzos','cerdo','tomate','pollo'],['yogur'],1],
  ['curry','Curry en polvo','especias','Especias','Especiado y cálido',['pollo','nata','arroz'],['lima','yogur'],0],
  ['canela','Canela','especias','Especias','Dulce y cálida',['leche','azucar','naranja'],['cerdo'],0],
  ['sazonador','Sazonador de pollo','especias','Especias','Ajo, pimentón y hierbas',['pollo','patata'],[],0],
  ['sesamo','Sésamo','especias','Especias','Tostado',['soja','miel','salmon'],['lima'],0],

  ['limon','Limón','acidos','Verdulería','Ácido y aromático',['aceite','pollo','pasta','gambas'],['miel','queso_curado'],1],
  ['lima','Lima','acidos','Verdulería','Ácida y floral',['cilantro','aguacate','pollo'],['chocolate'],0],
  ['naranja','Naranja','frutas','Verdulería','Dulce y ácida',['aceite','canela','chocolate'],['sal','pimenton'],0],
  ['aguacate','Aguacate','frutas','Verdulería','Graso y suave',['lima','tomate','huevo'],['guindilla'],0],
  ['fresa','Fresa','frutas','Verdulería','Dulce ácida',['yogur','nata','azucar'],['pimienta','vinagre'],0],

  ['miel','Miel','dulces','Despensa','Dulce floral',['soja','limon','yogur'],['guindilla','queso_curado'],0],
  ['chocolate','Chocolate negro','dulces','Despensa','Amargo y profundo',['naranja','nata','canela'],['sal','guindilla'],0],
  ['tahini','Tahini','umami','Despensa','Sésamo tostado, graso',['garbanzos','limon','ajo'],['miel'],0],

  ['leche','Leche','lacteos','Lácteos y huevos','Suave',['canela','harina','azucar'],[],0],
  ['nata','Nata para cocinar','lacteos','Lácteos y huevos','Grasa y cremosa',['curry','pasta','chocolate'],['limon'],0],
  ['mantequilla','Mantequilla','lacteos','Lácteos y huevos','Láctea y tostada',['limon','pan','harina'],['miel'],1],
  ['huevo','Huevos','lacteos','Lácteos y huevos','Neutro; liga y emulsiona',['patata','jamon_serrano','pimenton','queso_curado'],['soja'],0],
  ['queso_curado','Parmesano o queso curado','lacteos','Lácteos y huevos','Salado y umami',['pasta','pimienta','huevo'],['miel','fresa'],1],
  ['queso_lonchas','Queso en lonchas','lacteos','Lácteos y huevos','Suave y fundente',['jamon_york','pan_molde'],['mostaza'],0],
  ['queso_crema','Queso crema','lacteos','Lácteos y huevos','Ácido y cremoso',['azucar','fresa','salmon'],['pimienta'],0],
  ['mozzarella','Mozzarella','lacteos','Lácteos y huevos','Láctea y fundente',['tomate','albahaca'],['aceite'],0],
  ['yogur','Yogur natural','lacteos','Lácteos y huevos','Ácido y fresco',['miel','pepino','comino'],['curry'],0],

  ['pollo','Pechuga o contramuslo de pollo','carnes','Carnicería','Neutro, absorbe marinadas',['limon','soja','curry','ajo'],['miel'],1],
  ['cerdo','Lomo o presa de cerdo','carnes','Carnicería','Graso y sabroso',['pimenton','comino','romero'],['naranja'],0],
  ['ternera_picada','Carne picada de ternera','carnes','Carnicería','Intensa',['cebolla','queso_lonchas','mostaza'],['pepinillo'],1],
  ['bacon','Guanciale o bacon','carnes','Carnicería','Salado y ahumado',['huevo','pasta','queso_curado'],['miel'],0],
  ['jamon_serrano','Jamón serrano','carnes','Carnicería','Curado y salino',['tomate','huevo','pan'],['naranja'],0],
  ['jamon_york','Jamón cocido','carnes','Carnicería','Suave',['queso_lonchas','pan_molde'],['mostaza'],0],
  ['salchichas','Salchichas','carnes','Carnicería','Ahumado suave',['mostaza','patata'],[],0],

  ['gambas','Gambas peladas','mar','Congelados','Dulce y yodado',['ajo','guindilla','limon'],['naranja'],0],
  ['salmon','Lomo de salmón sin espinas','mar','Pescadería','Graso',['soja','limon','jengibre'],['miel'],0],
  ['atun','Atún en lata','mar','Despensa','Salino',['tomate_frito','pasta','huevo'],['limon'],0],

  ['pan','Barra de pan','hidratos','Panadería','Tostado',['tomate','aceite','ajo'],[],0],
  ['pan_molde','Pan de molde','hidratos','Panadería','Blando y dulce',['mantequilla','queso_lonchas'],[],0],
  ['pan_burger','Pan de hamburguesa','hidratos','Panadería','Brioche suave',['ternera_picada','queso_lonchas'],[],0],
  ['tortillas','Tortillas de trigo','hidratos','Despensa','Neutras',['pollo','lima','aguacate'],[],1],
  ['pasta','Pasta seca','hidratos','Despensa','Neutra',['tomate','queso_curado','ajo'],['limon'],0],
  ['fideos','Fideos de ramen','hidratos','Despensa','Elásticos',['soja','huevo','cebolleta'],[],0],
  ['arroz','Arroz','hidratos','Despensa','Neutro',['curry','soja','ajo'],[],1],
  ['patata','Patatas','hidratos','Verdulería','Harinosa y dulce',['huevo','pimenton','romero'],['vinagre'],1],
  ['garbanzos','Garbanzos cocidos','hidratos','Despensa','Terrosos',['comino','tahini','limon'],['naranja'],0],

  ['tomate','Tomate maduro','verduras','Verdulería','Dulce y ácido',['aceite','ajo','albahaca','pan'],['fresa'],0],
  ['pimiento','Pimiento rojo','verduras','Verdulería','Dulce al asarse',['ajo','cebolla','huevo'],['comino'],0],
  ['pepino','Pepino','verduras','Verdulería','Fresco y acuoso',['yogur','eneldo','tomate'],['guindilla'],0],
  ['pepinillo','Pepinillos','verduras','Despensa','Ácido y crujiente',['ternera_picada','mostaza'],[],0],
  ['eneldo','Eneldo','hierbas','Verdulería','Anisado y fresco',['salmon','pepino','yogur'],['limon'],0],

  ['tomate_frito','Tomate frito','umami','Despensa','Dulce y redondo',['atun','pasta','huevo'],[],0],
  ['tomate_triturado','Tomate triturado','umami','Despensa','Ácido y limpio',['comino','huevo','ajo'],[],1],
  ['soja','Salsa de soja','umami','Despensa','Salada y umami',['miel','jengibre','ajo'],['limon'],0],
  ['mostaza','Mostaza','umami','Despensa','Picante ácida',['miel','ternera_picada','salchichas'],['nata'],1],
  ['caldo','Caldo de pollo','umami','Despensa','Sabroso',['fideos','arroz','soja'],[],0]
];

SOLERA.defaultPantry = ['pasta','leche','aceite','miel','soja','pimienta','perejil','curry','sazonador','sal','salchichas','huevo','azucar_glace','pan_molde','jamon_york','queso_lonchas','tomate_frito','nata','atun'];

SOLERA.tools = [
  ['olla','Olla',1],['sarten','Sartén',1],['airfryer','Airfryer',1],['microondas','Microondas',1],
  ['horno','Horno',1],['vitro','Vitrocerámica',1],['grill','Grill / sandwichera',1],
  ['cuchillo','Cuchillo de cocinero',1],['tabla','Tabla de cortar',1],['bol','Bol grande',1],
  ['cazo','Cazo',0],['batidora','Batidora de mano',0],['varillas','Varillas',0],
  ['rallador','Rallador',0],['molde','Molde de horno',0],['colador','Colador',0]
];
