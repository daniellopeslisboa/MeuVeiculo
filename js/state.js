/**
 * state.js
 * Estado central da aplicação. Todos os módulos leem/escrevem aqui,
 * evitando variáveis globais soltas.
 */
(function (App) {
  App.state = {
    vehicles: [],
    fillups: [],
    currentVehicleId: null, // 'all' ou o id de um veículo
    theme: 'dark',
    filterMode: 'all', // 'all' | 'month' | 'year' | 'custom'
    filterVals: { month: '', year: '', start: '', end: '' },
    fuelFilter: 'Todos', // ver App.config.FUEL_FILTER_OPTIONS
    fillupSort: 'data', // 'data' | 'melhorMedia' | 'piorMedia' | 'maiorValor' | 'menorValor'
    consumptionChart: null,
    gaugeAnim: { current: 0, raf: null },
  };
})(window.App = window.App || {});
