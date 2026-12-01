/**
 * vehicles.js
 * Cadastro de veículos: listagem e formulário (criar/editar).
 */
(function (App) {
  const { escapeHtml, vehicleLabel, getVehicle } = App.utils;
  const vehicles = {};
  const FLEX_VALUE = 'Flex (Gasolina/Etanol)';

  vehicles.renderList = function () {
    const container = document.getElementById('vehiclesList');
    const state = App.state;

    if (state.vehicles.length === 0) {
      container.innerHTML = App.ui.emptyStateHtml(
        'carIcon',
        'Nenhum veículo cadastrado ainda. Cadastre um carro ou moto para começar.',
        'Cadastrar veículo',
        'vehicles',
      );
      const btn = container.querySelector('[data-goto]');
      if (btn) {
        btn.removeAttribute('data-goto');
        btn.addEventListener('click', () => vehicles.openForm());
      }
      return;
    }

    container.innerHTML = state.vehicles.map((v) => `
      <div class="list-item">
        <div class="li-top">
          <div style="display:flex; gap:10px; align-items:center;">
            <div class="veh-icon">${v.tipo === 'Moto' ? '🏍️' : '🚗'}</div>
            <div>
              <div class="li-title">${escapeHtml(vehicleLabel(v))}</div>
              <div class="li-sub">${escapeHtml(v.motorizacao)} · ${escapeHtml(v.combustivel)}</div>
            </div>
          </div>
        </div>
        ${vehicles.renderKmlSummary(v)}
        <div class="li-actions">
          <button class="icon-btn edit-btn" data-edit="${v.id}">${App.icons.edit()}</button>
          <button class="icon-btn danger" data-delete="${v.id}">${App.icons.trash()}</button>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => vehicles.openForm(b.dataset.edit)));
    container.querySelectorAll('[data-delete]').forEach((b) => b.addEventListener('click', () => App.modals.confirmDelete('vehicle', b.dataset.delete)));
  };

  /** Mostra, quando preenchida, a média de KM/L informada pelo fabricante. */
  vehicles.renderKmlSummary = function (v) {
    const kml = v.kmlFabricante;
    if (!kml || Object.keys(kml).length === 0) return '';
    const parts = Object.keys(kml).map((fuel) => `${fuel}: <b>${kml[fuel]} km/l</b>`);
    return `<div class="li-extra"><div class="li-extra-row"><span class="lbl">Fabricante</span><span>${parts.join(' · ')}</span></div></div>`;
  };

  /** Monta o(s) campo(s) de KM/L do fabricante de acordo com o combustível escolhido. */
  function kmlFieldsHtml(combustivel, existingKml) {
    const kml = existingKml || {};
    if (combustivel === FLEX_VALUE) {
      return `
        <div class="field-row">
          <div class="field">
            <label>Média de KM/L informado pelo fabricante — Gasolina</label>
            <input type="number" step="0.1" min="0" name="kmlGasolina" value="${kml.Gasolina != null ? kml.Gasolina : ''}" placeholder="Ex: 12.5">
          </div>
          <div class="field">
            <label>Média de KM/L informado pelo fabricante — Etanol</label>
            <input type="number" step="0.1" min="0" name="kmlEtanol" value="${kml.Etanol != null ? kml.Etanol : ''}" placeholder="Ex: 8.7">
          </div>
        </div>
        <p class="hint">Esse valor calibra a faixa "OK" do velocímetro do painel.</p>
      `;
    }
    return `
      <div class="field">
        <label>Média de KM/L informado pelo fabricante — ${combustivel}</label>
        <input type="number" step="0.1" min="0" name="kmlPrincipal" value="${kml[combustivel] != null ? kml[combustivel] : ''}" placeholder="Ex: 10.4">
      </div>
      <p class="hint">Esse valor calibra a faixa "OK" do velocímetro do painel.</p>
    `;
  }

  vehicles.openForm = function (id) {
    const state = App.state;
    const editing = id ? getVehicle(id) : null;
    const motorList = App.config.MOTORIZACOES.map((m) => `<option value="${m}">`).join('');
    const initialCombustivel = editing ? editing.combustivel : App.config.FUEL_OPTIONS_VEHICLE[0];

    App.modals.open(`
      <div class="modal-title">${editing ? 'Editar veículo' : 'Novo veículo'}</div>
      <form id="vehicleForm">
        <div class="field">
          <label>Tipo de veículo</label>
          <div class="radio-row">
            <label class="radio-chip ${(!editing || editing.tipo === 'Carro') ? 'checked' : ''}">
              <input type="radio" name="tipo" value="Carro" ${(!editing || editing.tipo === 'Carro') ? 'checked' : ''}>🚗 Carro
            </label>
            <label class="radio-chip ${editing && editing.tipo === 'Moto' ? 'checked' : ''}">
              <input type="radio" name="tipo" value="Moto" ${editing && editing.tipo === 'Moto' ? 'checked' : ''}>🏍️ Moto
            </label>
          </div>
        </div>
        <div class="field-row">
          <div class="field"><label>Marca</label><input type="text" name="marca" required value="${editing ? escapeHtml(editing.marca) : ''}" placeholder="Ex: Volkswagen"></div>
          <div class="field"><label>Modelo</label><input type="text" name="modelo" required value="${editing ? escapeHtml(editing.modelo) : ''}" placeholder="Ex: Gol"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Ano</label><input type="number" name="ano" required min="1950" max="2100" value="${editing ? editing.ano : ''}" placeholder="2022"></div>
          <div class="field">
            <label>Motorização</label>
            <input type="text" name="motorizacao" list="motorList" required value="${editing ? escapeHtml(editing.motorizacao) : ''}" placeholder="Ex: 1.6">
            <datalist id="motorList">${motorList}</datalist>
          </div>
        </div>
        <div class="field">
          <label>Tipo de combustível do veículo</label>
          <select name="combustivel" id="vehicleFuelSelect">
            ${App.config.FUEL_OPTIONS_VEHICLE.map((o) => `<option value="${o}" ${initialCombustivel === o ? 'selected' : ''}>${o}</option>`).join('')}
          </select>
        </div>
        <div id="kmlFieldsWrap">${kmlFieldsHtml(initialCombustivel, editing ? editing.kmlFabricante : null)}</div>
        <div class="btn-row">
          <button type="button" class="btn block" id="cancelVehicle">Cancelar</button>
          <button type="submit" class="btn primary block">Salvar</button>
        </div>
      </form>
    `);

    document.querySelectorAll('#vehicleForm .radio-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#vehicleForm .radio-chip').forEach((c) => c.classList.remove('checked'));
        chip.classList.add('checked');
      });
    });

    document.getElementById('vehicleFuelSelect').addEventListener('change', (e) => {
      const kml = editing && e.target.value === editing.combustivel ? editing.kmlFabricante : null;
      document.getElementById('kmlFieldsWrap').innerHTML = kmlFieldsHtml(e.target.value, kml);
    });

    document.getElementById('cancelVehicle').addEventListener('click', App.modals.close);

    document.getElementById('vehicleForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const combustivel = fd.get('combustivel');
      const kmlFabricante = {};
      if (combustivel === FLEX_VALUE) {
        const g = parseFloat(fd.get('kmlGasolina'));
        const et = parseFloat(fd.get('kmlEtanol'));
        if (g > 0) kmlFabricante.Gasolina = g;
        if (et > 0) kmlFabricante.Etanol = et;
      } else {
        const v = parseFloat(fd.get('kmlPrincipal'));
        if (v > 0) kmlFabricante[combustivel] = v;
      }

      const data = {
        id: editing ? editing.id : App.utils.uid(),
        tipo: fd.get('tipo'),
        marca: fd.get('marca').trim(),
        modelo: fd.get('modelo').trim(),
        ano: parseInt(fd.get('ano'), 10),
        motorizacao: fd.get('motorizacao').trim(),
        combustivel,
        kmlFabricante,
      };
      if (editing) {
        const idx = state.vehicles.findIndex((v) => v.id === editing.id);
        state.vehicles[idx] = data;
      } else {
        state.vehicles.push(data);
      }
      await App.storage.saveVehicles();
      App.nav.populateVehicleSelector();
      App.modals.close();
      vehicles.renderList();
      if (!editing) {
        state.currentVehicleId = data.id;
        document.getElementById('vehicleSwitch').value = data.id;
      }
      if (document.getElementById('tab-dashboard').classList.contains('active')) App.dashboard.render();
    });
  };

  App.vehicles = vehicles;
})(window.App = window.App || {});
