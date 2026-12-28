# DESIGN_SYSTEM.md — StatForge

> Guia oficial de identidade visual, design tokens, componentes, acessibilidade e layouts responsivos para o **StatForge (Marco 2 — Academia & Corrida independentes + Evoluções Core)**.
> Destino principal: implementação pelo `@dev` (`src/ui/` + Tailwind CSS) e validação visual/layout pelo `@qa`.

---

## 1. Identidade Visual — Dark HUD Tático + Neon Vibrante

O **StatForge** combina a legibilidade objetiva de um **painel tático escuro** com a energia de **RPG moderno** (barras luminosas, números monoespaçados, micro-glows semânticos e feedback instantâneo de progressão), mantendo visual próprio, limpo e utilizável com uma mão no celular na academia ou na rua.

### Princípios de Design
1. **HUD sem poluição**: fundo escuro calmo, contraste alto e neon **reservado a estado, atributo e ação primária**.
2. **Cor = Atributo**: cada atributo tem assinatura visual exclusiva e consistente em barras, ícones, badges, filtros, heatmap e eventos do histórico.
3. **Disciplina em destaque**: o atributo especial **Disciplina** recebe tratamento duplo (`#FACC15` ouro + `#A855F7` violeta) para comunicar imediatamente seu papel de multiplicador (`+XP%`), escudo e risco de queda.
4. **Independência visual clara (Academia & Corrida)**: os diários de **Academia/Treino** e **Corrida** herdam os acentos de organização (`#FF4D5A` e `#22C55E`), **mas sempre exibem aviso explícito de que são registros independentes** (não geram XP, não concluem metas e não alteram streak de Disciplina).
5. **Mobile-first real (`360px+`)**: alvos táteis mínimos de `44×44px`, bottom nav de 5 abas sem truncamento, tabelas que viram cards no mobile e zero overflow horizontal.
6. **Performance & Acessibilidade**: animações curtas (`≤300ms`), `prefers-reduced-motion`, contraste **WCAG AA** (`≥4.5:1` texto normal, `≥3:1` texto grande/ícones) e foco visível por teclado.

---

## 2. Design Tokens

### 2.1 Paleta Base (Superfícies, Bordas e Texto)

| Token CSS | Hex | Uso principal | Contraste / Nota WCAG AA |
| --- | --- | --- | --- |
| `--sf-bg-void` | `#07090F` | Fundo extremo, backdrop de modais, texto sobre botões neon | Base de alto contraste |
| `--sf-bg-base` | `#0D111A` | Fundo principal do app (`body`) | — |
| `--sf-bg-surface` | `#131A26` | Cards padrão, sidebar, bottom nav, inputs | Separação sutil sobre `--sf-bg-base` |
| `--sf-bg-elevated` | `#1B2434` | Hover de cards, drawers, modais, tooltips | Camada elevada tática |
| `--sf-border-subtle` | `#243044` | Divisores, bordas padrão (`1px solid`) | Estrutura de grade HUD |
| `--sf-border-strong` | `#334155` | Foco neutro, inputs ativos, contornos de cards | UI non-text visível |
| `--sf-text-primary` | `#F1F5F9` | Títulos, valores numéricos, labels principais | `~15.9:1` em surface / `~14.1:1` em elevated |
| `--sf-text-secondary` | `#94A3B8` | Subtítulos, descrições, meta-info | `~6.8:1` em surface / `~6.1:1` em elevated |
| `--sf-text-muted` | `#7C8EA6` | Placeholders legíveis, timestamps, hints | `~5.2:1` em surface / `~4.65:1` em elevated |
| `--sf-text-disabled` | `#64748B` | Apenas elementos desabilitados/decorativos | Isento de AA (não usar em texto ativo) |

> **Regra de botões neon preenchidos**: use texto escuro `--sf-bg-void` (`#07090F`) em botões/badges sólidos de cor neon (contraste `5.0:1` a `13.0:1`). Evite texto branco puro sobre `#FF4D5A`, `#22D3EE`, `#22C55E` ou `#FACC15`.

### 2.2 Cores Semânticas por Atributo & Módulos

| Atributo / Módulo | Slug | Token | Hex | Suave (bg 12%) | Texto legível em surface | Glow sutil | Ícone Lucide |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Força** | `forca` | `--sf-attr-forca` | `#FF4D5A` | `rgba(255, 77, 90, 0.12)` | `#FF4D5A` (`~5.4:1`) | `0 0 18px rgba(255, 77, 90, 0.25)` | `Flame` |
| **Inteligência** | `inteligencia` | `--sf-attr-inteligencia` | `#22D3EE` | `rgba(34, 211, 238, 0.12)` | `#22D3EE` (`~9.7:1`) | `0 0 18px rgba(34, 211, 238, 0.25)` | `Brain` |
| **Energia** | `energia` | `--sf-attr-energia` | `#22C55E` | `rgba(34, 197, 94, 0.12)` | `#22C55E` (`~7.7:1`) | `0 0 18px rgba(34, 197, 94, 0.25)` | `Zap` |
| **Disciplina (Ouro)** | `disciplina` | `--sf-attr-disciplina-gold` | `#FACC15` | `rgba(250, 204, 21, 0.12)` | `#FACC15` (`~11.5:1`) | `0 0 22px rgba(250, 204, 21, 0.24)` | `ShieldCheck` |
| **Disciplina (Violeta)** | `disciplina` | `--sf-attr-disciplina-violet` | `#A855F7` | `rgba(168, 85, 247, 0.14)` | `#C084FC` (`~6.4:1`)* | `0 0 22px rgba(168, 85, 247, 0.28)` | — |
| **Academia (livre)** | `workout` | `--sf-mod-workout` | `#FF4D5A` | `rgba(255, 77, 90, 0.10)` | `#FF4D5A` (`~5.4:1`) | sem glow agressivo | `Dumbbell` |
| **Corrida (livre)** | `run` | `--sf-mod-run` | `#22C55E` | `rgba(34, 197, 94, 0.10)` | `#22C55E` (`~7.7:1`) | sem glow agressivo | `Footprints` |

