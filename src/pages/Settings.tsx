import { ChevronRight, HardDrive, Languages, Moon, Tags, Info, Coins, Clock } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BackupNowButton } from '@/components/BackupNowButton';
import { PageHeader } from '@/components/layout/PageHeader';
import { StaggerItem, StaggerList } from '@/components/motion';
import { Toggle } from '@/components/ui/Toggle';
import type { AutoBackupMode } from '@/db/types';
import { useLang } from '@/hooks/useLang';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { STAGGER } from '@/lib/motion';
import { APP_VERSION } from '@/backup/serialize';
import { useSettings } from '@/stores/settings';

function Row({ icon, label, children }: { icon: ReactNode; label: string; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-btn text-brand-primary" style={{ backgroundColor: 'color-mix(in srgb, var(--brand-primary) 14%, transparent)' }}>{icon}</span>
      <span className="flex-1">{label}</span>
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <StaggerItem y={6} className="space-y-1">
      <div className="px-1 text-xs font-medium uppercase tracking-wide text-muted">{title}</div>
      <div className="card divide-y divide-border px-4">{children}</div>
    </StaggerItem>
  );
}

export default function Settings() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const { digits } = useLang();
  const settings = useSettings((s) => s.settings);
  const update = useSettings((s) => s.update);
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && document.documentElement.classList.contains('dark'));

  return (
    <div className="mx-auto max-w-2xl pb-8">
      <PageHeader title={t('settings.title')} />
      {/* "The Quiet": settings should feel calm — small 6px rises, nothing else competes. */}
      <StaggerList stagger={STAGGER.settingsRows} className="space-y-5 px-4">
        <Section title={t('settings.appearance')}>
          <Row icon={<Languages size={18} />} label={t('settings.language')}>
            <div className="flex rounded-btn bg-bg p-1 text-sm">
              {(['bn', 'en'] as const).map((l) => (
                <button key={l} type="button" onClick={() => void update({ lang: l })} className={`h-8 rounded-[10px] px-3 ${settings.lang === l ? 'bg-brand-primary text-white' : 'text-muted'}`}>
                  {l === 'bn' ? 'বাংলা' : 'English'}
                </button>
              ))}
            </div>
          </Row>
          <Row icon={<Moon size={18} />} label={t('settings.darkMode')}>
            <Toggle checked={isDark} onChange={(v) => void update({ theme: v ? 'dark' : 'light' })} label={t('settings.darkMode')} />
          </Row>
          <Row icon={<Coins size={18} />} label={t('settings.currency')}>
            <select value={settings.currency} onChange={(e) => void update({ currency: e.target.value })} className="h-9 rounded-btn border border-border bg-bg px-2">
              {['৳', '﷼', 'SAR', '$', '₹', 'AED'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Row>
        </Section>

        <Section title={t('settings.data')}>
          <Link to="/backup"><Row icon={<HardDrive size={18} />} label={t('settings.backup')}><ChevronRight size={18} className="text-muted" /></Row></Link>
          <Link to="/categories"><Row icon={<Tags size={18} />} label={t('settings.categories')}><ChevronRight size={18} className="text-muted" /></Row></Link>
          <BackupNowButton />
        </Section>

        <Section title={t('settings.autoBackup')}>
          <Row icon={<Clock size={18} />} label={t('settings.autoBackup')}>
            <Toggle checked={settings.autoBackupMode !== 'off'} onChange={(v) => void update({ autoBackupMode: v ? 'daily' : 'off' })} label={t('settings.autoBackup')} />
          </Row>
          {settings.autoBackupMode !== 'off' && (
            <div className="space-y-2 py-3 text-sm">
              {(['daily', 'changes'] as AutoBackupMode[]).map((m) => (
                <label key={m} className="flex items-center gap-3">
                  <input type="radio" name="ab" checked={settings.autoBackupMode === m} onChange={() => void update({ autoBackupMode: m })} className="accent-[var(--brand-primary)]" />
                  {m === 'daily' ? (
                    t('settings.autoBackupDaily')
                  ) : (
                    <span className="flex items-center gap-2">
                      {t('settings.autoBackupEvery', { n: digits(settings.autoBackupEvery) })}
                      <input type="number" min={1} max={500} value={settings.autoBackupEvery} onChange={(e) => void update({ autoBackupEvery: Math.max(1, Number(e.target.value) || 1) })} className="num h-8 w-16 rounded-btn border border-border bg-bg px-2" />
                    </span>
                  )}
                </label>
              ))}
            </div>
          )}
        </Section>

        <Section title={t('settings.about')}>
          <Row icon={<Info size={18} />} label={t('app.name')}>
            <span className="num text-sm text-muted">{t('settings.version', { v: digits(APP_VERSION) })}</span>
          </Row>
          {reduced && <p className="py-3 text-xs text-muted">{t('settings.reducedMotion')}</p>}
        </Section>
      </StaggerList>
    </div>
  );
}
