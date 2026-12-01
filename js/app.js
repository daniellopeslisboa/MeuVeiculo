/**
 * app.js
 * Ponto de entrada: carrega dados persistidos e inicializa a interface.
 * Deve ser o ÚLTIMO script carregado (depende de todos os outros módulos).
 */
(function (App) {
  async function init() {
    App.storage.loadTheme();
    App.theme.apply();
    // Modo nuvem: exige login antes de carregar os dados.
    const user = await App.storage.init();
    if (App.storage.isCloud && !user) await App.auth.requireLogin();
    await App.storage.loadAll();
    App.theme.apply();
    App.nav.populateVehicleSelector();
    App.events.bind();
    App.nav.showTab('dashboard');
    App.auth.bindLogout();
    App.storage.setStatus(App.storage.status);
    App.storage.startAutoRefresh();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.App = window.App || {});
