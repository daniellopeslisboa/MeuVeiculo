/**
 * utils.js
 * Funções puras: formatação, cálculos de consumo e helpers genéricos.
 */
(function (App) {
  const utils = {};

  utils.uid = function () {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  utils.sum = function (arr) {
    return arr.reduce((a, b) => a + b, 0);
  };

  utils.fmtCurrency = function (v) {
    return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  utils.fmtNum = function (v, d = 2) {
    return (isFinite(v) ? v : 0).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  };

  utils.fmtDate = function (iso) {
    if (!iso) return '--';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  };

  /** Data de hoje (fuso local) em ISO yyyy-mm-dd. Evita o erro de toISOString(), que usa UTC. */
  utils.todayIso = function () {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  /** Converte ISO (yyyy-mm-dd) para o texto DD/MM/AAAA ('' se vazio/inválido). */
  utils.isoToBr = function (iso) {
    return /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? utils.fmtDate(iso) : '';
  };

  /** Converte DD/MM/AAAA para ISO. Retorna '' se o texto for vazio ou for uma data inexistente (ex.: 31/02/2026). */
  utils.brToIso = function (txt) {
    const m = String(txt || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m) return '';
    const d = +m[1], mo = +m[2], y = +m[3];
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return '';
    return `${m[3]}-${m[2]}-${m[1]}`;
  };

  /** Máscara DD/MM/AAAA aplicada a qualquer <input class="date-br"> (inclusive os criados dinamicamente). */
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('date-br')) return;
    const digits = el.value.replace(/\D/g, '').slice(0, 8);
    let out = digits;
    if (digits.length > 4) out = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    else if (digits.length > 2) out = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    el.value = out;
  });

  /** Converte texto numérico em formato brasileiro ("35,85", "1.234,56") ou com ponto ("35.85") para número. */
  utils.parseDecimal = function (v) {
    if (v == null || v === '') return NaN;
    if (typeof v === 'number') return v;
    let s = String(v).trim().replace(/[^\d.,-]/g, '');
    if (!s) return NaN;
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
    if (lastComma !== -1 && lastDot !== -1) {
      // O último separador é o decimal; o outro é separador de milhar.
      if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else if (lastComma !== -1) {
      s = s.replace(/,/g, (m, i) => (i === lastComma ? '.' : ''));
    } else if ((s.match(/\./g) || []).length > 1) {
      s = s.replace(/\./g, ''); // 1.234.567 → milhar
    }
    return parseFloat(s);
  };

  /** Formata litros como 00,00 (ex.: 35,85 = 35 L e 850 ml). */
  utils.fmtLitros = function (v) {
    return (isFinite(v) ? v : 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
  };

  /** Máscara para <input class="litros-br">: só dígitos e uma vírgula, até 2 casas decimais; completa com ,00 ao sair do campo. */
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('litros-br')) return;
    let s = el.value.replace(/\./g, ',').replace(/[^\d,]/g, '');
    const i = s.indexOf(',');
    if (i !== -1) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/,/g, '').slice(0, 2);
    el.value = s;
  });
  document.addEventListener('focusout', (e) => {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('litros-br')) return;
    const n = utils.parseDecimal(el.value);
    if (!isNaN(n)) el.value = utils.fmtLitros(Math.round(n * 100) / 100);
  });

  utils.escapeHtml = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  };

  utils.cssVar = function (name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  };

  /** Métricas derivadas de um registro de abastecimento. */
  utils.computeFillupMetrics = function (f) {
    const kmRodados = f.kmFinal - f.kmInicial;
    const litros = f.litros || 0;
    const custoTotal = f.custoTotal || 0;
    const custoPorLitro = litros > 0 ? custoTotal / litros : 0;
    const kmPorLitro = litros > 0 && kmRodados > 0 ? kmRodados / litros : 0;
    const custoPorKm = kmRodados > 0 ? custoTotal / kmRodados : 0;
    return { kmRodados, custoPorLitro, kmPorLitro, custoPorKm };
  };

  /** Agrupa combustíveis abastecidos na família Gasolina/Etanol/Outro. */
  utils.fuelFamily = function (tipo) {
    if (!tipo) return 'Outro';
    if (tipo.startsWith('Gasolina')) return 'Gasolina';
    if (tipo.startsWith('Etanol')) return 'Etanol';
    return tipo;
  };

  utils.vehicleLabel = function (v) {
    return `${v.marca} ${v.modelo} ${v.ano}`;
  };

  utils.getVehicle = function (id) {
    return App.state.vehicles.find((v) => v.id === id);
  };

  /** Referência de KM/L informada pelo fabricante no cadastro do veículo,
   *  já considerando o combustível selecionado no filtro do painel. */
  utils.getManufacturerRef = function (vehicle, fuelFilter) {
    if (!vehicle || !vehicle.kmlFabricante) return null;
    const kml = vehicle.kmlFabricante;
    const isFlex = vehicle.combustivel === 'Flex (Gasolina/Etanol)';

    if (!isFlex) {
      const keys = Object.keys(kml);
      return keys.length ? kml[keys[0]] : null;
    }

    if (!fuelFilter || fuelFilter === 'Todos') {
      const g = kml.Gasolina;
      const e = kml.Etanol;
      if (g && e) return (g + e) / 2;
      return g || e || null;
    }

    const fam = utils.fuelFamily(fuelFilter);
    if (fam === 'Gasolina') return kml.Gasolina || null;
    if (fam === 'Etanol') return kml.Etanol || null;
    return null;
  };

  /** Faixas do velocímetro. Se o fabricante informou uma média de KM/L no
   *  cadastro do veículo, ela é usada como o centro da faixa "OK"; caso
   *  contrário, cai para faixas genéricas por tipo de veículo. */
  utils.getGaugeConfig = function (vehicle, fuelFilter) {
    const ref = utils.getManufacturerRef(vehicle, fuelFilter);
    if (ref && ref > 0) {
      return {
        low: Number((ref * 0.85).toFixed(1)),
        high: Number((ref * 1.15).toFixed(1)),
        max: Number((ref * 1.7).toFixed(1)),
      };
    }
    if (vehicle && vehicle.tipo === 'Moto') {
      return { low: 22, high: 32, max: 55 };
    }
    return { low: 8, high: 12, max: 20 };
  };

  utils.gaugeStatus = function (v, cfg) {
    if (v < cfg.low) return { label: 'RUIM', color: 'var(--red)' };
    if (v < cfg.high) return { label: 'OK', color: 'var(--amber)' };
    return { label: 'ÓTIMO', color: 'var(--green)' };
  };

  App.utils = utils;
})(window.App = window.App || {});
