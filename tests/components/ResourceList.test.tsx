import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ResourceList } from '../../src/components/ResourceList.js';
import { RESOURCE_DIRECTORY } from '../../src/data/resources.js';
import { I18nProvider } from '../../src/i18n/index.js';
import type { ResourceType } from '../../src/schemas/analysisResult.js';

describe('ResourceList', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('shows the unverified banner and withholds tel: links when entries are unverified', () => {
    render(
      <I18nProvider>
        <ResourceList category="fire" recommendedResourceTypes={['fire_service']} />
      </I18nProvider>,
    );

    expect(screen.getByRole('status')).toHaveTextContent(/marked unverified/i);
    expect(screen.queryByRole('link', { name: /call 112/i })).not.toBeInTheDocument();
    expect(screen.getAllByText(/2026-12-13/).length).toBeGreaterThan(0);
  });

  it('renders tap-to-call tel: links only for verified entries', () => {
    const verifiedDir = RESOURCE_DIRECTORY.map((e) =>
      e.id === 'erss-112' ? { ...e, verified: true } : e,
    );

    render(
      <I18nProvider>
        <ResourceList
          category="medical"
          recommendedResourceTypes={['emergency_112']}
          directory={verifiedDir}
        />
      </I18nProvider>,
    );

    const callLink = screen.getByRole('link', { name: /call 112/i });
    expect(callLink).toHaveAttribute('href', 'tel:112');
    expect(screen.queryByRole('link', { name: /call 108/i })).not.toBeInTheDocument();
  });

  it('never renders AI-supplied phone numbers even if injected as resource types', () => {
    const poisonedTypes: ResourceType[] = [
      'ambulance',
      '9876543210' as unknown as ResourceType,
      '+91 99999 88888' as unknown as ResourceType,
    ];

    const { container } = render(
      <I18nProvider>
        <ResourceList category="medical" recommendedResourceTypes={poisonedTypes} />
      </I18nProvider>,
    );

    expect(container.textContent).not.toContain('9876543210');
    expect(container.textContent).not.toContain('99999');
  });

  it('lets the user save a local contact clearly labelled "Added by you, unverified"', () => {
    render(
      <I18nProvider>
        <ResourceList category="flood" />
      </I18nProvider>,
    );

    fireEvent.change(screen.getByLabelText(/contact name/i), {
      target: { value: 'Society Security Gate' },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: '9825012345' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save local contact/i }));

    expect(screen.getByText('Society Security Gate')).toBeInTheDocument();
    expect(screen.getByText(/added by you, unverified/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^remove$/i }));
    expect(screen.queryByText('Society Security Gate')).not.toBeInTheDocument();
  });

  it('recovers gracefully when localStorage contains corrupt JSON', () => {
    window.localStorage.setItem('sahayak_local_contacts_v1', '{bad-json');
    render(
      <I18nProvider>
        <ResourceList category="flood" />
      </I18nProvider>,
    );
    expect(screen.queryByText(/added by you, unverified/i)).not.toBeInTheDocument();
  });
});
