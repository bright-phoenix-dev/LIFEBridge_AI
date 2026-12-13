import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SmartInputForm } from '../../src/components/SmartInputForm.js';
import { I18nProvider } from '../../src/i18n/index.js';
import * as imageProcessor from '../../src/pipeline/imageProcessor.js';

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

  describe('form interactions, photos, coarse location, and validation', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('blocks empty submit and surfaces photo and location errors safely', async () => {
      const onSubmit = vi.fn();
      render(
        <I18nProvider>
          <SmartInputForm onSubmitReport={onSubmit} />
        </I18nProvider>,
      );

      fireEvent.click(screen.getByRole('button', { name: /analyze report/i }));
      expect(screen.getByRole('alert')).toHaveTextContent(/please write a message/i);
      expect(onSubmit).not.toHaveBeenCalled();

      const fileInput = screen.getByLabelText(/photos or screenshots/i) as HTMLInputElement;
      const badFile = new File(['abc'], 'bad.pdf', { type: 'application/pdf' });
      fireEvent.change(fileInput, { target: { files: [badFile] } });
      await screen.findByText(/use jpg, png, or webp/i);

      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
      fireEvent.click(screen.getByRole('button', { name: /use rough location/i }));
      await screen.findByText(/location is not supported/i);
    });

    it('attaches and removes processed photos, adds/clears coarse coords, and submits', async () => {
      vi.spyOn(imageProcessor, 'processImageFile').mockResolvedValue({
        id: 'img-1',
        mimeType: 'image/jpeg',
        dataBase64: 'QUJD',
        width: 100,
        height: 100,
        sizeBytes: 3,
      });
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition: (
            ok: (pos: { coords: { latitude: number; longitude: number } }) => void,
          ) => ok({ coords: { latitude: 22.307, longitude: 73.181 } }),
        },
      });
      const onSubmit = vi.fn();
      render(
        <I18nProvider>
          <SmartInputForm onSubmitReport={onSubmit} />
        </I18nProvider>,
      );

      const fileInput = screen.getByLabelText(/photos or screenshots/i);
      const png = new File(['png'], 'photo.png', { type: 'image/png' });
      fireEvent.change(fileInput, { target: { files: [png] } });
      await screen.findByAltText('Uploaded preview 1');
      fireEvent.click(screen.getByRole('button', { name: /remove photo 1/i }));
      expect(screen.queryByAltText('Uploaded preview 1')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /use rough location/i }));
      await screen.findByText(/22\.31, 73\.18/);
      fireEvent.click(screen.getByRole('button', { name: /remove location/i }));
      expect(screen.queryByText(/22\.31, 73\.18/)).not.toBeInTheDocument();

      fireEvent.change(screen.getByLabelText(/what is happening/i), {
        target: { value: 'Tree fell across road' },
      });
      fireEvent.change(screen.getByLabelText(/area, town, or landmark/i), {
        target: { value: 'Alkapuri, Vadodara' },
      });
      fireEvent.click(screen.getByRole('button', { name: /analyze report/i }));

      await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
      expect(onSubmit.mock.calls[0]?.[0]?.location?.placeName).toBe('Alkapuri, Vadodara');
    });
  });
});
