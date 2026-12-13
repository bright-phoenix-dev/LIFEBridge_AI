import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const MOCK_API_RESPONSE = {
  sourceMode: 'ai_unverified',
  verificationLabel: 'AI-generated, unverified',
  disclaimer: 'If anyone is in immediate danger, call emergency services first.',
  analysis: {
    category: 'flood',
    summary: 'Water rising near the underpass with two people stranded.',
    risks: ['Fast-moving water'],
    urgency: {
      level: 'critical',
      reasoning: 'People stranded in rising water.',
      confidence: 0.9,
    },
    evidenceQuotes: ['Water rising near underpass'],
    unknowns: ['Exact water depth'],
    followUpQuestions: ['Is water still rising?'],
    recommendedResourceTypes: ['emergency_112', 'disaster_management'],
    language: 'en',
  },
  actionPlan: {
    immediateActions: ['Call 112 now', 'Move to higher ground'],
    nextSteps: ['Keep phone dry'],
    doNot: ['Do not walk through moving water'],
    escalationTriggers: ['Water reaches car roof'],
  },
};

test.describe('Sahayak 375px mobile happy path + axe light/dark', () => {
  test.setTimeout(30_000);
  test.use({ viewport: { width: 375, height: 812 } });

  test('completes report flow without CSP errors and passes axe in light & dark', async ({
    page,
  }) => {
    const cspErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && /Refused to load|Content Security Policy/i.test(msg.text())) {
        cspErrors.push(msg.text());
      }
    });

    await page.route('**/api/analyze', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_API_RESPONSE),
      });
    });

    await page.goto('/');

    // Light mode axe on input screen
    const inputLightAxe = await new AxeBuilder({ page }).analyze();
    expect(inputLightAxe.violations).toEqual([]);

    // Fill report and submit
    await page.getByLabel(/what is happening/i).fill('Water rising near underpass');
    await page.getByRole('button', { name: /analyze report/i }).click();

    // Focus moves to results heading
    const resultsHeading = page.getByRole('heading', {
      name: /situation analysis results/i,
    });
    await expect(resultsHeading).toBeVisible();
    await expect(resultsHeading).toBeFocused();
    await expect(page.getByText(/ai-generated, unverified/i)).toBeVisible();

    // Check horizontal overflow at 375px
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);

    // Light mode axe on results screen
    const resultsLightAxe = await new AxeBuilder({ page }).analyze();
    expect(resultsLightAxe.violations).toEqual([]);

    // Dark mode axe on results screen
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    const resultsDarkAxe = await new AxeBuilder({ page }).analyze();
    expect(resultsDarkAxe.violations).toEqual([]);

    expect(cspErrors).toEqual([]);
  });
});
