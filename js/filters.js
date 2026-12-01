/**
 * filters.js
 * Filtragem dos abastecimentos por veículo selecionado, período
 * e tipo de combustível (usados no painel).
 */
(function (App) {
  const filters = {};

  /** Abastecimentos do veículo selecionado (ou de todos), sem filtro de período/combustível. */
  filters.getScopedFillups = function () {
    const { currentVehicleId, fillups } = App.state;
    if (currentVehicleId === 'all') return fillups.slice();
    return fillups.filter((f) => f.vehicleId === currentVehicleId);
  };

  /** Aplica o filtro de tipo de combustível escolhido no painel. */
  filters.applyFuelFilter = function (list) {
    const fuel = App.state.fuelFilter;
    if (!fuel || fuel === 'Todos') return list;
    if (fuel === 'Gasolinas (todas)') return list.filter((f) => App.utils.fuelFamily(f.combustivel) === 'Gasolina');
    return list.filter((f) => f.combustivel === fuel);
  };

  /** Abastecimentos do veículo selecionado, dentro do período do painel — SEM o filtro de combustível.
   *  Usado por seções que já quebram os dados por combustível (comparação, melhor/pior),
   *  para que o filtro de combustível do topo não as esvazie. */
  filters.getPeriodScopedFillups = function () {
    const { filterMode, filterVals } = App.state;
    let list = filters.getScopedFillups();
    if (filterMode === 'month' && filterVals.month) {
      list = list.filter((f) => f.data.startsWith(filterVals.month));
    } else if (filterMode === 'year' && filterVals.year) {
      list = list.filter((f) => f.data.startsWith(filterVals.year));
    } else if (filterMode === 'custom') {
      if (filterVals.start) list = list.filter((f) => f.data >= filterVals.start);
      if (filterVals.end) list = list.filter((f) => f.data <= filterVals.end);
    }
    return list.sort((a, b) => a.data.localeCompare(b.data));
  };

  /** Abastecimentos do veículo selecionado, dentro do período e combustível do painel. */
  filters.getFilteredFillups = function () {
    const list = filters.applyFuelFilter(filters.getPeriodScopedFillups());
    return list;
  };

  /** Renderiza os campos extras do filtro de período (mês / ano / intervalo). */
  filters.renderFilterDetail = function () {
    const el = document.getElementById('filterDetail');
    const { filterMode, filterVals } = App.state;

    if (filterMode === 'month') {
      el.innerHTML = `<input type="month" id="filterMonthInput" value="${filterVals.month || App.utils.todayIso().slice(0, 7)}">`;
      filterVals.month = document.getElementById('filterMonthInput').value;
      document.getElementById('filterMonthInput').addEventListener('change', (e) => {
        filterVals.month = e.target.value;
        App.dashboard.render();
      });
    } else if (filterMode === 'year') {
      const y = new Date().getFullYear();
      el.innerHTML = `<input type="number" id="filterYearInput" min="2000" max="2100" value="${filterVals.year || y}">`;
      filterVals.year = document.getElementById('filterYearInput').value;
      document.getElementById('filterYearInput').addEventListener('change', (e) => {
        filterVals.year = e.target.value;
        App.dashboard.render();
      });
    } else if (filterMode === 'custom') {
      const attrs = 'type="text" class="date-br" inputmode="numeric" maxlength="10" placeholder="DD/MM/AAAA" autocomplete="off"';
      el.innerHTML = `<input ${attrs} id="filterStartInput" value="${App.utils.isoToBr(filterVals.start)}"><input ${attrs} id="filterEndInput" value="${App.utils.isoToBr(filterVals.end)}">`;
      const bind = (id, key) => {
        const input = document.getElementById(id);
        const apply = () => {
          const iso = App.utils.brToIso(input.value);
          if (input.value.length === 10 && !iso) return; // data inexistente: ignora
          if (input.value.length !== 10 && input.value !== '') return; // ainda digitando
          filterVals[key] = iso;
          App.dashboard.render();
        };
        input.addEventListener('input', apply);
        input.addEventListener('change', apply);
      };
      bind('filterStartInput', 'start');
      bind('filterEndInput', 'end');
    } else {
      el.innerHTML = '';
    }
  };

  /** Preenche o seletor de combustível do painel (uma única vez). */
  filters.populateFuelSelect = function () {
    const sel = document.getElementById('fuelFilterSelect');
    if (!sel || sel.dataset.filled) return;
    sel.innerHTML = App.config.FUEL_FILTER_OPTIONS.map((o) => `<option value="${o}">${o}</option>`).join('');
    sel.value = App.state.fuelFilter;
    sel.dataset.filled = '1';
    sel.addEventListener('change', (e) => {
      App.state.fuelFilter = e.target.value;
      App.dashboard.render();
    });
  };

  App.filters = filters;
})(window.App = window.App || {});
