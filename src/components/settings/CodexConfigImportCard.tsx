import { useState } from 'react';
import { importCodexConfig, previewCodexConfigImport, type CodexConfigImportSettings } from '../../agent/codex/client';
import { useT } from '../../i18n/locale';
import { theme, themeAlpha } from '../../theme';
import { Icon } from '../icons';

function settingRows(settings: CodexConfigImportSettings, translate: ReturnType<typeof useT>) {
  const rows: Array<readonly [string, string] | null> = [
    settings.model ? [translate('模型'), settings.model] : null,
    settings.reasoningEffort ? [translate('推理强度'), settings.reasoningEffort] : null,
  ];
  return rows.filter((row): row is readonly [string, string] => row !== null);
}

export function CodexConfigImportCard({ onImported }: {
  onImported: () => Promise<void>;
}) {
  const t = useT();
  const [settings, setSettings] = useState<CodexConfigImportSettings | null>(null);
  const [busy, setBusy] = useState<'preview' | 'import' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const rows = settings ? settingRows(settings, t) : [];

  const preview = async (): Promise<void> => {
    setBusy('preview'); setMessage(null);
    try {
      const response = await previewCodexConfigImport();
      setSettings(response.settings);
    } catch (error) {
      setSettings(null);
      setMessage(error instanceof Error ? error.message : t('无法读取当前 Codex 设置。'));
    } finally {
      setBusy(null);
    }
  };

  const apply = async (): Promise<void> => {
    setBusy('import'); setMessage(null);
    try {
      const response = await importCodexConfig();
      setSettings(response.settings);
      await onImported();
      setMessage(t('模型设置已导入到本工作台。'));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('导入模型设置失败。'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section style={card} aria-live="polite">
      <div style={head}>
        <span style={glyph}><Icon name="clipboard" size={15} /></span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <strong style={title}>{t('导入当前 Codex 模型设置')}</strong>
          <p style={description}>{t('仅读取 model 与 model_reasoning_effort，不读取 API Key、登录凭据、地址或供应商配置。')}</p>
        </div>
      </div>
      {rows.length > 0 && (
        <div style={previewBox}>
          {rows.map(([label, value]) => (
            <div key={label} style={row}>
              <span style={labelStyle}>{label}</span>
              <code style={valueStyle}>{value}</code>
            </div>
          ))}
        </div>
      )}
      {message && <div role="status" style={{ ...messageStyle, color: message.includes(t('已导入')) ? theme.success : theme.danger }}>{message}</div>}
      <div style={actions}>
        <button type="button" onClick={() => { void preview(); }} disabled={busy !== null} style={button}>
          {busy === 'preview' ? t('读取中…') : rows.length > 0 ? t('重新读取') : t('读取当前 Codex 设置')}
        </button>
        {rows.length > 0 && (
          <button type="button" onClick={() => { void apply(); }} disabled={busy !== null} style={primaryButton}>
            {busy === 'import' ? t('导入中…') : t('导入模型设置')}
          </button>
        )}
      </div>
    </section>
  );
}

const card: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: 10, padding: '11px 13px',
  background: theme.bg, border: `0.5px solid ${theme.border}`, borderRadius: 4,
};
const head: React.CSSProperties = { display: 'flex', alignItems: 'flex-start', gap: 9 };
const glyph: React.CSSProperties = {
  display: 'grid', placeItems: 'center', width: 28, height: 28, flex: '0 0 auto',
  borderRadius: 5, background: themeAlpha.accent(0.12), color: theme.accent,
};
const title: React.CSSProperties = { display: 'block', color: theme.text, fontSize: 12, lineHeight: 1.35 };
const description: React.CSSProperties = { margin: '3px 0 0', color: theme.textDim, fontSize: 10.5, lineHeight: 1.45 };
const previewBox: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: 5, padding: '8px 9px',
  background: theme.panelAlt, border: `0.5px solid ${theme.border}`, borderRadius: 4,
};
const row: React.CSSProperties = { display: 'flex', gap: 8, minWidth: 0, alignItems: 'baseline' };
const labelStyle: React.CSSProperties = { flex: '0 0 52px', color: theme.textDim, fontSize: 10.5 };
const valueStyle: React.CSSProperties = {
  minWidth: 0, overflow: 'hidden', color: theme.textStrong, fontFamily: 'Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: 10.5, textOverflow: 'ellipsis', whiteSpace: 'nowrap', userSelect: 'all',
};
const messageStyle: React.CSSProperties = { fontSize: 10.5, lineHeight: 1.45 };
const actions: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 6 };
const button: React.CSSProperties = {
  minHeight: 28, padding: '4px 9px', background: 'transparent', color: theme.text,
  border: `0.5px solid ${theme.border}`, borderRadius: 4, cursor: 'pointer', font: 'inherit', fontSize: 10.5,
};
const primaryButton: React.CSSProperties = {
  ...button, background: theme.accent, borderColor: theme.accent, color: theme.onAccent,
};
