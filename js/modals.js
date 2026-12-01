/**
 * modals.js
 * Abertura/fechamento do modal genérico (bottom sheet) e confirmação de exclusão.
 */
(function (App) {
  const modals = {};

  modals.open = function (html) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-overlay" id="activeModal"><div class="modal-sheet"><div class="modal-handle"></div>${html}</div></div>`;
    document.getElementById('activeModal').addEventListener('click', (e) => {
      if (e.target.id === 'activeModal') modals.close();
    });
  };

  modals.close = function () {
    document.getElementById('modalRoot').innerHTML = '';
  };

  modals.confirmDelete = function (kind, id) {
    const label = kind === 'vehicle' ? 'este veículo (e todos os seus abastecimentos)' : 'este abastecimento';
    modals.open(`
      <div class="confirm-box">
        ${App.icons.get('warnIcon')}
        <p>Tem certeza que deseja excluir ${label}? Essa ação não pode ser desfeita.</p>
        <div class="btn-row">
          <button class="btn block" id="cancelDelete">Cancelar</button>
          <button class="btn primary block" id="confirmDeleteBtn" style="background:var(--red); border-color:var(--red)">Excluir</button>
        </div>
      </div>
    `);
    document.getElementById('cancelDelete').addEventListener('click', modals.close);
    document.getElementById('confirmDeleteBtn').addEventListener('click', async () => {
      const state = App.state;
      if (kind === 'vehicle') {
        state.vehicles = state.vehicles.filter((v) => v.id !== id);
        state.fillups = state.fillups.filter((f) => f.vehicleId !== id);
        await App.storage.saveVehicles();
        await App.storage.saveFillups();
        App.nav.populateVehicleSelector();
        App.vehicles.renderList();
      } else {
        state.fillups = state.fillups.filter((f) => f.id !== id);
        await App.storage.saveFillups();
        App.fillups.renderList();
      }
      modals.close();
      if (document.getElementById('tab-dashboard').classList.contains('active')) App.dashboard.render();
    });
  };

  /** Confirmação para apagar todos os abastecimentos de uma só vez. */
  modals.confirmDeleteAllFillups = function () {
    modals.open(`
      <div class="confirm-box">
        ${App.icons.get('warnIcon')}
        <p>Tem certeza que deseja excluir todos abastecimentos?</p>
        <div class="btn-row">
          <button class="btn block" id="cancelDeleteAll">Cancelar</button>
          <button class="btn primary block" id="confirmDeleteAllBtn" style="background:var(--red); border-color:var(--red)">Excluir</button>
        </div>
      </div>
    `);
    document.getElementById('cancelDeleteAll').addEventListener('click', modals.close);
    document.getElementById('confirmDeleteAllBtn').addEventListener('click', async () => {
      App.state.fillups = [];
      await App.storage.saveFillups();
      modals.close();
      App.fillups.renderList();
      if (document.getElementById('tab-dashboard').classList.contains('active')) App.dashboard.render();
      if (document.getElementById('tab-export').classList.contains('active')) App.exportData.renderTab();
    });
  };

  App.modals = modals;
})(window.App = window.App || {});
