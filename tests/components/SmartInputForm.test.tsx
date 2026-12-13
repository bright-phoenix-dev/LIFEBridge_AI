import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it, vi } from 'vitest';
import { SmartInputForm } from '../../src/components/SmartInputForm.js';
import { I18nProvider } from '../../src/i18n/index.js';

describe('SmartInputForm', () => {
  it('toggles English and Hindi and updates <html lang>', () => {
    render(
      <I18nProvider>
        <SmartInputForm onSubmitReport={vi.fn()} />
      </I18nProvider>,
    );

    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByText(/tell us what happened/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /switch language to hindi/i }));
    expect(document.documentElement.lang).toBe('hi');
    expect(screen.getByText(/बताएं कि क्या हुआ है/)).toBeInTheDocument();
  });

  it('passes axe accessibility checks in light mode and dark mode', async () => {
    document.documentElement.removeAttribute('data-theme');
    const { container, unmount } = render(
      <I18nProvider>
        <SmartInputForm onSubmitReport={vi.fn()} />
      </I18nProvider>,
    );
    expect(await axe(container)).toHaveNoViolations();
    unmount();

    document.documentElement.setAttribute('data-theme', 'dark');
    const darkRender = render(
      <I18nProvider initialLanguage="hi">
        <SmartInputForm onSubmitReport={vi.fn()} />
      </I18nProvider>,
    );
    expect(await axe(darkRender.container)).toHaveNoViolations();
    document.documentElement.removeAttribute('data-theme');
  });
});
