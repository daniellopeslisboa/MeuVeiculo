/**
 * dashboard.js
 * Painel principal: velocímetro, estatísticas, gráfico, melhor/pior
 * consumo por combustível e comparação Gasolina x Etanol.
 */
(function (App) {
  const { sum, fmtNum, fmtCurrency, fmtDate, computeFillupMetrics, fuelFamily, getVehicle, getGaugeConfig, gaugeStatus } = App.utils;
  const dashboard = {};

  /** Texto complementar do velocímetro quando um combustível específico está filtrado. */
  dashboard.fuelSuffix = function () {
    const f = App.state.fuelFilter;
    if (!f || f === 'Todos') return '';
    return ` · ${f.toUpperCase()}`;
  };

  dashboard.render = function () {
    const container = document.getElementById('dashboardContent');
    const state = App.state;

    if (state.vehicles.length === 0) {
      container.innerHTML = App.ui.emptyStateHtml(
        'carIcon',
        'Cadastre seu primeiro veículo para começar a acompanhar o consumo, os gastos e a quilometragem.',
        'Cadastrar veículo',
        'vehicles',
      );
      App.ui.bindEmptyStateGoto(container);
      return;
    }

    const list = App.filters.getFilteredFillups();
    const periodList = App.filters.getPeriodScopedFillups();
    const vehicle = state.currentVehicleId !== 'all' ? getVehicle(state.currentVehicleId) : null;
    const gaugeCfg = getGaugeConfig(vehicle, state.fuelFilter);

    if (list.length === 0) {
      container.innerHTML = `
        <div class="gauge-card">
          <canvas id="gaugeCanvas" width="280" height="170"></canvas>
          <div class="gauge-readout">
            <div class="gauge-value">--</div>
            <div class="gauge-unit">KM/L MÉDIO${dashboard.fuelSuffix()}</div>
          </div>
        </div>
        ${App.ui.emptyStateHtml('fuelIcon', 'Nenhum abastecimento registrado neste período/combustível. Registre um abastecimento para ver suas estatísticas.', 'Registrar abastecimento', 'fillups')}
      `;
      App.ui.bindEmptyStateGoto(container);
      App.gauge.draw(document.getElementById('gaugeCanvas'), 0, gaugeCfg);
      return;
    }

    const totalLitros = sum(list.map((f) => f.litros || 0));
    const totalKm = sum(list.map((f) => computeFillupMetrics(f).kmRodados));
    const totalGasto = sum(list.map((f) => f.custoTotal || 0));
    const avgKmL = totalLitros > 0 ? totalKm / totalLitros : 0;
    const custoPorKmGeral = totalKm > 0 ? totalGasto / totalKm : 0;
    const status = gaugeStatus(avgKmL, gaugeCfg);

    container.innerHTML = `
      <div class="dash-grid">
        <div class="dash-col-left">
          <div class="gauge-card">
            <canvas id="gaugeCanvas" width="280" height="170"></canvas>
            <div class="gauge-readout">
              <div class="gauge-value">${fmtNum(avgKmL, 1)}</div>
              <div class="gauge-unit">KM/L MÉDIO${dashboard.fuelSuffix()}</div>
              <div class="gauge-status" style="background:${status.color}22; color:${status.color}">${status.label}</div>
            </div>
          </div>

          <div class="stat-grid">
            <div class="card">
              <div class="stat-label">${App.icons.get('fuelIcon')} Consumo médio</div>
              <div class="stat-value">${fmtNum(avgKmL, 1)} km/l</div>
            </div>
            <div class="card">
              <div class="stat-label">${App.icons.get('moneyIcon')} Valor gasto</div>
              <div class="stat-value">${fmtCurrency(totalGasto)}</div>
            </div>
            <div class="card wide">
              <div class="stat-label">${App.icons.get('roadIcon')} Quilometragem percorrida</div>
              <div class="stat-value">${fmtNum(totalKm, 0)} km</div>
              <div class="stat-sub">Custo médio por km: ${fmtCurrency(custoPorKmGeral)}</div>
            </div>
          </div>
        </div>

        <div class="dash-col-right">
          <div class="section-label">Evolução do KM/L</div>
          <div class="card"><div class="chart-wrap"><canvas id="consumptionChart"></canvas></div></div>

          <div class="section-label">Melhor e pior consumo por combustível</div>
          <div class="card" id="bestWorstCard"></div>

          <div class="section-label">Gasolina × Etanol</div>
          <div class="card" id="fuelCompareCard"></div>
        </div>
      </div>
    `;

    App.gauge.draw(document.getElementById('gaugeCanvas'), avgKmL, gaugeCfg);

    // Cada seção é isolada: um problema em uma (ex.: biblioteca de gráfico
    // que não carregou) não pode impedir as demais de aparecer.
    try { App.charts.renderConsumption(list); } catch (e) { console.error('Erro ao renderizar o gráfico', e); }
    try { dashboard.renderBestWorst(periodList); } catch (e) { console.error('Erro ao renderizar melhor/pior consumo', e); }
    try { dashboard.renderFuelComparison(periodList); } catch (e) { console.error('Erro ao renderizar comparação de combustíveis', e); }
  };

  /* ------------------------------------------------------------------ *
   * Melhor e pior consumo por combustível
   * ------------------------------------------------------------------ */
  dashboard.renderBestWorst = function (list) {
    const el = document.getElementById('bestWorstCard');
    if (!el) return;
    const groups = {};
    list.forEach((f) => {
      if (!groups[f.combustivel]) groups[f.combustivel] = [];
      groups[f.combustivel].push(f);
    });
    const types = Object.keys(groups);

    if (types.length === 0) {
      el.innerHTML = '<p style="font-size:12.5px; color:var(--text-dim); margin:0;">Sem registros suficientes neste período.</p>';
      return;
    }

    el.innerHTML = types.map((t) => {
      const items = groups[t].map((f) => ({ ...f, ...computeFillupMetrics(f) })).filter((f) => f.kmPorLitro > 0);
      if (items.length === 0) {
        return `<div class="bw-item"><span class="bw-fuel">${t}</span><span style="font-size:11.5px;color:var(--text-faint)">dados insuficientes</span></div>`;
      }
      const best = items.reduce((a, b) => (b.kmPorLitro > a.kmPorLitro ? b : a));
      const worst = items.reduce((a, b) => (b.kmPorLitro < a.kmPorLitro ? b : a));
      return `
        <div class="bw-item">
          <span class="bw-fuel">${t}</span>
          <div class="bw-vals">
            <div class="bw-tag best"><span class="lbl">Melhor · ${fmtDate(best.data)}</span><span class="val">${fmtNum(best.kmPorLitro, 1)} km/l</span></div>
            <div class="bw-tag worst"><span class="lbl">Pior · ${fmtDate(worst.data)}</span><span class="val">${fmtNum(worst.kmPorLitro, 1)} km/l</span></div>
          </div>
        </div>
      `;
    }).join('');
  };

  /* ------------------------------------------------------------------ *
   * Comparação Gasolina x Etanol
   * ------------------------------------------------------------------ */
  dashboard.renderFuelComparison = function (list) {
    const el = document.getElementById('fuelCompareCard');
    if (!el) return;

    const groups = { Gasolina: [], Etanol: [] };
    list.forEach((f) => {
      const fam = fuelFamily(f.combustivel);
      if (fam === 'Gasolina' || fam === 'Etanol') groups[fam].push(f);
    });

    const stats = {};
    ['Gasolina', 'Etanol'].forEach((fam) => {
      const items = groups[fam];
      if (items.length === 0) { stats[fam] = null; return; }
      const km = sum(items.map((f) => computeFillupMetrics(f).kmRodados));
      const litros = sum(items.map((f) => f.litros || 0));
      const custo = sum(items.map((f) => f.custoTotal || 0));
      stats[fam] = {
        kmPorLitro: litros > 0 ? km / litros : 0,
        custoPorKm: km > 0 ? custo / km : 0,
        registros: items.length,
      };
    });

    const hasGasolina = !!stats.Gasolina;
    const hasEtanol = !!stats.Etanol;

    el.innerHTML = `
      <div class="compare-grid">
        <div class="compare-col">
          <div class="compare-name">⛽ Gasolina</div>
          ${hasGasolina ? `
            <div class="compare-row"><span>Abastecimentos</span><b>${stats.Gasolina.registros}</b></div>
            <div class="compare-row"><span>Média km/l</span><b>${fmtNum(stats.Gasolina.kmPorLitro, 1)}</b></div>
            <div class="compare-row"><span>Média custo/km</span><b>${fmtCurrency(stats.Gasolina.custoPorKm)}</b></div>
          ` : '<p class="hint" style="margin-top:2px;">Sem histórico neste período.</p>'}
        </div>
        <div class="compare-col">
          <div class="compare-name">🌱 Etanol</div>
          ${hasEtanol ? `
            <div class="compare-row"><span>Abastecimentos</span><b>${stats.Etanol.registros}</b></div>
            <div class="compare-row"><span>Média km/l</span><b>${fmtNum(stats.Etanol.kmPorLitro, 1)}</b></div>
            <div class="compare-row"><span>Média custo/km</span><b>${fmtCurrency(stats.Etanol.custoPorKm)}</b></div>
          ` : '<p class="hint" style="margin-top:2px;">Sem histórico neste período.</p>'}
        </div>
      </div>

      ${(!hasGasolina || !hasEtanol) ? '<p class="hint" style="margin:10px 0 0;">Registre abastecimentos com Gasolina e Etanol neste período para liberar a comparação de preços abaixo.</p>' : `
        <div class="compare-inputs">
          <div class="field">
            <label>Preço atual do Etanol (R$/L)</label>
            <input type="number" step="0.01" min="0" id="priceEtanolInput" placeholder="Ex: 3,79">
          </div>
          <div class="field">
            <label>Preço atual da Gasolina (R$/L)</label>
            <input type="number" step="0.01" min="0" id="priceGasolinaInput" placeholder="Ex: 5,89">
          </div>
        </div>
        <button class="btn primary block" id="compareFuelBtn">Comparar</button>
        <div id="compareResult"></div>
      `}
    `;

    if (hasGasolina && hasEtanol) {
      document.getElementById('compareFuelBtn').addEventListener('click', () => {
        dashboard.calculateFuelAdvantage(stats.Etanol.kmPorLitro, stats.Gasolina.kmPorLitro);
      });
      // Permite comparar também pressionando Enter dentro dos campos.
      ['priceEtanolInput', 'priceGasolinaInput'].forEach((id) => {
        document.getElementById(id).addEventListener('keydown', (e) => {
          if (e.key === 'Enter') document.getElementById('compareFuelBtn').click();
        });
      });
    }
  };

  dashboard.calculateFuelAdvantage = function (mediaEtanol, mediaGasolina) {
    const resultEl = document.getElementById('compareResult');
    const precoEtanol = parseFloat(document.getElementById('priceEtanolInput').value);
    const precoGasolina = parseFloat(document.getElementById('priceGasolinaInput').value);

    if (!precoEtanol || !precoGasolina || precoEtanol <= 0 || precoGasolina <= 0) {
      resultEl.innerHTML = `<div class="compare-result warn">${App.icons.get('warnIcon')} Informe o preço atual dos dois combustíveis para comparar.</div>`;
      return;
    }

    const razaoEficiencia = mediaEtanol / mediaGasolina;
    const razaoPreco = precoEtanol / precoGasolina;
    const etanolVantajoso = razaoPreco < razaoEficiencia;
    const empate = razaoPreco === razaoEficiencia;

    const vencedor = empate ? 'Empate' : (etanolVantajoso ? 'Etanol' : 'Gasolina');
    const mensagem = empate
      ? 'Os dois combustíveis compensam igualmente com esses preços.'
      : `Abastecer com ${vencedor} é mais vantajoso.`;

    resultEl.innerHTML = `
      <div class="compare-result good">
        ${App.icons.get('fuelIcon')}
        <div>
          <div>${mensagem}</div>
          <div class="hint" style="margin-top:4px;">Razão de eficiência (etanol/gasolina): ${fmtNum(razaoEficiencia, 2)} · Razão de preço: ${fmtNum(razaoPreco, 2)}</div>
        </div>
      </div>
    `;
  };

  App.dashboard = dashboard;
})(window.App = window.App || {});
