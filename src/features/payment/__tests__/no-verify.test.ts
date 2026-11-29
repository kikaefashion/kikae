import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PAYMENT = join(process.cwd(), 'src', 'features', 'payment');

function collect(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      return entry === '__tests__' ? [] : collect(full);
    }
    if (!/\.(ts|tsx)$/.test(entry) || entry.endsWith('.d.ts')) return [];
    return [full];
  });
}

const files = collect(PAYMENT);

describe('payment requests never verify', () => {
  it('has source files to scan', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)('has no verify request URL: %s', (file) => {
    const content = readFileSync(file, 'utf8');
    expect(content).not.toMatch(/payments\/verify/);
    expect(content).not.toMatch(/\bverify\b/i);
  });
});