*\*Use `#A855F7` em bordas, glows, ícones e gradientes (`linear-gradient(135deg, #FACC15 0%, #A855F7 100%)`), e `#C084FC` ou `#FACC15` para texto pequeno sobre `#131A26`.*

### 2.3 Estados de Sistema

| Estado | Cor | Bg suave | Uso |
| --- | --- | --- | --- |
| **Sucesso / Tudo feito / PR** | `#22C55E` | `rgba(34, 197, 94, 0.12)` | Meta concluída, atributo `Tudo feito` / `Queda evitada`, dia cumprido, PR/meta mínima batida |
| **Alerta / Em risco / Sandbox** | `#FACC15` | `rgba(250, 204, 21, 0.12)` | Atributo `0/N` hoje, contagem regressiva `<2h`, modo local, faixa `SANDBOX DEMO` |
| **Perigo / Queda / Erro** | `#FF4D5A` | `rgba(255, 77, 90, 0.14)` | Queda Hardcore `-30%`, rebaixamento de nível, queda de Disciplina `-40 XP`, erros |
| **Escudo de Disciplina** | `#38BDF8` | `rgba(56, 189, 248, 0.14)` | Streak Freeze ativo (`1/2`, `2/2`) e dia salvo por escudo |
| **Descanso Neutro** | `#94A3B8` | `rgba(148, 163, 184, 0.12)` | Dia sem metas agendadas (não soma nem quebra streak/atributos) |
| **Info / Sync / Independente** | `#22D3EE` | `rgba(34, 211, 238, 0.12)` | Supabase ativo, fila `SyncQueue`, aviso de registro independente |
| **Foco de teclado** | `#22D3EE` | — | `outline: 2px solid #22D3EE; outline-offset: 2px` |

### 2.4 Tipografia, Espaçamento, Raios e Motion

- **UI (`--sf-font-sans`)**: `'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif`
- **HUD Numérico (`--sf-font-mono`)**: `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`
  - Sempre aplicar `font-variant-numeric: tabular-nums` em níveis, XP, percentuais, streak, cargas (`kg`), repetições, distâncias (`km`), pace (`min/km`) e contagem regressiva.

| Papel | Tamanho / Line-height | Peso | Família | Tracking |
| --- | --- | --- | --- | --- |
| Display / Nível Hero | `2rem (32px) / 1.1` | `700` | Mono | `-0.03em` |
| Título de Tela (H1) | `1.5rem (24px) / 1.2` | `700` | Sans | `-0.02em` |
| Título de Seção (H2) | `1.125rem (18px) / 1.3` | `600` | Sans | `-0.01em` |
| Título de Card (H3) | `0.9375rem (15px) / 1.35` | `600` | Sans | `0` |
| Corpo / Item | `0.9375rem (15px) / 1.45` | `500` | Sans | `0` |
| Label HUD / Eyebrow | `0.6875rem (11px) / 1.2` | `600` | Mono | `+0.08em` (`uppercase`) |
| Meta / Helper / Badge | `0.75rem (12px) / 1.35` | `500` | Sans / Mono | `+0.01em` |

- **Escala de espaçamento**: `4px` (`4, 8, 12, 16, 20, 24, 32, 40, 48px`).
- **Padding de página**: Mobile `px-4 pb-24` (+ `env(safe-area-inset-bottom)`); Tablet `px-6`; Desktop `px-8` com `max-w-[1200px]`.
- **Raios**: `sm 8px` (badges, dias, heatmap), `md 12px` (inputs, botões, itens), `lg 16px` (cards, modais desktop), `xl 20px` (top corners drawer mobile), `full 9999px` (barras, pills).
- **Motion**: hover/toggle `150ms`, barras XP `280ms`, drawer/toast `220ms`, level-up `260ms` (permanência `3.5s`). Respeito obrigatório a `prefers-reduced-motion: reduce`.

### 2.5 Snippet de Referência (`src/ui/styles/tokens.css`)

```css
:root {
  --sf-bg-void: #07090f;
  --sf-bg-base: #0d111a;
  --sf-bg-surface: #131a26;
  --sf-bg-elevated: #1b2434;
  --sf-border-subtle: #243044;
  --sf-border-strong: #334155;

  --sf-text-primary: #f1f5f9;
  --sf-text-secondary: #94a3b8;
  --sf-text-muted: #7c8ea6;
  --sf-text-disabled: #64748b;

  --sf-attr-forca: #ff4d5a;
  --sf-attr-inteligencia: #22d3ee;
  --sf-attr-energia: #22c55e;
  --sf-attr-disciplina-gold: #facc15;
  --sf-attr-disciplina-violet: #a855f7;
  --sf-attr-disciplina-violet-text: #c084fc;
  --sf-shield: #38bdf8;

  --sf-sandbox-bg: rgba(250, 204, 21, 0.12);
  --sf-sandbox-border: #facc15;

  --sf-font-sans: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --sf-font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;

  --sf-radius-sm: 8px;
  --sf-radius-md: 12px;
  --sf-radius-lg: 16px;
  --sf-radius-xl: 20px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 3. Catálogo de Componentes

Todos os controles interativos devem garantir **área clicável mínima `44×44px`** no mobile e semântica acessível (`aria-label`, `aria-pressed`, `aria-current="page"`, `role="dialog"`).

### 3.1 `AttributeCard` (Força, Inteligência, Energia — com Micro-Estados de Risco & `recentStat`)
- **Topo**: box ícone `36×36px` + nome uppercase + badge nível (`NV 04` mono).
- **Barra de XP**: trilha `8px` em `--sf-bg-void`, preenchimento na cor do atributo com glow sutil.
- **Linha XP**: `XP atual / próximo nível` + `Faltam X XP`.
- **Micro-estado diário obrigatório** (nunca depender apenas de cor; **não usar "Protegido"** para não confundir com o **Escudo de Disciplina**):
  - **Tudo feito** (`completedCount >= scheduledCount`, `N > 0`): pill verde `✓ Tudo feito (1/1)` — todas as metas daquele atributo concluídas hoje.
  - **Queda evitada** (`1 <= completedCount < scheduledCount`): pill verde `✓ Queda evitada (1/3)` — o atributo escapou do `-30%`, mas ainda faltam metas para fechar a **Disciplina**.
  - **Em risco** (`0` de `N` concluídas hoje): pill âmbar `▲ Em risco` + linha curta `0/3 hoje · faça 1 p/ evitar -45 XP` (calculado com a penalidade **Hardcore 30%** em múltiplos de 5).
    - **Alerta de rebaixamento**: se `xpAtualNoNivel < penalidade`, acrescentar micro-aviso em `#FF4D5A`: `⚠ Risco de cair p/ NV 03` (piso global `0 XP`!).
  - **Sem metas hoje** (`0` agendadas): texto neutro `– Sem metas hoje` em `--sf-text-muted`.
