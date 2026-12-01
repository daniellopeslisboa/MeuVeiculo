# Meu Veículo

Aplicação web (desktop e mobile) para controle de consumo de combustível de carros e motos: cadastro de veículos, registro de abastecimentos, painel com velocímetro de KM/L, gráfico de evolução, comparação Gasolina × Etanol e exportação para Excel/PDF.

## Como rodar

Este é um projeto **estático**, sem build e sem back-end: basta abrir `index.html` em um navegador (duplo clique já funciona, pois os scripts são carregados como `<script src="...">` comuns, sem módulos ES, o que evita problemas de CORS com o protocolo `file://`).

Se preferir, sirva os arquivos por um servidor local (opcional, mas recomendado para desenvolvimento):

```bash
# Python
python3 -m http.server 8080

# Node
npx serve .
```

Depois acesse `http://localhost:8080`.

> Os dados (veículos e abastecimentos) são salvos no `localStorage` do navegador a cada alteração e permanecem disponíveis entre sessões, no mesmo navegador e computador. Não há um servidor/banco de dados por trás — é 100% front-end.

## Estrutura do projeto

```
meu-veiculo/
├── index.html              # Único ponto de entrada HTML
├── assets/
│   └── logo.jpg             # Logo do app (usada na sidebar e no topo)
├── css/
│   ├── variables.css        # Tokens de cor (tema claro/escuro)
│   ├── base.css              # Reset e estilos globais
│   ├── layout.css            # Sidebar (desktop), topbar, nav inferior (mobile)
│   ├── components.css        # Cartões, filtros, listas, botões
│   ├── gauge.css              # Cartão do velocímetro
│   ├── modals.css             # Modal (bottom sheet) e formulários
│   ├── export.css             # Aba de exportação
│   └── responsive.css         # Ajustes finos para telas grandes
└── js/
    ├── config.js              # Listas fixas (combustíveis, motorizações...)
    ├── state.js                # Estado central da aplicação
    ├── utils.js                 # Formatação e cálculos (km/l, custo/km...)
    ├── icons.js                  # Ícones SVG inline
    ├── storage.js                 # Persistência (camada sobre localStorage)
    ├── gauge.js                    # Desenho do velocímetro em canvas
    ├── charts.js                    # Gráfico de evolução (Chart.js)
    ├── filters.js                    # Filtros de período e combustível
    ├── ui-helpers.js                  # Estado vazio reutilizável
    ├── modals.js                       # Abrir/fechar modal e confirmação de exclusão
    ├── vehicles.js                      # CRUD de veículos
    ├── fillups.js                        # CRUD de abastecimentos
    ├── dashboard.js                       # Painel: cálculos e renderização
    ├── export.js                           # Exportação em Excel/PDF
    ├── import.js                            # Importação de abastecimentos via planilha Excel
    ├── theme.js                             # Alternância de tema
    ├── navigation.js                         # Troca de abas e seletor de veículo
    ├── events.js                              # Ligação dos eventos de interface
    └── app.js                                  # Ponto de entrada (carregado por último)
```

## Padrão de arquitetura

Sem framework e sem bundler: cada arquivo JS é um **módulo IIFE** que se registra em um namespace global único, `window.App`:

```js
(function (App) {
  App.utils = { ... };
})(window.App = window.App || {});
```

Isso evita poluir o escopo global com dezenas de funções soltas, mantém cada arquivo com uma responsabilidade única e permite abrir o site diretamente do disco, sem servidor. `App.state` é a única fonte de verdade dos dados em memória; os demais módulos leem e escrevem nele.

## Ordem de carregamento

A ordem dos `<script>` em `index.html` respeita as dependências entre módulos (config/state/utils primeiro, `app.js` por último). Se adicionar um novo arquivo, mantenha essa ordem.

## Bibliotecas de terceiros (via CDN)

- [Chart.js](https://www.chartjs.org/) — gráfico de evolução do consumo
- [SheetJS (xlsx)](https://sheetjs.com/) — exportação em Excel
- [jsPDF](https://github.com/parallax/jsPDF) + [jspdf-autotable](https://github.com/simonbengtsson/jsPDF-AutoTable) — exportação em PDF
- Google Fonts: Rajdhani, Inter, JetBrains Mono

## Dados na nuvem (acesso de qualquer dispositivo)

O app usa o **Supabase** (banco Postgres + login gratuitos) para guardar os dados na sua conta.

1. Crie um projeto em https://supabase.com (plano gratuito).
2. Em **SQL Editor**, cole e execute o conteúdo de `supabase/setup.sql`.
3. Em **Project Settings → API**, copie a *Project URL* e a chave *anon/publishable* e cole em `js/cloud-config.js`.
4. (Recomendado) Em **Authentication → Providers → Email**, desmarque *Confirm email* se não quiser confirmar por e-mail. Depois de criar a sua conta, desative *Allow new users to sign up* em **Authentication → Sign In / Providers**.
5. Suba para o GitHub/Netlify normalmente (site estático, sem build). Em **Authentication → URL Configuration**, coloque a URL do site em *Site URL*.

Sem preencher `js/cloud-config.js`, o app continua funcionando só com `localStorage`, como antes.
