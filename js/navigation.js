/**
 * navigation.js
 * Troca de abas (painel / abastecer / veículos / exportar) e
 * preenchimento do seletor de veículo no topo.
 */
(function (App) {
  const nav = {};

  const TAB_TITLES = {
    dashboard: 'Painel',
    fillups: 'Abastecimentos',
    vehicles: 'Veículos',
    export: 'Exportar dados',
  };

  nav.showTab = function (tab) {
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    document.getElementById('tab-' + tab).classList.add('active');
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));

    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) pageTitle.textContent = TAB_TITLES[tab] || 'Meu Veículo';

    const fab = document.getElementById('fabAdd');
    if (fab) {
      fab.style.display = (tab === 'export') ? 'none' : 'flex';
      fab.dataset.context = tab;
    }

    if (tab === 'dashboard') {
      App.filters.populateFuelSelect();
      App.dashboard.render();
    } else if (tab === 'fillups') App.fillups.renderList();
    else if (tab === 'vehicles') App.vehicles.renderList();
    else if (tab === 'export') App.exportData.renderTab();
  };

  nav.populateVehicleSelector = function () {
    const sel = document.getElementById('vehicleSwitch');
    const state = App.state;
    sel.innerHTML = '';

    if (state.vehicles.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'Nenhum veículo cadastrado';
      sel.appendChild(opt);
      sel.disabled = true;
      state.currentVehicleId = null;
      return;
    }

    sel.disabled = false;
    if (state.vehicles.length > 1) {
      const allOpt = document.createElement('option');
      allOpt.value = 'all';
      allOpt.textContent = 'Todos os veículos';
      sel.appendChild(allOpt);
    }
    state.vehicles.forEach((v) => {
      const opt = document.createElement('option');
      opt.value = v.id;
      opt.textContent = `${v.tipo === 'Moto' ? '🏍️' : '🚗'} ${App.utils.vehicleLabel(v)}`;
      sel.appendChild(opt);
    });

    if (!state.currentVehicleId || !state.vehicles.find((v) => v.id === state.currentVehicleId)) {
      state.currentVehicleId = state.vehicles.length >= 1 ? state.vehicles[0].id : 'all';
    }
    sel.value = state.currentVehicleId;
  };

  App.nav = nav;
})(window.App = window.App || {});
