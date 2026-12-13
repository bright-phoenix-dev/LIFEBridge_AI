import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

interface VercelConfig {
  headers?: Array<{
    source: string;
    headers: Array<{ key: string; value: string }>;
  }>;
}

function loadVercelHeaders(): Record<string, string> {
  const raw = readFileSync(new URL('./vercel.json', import.meta.url), 'utf8');
  const parsed = JSON.parse(raw) as VercelConfig;
  const result: Record<string, string> = {};
  for (const header of parsed.headers?.[0]?.headers ?? []) {
    result[header.key] = header.value;
  }
  return result;
}

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
  },
  preview: {
    headers: loadVercelHeaders(),
  },
});
