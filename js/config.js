/**
 * config.js
 * Listas de opções fixas usadas nos formulários.
 */
(function (App) {
  App.config = {
    FUEL_OPTIONS_VEHICLE: ['Gasolina', 'Etanol', 'Diesel', 'GNV', 'Flex (Gasolina/Etanol)'],
    FUEL_OPTIONS_FILLUP: [
      'Gasolina Comum',
      'Gasolina Aditivada',
      'Gasolina Podium',
      'Etanol',
      'Etanol Aditivado',
      'Diesel',
      'GNV',
    ],
    MOTORIZACOES: ['1.0', '1.2', '1.3', '1.4', '1.5', '1.6', '1.8', '2.0', '2.4', '3.0', '3.5', '160cc', '250cc', '300cc'],
    FUEL_FILTER_OPTIONS: [
      'Todos',
      'Gasolinas (todas)',
      'Gasolina Comum',
      'Gasolina Aditivada',
      'Gasolina Podium',
      'Etanol',
      'Etanol Aditivado',
      'Diesel',
      'GNV',
    ],
  };
})(window.App = window.App || {});
