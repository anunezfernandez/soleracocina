/* ==========================================================
   Solera · Recetas oficiales

   Ingredientes: [id, cantidad, unidad, 'opt']
     · cantidad 0 = al gusto
     · unidades contables en singular (diente, lata, lomo…): el plural se forma solo
     · 'opt' = OPCIONAL: el plato sigue siendo el mismo sin él. No cuenta
       para «Puedes hacerla ya» ni para «Faltan N». Para marcar o desmarcar
       un ingrediente como opcional, basta con añadir o quitar 'opt'.
   Pasos: "texto|minutos" activa un temporizador en ese paso.

   Las recetas oficiales no se modifican: cualquier cambio (sustituir,
   añadir o quitar un ingrediente esencial, cantidades, tiempos o pasos)
   se guarda como una creación propia en el laboratorio.
   ========================================================== */
window.SOLERA = window.SOLERA || {};

SOLERA.categories = {
  primeros:'Primeros', comidas:'Comidas', cenas:'Cenas', guarniciones:'Guarniciones',
  postres:'Postres', desayunos:'Desayunos', meriendas:'Meriendas'
};

(function () {
  const R = (id, name, cats, origin, emoji, t, diff, serves, tools, ings, steps, tech, desc) => ({
    id, name, cats, origin, emoji, prep: t[0], cook: t[1], rest: t[2] || 0, diff, serves, tools,
    ings: ings.map(([i, q, u, o]) => ({ id: i, qty: q, unit: u || '', opt: o === 'opt' })),
    steps: steps.map(s => { const [txt, m] = s.split('|'); return { txt, min: m ? +m : 0 }; }),
    tech, desc
  });

  SOLERA.recipes = [
    R('salmorejo','Salmorejo cordobés',['primeros','cenas'],'Córdoba','🍅',[15,0,60],1,4,['batidora','bol','cuchillo'],
      [['tomate',1000,'g'],['pan',200,'g'],['ajo',1,'diente'],['aceite',150,'ml'],['vinagre',1,'cda'],['sal',0],['huevo',2,'ud','opt'],['jamon_serrano',60,'g','opt']],
      ['Cuece los huevos 10 minutos y enfríalos en agua.|10','Tritura el tomate con el ajo y la sal hasta que quede muy fino.','Añade el pan troceado y deja que se empape 10 minutos.|10','Tritura de nuevo y añade el aceite en hilo sin parar: así emulsiona.','Corrige de sal y vinagre y enfría al menos una hora.|60','Sirve con huevo picado, jamón en virutas y un hilo de aceite.'],
      ['emulsion'],'Crema fría de tomate y pan. Si queda espeso de verdad, la emulsión ha salido bien.'),

    R('tortilla','Tortilla de patatas jugosa',['comidas','cenas'],'España','🥔',[15,30,5],2,4,['sarten','bol','cuchillo','tabla'],
      [['patata',700,'g'],['huevo',6,'ud'],['cebolla',1,'ud','opt'],['aceite',250,'ml'],['sal',0]],
      ['Pela y corta la patata en láminas finas; la cebolla en juliana.','Confita patata y cebolla en el aceite a fuego medio-bajo hasta que estén tiernas, sin dorar.|20','Escurre bien y mézclalas con los huevos batidos y la sal. Reposa 5 minutos.|5','Cuaja en la sartén con una cucharada de aceite, a fuego medio.|3','Dale la vuelta con un plato y termina 1-2 minutos más.|2'],
      ['confitar','cuajar'],'El truco está en el reposo de la mezcla: la patata absorbe huevo y queda jugosa.'),

    R('carbonara','Carbonara de verdad',['comidas'],'Roma','🍝',[10,12,0],2,2,['olla','sarten','bol','rallador'],
      [['pasta',200,'g'],['huevo',3,'ud'],['queso_curado',50,'g'],['bacon',100,'g'],['pimienta',0],['sal',0]],
      ['Pon a hervir agua con sal y cuece la pasta.|10','Dora el bacon en tiras en la sartén sin aceite, a fuego medio.|6','Bate 2 yemas y 1 huevo entero con el queso rallado y mucha pimienta.','Pasa la pasta a la sartén con el bacon y apaga el fuego.','Añade el huevo y un cazo de agua de cocción y remueve rápido hasta que quede cremosa.'],
      ['emulsion','maillard'],'Sin nata. El almidón del agua y el huevo forman la salsa fuera del fuego.'),

    R('pollo_miel_soja','Pollo con miel y soja en airfryer',['comidas','cenas'],'Fusión asiática','🍗',[10,18,30],1,2,['airfryer','bol','cuchillo'],
      [['pollo',500,'g'],['miel',2,'cda'],['soja',3,'cda'],['ajo',2,'diente'],['jengibre',1,'cdta','opt'],['sesamo',1,'cda','opt'],['arroz',150,'g','opt']],
      ['Trocea el pollo en dados grandes.','Mezcla soja, miel, ajo rallado y jengibre. Marina el pollo.|30','Cocina el pollo en la airfryer a 200 °C, agitando a mitad.|14','Reduce el resto de la marinada en un cazo hasta que espese y glasea el pollo.|3','Termina con sésamo y sirve con arroz.'],
      ['marinar','glasear','asar'],'Dulce, salado y con costra. Un básico para repetir cambiando la salsa.'),

    R('smash_burger','Smash burger',['cenas'],'Estados Unidos','🍔',[10,6,0],1,2,['sarten','cuchillo','tabla'],
      [['ternera_picada',300,'g'],['pan_burger',2,'ud'],['queso_lonchas',2,'ud','opt'],['cebolla',0.5,'ud','opt'],['mostaza',1,'cda','opt'],['pepinillo',4,'ud','opt'],['sal',0],['pimienta',0]],
      ['Haz 4 bolas de carne sin amasar demasiado.','Calienta la sartén al máximo sin aceite.|3','Coloca una bola y aplástala con fuerza con una espátula. Sal y pimienta.','A los 2 minutos dale la vuelta raspando la costra y pon el queso.|2','Tuesta el pan y monta con mostaza, cebolla fina y pepinillos.'],
      ['maillard'],'Aplastar la carne contra la sartén multiplica la costra dorada.'),

    R('huevos_rotos','Huevos rotos con jamón',['cenas'],'Andalucía','🍳',[10,25,0],1,2,['airfryer','sarten','cuchillo'],
      [['patata',400,'g'],['huevo',3,'ud'],['jamon_serrano',80,'g'],['aceite',4,'cda'],['sal',0],['pimenton',0,'','opt']],
      ['Corta las patatas en bastones y mezcla con aceite y sal.','Hazlas en la airfryer a 190 °C, agitando dos veces.|22','Fríe los huevos en aceite bien caliente para que la puntilla quede crujiente.|2','Pon los huevos sobre las patatas, añade el jamón y rómpelos en la mesa.'],
      ['asar','freir'],'Patatas de airfryer con menos grasa y el mismo resultado en la mesa.'),

    R('gambas_ajillo','Gambas al ajillo',['primeros','cenas'],'Andalucía','🦐',[5,6,0],1,2,['sarten','cuchillo'],
      [['gambas',300,'g'],['ajo',4,'diente'],['guindilla',1,'ud'],['aceite',100,'ml'],['perejil',0,'','opt'],['sal',0],['pan',0.5,'ud','opt']],
      ['Lamina los ajos y confítalos con la guindilla en el aceite a fuego bajo.|4','Sube el fuego y saltea las gambas 1-2 minutos (sécalas bien antes).|2','Sal, perejil y a la mesa con pan para mojar.'],
      ['confitar'],'Gambas congeladas y peladas: sin trabajo y en 10 minutos.'),

    R('pinchitos','Pinchitos morunos',['comidas','cenas'],'Andalucía y Magreb','🍢',[10,12,120],1,3,['airfryer','bol','cuchillo'],
      [['cerdo',500,'g'],['pimenton',1,'cda'],['comino',1,'cdta'],['ajo',2,'diente'],['limon',0.5,'ud'],['aceite',3,'cda'],['sal',0],['oregano',1,'cdta','opt']],
      ['Corta el cerdo en dados de 2-3 cm.','Mezcla especias, ajo, aceite, zumo de limón y sal. Marina como mínimo dos horas.|120','Ensarta en brochetas.','Cocina en airfryer a 200 °C, girando a mitad.|12'],
      ['marinar','asar'],'Mejor con presa o secreto: la grasa los mantiene jugosos.'),

    R('pasta_limon','Pasta al limón',['comidas','cenas'],'Costa Amalfitana','🍋',[5,12,0],1,2,['olla','sarten','rallador'],
      [['pasta',200,'g'],['limon',1,'ud'],['mantequilla',40,'g'],['queso_curado',50,'g'],['pimienta',0,'','opt'],['sal',0]],
      ['Cuece la pasta en agua con sal.|10','Funde la mantequilla con la ralladura de limón a fuego bajo.','Añade la pasta, el zumo, el queso y un cazo de agua de cocción.','Remueve con energía hasta que la salsa quede brillante.'],
      ['emulsion'],'Seis ingredientes y una salsa que se liga sola con el almidón.'),

    R('shakshuka','Shakshuka',['cenas','desayunos'],'Magreb y Oriente Próximo','🍳',[10,20,0],1,2,['sarten','cuchillo','tabla'],
      [['tomate_triturado',400,'g'],['huevo',4,'ud'],['cebolla',1,'ud'],['pimiento',1,'ud','opt'],['ajo',2,'diente'],['comino',1,'cdta'],['pimenton',1,'cdta'],['pan',0.5,'ud','opt'],['aceite',2,'cda']],
      ['Sofríe cebolla y pimiento en tiras.|8','Añade ajo y especias un minuto, después el tomate.|1','Cuece hasta que espese.|8','Haz huecos, casca los huevos y tapa hasta que cuaje la clara.|5','Sirve en la misma sartén con pan.'],
      ['sofreir','escalfar'],'Huevos escalfados en salsa de tomate especiada.'),

    R('curry_pollo','Curry de pollo cremoso',['comidas'],'India (versión casera)','🍛',[10,25,0],1,3,['sarten','olla','cuchillo'],
      [['pollo',500,'g'],['curry',2,'cda'],['nata',200,'ml'],['cebolla',1,'ud'],['ajo',2,'diente'],['tomate_triturado',200,'g'],['arroz',200,'g','opt'],['cilantro',0,'','opt']],
      ['Pon el arroz a cocer por absorción.|12','Dora el pollo en dados y resérvalo.|5','Sofríe cebolla y ajo; añade el curry y tuéstalo 30 segundos.|8','Agrega tomate y nata y deja reducir.|6','Devuelve el pollo y cocina 5 minutos más.|5'],
      ['sofreir','maillard','absorcion'],'Tostar la especia en grasa es lo que despierta el curry.'),

    R('ramen','Ramen rápido con huevo marinado',['cenas'],'Japón','🍜',[10,15,120],2,2,['olla','cazo','cuchillo'],
      [['fideos',200,'g'],['caldo',800,'ml'],['soja',4,'cda'],['huevo',2,'ud'],['ajo',2,'diente'],['jengibre',1,'cdta'],['cebolleta',1,'ud','opt'],['miel',1,'cdta','opt'],['sesamo',0,'','opt']],
      ['Cuece los huevos 6 min 30 s, enfríalos y pélalos.|7','Marínalos en 2 cdas de soja, miel y agua.|120','Calienta el caldo con ajo, jengibre y el resto de soja.|10','Cuece los fideos aparte y escúrrelos.|3','Monta: fideos, caldo, huevo partido y cebolleta.'],
      ['marinar','infusionar'],'Un huevo de yema melosa convierte unos fideos en cena seria.'),

    R('tacos_pollo','Tacos de pollo con lima',['cenas'],'México','🌮',[15,10,30],1,2,['sarten','bol','cuchillo'],
      [['tortillas',6,'ud'],['pollo',400,'g'],['lima',2,'ud'],['cilantro',0,'','opt'],['cebolla',0.5,'ud','opt'],['comino',1,'cdta'],['pimenton',1,'cdta'],['aguacate',1,'ud','opt'],['sal',0]],
      ['Marina el pollo en tiras con zumo de lima, especias y sal.|30','Dora el pollo en sartén muy caliente.|8','Calienta las tortillas en la sartén seca.','Aplasta el aguacate con lima y sal.','Monta con cebolla picada y cilantro.'],
      ['marinar','maillard'],'Rápido, fresco y para compartir.'),

    R('croque_madame','Croque madame',['cenas','meriendas'],'Francia','🥪',[10,15,0],2,2,['sarten','cazo','horno','varillas'],
      [['pan_molde',4,'ud'],['jamon_york',4,'ud'],['queso_lonchas',4,'ud'],['leche',200,'ml'],['mantequilla',20,'g'],['harina',20,'g'],['huevo',2,'ud'],['pimienta',0,'','opt']],
      ['Haz una bechamel: mantequilla, harina tostada y leche poco a poco.|5','Monta los sándwiches con jamón y queso y cúbrelos de bechamel.','Gratina en el horno a 220 °C.|8','Corona cada uno con un huevo frito.|2'],
      ['bechamel','freir'],'Tu sándwich mixto de siempre, en versión bistró.'),

    R('salmon_teriyaki','Salmón teriyaki',['comidas','cenas'],'Japón','🐟',[5,12,15],1,2,['airfryer','cazo'],
      [['salmon',2,'lomo'],['soja',3,'cda'],['miel',1,'cda'],['ajo',1,'diente'],['jengibre',1,'cdta','opt'],['sesamo',0,'','opt'],['arroz',150,'g','opt']],
      ['Marina el salmón en soja, miel, ajo y jengibre.|15','Hazlo en la airfryer a 190 °C.|9','Reduce la marinada en un cazo hasta que nape.|3','Pinta el salmón con la salsa y espolvorea sésamo.'],
      ['marinar','glasear'],'Lomos sin espinas: pescado sin complicaciones.'),

    R('pasta_atun','Pasta con atún y tomate',['comidas'],'Casa','🍝',[5,12,0],1,2,['olla','sarten'],
      [['pasta',200,'g'],['atun',2,'lata'],['tomate_frito',200,'g'],['cebolla',0.5,'ud','opt'],['oregano',0,'','opt'],['queso_curado',30,'g','opt']],
      ['Cuece la pasta.|10','Pocha la cebolla, añade tomate y orégano.|6','Incorpora el atún escurrido sin romperlo mucho.','Mezcla con la pasta y termina con queso.'],
      ['sofreir'],'Despensa pura, con la cebolla como diferencia.'),

    R('hummus','Hummus',['meriendas','primeros'],'Levante mediterráneo','🫘',[10,0,0],1,4,['batidora','bol'],
      [['garbanzos',400,'g'],['tahini',2,'cda'],['limon',1,'ud'],['ajo',1,'diente'],['comino',0.5,'cdta','opt'],['aceite',3,'cda'],['pimenton',0,'','opt'],['sal',0]],
      ['Escurre los garbanzos y guarda algo del líquido.','Tritura con tahini, limón, ajo, comino y sal.','Añade agua fría poco a poco hasta que quede muy cremoso.','Sirve con aceite y pimentón.'],
      ['emulsion'],'El agua fría al triturar es lo que lo deja sedoso.'),

    R('arroz_blanco','Arroz blanco perfecto',['guarniciones'],'Universal','🍚',[3,12,10],1,3,['cazo','colador'],
      [['arroz',200,'g'],['ajo',1,'diente','opt'],['aceite',1,'cda'],['sal',0]],
      ['Lava el arroz hasta que el agua salga clara.','Nacara el arroz con el ajo en el aceite.|1','Añade 300 ml de agua y sal; tapa a fuego mínimo.|12','Reposa tapado sin destapar.|10'],
      ['absorcion'],'La guarnición que sostiene medio recetario.'),

    R('patatas_pobre','Patatas a lo pobre',['guarniciones'],'Andalucía','🥔',[10,25,0],1,3,['sarten','cuchillo','tabla'],
      [['patata',600,'g'],['cebolla',1,'ud'],['pimiento',1,'ud','opt'],['ajo',2,'diente'],['aceite',150,'ml'],['sal',0]],
      ['Corta patata en rodajas, cebolla y pimiento en tiras.','Confítalo todo a fuego medio-bajo.|20','Sube el fuego al final para dorar ligeramente.|4','Escurre el aceite y sala.'],
      ['confitar'],'Clásico andaluz para acompañar carne, huevos o pescado.'),

    R('patatas_air','Patatas crujientes con romero',['guarniciones'],'Mediterráneo','🍟',[5,20,0],1,2,['airfryer','bol'],
      [['patata',400,'g'],['aceite',1,'cda'],['pimenton',1,'cdta','opt'],['romero',0,'','opt'],['sal',0]],
      ['Corta en gajos y sécalos bien.','Mezcla con aceite, pimentón, romero y sal.','Airfryer a 200 °C, agitando cada 7 minutos.|20'],
      ['asar'],'Secar la patata es lo que da el crujiente.'),

    R('tarta_queso','Tarta de queso quemada',['postres'],'País Vasco','🍰',[10,40,240],1,8,['horno','bol','varillas','molde'],
      [['queso_crema',500,'g'],['huevo',3,'ud'],['azucar',150,'g'],['nata',200,'ml'],['harina',1,'cda']],
      ['Precalienta el horno a 220 °C.|10','Mezcla queso y azúcar; añade los huevos uno a uno.','Agrega nata y harina tamizada.','Vierte en molde con papel arrugado y hornea hasta que se dore por arriba y tiemble en el centro.|38','Enfría a temperatura ambiente y después en nevera.|240'],
      ['asar'],'Cinco ingredientes, sin base y sin baño maría.'),

    R('torrijas','Torrijas',['postres','meriendas'],'Andalucía','🍞',[10,15,60],2,6,['sarten','cazo','bol'],
      [['pan',1,'barra'],['leche',500,'ml'],['azucar',80,'g'],['canela',1,'rama'],['limon',1,'piel','opt'],['huevo',3,'ud'],['aceite',300,'ml'],['miel',0,'','opt']],
      ['Infusiona la leche con azúcar, canela y piel de limón.|10','Corta pan del día anterior en rebanadas gruesas y empápalas.|60','Pásalas por huevo batido.','Fríe en aceite caliente hasta dorar por ambos lados.|3','Termina con azúcar y canela o con miel.'],
      ['infusionar','freir'],'Dulce de Semana Santa que funciona cualquier mes.'),

    R('naranja_aceite','Naranja con aceite, miel y sal',['postres'],'Andalucía','🍊',[5,0,0],1,2,['cuchillo','tabla'],
      [['naranja',2,'ud'],['aceite',2,'cda'],['miel',1,'cda'],['sal',0],['canela',0,'','opt']],
      ['Pela las naranjas a lo vivo y córtalas en rodajas.','Riega con aceite y miel.','Termina con unas escamas de sal y canela.'],
      [],'Contraste dulce-salado en cinco minutos.'),

    R('mollete','Mollete con tomate y jamón',['desayunos','meriendas'],'Antequera','🥖',[5,4,0],1,1,['grill','rallador'],
      [['pan',1,'ud'],['tomate',1,'ud'],['aceite',1,'cda'],['jamon_serrano',30,'g'],['sal',0]],
      ['Tuesta el pan en el grill.|3','Ralla el tomate y sálalo.','Aceite, tomate y jamón encima.'],
      [],'El desayuno andaluz por excelencia.'),

    R('tortitas','Tortitas americanas',['desayunos','meriendas'],'Estados Unidos','🥞',[10,15,5],1,3,['sarten','bol','varillas'],
      [['harina',200,'g'],['leche',250,'ml'],['huevo',2,'ud'],['azucar',2,'cda'],['levadura',1,'cdta'],['mantequilla',30,'g'],['miel',0,'','opt']],
      ['Mezcla los secos por un lado y los líquidos con la mantequilla fundida por otro.','Une sin batir de más: unos grumos están bien. Reposa.|5','Sartén a fuego medio con muy poca grasa.','Da la vuelta cuando salgan burbujas en la superficie.|2'],
      [],'Batir poco es lo que las deja esponjosas.'),

    R('mixto_pro','Sándwich mixto de grill',['meriendas','cenas'],'Casa','🥪',[3,5,0],1,1,['grill'],
      [['pan_molde',2,'ud'],['jamon_york',2,'ud'],['queso_lonchas',2,'ud'],['mantequilla',10,'g'],['mostaza',1,'cdta','opt']],
      ['Unta mantequilla por fuera del pan y mostaza por dentro.','Monta con jamón y queso.','Grill hasta que el queso funda y el pan quede dorado.|5'],
      ['maillard'],'Dos cambios pequeños sobre tu clásico: mantequilla fuera y mostaza dentro.'),

    R('tostada_aguacate','Tostada de aguacate y huevo',['desayunos','meriendas'],'Contemporánea','🥑',[5,5,0],2,1,['cazo','grill'],
      [['pan',1,'rebanada'],['aguacate',0.5,'ud'],['lima',0.5,'ud'],['huevo',1,'ud'],['vinagre',1,'cdta'],['sal',0],['guindilla',0,'','opt']],
      ['Tuesta el pan.|3','Aplasta el aguacate con lima y sal.','Escalfa el huevo en agua con vinagre.|3','Monta y termina con guindilla.'],
      ['escalfar'],'Buen ejercicio para dominar el huevo escalfado.')
  ];
})();

