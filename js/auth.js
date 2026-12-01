/**
 * auth.js
 * Tela de login / criação de conta (modo nuvem) e botão "Sair".
 */
(function (App) {
  const auth = {};

  function friendlyError(e) {
    const m = (e && e.message) || '';
    if (/invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
    if (/already registered|already been registered/i.test(m)) return 'Este e-mail já tem conta. Use "Entrar".';
    if (/password/i.test(m) && /6|short|weak/i.test(m)) return 'A senha precisa ter pelo menos 6 caracteres.';
    if (/email not confirmed/i.test(m)) return 'Confirme seu e-mail (veja a caixa de entrada) e tente entrar de novo.';
    if (/signups? not allowed|disabled/i.test(m)) return 'A criação de novas contas está desativada neste projeto.';
    if (/fetch|network/i.test(m)) return 'Sem conexão com a internet.';
    return m || 'Não foi possível concluir. Tente novamente.';
  }

  /** Mostra o login por cima do app e só resolve quando o usuário estiver autenticado. */
  auth.requireLogin = function () {
    return new Promise((resolve) => {
      const root = document.getElementById('authRoot');
      root.innerHTML = `
        <div class="auth-overlay">
          <form class="auth-card" id="authForm" novalidate>
            <div class="auth-brand"><img src="assets/logo.jpg" alt=""><span>Meu Veículo</span></div>
            <p class="auth-sub">Entre para acessar seus dados em qualquer dispositivo.</p>
            <div class="field"><label>E-mail</label><input type="email" name="email" autocomplete="email" required></div>
            <div class="field"><label>Senha</label><input type="password" name="password" autocomplete="current-password" minlength="6" required></div>
            <p class="auth-msg" id="authMsg" role="alert"></p>
            <button type="submit" class="btn primary block" id="authLogin">Entrar</button>
            <button type="button" class="btn block" id="authSignup" style="margin-top:8px;">Criar conta</button>
          </form>
        </div>`;
      const form = document.getElementById('authForm');
      const msg = document.getElementById('authMsg');
      const buttons = [document.getElementById('authLogin'), document.getElementById('authSignup')];

      const finish = () => { root.innerHTML = ''; resolve(); };
      const run = async (fn, okMsg) => {
        const email = form.email.value.trim();
        const password = form.password.value;
        if (!email || !password) { msg.textContent = 'Informe e-mail e senha.'; return; }
        msg.style.color = 'var(--text-dim)';
        msg.textContent = 'Aguarde…';
        buttons.forEach((b) => { b.disabled = true; });
        try {
          const u = await fn(email, password);
          if (u) { finish(); return; }
          msg.textContent = okMsg;
        } catch (e) {
          msg.style.color = 'var(--red)';
          msg.textContent = friendlyError(e);
        }
        buttons.forEach((b) => { b.disabled = false; });
      };

      form.addEventListener('submit', (e) => { e.preventDefault(); run(App.storage.signIn); });
      document.getElementById('authSignup').addEventListener('click', () =>
        run(App.storage.signUp, 'Conta criada! Confirme o e-mail que enviamos e depois toque em "Entrar".'));
    });
  };

  /** Mostra os botões "Sair" (só no modo nuvem) e liga o clique. */
  auth.bindLogout = function () {
    document.querySelectorAll('[data-logout]').forEach((btn) => {
      btn.hidden = !App.storage.isCloud;
      btn.title = App.storage.getUserEmail() ? `Sair (${App.storage.getUserEmail()})` : 'Sair';
      btn.addEventListener('click', () => App.storage.signOut());
    });
  };

  App.auth = auth;
})(window.App = window.App || {});