- **Slot opcional `recentStat`** (apenas **Força** e **Energia**, opcional quando houver registros):
  - Rodapé separado por `1px solid #243044` exibindo micro-resumo organizacional:
    - Força: `Academia: Supino 80 kg (PR)` + tag discreta `Livre` + link `Ver`.
    - Energia: `Corrida: 12,4 km/sem` + tag discreta `Livre` + link `Ver`.
  - Tooltip/aria deixa claro: *registro independente — não altera XP de metas*.

### 3.2 `DisciplineHeroCard` (Streak, Bônus %, Escudo e Rank Tático)
- Borda sutil em gradiente `#FACC15 → #A855F7` e fundo `#131A26` com radial tint discreto.
- **Dados exibidos**:
  - Nível e barra de XP da **Disciplina**.
  - **Streak atual** + **Recorde** (`7d` / `Rec: 12d`).
  - **Pill de Bônus Ativo**: `+10% XP` (`#FACC15` / texto `#07090F`) + `próximo: +15% em 2d` (ou `máximo: +50%`).
  - **Badge de Escudo (`StreakShieldBadge`)**: ícone `Shield` em `#38BDF8` com contagem `1/2` (ou `0/2` com hint `próximo em 5d` — 1 a cada 14 dias consecutivos, máx. 2). Tooltip: *protege streak, Disciplina e atributos (-30%) em 1 dia de falha*.
  - **Badge de Rank Tático Global**: chip compacto (ex.: `Operador · Nv. 12`) calculado pela soma dos 4 atributos (`Recruta → Operador → Veterano → Elite → Forjado`).
  - **Status do Dia**: `Cumprido` (`✓` verde) | `Em andamento (1/3 · faltam 2 p/ streak)` (âmbar — educa mesmo se um atributo já estiver em `Queda evitada` / `Tudo feito`!) | `Descanso neutro` (`–` cinza) | `Em queda` (`✕` vermelho).
  - **Bônus de Equilíbrio Semanal**: indicador compacto `Equilíbrio semanal: 2/3 atributos · +50 XP na Disciplina`.

### 3.3 `NextActionCard` ("Próxima Ação" no HUD)
- Card compacto de **1 toque** logo abaixo do Hero da Disciplina (ou ao lado no desktop), destacando **uma única meta pendente** de maior impacto imediato:
  1. Prioridade 1: atributo **em risco com chance de rebaixamento de nível**.
  2. Prioridade 2: atributo **em risco** (`0/N` hoje).
  3. Prioridade 3: última meta restante para fechar o **streak de Disciplina**.
- Exibe check-in tátil `48×48px`, motivo em pill curta (ex.: `Protege Força · evita -45 XP` ou `Fecha streak +30 XP`) e preview de XP com bônus. Some automaticamente quando todas as metas do dia estiverem concluídas (dando lugar a estado discreto `Dia garantido ✓`).

### 3.4 `YesterdayBriefingBanner` ("Briefing de Ontem")
- Banner único e dispensável (`X` com `≥44×44px`) no topo do HUD quando `syncPendingDays` registrar 1 ou mais dias fechados desde a última abertura.
- Ordem de leitura **sem culpa, tática e auditável**:
  1. Título: `Briefing do último fechamento` (ou `Resumo de X dias ausente` em catch-up).
  2. Destaques positivos primeiro (verde/ouro): metas/dias cumpridos ou `🛡 Escudo consumido — streak e atributos salvos!`.
  3. Penalidades em linhas objetivas (`#FF4D5A`): ex. `Força -45 XP (0/3 · caiu para NV 02)` e `Disciplina -40 XP (streak zerado)`. Se atingiu o teto de ausência longa: nota `Teto de proteção aplicado: máx. 3 quedas seguidas por atributo`.
  4. CTA: `Retomar hoje` (fecha o banner e rola/foca em Metas ou Próxima Ação).