/* ---------- Sustituciones en los pasos ----------
   Palabras con las que cada ingrediente aparece en el texto de los pasos.
   Al sustituir un ingrediente, esas palabras se cambian por el nombre del
   sustituto (con su artículo). Si un ingrediente no aparece aquí, se usa
   su nombre corto del laboratorio. */
SOLERA.stepTerms = {
  huevo: ['huevos', 'huevo'], patata: ['patatas', 'patata'], ternera_picada: ['carne'], queso_curado: ['queso'],
  queso_lonchas: ['queso'], tomate_triturado: ['tomate'], tomate_frito: ['tomate'], jamon_serrano: ['jamón'],
  jamon_york: ['jamón'], salmon: ['salmón'], limon: ['limón'], ajo: ['ajos', 'ajo'], azucar: ['azúcar'],
  atun: ['atún'], cuscus: ['cuscús'], champinones: ['champiñones'], tortillas: ['tortillas'], pan_burger: ['pan'],
  pan_molde: ['pan'], leche_coco: ['leche de coco'], pimiento: ['pimiento'], cebolla: ['cebolla'], aceite: ['aceite']
};
/* Nombre y artículo con los que entra un sustituto en el texto de los pasos */
SOLERA.stepNames = {
  pollo: ['el', 'pollo'], pavo: ['el', 'pavo'], tofu: ['el', 'tofu'], cerdo: ['el', 'cerdo'], garbanzos: ['los', 'garbanzos'],
  lentejas: ['las', 'lentejas'], champinones: ['los', 'champiñones'], jamon_serrano: ['el', 'jamón'], bacon: ['el', 'bacon'],
  merluza: ['la', 'merluza'], salmon: ['el', 'salmón'], cebolleta: ['la', 'cebolleta'], cebolla: ['la', 'cebolla'],
  cilantro: ['el', 'cilantro'], perejil: ['el', 'perejil'], lima: ['la', 'lima'], limon: ['el', 'limón'], miel: ['la', 'miel'],
  azucar: ['el', 'azúcar'], leche_coco: ['la', 'leche de coco'], yogur: ['el', 'yogur'], nata: ['la', 'nata'],
  queso_crema: ['el', 'queso crema'], aceite: ['el', 'aceite'], mantequilla: ['la', 'mantequilla'],
  tomate_triturado: ['el', 'tomate triturado'], tomate: ['el', 'tomate'], tomate_frito: ['el', 'tomate frito'],
  soja: ['la', 'soja'], pimenton: ['el', 'pimentón'], cuscus: ['el', 'cuscús'], quinoa: ['la', 'quinoa'], pasta: ['la', 'pasta'],
  patata: ['las', 'patatas'], arroz: ['el', 'arroz'], fideos: ['los', 'fideos'], boniato: ['el', 'boniato'],
  calabacin: ['el', 'calabacín'], zanahoria: ['la', 'zanahoria'], berenjena: ['la', 'berenjena'], espinacas: ['las', 'espinacas'],
  brocoli: ['el', 'brócoli'], almendra: ['la', 'almendra'], cacahuete: ['el', 'cacahuete'], curry: ['el', 'curry'],
  pimiento: ['el', 'pimiento']
};
