/**
 * storage.js
 * Camada de persistência. O resto do app só chama loadAll() e saveVehicles()/saveFillups()/saveTheme().
 *
 * Modo NUVEM (quando js/cloud-config.js está preenchido):
 *   - os dados ficam no Supabase, vinculados à conta do usuário (acesso de qualquer dispositivo);
 *   - o localStorage vira CACHE: o app abre rápido e continua gravando mesmo sem internet;
 *   - se uma gravação falhar (offline), ela fica "pendente" e é reenviada quando a conexão voltar.
 * Modo LOCAL (sem configuração): comportamento antigo, só no navegador.
 */
(function (App) {
  const storage = {};
  const PREFIX = 'meuVeiculo:';
  const NAMES = { vehicles: 'veiculos', fillups: 'abastecimentos' }; // nome do dado → chave no banco
  const THEME_KEY = PREFIX + 'tema'; // tema é preferência do aparelho: não sincroniza

  const cfg = window.CLOUD_CONFIG || {};
  storage.isCloud = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);

  let client = null;
  let user = null;
  const pushing = {}; // evita dois envios simultâneos do mesmo dado

  // ---------- status exibido na interface ----------
  storage.status = storage.isCloud ? 'idle' : 'local';
  function setStatus(s) {
    storage.status = s;
    const el = document.getElementById('syncStatus');
    if (!el) return;
    const labels = {
      local: 'v1.0 · dados salvos localmente',
      idle: 'v1.0 · nuvem',
      syncing: 'v1.0 · sincronizando…',
      synced: 'v1.0 · ✓ sincronizado',
      offline: 'v1.0 · sem conexão (pendente)',
    };
    el.textContent = labels[s] || labels.idle;
  }
  storage.setStatus = setStatus;

  // ---------- cache local ----------
  const cacheKey = (name) => `${PREFIX}${user ? user.id + ':' : ''}${name}`;
  const pendingKey = (name) => cacheKey(name) + ':pendente';
  const legacyKey = (name) => PREFIX + name; // formato antigo (antes da nuvem)

  function readLocal(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.error('Erro ao ler cache local', e);
      return null;
    }
  }
  function writeLocal(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { console.error('Erro ao gravar cache local', e); }
  }

  // ---------- autenticação ----------
  storage.init = async function () {
    if (!storage.isCloud) return null;
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
    const { data } = await client.auth.getSession();
    user = data && data.session ? data.session.user : null;
    client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') location.reload();
    });
    return user;
  };

  storage.signIn = async function (email, password) {
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    user = data.user;
    return user;
  };

  storage.signUp = async function (email, password) {
    const { data, error } = await client.auth.signUp({ email, password });
    if (error) throw error;
    if (data.session) { user = data.user; return user; }
    return null; // projeto exige confirmação por e-mail
  };

  storage.signOut = async function () {
    if (client) await client.auth.signOut();
    location.reload();
  };

  storage.getUserEmail = () => (user ? user.email : '');

  // ---------- nuvem ----------
  async function pull(name) {
    const { data, error } = await client.from('app_data').select('value').eq('key', name).maybeSingle();
    if (error) throw error;
    return data ? data.value : undefined; // undefined = ainda não existe na nuvem
  }

  async function push(name, value) {
    if (pushing[name]) { pushing[name].again = true; return pushing[name].promise; }
    const job = { again: false };
    job.promise = (async () => {
      try {
        setStatus('syncing');
        let current = value;
        do {
          job.again = false;
          const { error } = await client.from('app_data').upsert(
            { user_id: user.id, key: name, value: current, updated_at: new Date().toISOString() },
            { onConflict: 'user_id,key' },
          );
          if (error) throw error;
          if (job.again) current = readLocal(cacheKey(name)) || current; // houve nova gravação durante o envio
        } while (job.again);
        localStorage.removeItem(pendingKey(name));
        setStatus('synced');
      } catch (e) {
        console.error('Falha ao sincronizar', name, e);
        try { localStorage.setItem(pendingKey(name), '1'); } catch (_) { /* ignora */ }
        setStatus('offline');
      } finally {
        delete pushing[name];
      }
    })();
    pushing[name] = job;
    return job.promise;
  }

  /** Carrega um dado: prioriza edições pendentes locais; senão a nuvem; senão cache; senão dados antigos deste navegador. */
  async function loadOne(name) {
    const hasPending = !!localStorage.getItem(pendingKey(name));
    const cached = readLocal(cacheKey(name));

    if (hasPending && cached) { await push(name, cached); return cached; }

    try {
      const remote = await pull(name);
      if (remote !== undefined) {
        writeLocal(cacheKey(name), remote);
        return remote;
      }
      // Primeiro acesso desta conta: aproveita dados antigos salvos só neste navegador (migração).
      const legacy = readLocal(legacyKey(name));
      const initial = cached || legacy || [];
      writeLocal(cacheKey(name), initial);
      if (initial.length) await push(name, initial);
      return initial;
    } catch (e) {
      console.error('Sem acesso à nuvem, usando cache local', e);
      setStatus('offline');
      return cached || [];
    }
  }

  storage.loadAll = async function () {
    const state = App.state;
    storage.loadTheme();
    if (!storage.isCloud) {
      state.vehicles = readLocal(legacyKey(NAMES.vehicles)) || [];
      state.fillups = readLocal(legacyKey(NAMES.fillups)) || [];
      return;
    }
    setStatus('syncing');
    const [vehicles, fillups] = await Promise.all([loadOne(NAMES.vehicles), loadOne(NAMES.fillups)]);
    state.vehicles = vehicles;
    state.fillups = fillups;
    if (storage.status === 'syncing') setStatus('synced');
  };

  storage.loadTheme = function () {
    try {
      const t = localStorage.getItem(THEME_KEY);
      if (t) App.state.theme = t;
    } catch (e) { /* mantém o tema padrão */ }
  };

  function save(stateKey, name) {
    const value = App.state[stateKey];
    if (!storage.isCloud) { writeLocal(legacyKey(name), value); return Promise.resolve(); }
    writeLocal(cacheKey(name), value);
    try { localStorage.setItem(pendingKey(name), '1'); } catch (_) { /* ignora */ }
    return push(name, value);
  }

  storage.saveVehicles = () => save('vehicles', NAMES.vehicles);
  storage.saveFillups = () => save('fillups', NAMES.fillups);

  storage.saveTheme = async function () {
    try { localStorage.setItem(THEME_KEY, App.state.theme); } catch (e) { /* não crítico */ }
  };

  // ---------- atualização entre dispositivos ----------
  /** Busca na nuvem alterações feitas em outro aparelho. Retorna true se algo mudou. */
  storage.refresh = async function () {
    if (!storage.isCloud || !user) return false;
    if (Object.keys(pushing).length || Object.values(NAMES).some((n) => localStorage.getItem(pendingKey(n)))) {
      // há edições locais ainda não enviadas: tenta enviar antes de buscar
      await Promise.all(Object.entries(NAMES).map(async ([stateKey, n]) => {
        if (localStorage.getItem(pendingKey(n))) await push(n, App.state[stateKey]);
      }));
      return false;
    }
    let changed = false;
    try {
      for (const [stateKey, n] of Object.entries(NAMES)) {
        const remote = await pull(n);
        if (remote !== undefined && JSON.stringify(remote) !== JSON.stringify(App.state[stateKey])) {
          App.state[stateKey] = remote;
          writeLocal(cacheKey(n), remote);
          changed = true;
        }
      }
      setStatus('synced');
    } catch (e) {
      setStatus('offline');
    }
    return changed;
  };

  storage.startAutoRefresh = function () {
    if (!storage.isCloud) return;
    const run = async () => {
      if (document.hidden || document.querySelector('.modal-overlay')) return; // não interrompe um formulário aberto
      if (await storage.refresh()) {
        App.nav.populateVehicleSelector();
        const active = document.querySelector('.nav-btn.active');
        App.nav.showTab(active ? active.dataset.tab : 'dashboard');
      }
    };
    document.addEventListener('visibilitychange', run);
    window.addEventListener('focus', run);
    window.addEventListener('online', run);
    setInterval(run, 60000);
  };

  App.storage = storage;
})(window.App = window.App || {});