### 3.5 `GoalItem` & `WeekdaySelector` & `GoalFormModal`
- **`GoalItem`**: check-in tátil `48×48px` (mín. `44×44px`), título, badge do atributo, dias resumidos, XP final com preview de bônus (`+22 XP` / `base 20 +10%`), ações `Editar` / `Excluir` (`≥44×44px`, sem espremer texto em `360px`).
- **`WeekdaySelector`**: grade `grid-cols-7 gap-1` dentro de drawer full-width `px-3` em `360px` → `7×44px + 6×4px = 332px ≤ 336px` (zero overflow, todos `≥44×44px`). Rótulos `D S T Q Q S S` + atalhos `Todos`, `Seg–Sex`, `Fim de semana`.
- **`GoalFormModal`**:
  - Mobile `<768px`: bottom sheet `rounded-t-[20px]` (`max-h-[90dvh]`). Desktop `≥768px`: modal centralizado `max-w-[520px]`.
  - **Dificuldade / XP Base (`5–100`, teto único `GOAL_XP_MIN = 5`, `GOAL_XP_MAX = 100`)**:
    - Seletor principal em **4 cards de dificuldade** (`grid-cols-2 gap-2`, cada card `min-h-[56px]`, selecionado com borda/bg na cor do atributo + `aria-pressed="true"`):
      1. **Leve** — `10 XP` *(hábito rápido)*
      2. **Média** — `25 XP` *(rotina padrão)*
      3. **Difícil** — `50 XP` *(esforço intenso)*
      4. **Épica** — `100 XP` *(marco pesado)*
    - Abaixo da grade: toggle/botão discreto **`Valor personalizado (5–100)`** (`min-h-[44px]`) que expande o input numérico `goal-xp-input` (`min=5`, `max=100`). Metas legadas acima de `100 XP` são ajustadas suavemente (`<= 100`) na migração/importação sem alterar histórico passado.
    - **Preview contextual obrigatório** logo abaixo (em `bg-elevated`, borda `border-subtle`, fonte mono `tabular-nums`):
      - Mostra o XP final com bônus de Disciplina quando houver (`25 base +10% Disciplina → +28 XP`).
      - Mostra o impacto percentual na barra atual do atributo selecionado: **`≈ X% da barra atual de <Atributo>`** (ex.: `≈ 19% da barra atual de Força (NV 02 · 150 XP)`).
  - **Toggle `Começar hoje` | `Começar amanhã`**: aparece sempre que o usuário está **criando** uma meta e o dia da semana atual está selecionado (`min-h-[44px]`). Helper: `Criando tarde? Comece amanhã para evitar queda de -30% hoje.`
  - Ao **editar** uma meta e desmarcar o dia de hoje: micro-aviso âmbar sobre efeito na avaliação de hoje.
  - Exclusão sempre por modal do Design System (`ConfirmDeleteModal`), nunca `window.confirm`.

### 3.6 `Heatmap35Days` (5 semanas × 7 dias na Aba Disciplina)
- Grade **`grid-cols-7 gap-1`** (5 linhas = **35 dias**). Em `360px`: `360 - 32 (tela) - 24 (card px-3) = 304px` → `7×40px + 6×4px = 304px` exatos! Células com `min-h-[40px]` (ou `44px` em `≥390px`), `rounded-[8px]`, **cor + símbolo**:
  - `✓` Verde (`#22C55E`) — Cumprido / Queda evitada / Tudo feito
  - `✕` Vermelho (`#FF4D5A`) — Falhou / Queda `-30%`
  - `🛡` Azul-ciano (`#38BDF8`) — Protegido por Escudo
  - `–` Cinza (`#94A3B8`) — Descanso neutro / sem metas do atributo
  - `•` Amarelo (`#FACC15`) — Dia ativo em aberto
- **Filtro acima**: chips horizontais (`Todos` | `Força` | `Intel.` | `Energia`).
- **Interação mobile-first**: tocar em qualquer célula seleciona-a (borda `#F1F5F9`) e exibe um **painel de detalhe fixo logo abaixo da grade** (data, status, metas `X/Y`, delta XP e se houve escudo) — sem depender de hover.

### 3.7 `FeedbackToasts` (XP, Level-Up, Queda & Undo 5s)
- Posição: `bottom-20 inset-x-4` (mobile, acima da `BottomNav`) / `bottom-6 right-6 max-w-[380px]` (desktop).
- **Toast de Check-in com `Desfazer` (5s)**:
  - Mensagem: `+22 XP em Força` (ou `Meta desmarcada (-22 XP)`).
  - Botão **`Desfazer`** com `min-h-[44px] min-w-[44px]` e barra inferior de progresso decrescente de `5s`.
  - **Pausa o timer** em `hover` ou `focus-within`. Se o dia virar durante os 5s, ação bloqueada com aviso `Dia encerrado — não é possível desfazer`.
- **Level-Up / Rebaixamento**:
  - Subida: borda neon + `LEVEL UP! Força avançou para NV 05`.
  - Rebaixamento (ao fechar dia com queda `-30%`): aparece consolidado no `YesterdayBriefingBanner` (e toast só na simulação Demo: `Força caiu -45 XP · agora NV 02`).

### 3.8 `SandboxBanner` & `SandboxDemoPanel` (Real vs. Demo)
- **Contas reais**:
  - **Proibido** exibir botão de avançar dia.
  - Na Aba Disciplina, mostrar bloco **`Calendário Real`**: data lógica ativa (considerando `dayCutoffHour`), texto `Fechamento automático na virada do dia` e **contagem regressiva discreta** (`Fecha em 4h12m`, ficando âmbar `#FACC15` quando faltar `<2h` e houver metas pendentes).
- **Conta Demo ou `VITE_ENABLE_TIME_SIMULATOR=true`**:
  - **Faixa fixa fina no topo do app** enquanto `simulatedDate !== realToday`: bg `rgba(250, 204, 21, 0.14)`, borda inferior `#FACC15`, texto `#FACC15` (`SANDBOX DEMO • Data simulada: 30 dez`).
  - Card isolado **`SANDBOX DEMO`** na Aba Disciplina (borda tracejada `#FACC15`) com:
    - `+1 dia (Fechar e Avaliar)` (`min-h-[44px]`)
    - `Restaurar data real` (`min-h-[44px]`, explica que expurga avaliações/eventos futuros `> realToday`)
    - `Resetar Demo` (`min-h-[44px]`, abre confirmação e recria o seed limpo incluindo treinos e corridas).

