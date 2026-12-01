/**
 * fillups.js
 * Abastecimentos: listagem e formulário (criar/editar).
 */
(function (App) {
  const { escapeHtml, fmtDate, fmtNum, fmtCurrency, computeFillupMetrics, getVehicle, vehicleLabel } = App.utils;
  const fillups = {};

  /** Ordena o histórico de acordo com o critério escolhido pelo usuário. */
  function sortFillups(list, mode) {
    const withMetrics = list.map((f) => ({ f, m: computeFillupMetrics(f) }));
    switch (mode) {
      case 'melhorMedia':
        withMetrics.sort((a, b) => b.m.kmPorLitro - a.m.kmPorLitro);
        break;
      case 'piorMedia':
        withMetrics.sort((a, b) => a.m.kmPorLitro - b.m.kmPorLitro);
        break;
      case 'maiorValor':
        withMetrics.sort((a, b) => b.f.custoTotal - a.f.custoTotal);
        break;
      case 'menorValor':
        withMetrics.sort((a, b) => a.f.custoTotal - b.f.custoTotal);
        break;
      case 'antigo':
        withMetrics.sort((a, b) => a.f.data.localeCompare(b.f.data));
        break;
      case 'data':
      default:
        withMetrics.sort((a, b) => b.f.data.localeCompare(a.f.data));
        break;
    }
    return withMetrics.map((x) => x.f);
  }

  /** Retorna o KM final do abastecimento mais recente do veículo (para
   *  sugerir automaticamente o KM inicial do próximo registro). */
  function getSuggestedKmInicial(vehicleId, excludeId) {
    const records = App.state.fillups.filter((f) => f.vehicleId === vehicleId && f.id !== excludeId);
    if (records.length === 0) return '';
    const last = records.slice().sort((a, b) => {
      const byDate = a.data.localeCompare(b.data);
      if (byDate !== 0) return byDate;
      return a.kmFinal - b.kmFinal;
    }).pop();
    return last ? last.kmFinal : '';
  }


  fillups.renderList = function () {
    const container = document.getElementById('fillupsList');
    const state = App.state;

    if (state.vehicles.length === 0) {
      container.innerHTML = App.ui.emptyStateHtml('carIcon', 'Cadastre um veículo antes de registrar abastecimentos.', 'Cadastrar veículo', 'vehicles');
      App.ui.bindEmptyStateGoto(container);
      return;
    }

    const list = sortFillups(App.filters.getScopedFillups(), state.fillupSort);
    if (list.length === 0) {
      container.innerHTML = App.ui.emptyStateHtml('fuelIcon', 'Nenhum abastecimento registrado ainda. Toque em + para adicionar o primeiro.', 'Registrar agora', 'fillups');
      const btn = container.querySelector('[data-goto]');
      if (btn) btn.addEventListener('click', () => fillups.openForm());
      return;
    }

    container.innerHTML = list.map((f) => {
      const m = computeFillupMetrics(f);
      const veh = getVehicle(f.vehicleId);
      return `
        <div class="list-item">
          <div class="li-top">
            <div>
              <div class="li-title">${fmtDate(f.data)}</div>
              <div class="li-sub">${escapeHtml(f.combustivel)}${state.currentVehicleId === 'all' && veh ? ' · ' + escapeHtml(vehicleLabel(veh)) : ''}</div>
            </div>
            <span class="li-chip">${App.utils.fmtLitros(f.litros)} L</span>
          </div>
          <div class="li-km-row">
            <div class="li-km"><span class="lbl">KM inicial</span><b>${fmtNum(f.kmInicial, 0)}</b></div>
            <div class="li-km-arrow">→</div>
            <div class="li-km"><span class="lbl">KM final</span><b>${fmtNum(f.kmFinal, 0)}</b></div>
          </div>
          <div class="li-metrics">
            <div class="li-metric"><div class="m-val">${fmtNum(m.kmRodados, 0)}</div><div class="m-lbl">KM rodados</div></div>
            <div class="li-metric"><div class="m-val">${fmtNum(m.kmPorLitro, 1)}</div><div class="m-lbl">KM/L</div></div>
            <div class="li-metric"><div class="m-val">${fmtCurrency(m.custoPorLitro)}</div><div class="m-lbl">Custo/L</div></div>
            <div class="li-metric"><div class="m-val">${fmtCurrency(m.custoPorKm)}</div><div class="m-lbl">Custo/KM</div></div>
          </div>
          ${(f.posto || f.observacoes) ? `
          <div class="li-extra">
            ${f.posto ? `<div class="li-extra-row"><span class="lbl">Posto</span><span>${escapeHtml(f.posto)}</span></div>` : ''}
            ${f.observacoes ? `<div class="li-extra-row"><span class="lbl">Obs.</span><span>${escapeHtml(f.observacoes)}</span></div>` : ''}
          </div>` : ''}
          <div class="li-actions">
            <button class="icon-btn edit-btn" data-edit="${f.id}">${App.icons.edit()}</button>
            <button class="icon-btn danger" data-delete="${f.id}">${App.icons.trash()}</button>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => fillups.openForm(b.dataset.edit)));
    container.querySelectorAll('[data-delete]').forEach((b) => b.addEventListener('click', () => App.modals.confirmDelete('fillup', b.dataset.delete)));
  };

  fillups.openForm = function (id) {
    const state = App.state;
    if (state.vehicles.length === 0) return;
    const editing = id ? state.fillups.find((f) => f.id === id) : null;
    const defaultVehicleId = editing ? editing.vehicleId : (state.currentVehicleId !== 'all' ? state.currentVehicleId : state.vehicles[0].id);
    const needsVehiclePicker = state.vehicles.length > 1;
    const todayIso = App.utils.todayIso();
    const suggestedKmInicial = editing ? editing.kmInicial : getSuggestedKmInicial(defaultVehicleId, null);

    App.modals.open(`
      <div class="modal-title">${editing ? 'Editar abastecimento' : 'Novo abastecimento'}</div>
      <form id="fillupForm">
        ${needsVehiclePicker ? `
        <div class="field">
          <label>Veículo</label>
          <select name="vehicleId" id="fillupVehicleSelect">
            ${state.vehicles.map((v) => `<option value="${v.id}" ${defaultVehicleId === v.id ? 'selected' : ''}>${v.tipo === 'Moto' ? '🏍️' : '🚗'} ${escapeHtml(vehicleLabel(v))}</option>`).join('')}
          </select>
        </div>` : `<input type="hidden" name="vehicleId" value="${defaultVehicleId}">`}
        <div class="field">
          <label>Data do abastecimento</label>
          <input type="text" name="data" class="date-br" required inputmode="numeric" maxlength="10" placeholder="DD/MM/AAAA" autocomplete="off" value="${App.utils.isoToBr(editing ? editing.data : todayIso)}">
        </div>
        <div class="field-row">
          <div class="field">
            <label>KM inicial</label>
            <input type="number" step="0.1" name="kmInicial" required value="${suggestedKmInicial}">
            ${(!editing && suggestedKmInicial !== '') ? '<span class="hint" id="kmInicialHint">Preenchido com o KM final do último abastecimento — edite se quiser.</span>' : ''}
          </div>
          <div class="field"><label>KM final</label><input type="number" step="0.1" name="kmFinal" required value="${editing ? editing.kmFinal : ''}"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Litros abastecidos</label><input type="text" name="litros" class="litros-br" required inputmode="decimal" maxlength="7" placeholder="00,00" autocomplete="off" value="${editing ? App.utils.fmtLitros(editing.litros) : ''}"></div>
          <div class="field"><label>Custo total (R$)</label><input type="number" step="0.01" name="custoTotal" required value="${editing ? editing.custoTotal : ''}"></div>
        </div>
        <div class="field">
          <label>Combustível utilizado</label>
          <select name="combustivel">
            ${App.config.FUEL_OPTIONS_FILLUP.map((o) => `<option value="${o}" ${editing && editing.combustivel === o ? 'selected' : ''}>${o}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Posto do abastecimento <span class="hint" style="display:inline;">(opcional)</span></label>
          <input type="text" name="posto" maxlength="80" value="${editing && editing.posto ? escapeHtml(editing.posto) : ''}" placeholder="Ex: Posto Ipiranga - BR-101">
        </div>
        <div class="field">
          <label>Observações <span class="hint" style="display:inline;">(opcional)</span></label>
          <input type="text" name="observacoes" maxlength="200" value="${editing && editing.observacoes ? escapeHtml(editing.observacoes) : ''}" placeholder="Ex: tanque cheio, filtro trocado...">
        </div>
        <p class="hint" id="fillupHint"></p>
        <div class="btn-row">
          <button type="button" class="btn block" id="cancelFillup">Cancelar</button>
          <button type="submit" class="btn primary block">Salvar</button>
        </div>
      </form>
    `);

    document.getElementById('cancelFillup').addEventListener('click', App.modals.close);
    const form = document.getElementById('fillupForm');
    const hint = document.getElementById('fillupHint');

    if (!editing) {
      const vehicleSelect = document.getElementById('fillupVehicleSelect');
      if (vehicleSelect) {
        vehicleSelect.addEventListener('change', (e) => {
          form.kmInicial.value = getSuggestedKmInicial(e.target.value, null);
          const note = document.getElementById('kmInicialHint');
          if (note) note.style.display = form.kmInicial.value !== '' ? '' : 'none';
        });
      }
    }

    function validateLive() {
      const kmI = parseFloat(form.kmInicial.value);
      const kmF = parseFloat(form.kmFinal.value);
      if (!isNaN(kmI) && !isNaN(kmF) && kmF <= kmI) {
        hint.textContent = 'O KM final deve ser maior que o KM inicial.';
        hint.style.color = 'var(--red)';
      } else {
        hint.textContent = '';
      }
    }
    form.kmInicial.addEventListener('input', validateLive);
    form.kmFinal.addEventListener('input', validateLive);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const kmInicial = parseFloat(fd.get('kmInicial'));
      const kmFinal = parseFloat(fd.get('kmFinal'));
      const litros = Math.round(App.utils.parseDecimal(fd.get('litros')) * 100) / 100;
      const custoTotal = parseFloat(fd.get('custoTotal'));
      const dataAbastecimento = App.utils.brToIso(fd.get('data'));

      if (!dataAbastecimento) { hint.textContent = 'Informe uma data válida no formato DD/MM/AAAA.'; hint.style.color = 'var(--red)'; return; }
      if (dataAbastecimento > todayIso) { hint.textContent = 'A data do abastecimento não pode ser no futuro.'; hint.style.color = 'var(--red)'; return; }
      if (kmFinal <= kmInicial) { hint.textContent = 'O KM final deve ser maior que o KM inicial.'; hint.style.color = 'var(--red)'; return; }
      if (isNaN(litros) || litros <= 0) { hint.textContent = 'Informe uma quantidade de litros válida.'; hint.style.color = 'var(--red)'; return; }
      if (custoTotal <= 0) { hint.textContent = 'Informe um custo total válido.'; hint.style.color = 'var(--red)'; return; }

      const data = {
        id: editing ? editing.id : App.utils.uid(),
        vehicleId: fd.get('vehicleId'),
        data: dataAbastecimento,
        kmInicial, kmFinal, litros, custoTotal,
        combustivel: fd.get('combustivel'),
        posto: (fd.get('posto') || '').trim(),
        observacoes: (fd.get('observacoes') || '').trim(),
      };

      if (editing) {
        const idx = state.fillups.findIndex((f) => f.id === editing.id);
        state.fillups[idx] = data;
      } else {
        state.fillups.push(data);
      }

      await App.storage.saveFillups();
      App.modals.close();
      if (document.getElementById('tab-fillups').classList.contains('active')) fillups.renderList();
      if (document.getElementById('tab-dashboard').classList.contains('active')) App.dashboard.render();
      if (document.getElementById('tab-export').classList.contains('active')) App.exportData.renderTab();
    });
  };

  App.fillups = fillups;
})(window.App = window.App || {});
