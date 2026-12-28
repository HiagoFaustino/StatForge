# TAREFAS — StatForge (App Mobile-First PWA de Atributos, Metas Diárias e XP)

> Controle central de planejamento, design, desenvolvimento e validação.
> Todos os agentes devem seguir [AGENTS.md](AGENTS.md), [.agents/regras-gerais.md](.agents/regras-gerais.md), [IDEIAS_E_AJUSTES.txt](IDEIAS_E_AJUSTES.txt) e o arquivo correspondente ao seu papel em `.agents/`.

## A Fazer

### Fase 4 (`[F4-1]` a `[F4-4]` — Concluído)
*(Todas as tarefas da Fase 4 foram implementadas e aprovadas pelo QA.)*

### Melhoria `[P4]` — Editar Sessão de Treino + PR Manual por Exercício (Concluído)
*(Implementado e aprovado pelo QA.)*

### Polimento Pós-Marco 2 (`[P1]`, `[P2]`, `[P3]` — Concluído)
*(Todas as tarefas do Polimento Pós-Marco 2 foram implementadas e aprovadas pelo QA.)*

### Marco 2 — Academia & Corrida (Independentes/Organização) + Evoluções Core (Concluído)
*(Todas as tarefas do Marco 2 + Evoluções Core foram implementadas e aprovadas pelo QA.)*

### Backlog Futuro (Fase 5+)
- [ ] **Publicação Web / Deploy HTTPS (`[F3-3]`)**: publicar o PWA online (aguardando escolha do provedor de hospedagem e se conecta Supabase agora).
- [ ] **Modo Férias / Pausa explícita**: pausar metas/penalidades em viagens longas.

## Em Andamento

*(Nenhuma tarefa em andamento no momento.)*

## Concluído

