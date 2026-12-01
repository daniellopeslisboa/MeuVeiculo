/**
 * import.js
 * Importação de abastecimentos a partir de uma planilha Excel (.xlsx/.xls).
 * Segue o mesmo formato de colunas usado na exportação (export.js), mas
 * aceita variações comuns de acentuação/maiúsculas e valida cada linha
 * antes de confirmar a importação — nenhuma linha inválida é gravada.
 */
(function (App) {
  const importData = {};

  const COLUMNS = ['Data', 'Veículo', 'Combustível', 'KM inicial', 'KM final', 'Litros', 'Custo total (R$)', 'Posto', 'Observações'];

  const ALIASES = {
    data: ['data'],
    veiculo: ['veiculo'],
    combustivel: ['combustivel'],
    kmInicial: ['km inicial'],
    kmFinal: ['km final'],
    litros: ['litros'],
    custoTotal: ['custo total', 'custo total r$'],
    posto: ['posto'],
    observacoes: ['observacoes', 'obs'],
  };

  function normalizeKey(s) {
    return String(s == null ? '' : s)
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // remove acentos
      .replace(/\(.*?\)/g, '') // remove "(r$)" etc.
      .replace(/\s+/g, ' ')
      .trim();
  }

  function rowLookup(row) {
    const norm = {};
    Object.keys(row).forEach((k) => { norm[normalizeKey(k)] = row[k]; });
    const get = (field) => {
      for (const alias of ALIASES[field]) {
        if (Object.prototype.hasOwnProperty.call(norm, alias) && String(norm[alias]).trim() !== '') {
          return norm[alias];
        }
      }
      return null;
    };
    return get;
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  /** Converte valores de data vindos da planilha para ISO (yyyy-mm-dd).
   *  A planilha é lida SEM conversão automática de datas (cellDates: false), então:
   *   - células de data do Excel chegam como número serial → decodificadas sem fuso horário;
   *   - textos são interpretados SEMPRE como DD/MM/AAAA (padrão brasileiro). */
  function isoFromParts(y, m, d) {
    y = Number(y); m = Number(m); d = Number(d);
    if (y < 100) y += 2000;
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null; // ex.: 31/02
    return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  function parseDateValue(v) {
    if (v == null || v === '') return null;
    if (v instanceof Date && !isNaN(v.getTime())) {
      // Segurança: arredonda para o dia mais próximo em UTC (evita deslocamento de fuso/segundos).
      const days = Math.round((v.getTime() - v.getTimezoneOffset() * 60000) / 86400000);
      const u = new Date(days * 86400000);
      return `${u.getUTCFullYear()}-${pad2(u.getUTCMonth() + 1)}-${pad2(u.getUTCDate())}`;
    }
    if (typeof v === 'number') {
      if (typeof XLSX === 'undefined' || !XLSX.SSF || !XLSX.SSF.parse_date_code) return null;
      const d = XLSX.SSF.parse_date_code(Math.floor(v));
      return d ? isoFromParts(d.y, d.m, d.d) : null;
    }
    const s = String(v).trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/); // ISO
    if (m) return isoFromParts(m[1], m[2], m[3]);
    m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})(?:\s.*)?$/); // DD/MM/AAAA
    if (m) return isoFromParts(m[3], m[2], m[1]);
    return null;
  }

  /** Números da planilha: aceita 35,85 / 35.85 / 1.234,56. KM no formato "45.000" é tratado como milhar. */
  function parseNumberValue(v, integerThousands) {
    if (v == null || v === '') return NaN;
    if (typeof v === 'number') return v;
    const s = String(v).trim();
    if (integerThousands && /^\d{1,3}(\.\d{3})+$/.test(s)) return parseFloat(s.replace(/\./g, ''));
    return App.utils.parseDecimal(s);
  }

  function matchFuel(value) {
    const target = normalizeKey(value);
    return App.config.FUEL_OPTIONS_FILLUP.find((f) => normalizeKey(f) === target) || null;
  }

  function matchVehicle(value) {
    if (!value) return null;
    const target = normalizeKey(value);
    return App.state.vehicles.find((v) => normalizeKey(App.utils.vehicleLabel(v)) === target) || null;
  }

  /** Valida cada linha da planilha. Retorna { valid: [...registros prontos], errors: [...mensagens] }. */
  function validateRows(rows) {
    const valid = [];
    const errors = [];
    const todayIso = App.utils.todayIso();

    if (!rows || rows.length === 0) {
      errors.push('A planilha está vazia ou não foi possível ler nenhuma linha.');
      return { valid, errors };
    }

    rows.forEach((row, idx) => {
      const linha = idx + 2; // linha 1 é o cabeçalho
      const get = rowLookup(row);
      const rowErrors = [];

      const dataIso = parseDateValue(get('data'));
      if (!dataIso) rowErrors.push('data inválida ou ausente (use o formato DD/MM/AAAA)');
      else if (dataIso > todayIso) rowErrors.push('data no futuro não é permitida');

      const kmInicial = parseNumberValue(get('kmInicial'), true);
      const kmFinal = parseNumberValue(get('kmFinal'), true);
      if (isNaN(kmInicial)) rowErrors.push('KM inicial inválido');
      if (isNaN(kmFinal)) rowErrors.push('KM final inválido');
      if (!isNaN(kmInicial) && !isNaN(kmFinal) && kmFinal <= kmInicial) rowErrors.push('KM final deve ser maior que KM inicial');

      const litros = Math.round(parseNumberValue(get('litros')) * 100) / 100;
      if (isNaN(litros) || litros <= 0) rowErrors.push('quantidade de litros inválida');

      const custoTotal = parseNumberValue(get('custoTotal'));
      if (isNaN(custoTotal) || custoTotal <= 0) rowErrors.push('custo total inválido');

      const combustivelRaw = get('combustivel');
      const combustivel = combustivelRaw ? matchFuel(combustivelRaw) : null;
      if (!combustivel) rowErrors.push(`combustível "${combustivelRaw || ''}" não reconhecido`);

      let vehicleId = null;
      const veiculoRaw = get('veiculo');
      if (veiculoRaw) {
        const found = matchVehicle(veiculoRaw);
        if (!found) rowErrors.push(`veículo "${veiculoRaw}" não encontrado nos veículos cadastrados`);
        else vehicleId = found.id;
      } else if (App.state.vehicles.length === 1) {
        vehicleId = App.state.vehicles[0].id;
      } else if (App.state.currentVehicleId && App.state.currentVehicleId !== 'all') {
        vehicleId = App.state.currentVehicleId;
      } else {
        rowErrors.push('coluna "Veículo" vazia e há mais de um veículo cadastrado — não é possível saber a qual veículo pertence');
      }

      if (rowErrors.length > 0) {
        errors.push(`Linha ${linha}: ${rowErrors.join('; ')}.`);
        return;
      }

      valid.push({
        vehicleId,
        data: dataIso,
        kmInicial, kmFinal, litros, custoTotal,
        combustivel,
        posto: (get('posto') || '').toString().trim(),
        observacoes: (get('observacoes') || '').toString().trim(),
      });
    });

    return { valid, errors };
  }

  function importErrorModal(msg) {
    App.modals.open(`
      <div class="confirm-box">
        ${App.icons.get('warnIcon')}
        <p>${msg}</p>
        <button class="btn block" id="closeImportError">Fechar</button>
      </div>
    `);
    document.getElementById('closeImportError').addEventListener('click', App.modals.close);
  }

  importData.handleFile = async function (file) {
    if (!file) return;
    if (typeof XLSX === 'undefined') {
      importErrorModal('Não foi possível carregar a biblioteca de planilhas. Verifique sua conexão com a internet e recarregue a página.');
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array', cellDates: false });
      const sheetName = wb.SheetNames[0];
      if (!sheetName) throw new Error('sem planilhas');
      const sheet = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: true });
      const { valid, errors } = validateRows(rows);
      importData.showSummary(valid, errors);
    } catch (e) {
      console.error('Erro ao importar planilha', e);
      importErrorModal('Não foi possível ler esse arquivo. Confirme que é uma planilha .xlsx ou .xls válida e tente novamente.');
    }
  };

  importData.showSummary = function (valid, errors) {
    const html = `
      <div class="modal-title">Importar planilha</div>
      <p class="hint" style="font-size:13px; color:var(--text-dim);">
        ${valid.length} de ${valid.length + errors.length} linha(s) prontas para importar.
      </p>
      ${valid.length > 0 ? `<div class="compare-result good" style="margin-bottom:4px;">${App.icons.get('fuelIcon')} <div>${valid.length} abastecimento(s) serão adicionados ao histórico.</div></div>` : ''}
      ${errors.length > 0 ? `
        <p class="hint" style="margin-top:10px;">Linhas ignoradas (não serão importadas):</p>
        <ul class="import-errors">${errors.map((e) => `<li>${App.utils.escapeHtml(e)}</li>`).join('')}</ul>
      ` : ''}
      <div class="btn-row">
        <button type="button" class="btn block" id="cancelImport">Cancelar</button>
        ${valid.length > 0 ? '<button type="button" class="btn primary block" id="confirmImport">Confirmar importação</button>' : ''}
      </div>
    `;
    App.modals.open(html);
    document.getElementById('cancelImport').addEventListener('click', App.modals.close);
    const confirmBtn = document.getElementById('confirmImport');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', async () => {
        await importData.commit(valid);
      });
    }
  };

  importData.commit = async function (records) {
    records.forEach((r) => {
      App.state.fillups.push({ id: App.utils.uid(), ...r });
    });
    await App.storage.saveFillups();
    App.modals.open(`
      <div class="confirm-box">
        <div class="compare-result good" style="text-align:left;">${App.icons.get('fuelIcon')} <div>${records.length} abastecimento(s) importado(s) com sucesso.</div></div>
        <button class="btn primary block" id="closeImportDone" style="margin-top:14px;">Concluir</button>
      </div>
    `);
    document.getElementById('closeImportDone').addEventListener('click', App.modals.close);
    if (document.getElementById('tab-fillups').classList.contains('active')) App.fillups.renderList();
    if (document.getElementById('tab-dashboard').classList.contains('active')) App.dashboard.render();
    if (document.getElementById('tab-export').classList.contains('active')) App.exportData.renderTab();
  };

  importData.downloadTemplate = function () {
    if (typeof XLSX === 'undefined') return;
    const exampleVehicle = App.state.vehicles[0] ? App.utils.vehicleLabel(App.state.vehicles[0]) : 'Marca Modelo Ano';
    const example = {
      Data: '01/01/2026', // sempre DD/MM/AAAA
      Veículo: exampleVehicle,
      Combustível: 'Gasolina Comum',
      'KM inicial': 45000,
      'KM final': 45400,
      Litros: 34.5, // formato 00,00 (34,50 = 34 L e 500 ml)
      'Custo total (R$)': 210.5,
      Posto: 'Posto Exemplo',
      Observações: '',
    };
    const ws = XLSX.utils.json_to_sheet([example], { header: COLUMNS });
    if (ws.A2) { ws.A2.t = 's'; ws.A2.z = '@'; } // data como texto DD/MM/AAAA
    if (ws.F2) ws.F2.z = '0.00';
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Modelo');
    XLSX.writeFile(wb, 'meu-veiculo-modelo-importacao.xlsx');
  };

  App.importData = importData;
})(window.App = window.App || {});
