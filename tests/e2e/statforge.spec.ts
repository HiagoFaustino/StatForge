import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Locator, type Page } from '@playwright/test';

const SCREENSHOT_DIR =
  process.env.QA_SCREENSHOT_DIR ||
  'C:\\Users\\user\\.gemini\\antigravity\\brain\\0e2217e4-f207-4f93-b360-f65e8726ed21';

function screenshotPath(fileName: string): string {
  return path.join(SCREENSHOT_DIR, fileName);
}

interface ErrorCollector {
  consoleErrors: string[];
  pageErrors: string[];
  assertClean: () => void;
}

async function attachErrorGuards(page: Page): Promise<ErrorCollector> {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message || String(err));
  });
  page.on('requestfailed', (req) => {
    if (req.url().startsWith('http://127.0.0.1')) {
      consoleErrors.push(`First-party request failed: ${req.url()} (${req.failure()?.errorText})`);
    }
  });

  return {
    consoleErrors,
    pageErrors,
    assertClean: () => {
      expect(consoleErrors, `Console errors found: ${consoleErrors.join(' | ')}`).toEqual([]);
      expect(pageErrors, `Page errors found: ${pageErrors.join(' | ')}`).toEqual([]);
    },
  };
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow on ${contextLabel}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`,
  ).toBeLessThanOrEqual(metrics.clientWidth);
}

async function assertMinTouchTarget(
  locator: Locator,
  label: string,
  minWidth = 44,
  minHeight = 44,
): Promise<void> {
  const box = await locator.boundingBox();
  expect(box, `Missing bounding box for ${label}`).not.toBeNull();
  expect(box!.width, `${label} width ${box!.width}px < ${minWidth}px`).toBeGreaterThanOrEqual(
    minWidth - 0.5,
  );
  expect(box!.height, `${label} height ${box!.height}px < ${minHeight}px`).toBeGreaterThanOrEqual(
    minHeight - 0.5,
  );
}

async function dismissTransientToasts(page: Page): Promise<void> {
  for (const btn of await page.getByRole('button', { name: /Fechar (banner|notificação)/ }).all()) {
    if (await btn.isVisible()) {
      await btn.click();
    }
  }
}

test.describe('StatForge Marco 2 + Evoluções Core — Validação E2E', () => {
  test('Mobile 390x844 (Conta Real): Sem SANDBOX DEMO, Undo 5s, Começar amanhã, Academia & Corrida 100% independentes, Madrugada Amiga, Backup JSON e Isolamento Multiusuário', async ({
    page,
  }) => {
    const errors = await attachErrorGuards(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // 1. Auth + cadastro de conta real ([F4-3] BrandLogo PNG oficial + [F4-4] AuthPage limpa)
    await expect(page.getByTestId('brand-logo')).toBeVisible();
    await expect(page.getByTestId('brand-logo')).toHaveAttribute('src', '/icons/statforge-logo.png');
    await expect
      .poll(async () => page.getByTestId('brand-logo').evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    await expect(page.getByText('Força, Inteligência, Energia & Disciplina')).toHaveCount(0);
    await expect(page.getByTestId('auth-mode-banner')).toContainText('Modo Local');
    await assertNoHorizontalOverflow(page, 'Auth 390x844');
    await page.screenshot({ path: screenshotPath('21-auth-clean-mobile.png') });

    await page.getByTestId('auth-tab-signup').click();
    await page.getByTestId('auth-name-input').fill('Alice Real');
    await page.getByTestId('auth-email-input').fill('alice.real@statforge.test');
    await page.getByTestId('auth-password-input').fill('senha123');
    await page.getByTestId('auth-submit-btn').click();

    // 2. HUD inicial + [F4-1] Personagem começa em NV 01 (0 XP -> Nv.1, NÃO Nv.4!) + BrandLogo no header mobile
    await expect(page.locator('header').getByTestId('brand-logo')).toBeVisible();
    await expect(page.getByTestId('discipline-hero-card')).toBeVisible();
    await expect(page.getByTestId('tactical-rank-badge')).toContainText('Recruta');
    await expect(page.getByTestId('tactical-rank-badge')).toContainText('Nv.1');
    await expect(page.getByTestId('discipline-shields')).toBeVisible();
    await expect(page.getByTestId('weekly-balance-status')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'HUD real 390x844');

    for (const tab of ['hud', 'goals', 'training', 'discipline', 'profile']) {
      await assertMinTouchTarget(page.getByTestId(`nav-${tab}`), `nav-${tab} 390px`);
    }
    await assertMinTouchTarget(page.getByTestId('mobile-sound-toggle'), 'mobile-sound-toggle 390px');

    // 3. Conta Real NÃO pode exibir SANDBOX DEMO; exibe Calendário Real + contagem regressiva
    await page.getByTestId('nav-discipline').click();
    await expect(page.getByTestId('sandbox-demo-panel')).toHaveCount(0);
    await expect(page.getByTestId('close-day-btn')).toHaveCount(0);
    await expect(page.getByTestId('real-calendar-panel')).toBeVisible();
    await expect(page.getByTestId('day-countdown-badge')).toContainText('Dia fecha em');
    await expect(page.getByTestId('heatmap-35-days')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Disciplina real 390x844');

    // 4. Metas [P1]/[P2]: 4 cards de dificuldade (5..100), valor personalizado, preview % barra, Começar amanhã + Toast Undo 5s
    await page.getByTestId('nav-goals').click();

    // Meta A (começa hoje, Épica 100 XP Força, todos os dias)
    await page.getByTestId('goals-new-btn').click();
    await page.getByTestId('goal-title-input').fill('Treino Força Diário');
    await page.getByTestId('goal-attr-forca').click();

    // Validar os 4 cards de dificuldade >= 44px de altura
    for (const preset of ['leve', 'media', 'dificil', 'epica'] as const) {
      await assertMinTouchTarget(page.getByTestId(`goal-difficulty-${preset}`), `difficulty-${preset}`, 44, 44);
    }
    await page.getByTestId('goal-difficulty-epica').click();
    await expect(page.getByTestId('goal-xp-bar-preview')).toContainText('+100 XP');
    await expect(page.getByTestId('goal-xp-bar-preview')).toContainText('≈ 100% da barra atual de Força');
    await page.getByRole('dialog').getByRole('button', { name: 'Todos', exact: true }).click();
    await expect(page.getByTestId('goal-start-today')).toHaveAttribute('aria-pressed', 'true');
    await page.screenshot({ path: screenshotPath('13-goal-modal-difficulty-mobile.png') });
    await page.getByTestId('goal-save-btn').click();

    // Meta B (2ª meta de Força hoje — Leve 10 XP — para validar [P3] "Queda evitada (1/2)" -> "Tudo feito (2/2)")
    await page.getByTestId('goals-new-btn').click();
    await page.getByTestId('goal-title-input').fill('Alongamento Força');
    await page.getByTestId('goal-attr-forca').click();
    await page.getByTestId('goal-difficulty-leve').click();
    await expect(page.getByTestId('goal-xp-bar-preview')).toContainText('+10 XP');
    await expect(page.getByTestId('goal-xp-bar-preview')).toContainText('≈ 10% da barra atual de Força');
    await page.getByRole('dialog').getByRole('button', { name: 'Todos', exact: true }).click();
    await page.getByTestId('goal-save-btn').click();

    // Meta C (começa amanhã + testar toggle Valor personalizado 5–100 e rejeição de >100)
    await page.getByTestId('goals-new-btn').click();
    await page.getByTestId('goal-title-input').fill('Leitura Amanhã');
    await page.getByTestId('goal-attr-inteligencia').click();
    await assertMinTouchTarget(page.getByTestId('goal-custom-xp-toggle'), 'goal-custom-xp-toggle', 44, 44);
    await page.getByTestId('goal-custom-xp-toggle').click();
    await expect(page.getByTestId('goal-xp-input')).toBeVisible();
    await page.getByTestId('goal-xp-input').fill('150');
    await page.getByRole('dialog').getByRole('button', { name: 'Todos', exact: true }).click();
    await page.getByTestId('goal-start-tomorrow').click();
    await page.getByTestId('goal-save-btn').click();
    // Deve rejeitar 150 XP (> 100): mantém modal aberto, sem preview e com rangeOverflow=true
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByTestId('goal-xp-bar-preview')).toHaveCount(0);
    await expect(page.getByTestId('goal-xp-input')).toHaveJSProperty('validity.rangeOverflow', true);
    await page.getByTestId('goal-xp-input').fill('35');
    await expect(page.getByTestId('goal-xp-bar-preview')).toContainText('+35 XP');
    await expect(page.getByTestId('goal-xp-bar-preview')).toContainText('≈ 35% da barra atual de Inteligência');
    await expect(page.getByTestId('goal-start-tomorrow')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('goal-save-btn').click();

    await expect(page.getByTestId('goals-filter-today')).toContainText('Hoje (2)');
    await expect(page.getByTestId('goals-filter-all')).toContainText('Todas (3)');
    await expect(
      page.locator('[data-testid^="goal-item-"]', { hasText: 'Leitura Amanhã' }),
    ).toHaveCount(0);

    // Concluir Meta A e testar Toast Undo 5s (>=44px)
    const goalAToggle = page
      .locator('[data-testid^="goal-item-"]', { hasText: 'Treino Força Diário' })
      .locator('[data-testid^="goal-toggle-"]');
    await goalAToggle.click();
    await expect(goalAToggle).toHaveAttribute('aria-pressed', 'true');

    const undoBtn = page.getByTestId('toast-undo-btn');
    await expect(undoBtn).toBeVisible();
    await assertMinTouchTarget(undoBtn, 'toast-undo-btn', 44, 44);
    await undoBtn.click();
    await expect(goalAToggle).toHaveAttribute('aria-pressed', 'false');

    // Concluir Meta A via NextActionCard no HUD -> [P3] "Queda evitada (1/2)" (sem "Protegido"!)
    await page.getByTestId('nav-hud').click();
    await expect(page.getByTestId('attribute-level-forca')).toContainText('NV 01');
    await expect(page.getByTestId('attribute-xp-forca')).toContainText('0 / 100 XP');
    await expect(page.getByTestId('attribute-risk-forca')).toContainText('-30 XP');
    await expect(page.getByTestId('next-action-card')).toBeVisible();
    await page.getByTestId('next-action-complete-btn').click();

    await expect(page.getByTestId('attribute-level-forca')).toContainText('NV 02');
    await expect(page.getByTestId('attribute-xp-forca')).toContainText('0 / 150 XP');
    await expect(page.getByTestId('attribute-risk-forca')).toContainText('Queda evitada (1/2)');
    await expect(page.getByTestId('attribute-risk-forca')).not.toContainText('Protegido');

    await dismissTransientToasts(page);
    await page.screenshot({ path: screenshotPath('14-hud-copy-mobile.png') });

    // Concluir 2ª meta de Força (Alongamento +10 XP) -> [P3] "Tudo feito (2/2)"
    await page
      .locator('[data-testid^="goal-item-"]', { hasText: 'Alongamento Força' })
      .locator('[data-testid^="goal-toggle-"]')
      .click();
    await expect(page.getByTestId('attribute-xp-forca')).toContainText('10 / 150 XP');
    await expect(page.getByTestId('attribute-risk-forca')).toContainText('Tudo feito (2/2)');

    // 5. ACADEMIA (100% DESVINCULADA de Metas/XP/Disciplina)
    await page.getByTestId('nav-training').click();
    await expect(page.getByTestId('independent-banner-workout')).toBeVisible();
    await expect(page.getByTestId('independent-banner-workout')).toContainText('registro independente');
    await expect(page.getByTestId('independent-banner-workout')).toContainText('Não gera XP');
    await expect(page.getByTestId('independent-banner-workout')).toContainText('não conclui metas diárias');
    await assertNoHorizontalOverflow(page, 'Academia vazio 390x844');

    await page.getByTestId('workout-new-btn').click();
    await page.getByTestId('workout-title-input').fill('Treino A — Superior');
    // Exercício 0: carga (kg)
    await page.getByTestId('workout-entry-name-0').fill('Supino Reto');
    await page.getByTestId('workout-entry-mode-weight-0').click();
    await page.getByTestId('workout-entry-sets-0').fill('4');
    await page.getByTestId('workout-entry-reps-0').fill('8');
    await page.getByTestId('workout-entry-weight-0').fill('80');
    // Exercício 1: peso corporal (reps — flexões)
    await page.getByTestId('workout-add-entry-btn').click();
    await page.getByTestId('workout-entry-name-1').fill('Flexão de Braço');
    await page.getByTestId('workout-entry-mode-reps-1').click();
    await page.getByTestId('workout-entry-sets-1').fill('3');
    await page.getByTestId('workout-entry-reps-1').fill('20');
    await page.getByTestId('workout-save-btn').click();

    await expect(page.getByTestId('workout-evolution-cards')).toBeVisible();
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('Supino Reto');
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('80 kg');
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('Flexão de Braço');
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('3×20 reps');
    await assertNoHorizontalOverflow(page, 'Academia preenchido 390x844');
    await dismissTransientToasts(page);
    await page.screenshot({ path: screenshotPath('06-workout-mobile.png') });

    // [P4] Editar sessão existente (botão Editar >=44x44px)
    const editSessionBtn = page.locator('[data-testid^="workout-session-edit-"]').first();
    await assertMinTouchTarget(editSessionBtn, 'workout-session-edit 390px');
    await editSessionBtn.click();
    await expect(page.getByTestId('workout-title-input')).toHaveValue('Treino A — Superior');
    await page.getByTestId('workout-title-input').fill('Treino A — Superior Editado');
    await page.getByTestId('workout-entry-weight-0').fill('82.5');
    await page.getByTestId('workout-save-btn').click();

    await expect(page.getByRole('heading', { name: 'Treino A — Superior Editado' })).toBeVisible();
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('82.5 kg');

    // [P4] Editar PR manual em exercício Carga (kg + reps) e Corporal (reps)
    const prEditWeightBtn = page.getByTestId('exercise-pr-edit-supino reto');
    await assertMinTouchTarget(prEditWeightBtn, 'exercise-pr-edit-supino reto', 44, 44);
    await prEditWeightBtn.click();
    await page.getByTestId('pr-value-input').fill('95');
    await page.getByTestId('pr-reps-input').fill('3');
    await page.getByTestId('pr-save-btn').click();
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('95 kg');
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('Manual');

    const prEditRepsBtn = page.getByTestId('exercise-pr-edit-flexão de braço');
    await assertMinTouchTarget(prEditRepsBtn, 'exercise-pr-edit-flexão de braço', 44, 44);
    await prEditRepsBtn.click();
    await expect(page.getByTestId('pr-reps-input')).toHaveCount(0);
    await page.getByTestId('pr-value-input').fill('40');
    await page.getByTestId('pr-save-btn').click();
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('40 reps');
    await assertNoHorizontalOverflow(page, 'Academia com PR Manual 390x844');
    await dismissTransientToasts(page);
    await page.screenshot({ path: screenshotPath('15-workout-pr-mobile.png') });

    // Confirmar desacoplamento: Força, Disciplina e XP inalterados após criar/editar treino e PRs!
    await page.getByTestId('nav-hud').click();
    await expect(page.getByTestId('attribute-level-forca')).toContainText('NV 02');
    await expect(page.getByTestId('attribute-xp-forca')).toContainText('10 / 150 XP');
    await expect(page.getByTestId('discipline-xp')).toContainText('0 / 100 XP');
    await expect(page.getByTestId('attribute-card-forca')).toContainText('Supino Reto');
    await expect(page.getByTestId('attribute-card-forca')).toContainText('95 kg');

    // 6. CORRIDA (100% DESVINCULADA de Metas/XP/Disciplina)
    await page.getByTestId('nav-training').click();
    await page.getByTestId('training-subtab-run').click();
    await expect(page.getByTestId('independent-banner-run')).toBeVisible();
    await expect(page.getByTestId('independent-banner-run')).toContainText('registro independente');
    await expect(page.getByTestId('independent-banner-run')).toContainText('Não gera XP');

    // Editar meta mínima pessoal para 4.0 km
    await page.getByTestId('run-min-target-edit').click();
    await page.getByTestId('run-min-target-input').fill('4');
    await page.getByTestId('run-min-target-save').click();
    await expect(page.getByTestId('run-min-target-value')).toContainText('4,0 km');

    // Registrar corrida (5 km em 25 min => pace 5:00 /km, meta mínima batida)
    await page.getByTestId('run-new-btn').click();
    await page.getByTestId('run-distance-input').fill('5');
    await page.getByTestId('run-duration-input').fill('25');
    await expect(page.getByTestId('run-pace-preview')).toContainText('5:00 /km');
    await page.getByTestId('run-save-btn').click();

    await expect(page.getByTestId('run-evolution-cards')).toBeVisible();
    await expect(page.getByTestId('run-evolution-cards')).toContainText('5,0 km');
    await expect(page.getByTestId('run-evolution-cards')).toContainText('5:00 /km');
    await expect(page.getByTestId('run-evolution-cards')).toContainText('Meta mínima (4 km) batida');
    await assertNoHorizontalOverflow(page, 'Corrida preenchido 390x844');
    await dismissTransientToasts(page);
    await page.screenshot({ path: screenshotPath('07-run-mobile.png') });

    // Confirmar desacoplamento: Energia e Disciplina inalterados; recentStat exibido em Energia
    await page.getByTestId('nav-hud').click();
    await expect(page.getByTestId('attribute-level-energia')).toContainText('NV 01');
    await expect(page.getByTestId('attribute-xp-energia')).toContainText('0 / 100 XP');
    await expect(page.getByTestId('discipline-xp')).toContainText('0 / 100 XP');
    await expect(page.getByTestId('attribute-card-energia')).toContainText('5,0 km/sem');

    // 7. Perfil: [F4-1] Nível Global por XP Total, [F4-2] Atributos Customizáveis + Radar dinâmico N eixos, [F3-1] Som/Movimento, Madrugada Amiga + Backup JSON
    await page.getByTestId('nav-profile').click();
    await assertNoHorizontalOverflow(page, 'Perfil 390x844');
    await expect(page.getByTestId('character-level-label')).toContainText('NV 01 · Recruta');
    await expect(page.getByTestId('character-xp-label')).toContainText('110 / 250 XP');
    await expect(page.getByTestId('attribute-diamond-chart')).toBeVisible();
    await expect(page.getByTestId('attribute-diamond-chart')).toHaveAttribute('data-axis-count', '4');
    await expect(page.getByTestId('attribute-diamond-chart')).toContainText('FORÇA');
    await expect(page.getByTestId('attribute-diamond-chart')).toContainText('INTELIGÊNCIA');
    await expect(page.getByTestId('attribute-diamond-chart')).toContainText('ENERGIA');
    await expect(page.getByTestId('attribute-diamond-chart')).toContainText('DISCIPLINA');

    // [F4-2] Guardrail: Disciplina é fixa (sem editar/excluir)
    await expect(page.getByTestId('my-attributes-section')).toBeVisible();
    await expect(page.getByTestId('attr-fixed-badge-disciplina')).toContainText('Fixo');
    await expect(page.getByTestId('attr-edit-disciplina')).toHaveCount(0);
    await expect(page.getByTestId('attr-delete-disciplina')).toHaveCount(0);

    // [F4-2] Criar atributo customizado "Carisma" -> Radar muda de 4 (diamante) para 5 eixos (pentágono)
    await assertMinTouchTarget(page.getByTestId('attr-new-btn'), 'attr-new-btn 390px', 44, 44);
    await page.getByTestId('attr-new-btn').click();
    await page.getByTestId('attr-name-input').fill('Carisma');
    await page.getByTestId('attr-color-EC4899').click();
    await page.getByTestId('attr-icon-heart').click();
    await page.getByTestId('attr-save-btn').click();
    await expect(page.getByTestId('manage-attr-carisma')).toBeVisible();
    await expect(page.getByTestId('attribute-diamond-chart')).toHaveAttribute('data-axis-count', '5');
    await assertNoHorizontalOverflow(page, 'Perfil Radar 5 eixos 390x844');

    await dismissTransientToasts(page);
    await page.getByTestId('attribute-diamond-chart').scrollIntoViewIfNeeded();
    await page.screenshot({ path: screenshotPath('20-profile-radar-5axis-mobile.png') });

    // [F4-2] Editar atributo "Inteligência" -> "Foco"
    await page.getByTestId('attr-edit-inteligencia').click();
    await page.getByTestId('attr-name-input').fill('Foco');
    await page.getByTestId('attr-save-btn').click();
    await expect(page.getByTestId('manage-attr-inteligencia')).toContainText('Foco');
    await expect(page.getByTestId('attribute-diamond-chart')).toContainText('FOCO');

    // [F4-2] Excluir "Carisma" (volta p/ 4 eixos) e "Foco" (vai p/ 3 eixos — triângulo!)
    await page.getByTestId('attr-delete-carisma').click();
    await page.getByTestId('confirm-delete-btn').click();
    await expect(page.getByTestId('attribute-diamond-chart')).toHaveAttribute('data-axis-count', '4');

    await page.getByTestId('attr-delete-inteligencia').click();
    await page.getByTestId('confirm-delete-btn').click();
    await expect(page.getByTestId('attribute-diamond-chart')).toHaveAttribute('data-axis-count', '3');
    await assertNoHorizontalOverflow(page, 'Perfil Radar 3 eixos 390x844');

    // [F4-2] Excluir "Energia" -> resta 1 único primary ("Força"), bloqueando exclusão do último!
    await page.getByTestId('attr-delete-energia').click();
    await page.getByTestId('confirm-delete-btn').click();
    await expect(page.getByTestId('attr-delete-forca')).toHaveCount(0);
    await expect(page.getByTestId('attr-edit-forca')).toBeVisible();

    // [F3-1] Testar Mute + Movimento: Suave persistidos por dispositivo
    await assertMinTouchTarget(page.getByTestId('profile-sound-toggle'), 'profile-sound-toggle 390px');
    await assertMinTouchTarget(page.getByTestId('profile-motion-soft'), 'profile-motion-soft 390px');
    await page.getByTestId('profile-sound-toggle').click();
    await expect(page.getByTestId('profile-sound-toggle')).toHaveAttribute('aria-pressed', 'false');
    await page.getByTestId('profile-motion-soft').click();
    await expect(page.getByTestId('profile-motion-soft')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-sf-motion]')).toHaveAttribute('data-sf-motion', 'soft');

    // Checar switcher Perfil -> Histórico -> Perfil
    await page.getByTestId('profile-switcher-history').click();
    await assertNoHorizontalOverflow(page, 'Histórico via Perfil 390x844');
    await expect(page.getByText('Supino Reto')).toHaveCount(0);
    await page.getByTestId('profile-switcher-profile').click();

    // Configurar Madrugada Amiga = 02h
    await assertMinTouchTarget(page.getByTestId('cutoff-hour-2'), 'cutoff-hour-2');
    await page.getByTestId('cutoff-hour-2').click();
    await expect(page.getByTestId('cutoff-hour-2')).toHaveAttribute('aria-pressed', 'true');

    // Reload e verificar persistência de tudo (incluindo Madrugada Amiga, PRs manuais, Mute e Movimento Suave)
    await page.reload();
    await page.getByTestId('nav-training').click();
    await expect(page.getByRole('heading', { name: 'Treino A — Superior Editado' })).toBeVisible();
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('95 kg');
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('40 reps');

    // [P4] Limpar PR manual em Supino Reto -> volta ao máximo registrado na sessão (82.5 kg / Sessão)
    await page.getByTestId('exercise-pr-edit-supino reto').click();
    await page.getByTestId('pr-delete-btn').click();
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('82.5 kg');
    await expect(page.getByTestId('workout-evolution-cards')).toContainText('Sessão');

    await page.getByTestId('nav-profile').click();
    await expect(page.getByTestId('cutoff-hour-2')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('profile-sound-toggle')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('profile-motion-soft')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-sf-motion]')).toHaveAttribute('data-sf-motion', 'soft');

    // Exportar Backup JSON v2 (incluindo exercisePRs)
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('backup-export-btn').click();
    const download = await downloadPromise;
    const downloadPath = await download.path();
    expect(downloadPath).not.toBeNull();
    const backupContent = fs.readFileSync(downloadPath!, 'utf8');
    const parsedBackup = JSON.parse(backupContent);
    expect(parsedBackup.schemaVersion).toBe(2);
    expect(parsedBackup.data.workoutSessions.length).toBe(1);
    expect(parsedBackup.data.runLogs.length).toBe(1);
    expect(parsedBackup.data.exercisePRs.length).toBe(1);

    // 8. Isolamento multiusuário + Import Backup JSON isolado na 2ª conta
    await page.getByTestId('profile-signout-btn').click();
    await page.getByTestId('auth-tab-signup').click();
    await page.getByTestId('auth-name-input').fill('Bob Isolado');
    await page.getByTestId('auth-email-input').fill('bob.isolado@statforge.test');
    await page.getByTestId('auth-password-input').fill('senha456');
    await page.getByTestId('auth-submit-btn').click();

    await expect(page.getByTestId('attribute-level-forca')).toContainText('NV 01');
    await expect(page.getByTestId('attribute-xp-forca')).toContainText('0 / 100 XP');
    await page.getByTestId('nav-training').click();
    await expect(page.getByText('Nenhum treino registrado ainda')).toBeVisible();
    await page.getByTestId('training-subtab-run').click();
    await expect(page.getByText('Nenhuma corrida registrada ainda')).toBeVisible();

    // Importar JSON na conta de Bob e confirmar restauração isolada
    await page.getByTestId('nav-profile').click();
    await page.locator('input[type="file"]').setInputFiles({
      name: 'statforge-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(backupContent, 'utf8'),
    });
    await page.getByTestId('confirm-delete-btn').click();
    await page.getByTestId('nav-hud').click();
    await expect(page.getByTestId('attribute-level-forca')).toContainText('NV 02');
    await expect(page.getByTestId('attribute-card-forca')).toContainText('Supino Reto');

    errors.assertClean();
  });

  test('Mobile 390x844 (SANDBOX DEMO): Penalidade Hardcore -30% com rebaixamento de nível (piso 0 XP), proteção >=1/N, Briefing de Ontem, Heatmap 35d, fix de expurgo futuro e Resetar Demo', async ({
    page,
  }) => {
    const errors = await attachErrorGuards(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await page.getByTestId('auth-demo-btn').click();

    // Demo seed inicial: Força NV 02 (120 XP -> 20/150), Inteligência NV 01 (80 XP), Energia NV 01 (60 XP), Disciplina NV 01 (60 XP, streak 2)
    await expect(page.getByTestId('attribute-level-forca')).toContainText('NV 02');
    await expect(page.getByTestId('attribute-xp-forca')).toContainText('20 / 150 XP');
    // Força NV 02 em risco (-45 XP) exibe alerta de rebaixamento de nível!
    await expect(page.getByTestId('attribute-risk-forca')).toContainText('-45 XP');
    await expect(page.getByTestId('attribute-demotion-warning-forca')).toBeVisible();
    await expect(page.getByTestId('next-action-card')).toBeVisible();
    await expect(page.getByTestId('attribute-card-forca')).toContainText('Academia');
    await expect(page.getByTestId('attribute-card-energia')).toContainText('Corrida');
    await assertNoHorizontalOverflow(page, 'HUD Demo 390x844');

    await page.screenshot({ path: screenshotPath('08-hud-mobile-m2.png') });
    await page.screenshot({ path: screenshotPath('19-hud-clean-mobile.png') });

    // Concluir APENAS a meta de Inteligência (+25 XP => 105 XP => NV 02, 5/150, Tudo feito 1/1)
    // Deixar Força (0/1) e Energia (0/1) sem fazer!
    await page
      .locator('[data-testid^="goal-item-"]', { hasText: 'Estudar / ler 30 minutos' })
      .locator('[data-testid^="goal-toggle-"]')
      .click();
    await expect(page.getByTestId('attribute-level-inteligencia')).toContainText('NV 02');
    await expect(page.getByTestId('attribute-risk-inteligencia')).toContainText('Tudo feito (1/1)');

    // Aba Disciplina: Heatmap 35d (filtro + detalhe por toque) + SANDBOX DEMO
    await page.getByTestId('nav-discipline').click();
    await expect(page.getByTestId('sandbox-demo-panel')).toBeVisible();
    await expect(page.getByTestId('real-calendar-panel')).toHaveCount(0);
    await expect(page.getByTestId('heatmap-35-days')).toBeVisible();

    await page.getByTestId('heatmap-filter-forca').click();
    await page.getByTestId('heatmap-filter-all').click();
    // Tocar numa célula do heatmap abre o detalhe
    await page.locator('[data-testid^="heatmap-cell-"]').last().click();
    await expect(page.getByTestId('heatmap-detail-panel')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Disciplina Demo 390x844');

    await dismissTransientToasts(page);
    await page.screenshot({ path: screenshotPath('09-discipline-mobile-m2.png') });

    // Avançar +1 dia -> Força cai -45 XP e REBAIXA de NV 02 (120) para NV 01 (75/100)!
    // Energia cai -30 XP (60 -> 30/100)!
    // Inteligência (protegida) permanece NV 02 (5/150)!
    // Disciplina zera streak (0) e cai -40 XP (60 -> 20/100)!
    await page.getByTestId('close-day-btn').click();
    await expect(page.getByTestId('sandbox-simulated-banner')).toBeVisible();
    await expect(page.getByTestId('discipline-feedback-banner')).toContainText('Queda de Disciplina');
    await expect(page.getByTestId('discipline-feedback-banner')).toContainText('Força -45 XP');
    await expect(page.getByTestId('discipline-feedback-banner')).toContainText('Energia -30 XP');
    await expect(page.getByTestId('discipline-streak')).toContainText('0');
    await expect(page.getByTestId('discipline-xp')).toContainText('20 / 100 XP');

    // Voltar ao HUD: confirmar rebaixamento de nível no piso 0 XP e proteção de Inteligência (>=1/N)
    await page.getByTestId('nav-hud').click();
    await expect(page.getByTestId('attribute-level-forca')).toContainText('NV 01');
    await expect(page.getByTestId('attribute-xp-forca')).toContainText('75 / 100 XP');
    await expect(page.getByTestId('attribute-level-energia')).toContainText('NV 01');
    await expect(page.getByTestId('attribute-xp-energia')).toContainText('30 / 100 XP');
    await expect(page.getByTestId('attribute-level-inteligencia')).toContainText('NV 02');
    await expect(page.getByTestId('attribute-xp-inteligencia')).toContainText('5 / 150 XP');

    // Fix do bug latente: avançar mais 1 dia (grava avaliação futura > realToday) e clicar Restaurar data real
    await page.getByTestId('nav-discipline').click();
    await page.getByTestId('close-day-btn').click();
    await expect(page.getByTestId('sandbox-simulated-banner')).toBeVisible();

    await page.getByTestId('reset-date-btn').click();
    await expect(page.getByTestId('sandbox-simulated-banner')).toHaveCount(0);

    // Confirmar que nenhuma avaliação futura (> realToday) ficou persistida no localStorage
    const futureEvalCount = await page.evaluate(() => {
      const now = new Date();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const raw = localStorage.getItem('statforge:v1:user:demo-user-local:data');
      if (!raw) return -1;
      const data = JSON.parse(raw) as { evaluations: Array<{ evaluationDate: string }> };
      return data.evaluations.filter((e) => e.evaluationDate > todayKey).length;
    });
    expect(futureEvalCount).toBe(0);

    // Resetar Demo -> volta limpo ao seed inicial (streak 2, Força NV 02 20/150 XP) e check-in real volta a funcionar
    await page.getByTestId('reset-demo-btn').click();
    await page.getByTestId('confirm-delete-btn').click();
    await expect(page.getByTestId('discipline-streak')).toContainText('2');
    await page.getByTestId('nav-hud').click();
    await expect(page.getByTestId('attribute-level-forca')).toContainText('NV 02');
    await expect(page.getByTestId('attribute-xp-forca')).toContainText('20 / 150 XP');

    // [F3-1] Testar 3 check-ins rápidos seguidos na Demo sem travar clique por overlay (pointer-events-none) e zero overflow transitório
    const pendingToggles = page.locator('[data-testid^="goal-toggle-"][aria-pressed="false"]');
    expect(await pendingToggles.count()).toBe(3);
    for (let i = 0; i < 3; i += 1) {
      await pendingToggles.first().click();
      await assertNoHorizontalOverflow(page, `Rapid check-in ${i + 1} 390x844`);
    }
    await expect(page.locator('[data-testid^="goal-toggle-"][aria-pressed="true"]')).toHaveCount(3);

    // [F3-1] Validar prefers-reduced-motion sem erros
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByTestId('nav-profile').click();
    await expect(page.getByTestId('attribute-diamond-chart')).toBeVisible();
    await page.getByTestId('nav-hud').click();

    // Testar Briefing de Ontem via syncPendingDays real (simular retorno após 2 dias pendentes + reload)
    await page.evaluate(() => {
      const raw = localStorage.getItem('statforge:v1:user:demo-user-local:data');
      if (!raw) return;
      const data = JSON.parse(raw);
      const now = new Date();
      const mkKey = (offsetDays: number) => {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      };
      const threeDaysAgo = mkKey(-3);
      data.disciplineState.lastEvaluatedDate = threeDaysAgo;
      data.evaluations = [];
      for (const g of data.goals) {
        g.startDate = threeDaysAgo;
      }
      localStorage.setItem('statforge:v1:user:demo-user-local:data', JSON.stringify(data));
    });
    await page.reload();
    await expect(page.getByTestId('yesterday-briefing-banner')).toBeVisible();
    await expect(page.getByTestId('yesterday-briefing-banner')).toContainText('Força');

    errors.assertClean();
  });

  test('Mobile 360x800: Zero overflow em todas as abas/sub-abas/modais e alvos táteis >=44x44px', async ({
    page,
  }) => {
    const errors = await attachErrorGuards(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');

    await assertNoHorizontalOverflow(page, 'Auth 360x800');
    await page.getByTestId('auth-demo-btn').click();
    await expect(page.getByTestId('discipline-hero-card')).toBeVisible();

    for (const tab of ['hud', 'goals', 'training', 'discipline', 'profile'] as const) {
      const btn = page.getByTestId(`nav-${tab}`);
      await assertMinTouchTarget(btn, `nav-${tab} 360px`);
      await btn.click();
      await assertNoHorizontalOverflow(page, `Tab ${tab} 360x800`);
    }

    // Sub-abas de Treinos (Academia & Corrida) e seus modais em 360px
    await page.getByTestId('nav-training').click();
    await assertMinTouchTarget(page.getByTestId('training-subtab-workout'), 'subtab-workout 360px');
    await assertMinTouchTarget(page.getByTestId('training-subtab-run'), 'subtab-run 360px');
    await assertNoHorizontalOverflow(page, 'Academia Demo 360x800');
    await assertMinTouchTarget(
      page.locator('[data-testid^="workout-session-edit-"]').first(),
      'workout-session-edit 360px',
    );
    const prBtn360 = page.locator('[data-testid^="exercise-pr-edit-"]').first();
    await assertMinTouchTarget(prBtn360, 'exercise-pr-edit 360px', 44, 44);
    await prBtn360.click();
    await assertNoHorizontalOverflow(page, 'ExercisePRModal 360x800');
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await page.getByTestId('workout-new-btn').click();
    await assertNoHorizontalOverflow(page, 'WorkoutSessionModal 360x800');
    await page.getByRole('button', { name: 'Cancelar' }).click();

    await page.getByTestId('training-subtab-run').click();
    await assertNoHorizontalOverflow(page, 'Corrida Demo 360x800');
    await page.getByTestId('run-new-btn').click();
    await assertNoHorizontalOverflow(page, 'RunLogModal 360x800');
    await page.getByRole('button', { name: 'Cancelar' }).click();

    // Sub-aba Perfil + Gráfico de Diamante + Modal Novo Atributo + Histórico em 360px
    await assertMinTouchTarget(page.getByTestId('mobile-sound-toggle'), 'mobile-sound-toggle 360px');
    await page.getByTestId('nav-profile').click();
    await expect(page.getByTestId('attribute-diamond-chart')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Perfil com Diamante 360x800');
    await page.getByTestId('attr-new-btn').click();
    await assertNoHorizontalOverflow(page, 'AttributeFormModal 360x800');
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await page.getByTestId('profile-switcher-history').click();
    await assertNoHorizontalOverflow(page, 'Histórico Demo 360x800');

    // Modal de Meta + 4 cards de dificuldade + 7 dias da semana >= 44x44 em 360px
    await page.getByTestId('nav-goals').click();
    await page.getByTestId('goals-new-btn').click();
    await assertNoHorizontalOverflow(page, 'GoalFormModal 360x800');
    for (const preset of ['leve', 'media', 'dificil', 'epica'] as const) {
      await assertMinTouchTarget(page.getByTestId(`goal-difficulty-${preset}`), `difficulty-${preset} 360px`, 44, 44);
    }
    await page.getByTestId('goal-custom-xp-toggle').click();
    await assertNoHorizontalOverflow(page, 'GoalFormModal custom XP 360x800');
    for (let d = 0; d <= 6; d += 1) {
      await assertMinTouchTarget(page.getByTestId(`weekday-btn-${d}`), `weekday-btn-${d} 360px`);
    }

    errors.assertClean();
  });

  test('Desktop 1280x800: Sidebar 7 seções diretas, tabelas de evolução Academia/Corrida, zero overflow e screenshots', async ({
    page,
  }) => {
    const errors = await attachErrorGuards(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await page.getByTestId('auth-demo-btn').click();

    await expect(page.getByTestId('sidebar-hud')).toBeVisible();
    await expect(page.locator('aside').getByTestId('brand-logo')).toBeVisible();
    await expect(page.getByTestId('sidebar-user-name')).toBeVisible();
    await expect(page.getByTestId('sidebar-user-name')).toContainText('Explorador Demo');
    await expect(page.getByTestId('sidebar-sound-toggle')).toBeVisible();
    await expect(page.getByTestId('nav-hud')).toBeHidden();
    await assertNoHorizontalOverflow(page, 'HUD Desktop 1280x800');
    await page.screenshot({ path: screenshotPath('10-hud-desktop-m2.png') });
    await page.screenshot({ path: screenshotPath('18-desktop-sidebar-name.png') });

    // Academia Desktop: tabela <table> visível + banner independente + [P4] Editar PR direto na tabela
    await page.getByTestId('sidebar-workout').click();
    await expect(page.getByTestId('independent-banner-workout')).toBeVisible();
    await expect(page.getByTestId('workout-evolution-table')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Academia Desktop 1280x800');
    await page.screenshot({ path: screenshotPath('11-workout-desktop.png') });

    await page.getByTestId('exercise-pr-edit-table-supino reto').click();
    await page.getByTestId('pr-value-input').fill('92.5');
    await page.getByTestId('pr-reps-input').fill('2');
    await page.getByTestId('pr-save-btn').click();
    await expect(page.getByTestId('workout-evolution-table')).toContainText('92.5 kg');
    await expect(page.getByTestId('workout-evolution-table')).toContainText('Manual');
    await assertNoHorizontalOverflow(page, 'Academia Desktop PR Manual 1280x800');
    await dismissTransientToasts(page);
    await page.screenshot({ path: screenshotPath('16-workout-pr-desktop.png') });

    // Corrida Desktop: tabela <table> visível + banner independente
    await page.getByTestId('sidebar-run').click();
    await expect(page.getByTestId('independent-banner-run')).toBeVisible();
    await expect(page.getByTestId('run-evolution-table')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Corrida Desktop 1280x800');
    await page.screenshot({ path: screenshotPath('12-run-desktop.png') });

    // Demais seções da Sidebar sem overflow
    for (const tab of ['goals', 'discipline', 'history', 'profile'] as const) {
      await page.getByTestId(`sidebar-${tab}`).click();
      await assertNoHorizontalOverflow(page, `Desktop ${tab} 1280x800`);
    }

    errors.assertClean();
  });
});
