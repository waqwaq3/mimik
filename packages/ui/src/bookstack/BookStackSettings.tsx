import { type BookStackSettings as Settings, testBookStackConnection } from '@mimik/core/bookstack/client';
import { i18n, localStorage } from '@mimik/core/env';
import { BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SettingsCard } from '../common/components/SettingsCard';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { resolveBookStackFetch } from './fetch-bridge';

export function BookStackSettings({ onChange }: { onChange?: (patch?: Record<string, unknown>) => void }) {
  const [form, setForm] = useState<Settings>({ baseUrl: '', tokenId: '', tokenSecret: '' });
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    localStorage.get(['bookstack']).then((stored) => {
      if (stored.bookstack) setForm(stored.bookstack);
    });
  }, []);

  const save = async () => {
    await localStorage.set({ bookstack: form.baseUrl.trim() ? form : null });
    setStatus(i18n.t('bookstack.save'));
    setError('');
    onChange?.();
  };

  const test = async () => {
    setTesting(true);
    setStatus('');
    setError('');
    try {
      const version = await testBookStackConnection({ settings: form, fetchFn: resolveBookStackFetch() });
      setStatus(version ? i18n.t('bookstack.testOk', [version]) : i18n.t('bookstack.testOkNoVersion'));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setTesting(false);
    }
  };

  const field = (label: string, key: keyof Settings, props: Record<string, string> = {}) => (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold text-foreground">{label}</span>
      <Input value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} {...props} />
    </label>
  );

  return (
    <SettingsCard icon={BookOpen} title={i18n.t('bookstack.section')} hint={i18n.t('bookstack.hint')}>
      <div className="space-y-2.5">
        {field(i18n.t('bookstack.baseUrl'), 'baseUrl', { placeholder: i18n.t('bookstack.baseUrlPlaceholder') })}
        {field(i18n.t('bookstack.tokenId'), 'tokenId')}
        {field(i18n.t('bookstack.tokenSecret'), 'tokenSecret', { type: 'password' })}
        <p className="text-[10px] leading-snug text-muted-foreground">{i18n.t('bookstack.tokenHint')}</p>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => void save()}>
            {i18n.t('bookstack.save')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="border border-border"
            disabled={testing}
            onClick={() => void test()}
          >
            {i18n.t('bookstack.test')}
          </Button>
        </div>
        {status && <p className="text-[11px] text-foreground">{status}</p>}
        {error && <p className="text-[11px] text-destructive">{error}</p>}
      </div>
    </SettingsCard>
  );
}
