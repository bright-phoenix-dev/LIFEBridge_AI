import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Valid 1x1 PNG (68 bytes) so imageProcessor decodes it and emits a JPEG data: URL preview.
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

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

test.describe('Sahayak 375px mobile happy path + CSP + axe light/dark', () => {
  test.setTimeout(30_000);
  test.use({ viewport: { width: 375, height: 812 } });

  test('completes full report flow (text, photo, voice, results, export) with zero CSP errors', async ({
    page,
  }) => {
    const cspErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && /Refused to load|Content Security Policy/i.test(msg.text())) {
        cspErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Mock MediaRecorder + getUserMedia in browser context for voice note capture
    await page.addInitScript(() => {
      class MockMediaRecorder {
        static isTypeSupported() {
          return true;
        }
        state = 'inactive';
        ondataavailable: ((ev: { data: Blob }) => void) | null = null;
        onstop: (() => void) | null = null;
        start() {
          this.state = 'recording';
        }
        stop() {
          this.state = 'inactive';
          this.ondataavailable?.({ data: new Blob(['mock-audio'], { type: 'audio/webm' }) });
          this.onstop?.();
        }
      }
      Object.defineProperty(window, 'MediaRecorder', {
        configurable: true,
        writable: true,
        value: MockMediaRecorder,
      });
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          getUserMedia: async () => ({
            getTracks: () => [{ stop: () => {} }],
          }),
        },
      });
    });

    await page.route('**/api/analyze', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_API_RESPONSE),
      });
    });

    const response = await page.goto('/');
    expect(response?.headers()['content-security-policy']).toContain("default-src 'self'");

    // Light mode axe on input screen
    const inputLightAxe = await new AxeBuilder({ page }).analyze();
    expect(inputLightAxe.violations).toEqual([]);

    // 1. Type report
    await page.getByLabel(/what is happening/i).fill('Water rising near underpass');

    // 2. Attach an image (exercises blob: decode -> canvas -> data:image/jpeg preview)
    await page.locator('#incident-photos').setInputFiles({
      name: 'flood.png',
      mimeType: 'image/png',
      buffer: Buffer.from(TINY_PNG_BASE64, 'base64'),
    });
    await expect(page.getByAltText('Uploaded preview 1')).toBeVisible();

    // 3. Record mocked voice note
    await page.getByRole('button', { name: /start recording/i }).click();
    await page.getByRole('button', { name: /stop recording/i }).click();
    await expect(page.getByText(/voice note saved/i)).toBeVisible();

    // 4. Submit and view results
    await page.getByRole('button', { name: /analyze report/i }).click();

    const resultsHeading = page.getByRole('heading', {
      name: /situation analysis results/i,
    });
    await expect(resultsHeading).toBeVisible();
    await expect(resultsHeading).toBeFocused();
    await expect(page.getByText(/ai-generated, unverified/i)).toBeVisible();

    // 5. Open / interact with Shareable Smart Report export (lazy-loaded chunk)
    const exportHeading = page.getByRole('heading', { name: /shareable smart report/i });
    await expect(exportHeading).toBeVisible();
    await expect(page.locator('.report-preview')).toContainText('SAHAYAK INCIDENT REPORT');
    await page.getByRole('button', { name: 'हिन्दी', exact: true }).click();
    await expect(page.locator('.report-preview')).toContainText('सहायक आपातकालीन रिपोर्ट');
    await page.getByRole('button', { name: /save to this device/i }).click();
    await expect(page.getByText(/saved to report history on this device/i)).toBeVisible();

    // Check horizontal overflow at 375px
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);

    // Light mode axe on results + export + history screen
    const resultsLightAxe = await new AxeBuilder({ page }).analyze();
    expect(resultsLightAxe.violations).toEqual([]);

    // Dark mode axe on results + export + history screen
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    const resultsDarkAxe = await new AxeBuilder({ page }).analyze();
    expect(resultsDarkAxe.violations).toEqual([]);

    expect(cspErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