### 3.9 `IndependentModuleBanner` (Obrigatório em Academia & Corrida)
- Banner compacto no topo de **Academia/Treino** e **Corrida**:
  - Borda `1px solid #243044` + faixa lateral `#22D3EE`, ícone `Info`, texto claro:
  - `Registro independente para organização pessoal — não gera XP, não conclui metas diárias e não altera o streak de Disciplina.`

### 3.10 `BrandLogo`, `BottomNav` (Mobile `360px–767px`) & `DesktopSidebar` (`≥1024px`)
- **`BrandLogo` (`[F4-3]`)**: substitui o antigo quadrado de texto `"SF"` pela logo oficial `<img src="/icons/statforge-logo.png" alt="StatForge" className="object-contain" />` (rounded `[10px]` / `[12px]`, sem distorção), usada na **`AuthPage`**, no **header mobile**, e no **favicon/PWA** (`manifest.webmanifest`).
- **`BottomNav` (5 abas × `72px` = `360px`, `min-h-[64px]` + safe area, zero overflow/truncamento)**:
  1. `HUD` (`LayoutDashboard`)
  2. `Metas` (`CheckSquare`)
  3. `Treinos` (`Dumbbell`) — abre hub com sub-abas segmentadas no topo: **`Academia`** | **`Corrida`** (`min-h-[44px]`).
  4. `Disciplina` (`ShieldCheck` — destaque ouro/violeta quando ativa)
  5. `Perfil` (`User`) — contém switcher segmentado no topo: **`Perfil`** | **`Histórico`** (`min-h-[44px]`), além de link rápido `Ver histórico →` no HUD desktop/mobile.
- **`DesktopSidebar` (`256px` fixa em `≥1024px`)**:
  - Topo: **nome do usuário em destaque no canto superior esquerdo** (`sidebar-user-name`) acompanhado da `BrandLogo` pequena + mini badge de **Rank Tático** (baseado no nível global do personagem) + streak/bônus/escudo (`7d • +10% • 🛡1`).
  - Seção **`CORE`**: `HUD`, `Metas`, `Disciplina`, `Histórico`, `Perfil` (acesso direto a todas!).
  - Divisor + seção **`DIÁRIO LIVRE`** (micro-hint `Sem XP / independente`): **`Academia`**, **`Corrida`** — ativas e clicáveis, sem cadeado.
  - Rodapé: badge de persistência (`Local / Demo` ou `Supabase` + status `SyncQueue` discreto) + `Sair`.

---

## 4. Layout Responsivo e Wireframes ASCII

### 4.1 Mobile (`360px–430px`) — Painel HUD
```text
+------------------------------------+  360px-430px
| [!] DATA SIMULADA: 30 dez  [Demo]  |  <- So aparece se data != real
+------------------------------------+
| STATFORGE        [LOCAL] [🛡1 7d]  |  <- Header compacto (56px)
+------------------------------------+
| +--------------------------------+ |
| | BRIEFING DE ONTEM          [X] | |  <- Opcional (apos syncPending)
| | [v] Intel. tudo feito (1/1)    | |
| | [!] Forca -45 XP (0/3 · NV 02) | |
| +--------------------------------+ |
|                                    |
| +--------------------------------+ |
| | [SHIELD] DISCIPLINA      NV 03 | |
| | Operador · Nv.12  [+10% XP]    | |
| | [=========>-------] 180/300 XP | |
| | Streak 7d | Rec 12d | Esc 1/2  | |
| | Em andamento (1/3 · falta 2)   | |
| +--------------------------------+ |
|                                    |
| +--------------------------------+ |
| | PROXIMA ACAO  [Protege Forca]  | |  <- 1 toque p/ meta crit.
| | ( ) Agachamento     evita -45  | |
| +--------------------------------+ |
|                                    |
| +--------------------------------+ |
| | [F] FORCA  [▲ Em risco]  NV 03 | |
| | [=======>---------]  30/200 XP | |
| | 0/3 · faca 1 p/ evitar -60 XP  | |
| | [! Risco de cair p/ NV 02]     | |
| | Academia: Supino 80kg · Livre> | |  <- recentStat independente
| +--------------------------------+ |
| | [I] INTEL. [v Tudo feito] NV03 | |
| +--------------------------------+ |
| | [E] ENERGIA [– Sem hoje] NV 02 | |
| | Corrida: 12,4 km/sem · Livre > | |
| +--------------------------------+ |
+------------------------------------+
| [HUD] [Metas] [Trein.] [Disc] [Perf]| <- 5 abas x 72px = 360px
+------------------------------------+
```
*Nota de label em `360px`: `Treinos` (55px de largura tipográfica em `10px–11px`), `Disc.` ou `Disciplina` (usar `Disciplina` se `10px`, senão `Disc.` com `aria-label="Disciplina"` — em `72px` com `px-0.5`, `Disciplina` em `10px` cabe; confirmar visualmente no Playwright em `360px`!).*

### 4.2 Mobile (`360px–430px`) — `Treinos` (`Academia` | `Corrida`)
```text
+------------------------------------+
| TREINOS                            |
| +--------------------------------+ |
| | [  Academia  ] | [  Corrida  ] | |  <- Sub-abas >=44px
| +--------------------------------+ |
| +--------------------------------+ |
| | (i) Registro independente p/   | |  <- IndependentModuleBanner
| | organizacao — sem XP/streak.   | |
| +--------------------------------+ |
|                                    |
| ACADEMIA            [+ Registrar]  |
| [Filtro: Todos os exercicios v]    |
| +---------------+ +--------------+ |
| | SESSOES/MES   | | PR ATUAL     | |  <- KPIs 2x2
| |      08       | |  80 kg (PR)  | |
| +---------------+ +--------------+ |
| | VARIACAO      | | VOLUME TOTAL | |
| |    +5 kg      | |   2.400 kg   | |
| +---------------+ +--------------+ |
|                                    |
| EVOLUCAO                           |
| +--------------------------------+ |  <- Card mobile (sem tabela
| | Supino reto       [PR] [Carga] | |     horizontal estourando!)
| | 3x10 @ 80 kg  ·  Vol: 2.400 kg | |
| | 28 dez  ·  Δ +5 kg vs anterior | |
| +--------------------------------+ |
| | Flexao            [Corporal]   | |
| | 3x22 reps     ·  Total: 66     | |
| | 26 dez  ·  Δ +6 reps           | |
| +--------------------------------+ |
+------------------------------------+
| [HUD] [Metas] [Trein.] [Disc] [Perf]|
+------------------------------------+
```

