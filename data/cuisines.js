/* ==========================================================
   Solera · Estilos de cocina
   Cada receta oficial pertenece a un estilo. Sustituye al antiguo
   «origen» en tarjetas y filtros; el origen concreto (Córdoba,
   Antequera…) se sigue mostrando como detalle en la ficha.
   Para cambiar el estilo de una receta, basta con moverla de lista.
   Una receta que no aparezca en ninguna lista se considera «De diario».
   ========================================================== */
window.SOLERA = window.SOLERA || {};

SOLERA.cuisines = {
  espanola:     { name: 'Española y andaluza', icon: '🫒' },
  mediterranea: { name: 'Mediterránea',        icon: '🍋' },
  asiatica:     { name: 'Asiática',            icon: '🥢' },
  americana:    { name: 'Americana',           icon: '🌮' },
  francesa:     { name: 'Francesa',            icon: '🥖' },
  diario:       { name: 'De diario',           icon: '🏠' }
};

(function () {
  const groups = {
    espanola:     ['salmorejo', 'tortilla', 'gambas_ajillo', 'huevos_rotos', 'pinchitos', 'torrijas', 'mollete', 'patatas_pobre', 'naranja_aceite', 'tarta_queso'],
    mediterranea: ['hummus', 'shakshuka', 'pasta_limon', 'carbonara', 'patatas_air'],
    asiatica:     ['ramen', 'salmon_teriyaki', 'pollo_miel_soja', 'curry_pollo'],
    americana:    ['smash_burger', 'tacos_pollo', 'tortitas'],
    francesa:     ['croque_madame'],
    diario:       ['arroz_blanco', 'pasta_atun', 'mixto_pro', 'tostada_aguacate']
  };
  SOLERA.recipeCuisine = {};
  Object.entries(groups).forEach(([c, ids]) => ids.forEach(id => { SOLERA.recipeCuisine[id] = c; }));
})();

/* Orígenes genéricos que no se muestran como detalle en la ficha */
SOLERA.genericOrigins = ['Casa', 'Universal', 'Contemporánea'];
