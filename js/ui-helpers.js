/**
 * ui-helpers.js
 * Pequenos helpers de interface compartilhados entre as abas.
 */
(function (App) {
  const ui = {};

  ui.emptyStateHtml = function (icon, msg, btnLabel, targetTab) {
    return `
      <div class="empty-state">
        ${App.icons.get(icon)}
        <div class="msg">${msg}</div>
        <button class="btn primary" data-goto="${targetTab}">${btnLabel}</button>
      </div>
    `;
  };

  /** Liga o botão de estado vazio a uma troca de aba (uso padrão). */
  ui.bindEmptyStateGoto = function (container) {
    const btn = container.querySelector('[data-goto]');
    if (btn) btn.addEventListener('click', () => App.nav.showTab(btn.dataset.goto));
    return btn;
  };

  App.ui = ui;
})(window.App = window.App || {});
