# TAREFAS — StatForge (App Mobile-First PWA de Atributos, Metas Diárias e XP)

> Controle central de planejamento, design, desenvolvimento e validação.
> Todos os agentes devem seguir [AGENTS.md](AGENTS.md), [.agents/regras-gerais.md](.agents/regras-gerais.md), [IDEIAS_E_AJUSTES.txt](IDEIAS_E_AJUSTES.txt) e o arquivo correspondente ao seu papel em `.agents/`.

## A Fazer

### Melhoria `[P4]` — Editar Sessão de Treino + PR Manual por Exercício (Concluído)
*(Implementado e aprovado pelo QA.)*

### Polimento Pós-Marco 2 (`[P1]`, `[P2]`, `[P3]` — Concluído)
*(Todas as tarefas do Polimento Pós-Marco 2 foram implementadas e aprovadas pelo QA.)*

### Marco 2 — Academia & Corrida (Independentes/Organização) + Evoluções Core (Concluído)
*(Todas as tarefas do Marco 2 + Evoluções Core foram implementadas e aprovadas pelo QA.)*

### Backlog Futuro (Fase 3+)
- [ ] **Sons e Animações "Sistema Vivo" (`[F3-1]`, vibe Sistema de RPG / Solo Leveling)**: feedback sonoro sintetizado via Web Audio API (cliques táteis, conclusão de meta, XP, Level-Up, PR batido, queda/Escudo) + animações HUD fluidas (entrada de painéis, barras pulsando, flash de Level-Up/PR) com toggle Som ON/OFF e respeito a `prefers-reduced-motion`. *(Em debate no swarm antes de implementar.)*
- [ ] **Status do Perfil + Gráfico de Diamante / Radar (`[F3-2]`)**: painel no Perfil mostrando os 4 atributos (**Força**, **Inteligência**, **Energia**, **Disciplina**) com gráfico de diamante/radar em SVG puro responsivo, níveis, XP e Rank Tático.
- [ ] **Publicação Web / Deploy HTTPS (`[F3-3]`)**: publicar o PWA online (aguardando escolha do provedor de hospedagem e se conecta Supabase agora).
- [ ] **Atributos customizáveis**: permitir ao usuário criar, editar e personalizar novos atributos além dos 4 iniciais.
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