### 4.3 Desktop (`≥1024px`, ex.: `1280×800`) — Sidebar + Academia / Corrida
```text
+--------------------+------------------------------------------------------+
| STATFORGE          | ACADEMIA / TREINO                  [+ Registrar]     |
| [Operador · Nv.12] | (i) Registro independente — nao altera XP/Disciplina |
| Streak 7d (+10%)   +------------------------------------------------------+
| Escudos: 🛡 1/2    | +------------+ +------------+ +----------+ +-------+ |
|                    | | Sessoes/mes| | PR atual   | | Variacao | | Volume| |
| CORE               | |     08     | | 80 kg (PR) | |  +5 kg   | | 2400kg| |
|   HUD              | +------------+ +------------+ +----------+ +-------+ |
|   Metas            |                                                      |
|   Disciplina       | Filtro: [Todos os exercicios v]   [Carga | Corporal] |
|   Historico        |                                                      |
|   Perfil           | +--------------------------------------------------+ |
|                    | | DATA   | EXERCICIO   | MODO     | MELHOR  | Δ    | |
| DIARIO LIVRE       | |--------|-------------|----------|---------|------| |
| > Academia         | | 28 dez | Supino reto | Carga kg | 3x10x80 | +5kg | |
|   Corrida          | | 26 dez | Flexao      | Corporal | 3x22    | +6   | |
| (sem XP/streak)    | | 24 dez | Supino reto | Carga kg | 3x10x75 | --   | |
| ------------------ | +--------------------------------------------------+ |
| user@local         |                                                      |
| [Sair]             |                                                      |
+--------------------+------------------------------------------------------+
   256px fixa                      flex-1 (max-w-1200px, px-8)
```

---

## 5. Detalhamento das Telas — Marco 2

### 5.1 Auth (Login / Cadastro / Conta Demo — `[F4-3]` & `[F4-4]`)
- Layout limpo e centralizado (`max-w-[420px]`), com **`BrandLogo`** (`<img src="/icons/statforge-logo.png" alt="StatForge" />`, **sem** quadrado `"SF"`), título `StatForge`, tabs `Entrar` / `Criar conta` e botão **`Entrar em Conta Demo`** (seed de treinos `kg` + `flexões` e corridas).
- **Persistência limpa (`[F4-4]`)**:
  - Quando `mode === 'local'`: exibir banner discreto âmbar (`Modo Local ativo — dados salvos neste navegador.`).
  - Quando `mode === 'supabase'`: **NÃO exibir** o banner `"Conectado ao Supabase (sync na nuvem e RLS ativos)."` (mantém a tela de login limpa como app de produção).
- **Rodapé limpo (`[F4-4]`)**: **remover** o texto `"Força, Inteligência, Energia & Disciplina"`.

### 5.2 Painel HUD
- Ordem vertical (mobile) / grid 12 cols (desktop):
  1. `YesterdayBriefingBanner` (condicional, se houver novos dias fechados).
  2. `DisciplineHeroCard` (com Escudo `1/2`, Rank Tático, bônus `%` e Equilíbrio semanal).
  3. `NextActionCard` (primeira meta crítica de hoje — desaparece ao concluir `N/N`).
  4. Grid dos 3 `AttributeCard` (`1` col mobile / `3` cols desktop) com micro-estados **Tudo feito / Queda evitada / Em risco (`-30%`, aviso de rebaixamento) / Sem metas hoje** e `recentStat` independente em **Força** e **Energia**.
  5. Atalho rápido **Metas de Hoje** (e coluna **Atividade Recente** com link `Ver histórico` no desktop).

### 5.3 Metas Diárias
- Mantém filtros `Hoje` | `Todas` e chips por atributo.
- `GoalFormModal` inclui **4 Cards de Dificuldade (`Leve 10`, `Média 25`, `Difícil 50`, `Épica 100`)** + toggle **`Valor personalizado (5–100)`** + **preview contextual (`≈ X% da barra atual`)** e **Toggle `Começar hoje` | `Começar amanhã`** na criação quando o dia atual estiver marcado.
- Feedback de conclusão/desmarcação usa **Toast Undo 5s**.

### 5.4 Aba Disciplina (Dedicada)
1. **Painel Hero de Status**: streak, recorde, bônus `%`, Escudo (`1/2` + dias pro próximo), Rank Tático e Bônus de Equilíbrio semanal (`+50 XP` quando os 3 atributos principais tiveram atividade na semana).
2. **Escala de Bônus Progressivo** (`+5%` a cada `3d`, máx. `+50%`).
3. **Metas Agendadas que Sustentam Hoje** (check-in direto ou card de Descanso Neutro).
4. **`Heatmap35Days` (5×7)** com filtro (`Todos | Força | Intel. | Energia`) e painel de detalhe ao tocar na célula.
5. **Fechamento do Dia**:
   - **Conta real**: bloco **`Calendário Real`** com contagem regressiva discreta até a virada (`dayCutoffHour`), **sem** botão de avançar dia.
   - **Demo / `VITE_ENABLE_TIME_SIMULATOR=true`**: card **`SANDBOX DEMO`** com `+1 dia (Fechar e Avaliar)`, `Restaurar data real` (expurga avaliações futuras) e `Resetar Demo`.

