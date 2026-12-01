/**
 * theme.js
 * Alternância entre modo escuro e claro, com persistência.
 */
(function (App) {
  const theme = {};

  theme.updateToggleIcon = function () {
    const btn = document.getElementById('themeToggle');
    if (btn) btn.innerHTML = App.state.theme === 'dark' ? App.icons.sun() : App.icons.moon();
  };

  theme.apply = function () {
    document.documentElement.setAttribute('data-theme', App.state.theme);
    theme.updateToggleIcon();
  };

  theme.toggle = async function () {
    App.state.theme = App.state.theme === 'dark' ? 'light' : 'dark';
    theme.apply();
    await App.storage.saveTheme();
    // Recolore gráfico e velocímetro, que dependem das variáveis CSS do tema.
    const activeTab = document.querySelector('.nav-btn.active');
    if (activeTab && activeTab.dataset.tab === 'dashboard') App.dashboard.render();
  };

  App.theme = theme;
})(window.App = window.App || {});
