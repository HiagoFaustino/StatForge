# AGENTS.md — StatForge

Regras globais e descoberta automática para todos os agentes que atuam no **StatForge** (app mobile-first **PWA** responsivo para **celular e PC**, gamificação de rotina e treinos com atributos inspirada na vibe de RPG moderno).

## Visão Geral do Produto
- **Atributos principais (fixos no MVP, extensíveis via banco na Fase 2)**:
  - **Força** (`#FF4D5A`)
  - **Inteligência** (`#22D3EE`)
  - **Energia** (`#22C55E`)
- **Atributo especial**:
  - **Disciplina** (`#FACC15` / `#A855F7`) — possui **aba própria dedicada**, acompanha **streak**, dá **bônus progressivo de XP** nos outros atributos ao manter dias agendados cumpridos (`+5%` a cada 3 dias, até `+50%`) e **cai** (e zera streak) ao falhar um dia com meta agendada. Dias sem metas agendadas são **descanso neutro**.
- **Marcos**:
  - **Marco 1 (Core — ativo)**: Login/Cadastro multiusuário isolado, Painel HUD dos 4 atributos, CRUD/check-in de Metas Diárias com dias da semana, motor de XP/nível/bônus/queda, Aba Disciplina dedicada, Histórico diário e responsividade Mobile + PC.
  - **Marco 2 (Backlog futuro — NÃO implementar no Marco 1)**: Aba Academia/Treino (exercícios, kg/reps, tabela de evolução) e Aba Corrida (distância, meta mínima, tabela de evolução).

## Stack Definida
- **Frontend**: React + Vite + TypeScript + Tailwind CSS + `vite-plugin-pwa` (PWA mobile-first e responsivo para PC).
- **Backend / Nuvem**: Supabase (`@supabase/supabase-js` — Postgres + Auth + RLS por `auth.uid() = user_id`), com fallback local automático multiusuário quando `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` não estiverem configurados.
- **Testes**: Vitest (unitários) + Playwright (E2E em `360x800`, `390x844` e `1280x800`).
- **Gerenciador de pacotes**: `npm` (não há `pnpm` neste ambiente).

## Arquitetura em Camadas (Migração Nativa Futura)
Mantenha o código desacoplado para permitir reaproveitar o núcleo em React Native / Expo no futuro:
- `src/core/` — entidades, tipos, regras de negócio (XP, níveis, streak, bônus %, queda da Disciplina) e contratos de repositório. **Zero imports de DOM/browser/React.**
- `src/infra/supabase/` — adaptadores Supabase reais + Auth.
- `src/infra/local/` — adaptador local/demo multiusuário isolado (`localStorage`).
- `src/ui/` — telas, componentes, hooks e estilos Tailwind (identidade **Dark HUD Tático + Neon Vibrante**).

## Regras Obrigatórias
1. Leia [.agents/regras-gerais.md](./.agents/regras-gerais.md), o arquivo do seu papel em `.agents/` e [TAREFAS.md](./TAREFAS.md) antes de agir.
2. **Regra Anti-Loop**: se a mesma ação, build, correção ou teste falhar **2 vezes seguidas**, pare imediatamente e reporte ao coordenador/usuário.
3. **Controle Estrito de Escopo**: não edite arquivos fora do escopo da tarefa atual nem implemente recursos do Marco 2 durante o Marco 1.
4. **Separação dos 4 Papéis**:
   - **Arquiteto** (`.agents/arquiteto.md`): arquitetura, SQL/RLS, contratos e `TAREFAS.md`. **Nunca** edita código de aplicação.
   - **UI/UX Designer** (`.agents/ui-ux.md`): design system, tokens e wireframes mobile/desktop. **Não** altera lógica de negócio nem banco.
   - **Dev** (`.agents/dev.md`): implementa `src/core`, `src/infra`, `src/ui` e testes unitários.
   - **QA** (`.agents/qa.md`): valida build, testes, Playwright (mobile + desktop), isolamento multiusuário, console limpo e layout.