### 5.5 Aba Treinos — Academia / Treino (Independente)
- Sub-aba mobile **`Academia`** (página direta na sidebar desktop).
- `IndependentModuleBanner` visível no topo.
- **CRUD de Sessões** (`WorkoutSessionModal`):
  - Data (default hoje lógico), nome da sessão (ex.: `Treino A — Superior`), notas opcionais.
  - Lista dinâmica de exercícios (`+ Adicionar exercício`): nome (autocomplete simples a partir do histórico), seletor **`Carga (kg)` | `Peso corporal (reps)`**, séries, repetições e carga `kg` (somente modo `Carga`).
  - **Sessões Recentes**: cada card de sessão exibe botão **`Editar` (`Pencil`, `min-h-[44px] min-w-[44px]`)** imediatamente ao lado do botão **`Excluir` (`Trash2`, `min-h-[44px] min-w-[44px]`)** — `Editar` reabre o `WorkoutSessionModal` preenchido (título, data, notas e lista de exercícios) em modo edição; `Excluir` usa `ConfirmDeleteModal`.
- **Filtro por exercício** + **Cards KPI** (`Sessões/mês`, `PR atual`, `Δ anterior`, `Volume total`).
- **Tabela de Evolução Responsiva + PR Manual por Exercício (`ExercisePRModal`)**:
  - `<table>` em `≥768px`, cards `EvolutionCard` empilhados em `360px–767px` (zero scroll horizontal obrigatório na página).
  - **Badge de origem do PR**: ao lado do valor do Recorde Pessoal, exibir micro-badge discreto **`Manual`** (cor ciano/ouro suave, ex.: `rgba(56, 189, 248, 0.14)` / `#38BDF8`) quando o PR exibido vier de registro manual (`prSource === 'manual'`), ou **`Sessão`** (neutro `--sf-text-muted` / `--sf-bg-elevated`) quando calculado automaticamente pelas sessões.
  - **Botão `Editar PR`**: presente em cada card/linha da Tabela de Evolução (`min-h-[44px]` no mobile; compacto acessível com `aria-label="Editar PR de <exercício>"` no desktop). Ao tocar, abre o `ExercisePRModal` (bottom sheet mobile / modal desktop `max-w-[440px]`) com:
    - Título com nome do exercício + chip do modo (`Carga kg` | `Corporal reps`).
    - Campo **`PR (kg)`** + **`Reps (opcional)`** no modo `Carga (kg)`; ou apenas **`PR (reps)`** no modo `Corporal` (ex.: flexões).
    - Data alcançada (opcional) e observação curta (opcional).
    - Aviso discreto: `PR manual é apenas para organização — não altera sessões, metas, XP nem Disciplina.`
    - Rodapé: `Cancelar`, **`Salvar PR`** (primário) e, quando existir PR manual salvo, botão **`Limpar PR manual`** (secundário de risco `#FF4D5A`, remove o override e volta imediatamente ao máximo calculado das sessões).
- **Estado vazio**: `Nenhum treino registrado ainda. Use este diário para acompanhar cargas e flexões.` + CTA `Registrar primeiro treino`.

### 5.6 Aba Treinos — Corrida (Independente)
- Sub-aba mobile **`Corrida`** (página direta na sidebar desktop).
- `IndependentModuleBanner` visível no topo.
- **Card de Meta Mínima Pessoal (km)**: exibe meta configurada (ex.: `3,0 km`), explicação `Parâmetro pessoal — não gera XP nem altera Disciplina` e botão `Editar` (`≥44px`).
- **CRUD de Corridas** (`RunLogModal`): data, distância (`km`), duração (`min`), observação opcional, **cálculo ao vivo do pace** (`min/km`) e badge `✓ Meta mínima batida` / `– Abaixo da meta`.
- **Cards KPI** (`Km na semana`, `Km no mês`, `Melhor distância`, `Melhor pace`).
- **Tabela de Evolução Responsiva**: `<table>` em `≥768px`, cards empilhados em `360px–767px`.
- **Estado vazio**: `Nenhuma corrida registrada ainda. Defina sua meta mínima e acompanhe sua evolução.` + CTA `Registrar primeira corrida`.

