import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App.js';
import { DeterministicFallback } from '../../src/components/DeterministicFallback.js';
import { FALLBACK_CATEGORIES, FALLBACK_GUIDES } from '../../src/data/fallbackGuides.js';
import { I18nProvider } from '../../src/i18n/index.js';

describe('DeterministicFallback & 7 curated guides', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('data-theme');
  });

  it('provides all 7 curated EN/HI categories with valid https sources and lastVerified dates', () => {
    expect(FALLBACK_CATEGORIES).toHaveLength(7);
    for (const category of FALLBACK_CATEGORIES) {
      const guide = FALLBACK_GUIDES[category];
      expect(guide.sourceUrl).toMatch(/^https:\/\/.+/);
      expect(guide.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(guide.actionPlan.en.immediateActions.length).toBeGreaterThan(0);
      expect(guide.actionPlan.hi.immediateActions.length).toBeGreaterThan(0);
    }
  });

  it('lets the user switch categories, shows Call 112 + verify note, and passes axe light/dark', async () => {
    for (const theme of ['light', 'dark'] as const) {
      if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
      else document.documentElement.removeAttribute('data-theme');

      const view = render(
        <I18nProvider>
          <main>
            <h1>Sahayak</h1>
            <DeterministicFallback initialCategory="flood" />
          </main>
        </I18nProvider>,
      );

      const callLink = screen.getByRole('link', { name: /call 112 now/i });
      expect(callLink).toHaveAttribute('href', 'tel:112');
      expect(screen.getByText(/verify local numbers/i)).toBeInTheDocument();
      expect(screen.getByText(/curated safety guide \(no ai\)/i)).toBeInTheDocument();
      expect(screen.getByText(/move to higher ground/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /^fire$/i }));
      expect(screen.getByText(/leave via stairs immediately/i)).toBeInTheDocument();

      const firstStep = screen.getByRole('checkbox', { name: /call 112 now/i });
      fireEvent.click(firstStep);
      expect(firstStep).toBeChecked();

      expect(await axe(view.container)).toHaveNoViolations();
      view.unmount();
    }
  });

  it('opens manual Offline Quick Guide without AI and falls back automatically on API 429/504', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'RATE_LIMITED',
            message:
              'AI analysis is busy right now due to high demand. Showing the offline safety checklist instead.',
            fallbackSuggested: true,
          },
        }),
        { status: 429 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    // Manual zero-AI path before any submission
    fireEvent.click(screen.getByRole('button', { name: /offline \/ quick guide/i }));
    expect(
      screen.getByRole('heading', { name: /offline quick safety guide/i }),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    // Hide manual guide, submit flood report, verify automatic fallback on 429
    fireEvent.click(screen.getByRole('button', { name: /hide offline quick guide/i }));
    fireEvent.change(screen.getByLabelText(/what is happening/i), {
      target: { value: 'Flood water rising on main road' },
    });
    fireEvent.click(screen.getByRole('button', { name: /analyze report/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/high demand/i);
    });
    expect(screen.getByText(/move to higher ground/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /call 112 now/i }).length).toBeGreaterThanOrEqual(2);
  });
});
