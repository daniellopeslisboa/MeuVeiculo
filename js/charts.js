/**
 * charts.js
 * Gráfico de evolução do consumo (Chart.js), com o valor de km/l
 * exibido acima de cada ponto do histórico.
 */
(function (App) {
  const { cssVar, fmtDate, fmtNum, computeFillupMetrics } = App.utils;
  const charts = {};
  let datalabelsRegistered = false;

  function ensureDatalabelsRegistered() {
    if (datalabelsRegistered) return;
    if (typeof Chart !== 'undefined' && typeof ChartDataLabels !== 'undefined') {
      Chart.register(ChartDataLabels);
      datalabelsRegistered = true;
    }
  }

  charts.renderConsumption = function (list) {
    const wrap = document.getElementById('consumptionChart') && document.getElementById('consumptionChart').closest('.card');
    const ctx = document.getElementById('consumptionChart');

    if (typeof Chart === 'undefined') {
      // A biblioteca do gráfico não carregou (ex.: falha de rede/CDN).
      if (wrap) wrap.innerHTML = '<p style="font-size:12.5px; color:var(--text-dim); margin:0;">Não foi possível carregar a biblioteca do gráfico. Verifique sua conexão com a internet e recarregue a página.</p>';
      return;
    }
    ensureDatalabelsRegistered();

    const points = list.map((f) => ({
      x: fmtDate(f.data),
      y: Number(computeFillupMetrics(f).kmPorLitro.toFixed(2)),
    }));
    const textColor = cssVar('--text-dim');
    const gridColor = cssVar('--border');
    const accent = cssVar('--accent');

    if (App.state.consumptionChart) {
      App.state.consumptionChart.destroy();
      App.state.consumptionChart = null;
    }

    App.state.consumptionChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: points.map((p) => p.x),
        datasets: [{
          label: 'km/l',
          data: points.map((p) => p.y),
          borderColor: accent,
          backgroundColor: accent + '33',
          pointBackgroundColor: accent,
          pointRadius: 3,
          tension: 0.35,
          fill: true,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 22 } },
        plugins: {
          legend: { display: false },
          datalabels: datalabelsRegistered ? {
            align: 'top',
            anchor: 'end',
            offset: 6,
            color: textColor,
            font: { size: 10, weight: '600', family: "'JetBrains Mono', monospace" },
            formatter: (value) => fmtNum(value, 1),
          } : false,
        },
        scales: {
          x: { ticks: { color: textColor, font: { size: 10 } }, grid: { color: gridColor } },
          y: { ticks: { color: textColor, font: { size: 10 } }, grid: { color: gridColor } },
        },
      },
    });
  };

  App.charts = charts;
})(window.App = window.App || {});