### 5.7 Perfil & Histórico
- No mobile, `BottomNav` → `Perfil` traz switcher segmentado no topo: **`Perfil`** | **`Histórico`** (`min-h-[44px]`). No desktop, ambos são links diretos na sidebar.
- **Histórico**: filtros por atributo, resumo `2×2` (desktop `4` cols) e feed cronológico incluindo `attribute_daily_penalty` (`-30%`), `Escudo consumido` e `Bônus de equilíbrio (+50 XP)`. **Não** lista registros de Academia ou Corrida (pois são independentes!).
- **Perfil (`[F4-1]` & `[F4-2]`)**:
  - Cartão de Conta + botão `Sair / Trocar conta`.
  - **Card de Status + Nível Global do Personagem (`[F4-1]`)**:
    - Exibe **`characterLevel`** calculado a partir do **`totalXp` somado de todos os atributos ativos** (`0 XP` → **`NV 01`**, **não** soma dos níveis!) + **barra de XP global** (`xpInCurrentLevel / xpRequiredForNextLevel`) + **Rank Tático Global** derivado desse nível (`Recruta · Nv.1` no início).
    - Logo abaixo, o **Radar Dinâmico de `N` Eixos (`AttributeRadarChart` / `AttributeDiamondChart` evoluído — SVG puro responsivo, zero lib)**: adapta a geometria ao número de atributos ativos (`3` = triângulo, `4` = diamante, `5` = pentágono, `6` = hexágono, etc.). Em `360px`, garantir padding lateral interno suficiente (`viewBox` seguro) para nenhum rótulo ser cortado; acima de `6` eixos, abreviar rótulos curtos e listar a legenda completa logo abaixo.
  - **Seção `Meus Atributos` + `AttributeFormModal` (`[F4-2]`)**:
    - Lista de atributos ativos com botão primário **`+ Novo atributo`** (`min-h-[44px]`).
    - **`Disciplina` (`kind === 'special'`)**: exibe ícone de cadeado + pill discreta **`Fixo`** (borda `border-sf-disciplina-gold/35`) — **sem** botões de editar ou excluir.
    - **Atributos principais (`kind === 'primary'`)**: cada linha exibe ícone colorido + nome + nível/XP + botão **`Editar` (`Pencil`, `≥44×44px`)** + botão **`Excluir` (`Trash2`, `≥44×44px`)** — desabilitado com hint `Mantenha ao menos 1 atributo` se for o último `primary` ativo.
    - **`AttributeFormModal`** (bottom sheet mobile / modal desktop `max-w-[440px]`):
      - **Preview ao vivo** no topo (mini card com ícone, cor e nome escolhidos).
      - **Nome** (obrigatório, máx. `24` caracteres).
      - **Paleta de cores neon** (8 swatches `44×44px`, todas WCAG AA `≥4.5:1` sobre `#131A26`, checkmark `#07090F` no selecionado): `#FF4D5A`, `#22D3EE`, `#22C55E`, `#F97316`, `#EC4899`, `#818CF8`, `#14B8A6`, `#FACC15`.
      - **Ícones Lucide** (grade `44×44px`): `Flame`, `Brain`, `Zap`, `Heart`, `Target`, `Wallet`, `BookOpen`, `Dumbbell`, `Sparkles`, `Users`, `Clock`, `Award`.
      - Exclusão sempre por **`ConfirmDeleteModal`** avisando claramente se houver metas vinculadas.
  - **Preferência "Madrugada Amiga" (`dayCutoffHour`)**: seletor `00h | 01h | 02h | 03h | 04h` (`min-h-[44px]`) com exemplo ao vivo (`Check-ins até 02:00 contam para o dia anterior`).
  - **Efeitos do Sistema (`[F3-1]`)**: toggle `Som` + seletor `Movimento: Completo | Suave`.
  - **Persistência & `SyncQueue`**: status `Modo Local` ou `Supabase` (+ indicador de pendências offline quando houver).
  - **Backup JSON (Modo Local)**: `Exportar backup (.json)` + `Importar backup (.json)` (`min-h-[44px]`, confirmação em modal antes de sobrescrever).
  - Nota discreta de roadmap futuro (`Fase 5`: Modo Férias / Pausa explícita).

---

## 6. Checklist Rápido de Qualidade Visual (para `@dev` e `@qa`)

- [ ] Zero overflow horizontal em `360×800`, `390×844` e `1280×800` em **todas** as telas (incluindo `Academia`, `Corrida`, `Heatmap35Days` e modais).
- [ ] Alvos clicáveis `≥44×44px` em `BottomNav`, sub-abas `Academia | Corrida`, switcher `Perfil | Histórico`, check-ins, `WeekdaySelector`, `Toast Undo`, `dayCutoffHour` e ações de CRUD.
- [ ] Tabelas de evolução de **Academia** e **Corrida** viram cards empilhados abaixo de `768px`.
- [ ] `IndependentModuleBanner` visível em **Academia** e **Corrida** deixando claro o desacoplamento de metas/XP/Disciplina; `recentStat` em **Força** e **Energia** rotulado como `Livre`/independente.
- [ ] Contas reais **não** exibem `SANDBOX DEMO` nem botão de avançar dia; exibem contagem regressiva discreta no `Calendário Real`.
- [ ] `SANDBOX DEMO` exibe faixa fixa quando `simulatedDate !== realToday`, `Restaurar data real` e `Resetar Demo`.
- [ ] Contraste WCAG AA mantido (`#07090F` sobre botões neon; `#C084FC` / `#FACC15` para texto pequeno; `#38BDF8` para escudo; `#7C8EA6`+ para texto legível).
- [ ] Estados nunca dependem apenas de cor (`✓`, `▲`, `✕`, `🛡`, `–`, `•`).
- [ ] `font-variant-numeric: tabular-nums` aplicado em todos os números HUD, cargas, reps, km e pace.
- [ ] `GoalFormModal` exibe **4 cards de dificuldade (`Leve 10`, `Média 25`, `Difícil 50`, `Épica 100`)**, toggle **`Valor personalizado (5–100)`** e preview contextual **`≈ X% da barra atual de <Atributo>`**.
- [ ] `AttributeCard` usa **`Tudo feito (X/X)`** (`completed >= scheduled`) e **`Queda evitada (X/N)`** (`1 <= completed < scheduled`), reservando "Escudo/Protegido por Escudo" ao `StreakShield`.
- [ ] **Academia (`[P4]`)**: botão `Editar` (`Pencil`, `≥44×44px`) ao lado de `Trash2` em cada card de `Sessões Recentes`; botão `Editar PR` (`≥44px` mobile) na Tabela de Evolução abrindo `ExercisePRModal` com badge `Manual` vs `Sessão` e ação `Limpar PR manual`.
- [ ] **Fase 4 (`[F4-1]`–`[F4-4]`)**: Nível + barra de XP global do personagem iniciando em **`NV 01`** (`0 XP`); Radar dinâmico de `N` eixos sem clipping em `360px`; CRUD `Meus Atributos` + `AttributeFormModal` (swatches e ícones `≥44×44px`, `Disciplina` travada como **`Fixo`**, último `primary` protegido); `BrandLogo` (`statforge-logo.png`) substituindo `"SF"` (com `sidebar-user-name` mantido no topo esquerdo desktop); `AuthPage` sem rodapé dos atributos e sem banner Supabase quando `mode === 'supabase'`.
- [ ] `prefers-reduced-motion` respeitado; confirmações sempre via modal do Design System (nunca `window.alert` / `window.confirm`).
