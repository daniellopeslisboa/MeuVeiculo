/**
 * gauge.js
 * Desenho do velocímetro (canvas 2D) com animação de ponteiro.
 */
(function (App) {
  const { cssVar } = App.utils;
  const gauge = {};

  function paint(canvas, value, cfg) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h * 0.92;
    const radius = Math.min(w / 2, h) - 18;

    const max = cfg.max;
    const valToAngle = (v) => Math.PI + (Math.min(v, max) / max) * Math.PI;

    const red = cssVar('--red');
    const amber = cssVar('--amber');
    const green = cssVar('--green');
    const track = cssVar('--track');

    // trilha de fundo
    ctx.lineWidth = 16;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = track;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, Math.PI, 2 * Math.PI, false);
    ctx.stroke();

    // segmentos coloridos (ruim / ok / ótimo)
    const bounds = [0, cfg.low, cfg.high, max];
    const colors = [red, amber, green];
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 16;
      ctx.arc(cx, cy, radius, valToAngle(bounds[i]), valToAngle(bounds[i + 1]), false);
      ctx.stroke();
    }

    // marcas de escala
    ctx.lineWidth = 2;
    ctx.strokeStyle = cssVar('--text-faint');
    const tickStep = max <= 20 ? 2 : 5;
    for (let v = 0; v <= max; v += tickStep) {
      const a = valToAngle(v);
      const r1 = radius - 12;
      const r2 = radius - 20;
      ctx.beginPath();
      ctx.moveTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a));
      ctx.lineTo(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a));
      ctx.stroke();
    }

    // ponteiro
    const angle = valToAngle(value);
    const needleLen = radius - 26;
    ctx.save();
    ctx.strokeStyle = cssVar('--text');
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 10 * Math.cos(angle), cy - 10 * Math.sin(angle));
    ctx.lineTo(cx + needleLen * Math.cos(angle), cy + needleLen * Math.sin(angle));
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = cssVar('--text');
    ctx.arc(cx, cy, 7, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
  }

  /** Anima o ponteiro do valor atual até o novo valor. */
  gauge.draw = function (canvas, value, cfg) {
    if (!canvas) return;
    const anim = App.state.gaugeAnim;
    if (anim.raf) cancelAnimationFrame(anim.raf);
    const from = anim.current || 0;
    const to = Math.max(0, value);
    const duration = 700;
    const start = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = from + (to - from) * eased;
      paint(canvas, current, cfg);
      if (t < 1) {
        anim.raf = requestAnimationFrame(frame);
      } else {
        anim.current = to;
      }
    }
    anim.raf = requestAnimationFrame(frame);
  };

  App.gauge = gauge;
})(window.App = window.App || {});
