/**
 * events.js
 * Amarra os elementos estáticos do index.html aos módulos da aplicação.
 */
(function (App) {
  const events = {};

  events.bind = function () {
    // Navegação (funciona tanto para a barra lateral quanto para a inferior,
    // pois ambas usam a classe .nav-btn).
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => App.nav.showTab(btn.dataset.tab));
    });

    // Tema
    document.getElementById('themeToggle').addEventListener('click', () => App.theme.toggle());

    // Seletor de veículo
    document.getElementById('vehicleSwitch').addEventListener('change', (e) => {
      App.state.currentVehicleId = e.target.value;
      const active = document.querySelector('.nav-btn.active');
      App.nav.showTab(active ? active.dataset.tab : 'dashboard');
    });

    // Filtro de período do painel
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        App.state.filterMode = btn.dataset.filter;
        App.filters.renderFilterDetail();
        App.dashboard.render();
      });
    });

    // Botão flutuante (mobile)
    document.getElementById('fabAdd').addEventListener('click', () => {
      const ctx = document.getElementById('fabAdd').dataset.context;
      if (ctx === 'vehicles') App.vehicles.openForm();
      else App.fillups.openForm();
    });

    // Ordenação do histórico de abastecimentos
    document.getElementById('fillupSortSelect').addEventListener('change', (e) => {
      App.state.fillupSort = e.target.value;
      App.fillups.renderList();
    });

    // Importação de planilha
    document.getElementById('downloadTemplateBtn').addEventListener('click', () => App.importData.downloadTemplate());
    const importInput = document.getElementById('importExcelInput');
    document.getElementById('importExcelBtn').addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      await App.importData.handleFile(file);
      e.target.value = ''; // permite selecionar o mesmo arquivo novamente
    });

    // Excluir todos os abastecimentos (com confirmação)
    document.getElementById('deleteAllFillupsBtn').addEventListener('click', () => App.modals.confirmDeleteAllFillups());

    // Botões de cabeçalho (desktop) para adicionar registros
    const addVehicleBtn = document.getElementById('addVehicleBtn');
    if (addVehicleBtn) addVehicleBtn.addEventListener('click', () => App.vehicles.openForm());
    const addFillupBtn = document.getElementById('addFillupBtn');
    if (addFillupBtn) addFillupBtn.addEventListener('click', () => App.fillups.openForm());

    // Exportação
    document.getElementById('exportStart').addEventListener('input', App.exportData.updateCount);
    document.getElementById('exportEnd').addEventListener('input', App.exportData.updateCount);
    document.getElementById('exportExcelBtn').addEventListener('click', App.exportData.toExcel);
    document.getElementById('exportPdfBtn').addEventListener('click', App.exportData.toPdf);
  };

  App.events = events;
})(window.App = window.App || {});