- [x] Criar estrutura inicial de instruções dos agentes em `.agents/` e quadro inicial em `TAREFAS.md`.
- [x] Alinhar decisões de produto e stack via `/grill-me` e reorganizar `AGENTS.md`, `.agents/` (4 papéis: Arquiteto, UI/UX, Dev, QA) e `TAREFAS.md`.
- [x] **Criar `docs/DESIGN_SYSTEM.md` (Marco 1)** (`ui-ux`): identidade Dark HUD Tático + Neon Vibrante, tokens WCAG AA, wireframes Mobile e Desktop.
- [x] **Definir arquitetura modular e contratos (`docs/ARQUITETURA.md` — Marco 1)** (`arquiteto`).
- [x] **Modelar banco Supabase com RLS (`supabase/schema.sql` — Marco 1)** (`arquiteto`).
- [x] **Refinar critérios de aceite do Marco 1** (`arquiteto`).
- [x] **Configurar projeto base** (`dev`).
- [x] **Implementar núcleo puro (`src/core/` — Marco 1)** (`dev`): 17 testes Vitest verdes.
- [x] **Implementar camada de dados (`src/infra/` — Marco 1)** (`dev`): Supabase + fallback local multiusuário + Conta Demo.
- [x] **Implementar UI responsiva (`src/ui/` — Marco 1)** (`dev`).
- [x] **Executar validação técnica e E2E com Playwright (Marco 1)** (`qa`): aprovado em `360x800`, `390x844` e `1280x800` com zero overflow e zero erros de console.
- [x] **Mesa redonda dos 4 agentes sobre penalidade por atributo, simulador vs tempo real e 8 ideias extras** (`arquiteto`, `ui-ux`, `dev`, `qa`) — decisões fechadas com o usuário em `IDEIAS_E_AJUSTES.txt`.
- [x] **Atualizar `docs/DESIGN_SYSTEM.md` (Marco 2)** (`ui-ux`): navegação mobile 5 abas (`HUD`, `Metas`, `Treinos` c/ sub-abas `Academia | Corrida`, `Disciplina`, `Perfil` c/ switcher `Perfil | Histórico`) e sidebar desktop direta; tabelas de evolução virando cards abaixo de `768px`; banner de registro independente; penalidade Hardcore `-30%` c/ alerta de rebaixamento, `NextActionCard`, `YesterdayBriefingBanner`, `Heatmap35Days`, Escudo, Rank Tático, `Toast Undo 5s`, `Começar hoje / amanhã`, `SANDBOX DEMO` vs `Calendário Real`, `Madrugada Amiga` e Backup JSON.
- [x] **Atualizar `docs/ARQUITETURA.md`, `supabase/schema.sql` e critérios no `TAREFAS.md` (Marco 2)** (`arquiteto`): penalidade Hardcore `-30%` em múltiplos de 5 com piso `0 XP` (permitindo rebaixamento de nível, teto 3 quedas offline), Escudo de Disciplina (14d, máx. 2), Rank Tático + Bônus de Equilíbrio semanal (`+50 XP`), separação Conta Real vs `SANDBOX DEMO` (com expurgo de datas futuras em `Restaurar data real` e `Resetar Demo`), `dayCutoffHour` (`0..4`), Backup JSON v2, `SyncQueue` Supabase e módulos independentes **Academia** (`workout_sessions`, `workout_entries` kg/reps) e **Corrida** (`run_logs`, `running_min_km`) 100% desvinculados de metas/XP/Disciplina, com RLS `auth.uid() = user_id` nas 10 tabelas.
- [x] **Evoluir núcleo puro (`src/core/`) + testes Vitest (Marco 2)** (`dev`): penalidade Hardcore `-30%` (piso `0 XP` com rebaixamento, teto 3 quedas offline), Escudo de Disciplina (14d, máx. 2), Rank Tático + Bônus de Equilíbrio semanal (`+50 XP`), `nextAction`, `workout` (`kg`+`reps`) e `run` (`pace`+meta mínima) 100% desvinculados de XP/metas/Disciplina; 6 files, 25/25 Vitest verdes.
- [x] **Evoluir camada de dados (`src/infra/`) (Marco 2)** (`dev`): adaptadores Supabase (10 tabelas + `SyncQueue` FIFO) e Local (`BackupRepository` JSON v2 isolado por `userId`, `resetSimulatedDate` expurgando futuros, `resetDemoSeed`, `workoutRepository`, `runRepository`).
- [x] **Evoluir UI responsiva (`src/ui/`) + PWA Shortcuts (`vite.config.ts`) (Marco 2)** (`dev`): Mobile `BottomNav` 5 abas + Desktop `DesktopSidebar` 7 seções, Academia & Corrida independentes com tabelas/cards responsivos, HUD com Rank/Escudo/Próxima Ação/Risco `-30%`/`recentStat`/Briefing de Ontem, Heatmap 35d, `SANDBOX DEMO` vs `Calendário Real`, `Undo 5s`, `Começar hoje/amanhã`, `Madrugada Amiga` e Backup JSON.
- [x] **Executar validação técnica e E2E Playwright do Marco 2** (`qa`): `npx tsc --noEmit`, `npm run test` (6 files, 25/25), `npm run build` e Playwright (`tests/e2e/statforge.spec.ts` — 4/4 passando em `360x800`, `390x844` e `1280x800`) aprovados com pureza total em `src/core/`, RLS nas 10 tabelas, desacoplamento total de Academia/Corrida, penalidade Hardcore `-30%` com rebaixamento de nível, proteção `≥1/N`, `Briefing de Ontem`, `Heatmap 35d`, `SANDBOX DEMO` vs Conta Real + fix de expurgo futuro, `Undo 5s`, `Começar amanhã`, `Madrugada Amiga`, Backup JSON v2, zero overflow, alvos `≥44px`, zero erros de console e evidências visuais.
- [x] **Atualizar `docs/DESIGN_SYSTEM.md` (`[P1]/[P2]/[P3]`)** (`ui-ux`): teto `5..100 XP` (`GOAL_XP_MIN`/`GOAL_XP_MAX`), 4 cards de dificuldade (`Leve 10`, `Média 25`, `Difícil 50`, `Épica 100`) + toggle `Valor personalizado (5–100)` + preview contextual `≈ X% da barra atual de <Atributo>`, e copy claro `Tudo feito (X/X)` / `Queda evitada (X/N)` no `AttributeCard` (reservando `Escudo` ao `StreakShield`).
- [x] **Atualizar `docs/ARQUITETURA.md`, `supabase/schema.sql` e `TAREFAS.md` (`[P1]/[P2]/[P3]`)** (`arquiteto`): `GOAL_XP_MIN = 5`, `GOAL_XP_MAX = 100`, `GOAL_DIFFICULTY_PRESETS`, clamp suave na migração local/backup e upgrade SQL idempotente (`UPDATE ... LEAST(xp_reward, 100)` + `CHECK (xp_reward BETWEEN 5 AND 100)` sem alterar histórico) e copy `Tudo feito (X/X)` / `Queda evitada (X/N)`.
- [x] **Implementar `[P1]`, `[P2]` e `[P3]`** (`dev`): `GOAL_XP_MIN = 5`, `GOAL_XP_MAX = 100`, `GOAL_DIFFICULTY_PRESETS`, `clampGoalXpReward` na migração/backup local, 4 cards de dificuldade + toggle personalizado + preview contextual `%` no `GoalFormModal`, e copy `Tudo feito (X/X)` / `Queda evitada (X/N)` no `AttributeCard` + `Sem queda` no `Heatmap35Days`; 26/26 Vitest verdes.
- [x] **Validar `[P1]`, `[P2]` e `[P3]`** (`qa`): `npx tsc --noEmit`, `npm run test` (6 files, 26/26), `npm run build`, auditoria de `src/core/` e `supabase/schema.sql` (`UPDATE` + `CHECK 5..100`) e Playwright (`4/4` em `360x800`, `390x844` e `1280x800`) aprovados com zero overflow, alvos `≥44px`, zero erros de console e screenshots de evidência.
- [x] **Especificar `[P4]` (`docs/ARQUITETURA.md`, `supabase/schema.sql`, `TAREFAS.md`)** (`arquiteto`): `updateWorkoutSession`, entidade `ExercisePersonalRecord` + `listExercisePRs`/`upsertExercisePR`/`deleteExercisePR`, combinação `prSource: 'manual' | 'session'` em `buildExerciseEvolutionTable`, `exercisePRs` retrocompatível no Backup JSON v2 e tabela `public.exercise_prs` com `UNIQUE (user_id, exercise_key, mode)` + RLS nas 11 tabelas (100% desvinculada de metas/XP/Disciplina).
- [x] **Complementar `docs/DESIGN_SYSTEM.md` (`[P4]`)** (`ui-ux`): botão `Editar` (`Pencil`, `≥44×44px`) nas sessões recentes + `Editar PR` / `ExercisePRModal` com badge `Manual` vs `Sessão` e `Limpar PR manual`.
- [x] **Implementar `[P4]`** (`dev`): edição de sessões (`WorkoutSessionModal` em modo edição) + PR manual por exercício (`ExercisePRModal`, `exercise_prs` no Local/Supabase/Backup JSON v2, 100% desvinculado de metas/XP/Disciplina); 27/27 Vitest verdes.
- [x] **Validar `[P4]`** (`qa`): `src/core/` puro, RLS nas 11 tabelas de `supabase/schema.sql`, desacoplamento total confirmado, `tsc`, `vitest` (27/27), `build` e Playwright (`4/4` em `360x800`, `390x844` e `1280x800`) aprovados cobrindo edição de sessão, PR manual `kg`/`reps` (`Manual`), `Limpar PR manual` (`Sessão`), persistência pós-reload, Backup JSON v2, zero overflow, alvos `≥44px`, zero erros de console e screenshots.
- [x] **Implementar e validar `[F3-1]` (Sistema Vivo — Web Audio API singleton + animações GPU-only + `FeedbackOverlay` não-bloqueante + Mute 1-clique + preferências por dispositivo), `[F3-2]` (Card de Status + Gráfico de Diamante SVG 4 eixos no Perfil) e `[F3-4]` (Painel HUD mobile limpo + nome do usuário no topo esquerdo desktop)** (`ui-ux`, `dev`, `qa`): pureza `src/core/` confirmada, `npx tsc --noEmit`, `npm run test` (**7 files, 29/29**), `npm run build` e Playwright (`4/4` em `360x800`, `390x844` e `1280x800`) aprovados com zero `console.error`/`NotAllowedError`, 3 check-ins rápidos sem travamento, Mute + `Movimento: Suave` pós-reload, `prefers-reduced-motion`, `AttributeDiamondChart` sem overflow, `sidebar-user-name` e screenshots de evidência.
- [x] **Especificar Fase 4 (`[F4-1]`–`[F4-4]`) em `docs/ARQUITETURA.md` e `TAREFAS.md`** (`arquiteto`): curva `calculateCharacterProgress` por XP total (`250 + (L-1)*100`, `0 XP → Nv.1`), novo `TacticalRank` baseado em `characterLevel`, contratos `createAttribute`/`updateAttribute`/`deleteAttribute` com guardrails (`Disciplina` fixa, `1..7` atributos `primary`), `getWeeklyBalanceProgress` dinâmico, Radar `N` eixos e confirmação de compatibilidade 100% sem migração destrutiva em `supabase/schema.sql`.
- [x] **Especificar Fase 4 (`[F4-1]`–`[F4-4]`) em `docs/DESIGN_SYSTEM.md`** (`ui-ux`): barra global do personagem (`NV 01`), `Meus Atributos` + `AttributeFormModal` (8 swatches WCAG AA + 12 ícones + cadeado `Fixo` na Disciplina), Radar dinâmico de `N` eixos, `BrandLogo` e `AuthPage` limpa.
- [x] **Implementar Fase 4 (`[F4-1]`–`[F4-4]`)** (`dev`): nível global por XP total (`0 XP → NV 01`), CRUD de atributos `primary` + Radar dinâmico de `N` eixos (`3`–`8`), `BrandLogo.tsx` com logo oficial `/icons/statforge-logo.png`, `AuthPage` limpa; **8 files, 32/32 Vitest verdes**.
- [x] **Validar Fase 4 (`[F4-1]`–`[F4-4]`)** (`qa`): pureza `src/core/`, `tsc`, `vitest` (32/32), `build` (12 entries PWA incluindo `statforge-logo.png`) e Playwright (`4/4` em `360x800`, `390x844` e `1280x800`) aprovados cobrindo `NV 01 · Recruta` (`0 / 250 XP`), CRUD de atributos + bloqueio em `Disciplina` (`Fixo`) e último `primary`, Radar dinâmico (`4 → 5 → 4 → 3` eixos), logo oficial carregada (`naturalWidth > 0`) na Auth/header/sidebar, `AuthPage` sem rodapé de atributos, zero overflow, alvos `≥44px`, zero erros de console e screenshots de evidência.
