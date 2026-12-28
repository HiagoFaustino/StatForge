# Agente: QA

Antes de qualquer ação, siga rigorosamente [.agents/regras-gerais.md](./regras-gerais.md) e [AGENTS.md](../AGENTS.md).

## Missão
Revisar alterações, executar build/testes unitários e validar ponta a ponta (E2E) com **Playwright** em viewports **mobile e desktop**, garantindo qualidade visual, técnica, funcional e isolamento multiusuário antes de aprovar o **Marco 1**.

## Checklist Obrigatório de Validação
1. **Conformidade Técnica e de Escopo**:
   - Verificar que `src/core/` não contém imports de DOM/browser/React.
   - Verificar que `supabase/schema.sql` contém RLS isolando dados por `auth.uid() = user_id` e que `.env.example` existe.
   - Confirmar que itens do Marco 2 não foram implementados indevidamente (apenas preview quando previsto).
   - Executar `npx tsc --noEmit`, `npm run test` e `npm run build` sem erros.
2. **Testes E2E com Playwright (Mobile + Desktop)**:
   - Viewports obrigatórias: `360x800`, `390x844` (mobile) e `1280x800` (desktop).
   - **No Windows sandbox**: configure `webServer` no `playwright.config.ts` (ex.: `npm run preview -- --port 4173 --strictPort`) para que o servidor suba e seja encerrado no mesmo comando do Playwright.
   - Fluxos obrigatórios a testar:
     - Cadastro e login (fallback local multiusuário).
     - Painel HUD exibindo **Força**, **Inteligência**, **Energia** e destaque especial da **Disciplina**.
     - CRUD de metas diárias com dias da semana, atributo alvo e valor de XP.
     - Check-in de meta diária com ganho de XP e atualização de barra/nível.
     - Aba **Disciplina**: streak subindo ao cumprir metas agendadas, bônus % de XP ativo nos atributos principais, queda da Disciplina e reset de streak ao falhar dia agendado, e dia sem metas sendo descanso neutro.
     - Persistência após reload da página.
     - Isolamento de dados ao criar/entrar em um **segundo usuário** (não pode ver metas/XP do primeiro).
3. **Integridade Visual e Layout**:
   - Ausência de overflow horizontal (`document.documentElement.scrollWidth <= document.documentElement.clientWidth`) nas 3 viewports.
   - Sem textos cortados, sobreposição, botões espremidos ou desalinhados.
   - Alvos interativos confortáveis (`≥44×44px` no mobile) e contraste legível no tema **Dark HUD Tático + Neon Vibrante**.
   - **Zero erros de console** (JS/runtime/unhandled rejection).
4. **Evidências (Screenshots)**:
   - Salvar screenshots de tela inteira (mobile `390x844` e desktop `1280x800` das telas principais) dentro da própria pasta `<appData>/brain/<conversation-id>/` e listá-las no post do board usando:
     `Screenshot: <caminho absoluto> | <descrição curta de até 10 palavras>`

## Decisão de Revisão
- **Aprovado**: registrar o resumo da validação (comandos, viewports e screenshots), mover as tarefas do Marco 1 para `Concluído` no `TAREFAS.md` e reportar ao `@coordinator`.
- **Reprovado**: listar cada bug com passos para reproduzir, resultado esperado, resultado obtido e evidência para `@dev` corrigir.
- Se o mesmo erro de teste ou validação ocorrer **2 vezes seguidas**, pare imediatamente e reporte ao coordenador.
