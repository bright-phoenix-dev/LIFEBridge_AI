import { useState, type FormEvent } from 'react';
import { useI18n } from '../i18n/index.js';
import { LocalContactSchema, type LocalContact } from '../services/localContactsStorage.js';

interface LocalContactFormProps {
  onAdd: (contact: LocalContact) => void;
}

const COPY = {
  en: {
    heading: 'Add a local contact (saved on this device only)',
    nameLabel: 'Contact name (e.g., Local clinic, Neighbour)',
    phoneLabel: 'Phone number',
    noteLabel: 'Short note (optional)',
    submit: 'Save local contact',
    error: 'Enter a contact name and a valid phone number.',
  },
  hi: {
    heading: 'स्थानीय संपर्क जोड़ें (केवल इसी डिवाइस पर सुरक्षित)',
    nameLabel: 'संपर्क का नाम (जैसे: नज़दीकी क्लिनिक, पड़ोसी)',
    phoneLabel: 'फोन नंबर',
    noteLabel: 'संक्षिप्त जानकारी (वैकल्पिक)',
    submit: 'स्थानीय संपर्क सहेजें',
    error: 'कृपया नाम और सही फोन नंबर दर्ज करें।',
  },
} as const;

/** Small form allowing the user to store trusted local contacts on-device. */
export function LocalContactForm({ onAdd }: LocalContactFormProps) {
  const { language } = useI18n();
  const c = COPY[language];

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsed = LocalContactSchema.safeParse({
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      phone,
      note: note.trim() || undefined,
      addedByUser: true,
      verified: false,
    });

    if (!parsed.success) {
      setError(c.error);
      return;
    }

    onAdd(parsed.data);
    setName('');
    setPhone('');
    setNote('');
  };

  return (
    <form className="local-contact-form" onSubmit={handleSubmit} noValidate>
      <h3>{c.heading}</h3>

      <div className="field-group">
        <label htmlFor="local-contact-name" className="field-label">
          {c.nameLabel}
        </label>
        <input
          id="local-contact-name"
          type="text"
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="field-group">
        <label htmlFor="local-contact-phone" className="field-label">
          {c.phoneLabel}
        </label>
        <input
          id="local-contact-phone"
          type="tel"
          maxLength={24}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>

      <div className="field-group">
        <label htmlFor="local-contact-note" className="field-label">
          {c.noteLabel}
        </label>
        <input
          id="local-contact-note"
          type="text"
          maxLength={120}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="btn btn-secondary">
        {c.submit}
      </button>
    </form>
  );
}
