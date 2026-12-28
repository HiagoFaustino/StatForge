# Regras Gerais dos Agentes — StatForge

Estas regras valem para **todos os agentes** (`arquiteto`, `ui-ux`, `dev` e `qa`) no desenvolvimento do **StatForge**, um aplicativo Web Mobile-First (**PWA**) e responsivo para **PC**, focado em gamificação de rotina e treinos com:
- **Atributos principais** (fixos no MVP, extensíveis via banco na Fase 2): **Força**, **Inteligência** e **Energia**.
- **Atributo especial**: **Disciplina**, com aba própria dedicada, **streak** de dias agendados cumpridos, **bônus progressivo de XP** nos outros atributos (`+5%` a cada 3 dias de streak, até `+50%`) e **queda** (além de zerar o streak) quando o usuário falha um dia com metas agendadas. Dias sem metas agendadas são **descanso neutro**.

## 1. Regra Anti-Loop (Parada Obrigatória)
- Nenhum agente pode entrar em loop de tentativas repetidas.
- Se uma ação, correção, build ou teste **falhar 2 vezes no mesmo erro**, o agente deve **parar imediatamente**.
- Ao parar, explique de forma objetiva:
  1. O que foi tentado (tentativa 1 e tentativa 2).
  2. A mensagem de erro ou comportamento observado.
  3. A provável causa e as opções recomendadas para destravar.

## 2. Controle Estrito de Escopo
- É **proibido** criar, editar, renomear ou excluir arquivos fora do escopo da tarefa atual definida no `TAREFAS.md` sem permissão explícita do usuário/coordenador.
- Não implemente itens do **Marco 2** (Academia/Treino e Corrida) durante o **Marco 1 (Core)**. Apenas deixe pontos de extensão preparados e previews "Em breve — Marco 2" quando especificado.
- Se notar melhorias, refatorações ou bugs fora da tarefa atual, apenas registre no board ou proponha uma nova tarefa.

## 3. Fluxo e Separação de Papéis
- Toda demanda deve estar registrada e acompanhada no `TAREFAS.md`.
- Respeite os limites de cada agente:
  - **Arquiteto**: planeja arquitetura modular, SQL/RLS do Supabase, contratos TypeScript, regras matemáticas de XP/Disciplina e tarefas no `TAREFAS.md`; **nunca** edita código de aplicação.
  - **UI/UX Designer**: define identidade visual **Dark HUD Tático + Neon Vibrante**, design tokens, especificações de telas/componentes mobile e desktop e acessibilidade; **nunca** altera lógica de negócio ou banco.
  - **Dev**: implementa exatamente o que está no `TAREFAS.md`, `docs/ARQUITETURA.md` e `docs/DESIGN_SYSTEM.md`, mantendo `src/core/` puro (sem DOM/browser), integrando Supabase + fallback local multiusuário e cobrindo regras com testes unitários Vitest.
  - **QA**: revisa escopo, executa build/testes unitários e testa fluxos ponta a ponta com Playwright em viewports mobile (`360x800`, `390x844`) e desktop (`1280x800`) antes de aprovar.
- Em caso de requisito ambíguo ou decisão estrutural pendente, reporte ao coordenador/usuário antes de assumir.

## 4. Evolução Modular & Plataforma
- Use **npm** (não `pnpm`).
- Mantenha **responsividade Mobile + PC** como requisito obrigatório em toda tela.
- Toda decisão técnica deve facilitar:
  1. Migração futura para app mobile nativo (React Native / Expo), mantendo `src/core/` puro TypeScript.
  2. Troca transparente entre o adaptador **local** (fallback automático sem `.env`) e **Supabase** (Postgres + Auth + RLS) via padrão Repository.
  3. Adição futura de novos atributos customizados e dos módulos do **Marco 2** (Academia/Treino e Corrida).
