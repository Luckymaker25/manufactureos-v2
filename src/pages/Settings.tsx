import { useEffect, useState } from 'react';
import { api, Settings as SettingsType } from '../lib/api';
import { PageHeader, Btn, Input, Loading, ErrorMsg } from '../components/ui';

export default function Settings({ onSettingsChange }: { onSettingsChange?: (s: SettingsType) => void }) {
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    api.getSettings().then(s => { setSettings(s); setLoading(false); }).catch(e => { setError(e.message); setLoading(false); });
  }, []);

  const update = (key: keyof SettingsType, val: string) => setSettings(prev => prev ? { ...prev, [key]: val } : prev);

  const save = async () => {
    if (!settings) return;
    setSaving(true); setError(''); setSuccess(false);
    try {
      const updated = await api.updateSettings(settings);
      setSettings(updated);
      onSettingsChange?.(updated);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e: any) { setError(e.message); }
    finally { setSaving(false); }
  };

  if (loading) return <Loading />;
  if (!settings) return <ErrorMsg msg={error || 'Failed to load settings'} />;

  return (
    <div className="max-w-lg">
      <PageHeader title="Settings" subtitle="Company configuration" />
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
        <Input label="Company Name" value={settings.company_name} onChange={v => update('company_name', v)} required />
        <Input label="Address" value={settings.address} onChange={v => update('address', v)} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Email" value={settings.email} onChange={v => update('email', v)} type="email" />
          <Input label="Phone" value={settings.phone} onChange={v => update('phone', v)} />
        </div>
        <Input label="Currency Symbol" value={settings.currency} onChange={v => update('currency', v)} placeholder="Rp, $, €…" />

        {error && <p className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded px-3 py-2">{error}</p>}
        {success && <p className="text-xs text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 rounded px-3 py-2">✓ Settings saved successfully</p>}

        <div className="flex justify-end pt-2">
          <Btn label={saving ? 'Saving…' : 'Save Settings'} onClick={save} variant="primary" loading={saving} />
        </div>
      </div>
    </div>
  );
}
