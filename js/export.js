/**
 * export.js
 * Exportação do histórico filtrado por intervalo de datas em Excel (.xlsx) ou PDF.
 */
(function (App) {
  const { fmtDate, computeFillupMetrics, getVehicle, vehicleLabel } = App.utils;
  const exportData = {};

  exportData.getRange = function () {
    const start = App.utils.brToIso(document.getElementById('exportStart').value);
    const end = App.utils.brToIso(document.getElementById('exportEnd').value);
    let list = App.filters.getScopedFillups();
    if (start) list = list.filter((f) => f.data >= start);
    if (end) list = list.filter((f) => f.data <= end);
    return list.sort((a, b) => a.data.localeCompare(b.data));
  };

  exportData.renderTab = function () {
    const startInput = document.getElementById('exportStart');
    const state = App.state;
    if (!startInput.value && state.fillups.length) {
      const dates = App.filters.getScopedFillups().map((f) => f.data).sort();
      if (dates.length) {
        startInput.value = App.utils.isoToBr(dates[0]);
        document.getElementById('exportEnd').value = App.utils.isoToBr(dates[dates.length - 1]);
      }
    }
    exportData.updateCount();
  };

  exportData.updateCount = function () {
    document.getElementById('exportCount').textContent = exportData.getRange().length;
  };

  exportData.buildRows = function () {
    return exportData.getRange().map((f) => {
      const m = computeFillupMetrics(f);
      const veh = getVehicle(f.vehicleId);
      return {
        Data: fmtDate(f.data),
        Veículo: veh ? vehicleLabel(veh) : '',
        Combustível: f.combustivel,
        'KM inicial': f.kmInicial,
        'KM final': f.kmFinal,
        'KM rodados': Number(m.kmRodados.toFixed(1)),
        Litros: Number(f.litros.toFixed(2)), // formato de célula 0,00 aplicado em toExcel
        'Custo total (R$)': Number(f.custoTotal.toFixed(2)),
        'Custo por litro (R$)': Number(m.custoPorLitro.toFixed(2)),
        'KM por litro': Number(m.kmPorLitro.toFixed(2)),
        'Custo por KM (R$)': Number(m.custoPorKm.toFixed(2)),
        Posto: f.posto || '',
        Observações: f.observacoes || '',
      };
    });
  };

  exportData.toExcel = function () {
    const rows = exportData.buildRows();
    if (rows.length === 0) return;
    const ws = XLSX.utils.json_to_sheet(rows);
    const litrosCol = Object.keys(rows[0]).indexOf('Litros');
    for (let r = 1; r <= rows.length; r++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c: litrosCol })];
      if (cell) cell.z = '0.00';
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Abastecimentos');
    XLSX.writeFile(wb, 'meu-veiculo-abastecimentos.xlsx');
  };

  exportData.toPdf = function () {
    const rows = exportData.buildRows();
    if (rows.length === 0) return;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text('Meu Veículo — Relatório de abastecimentos', 14, 14);
    const headers = Object.keys(rows[0]);
    const body = rows.map((r) => headers.map((h) => {
      if (h === 'Litros') return App.utils.fmtLitros(r[h]);
      return typeof r[h] === 'number' ? String(r[h]).replace('.', ',') : String(r[h]);
    }));
    doc.autoTable({ head: [headers], body, startY: 20, styles: { fontSize: 7 }, headStyles: { fillColor: [228, 87, 46] } });
    doc.save('meu-veiculo-abastecimentos.pdf');
  };

  App.exportData = exportData;
})(window.App = window.App || {});
