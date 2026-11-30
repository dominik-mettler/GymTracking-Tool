import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18n';
import { Sheet } from './Sheet';
import {
  DEVICE_EQUIP,
  OPTION_LABELS,
  cleanVariant,
  optionsFor,
  parseVariantId,
  variantExercise,
  variantId,
  variantLabel,
  type Dim,
  type Movement,
  type Variant
} from '../db/movements';
import { useUsage } from '../lib/usage';
import type { StringKey } from '../i18n/strings';

/** Common gym machine brands offered as quick picks for the device name. */
const BRANDS = ['Nautilus', 'Hammer Strength', 'Gym80', 'Technogym', 'Life Fitness', 'Matrix', 'Panatta', 'Cybex', 'Atlantis', 'Prime'];

const DIM_LABEL: Record<Exclude<Dim, 'dev'>, StringKey> = {
  eq: 'dim.eq',
  grip: 'dim.grip',
  width: 'dim.width',
  pos: 'dim.pos',
  side: 'dim.side'
};

/**
 * Pick a variant of a movement. Every option is optional: confirming with nothing selected
 * gives the plain movement.
 */
export function VariantSheet({
  movement,
  initial,
  open,
  onClose,
  onConfirm,
  confirmLabel
}: {
  movement: Movement | null;
  initial?: Variant;
  open: boolean;
  onClose: () => void;
  onConfirm: (id: string) => void;
  confirmLabel: string;
}) {
  const { t, lang, exName } = useI18n();
  const usage = useUsage();
  const [v, setV] = useState<Variant>({});

  useEffect(() => {
    if (open) setV(initial ?? {});
  }, [open, initial]);

  if (!movement) return null;
  const mv = movement;

  const toggle = (dim: Dim, opt: string) => setV((cur) => cleanVariant(mv, { ...cur, [dim]: cur[dim] === opt ? undefined : opt }));
  const id = variantId(mv.id, cleanVariant(mv, v));
  const label = variantLabel(cleanVariant(mv, v), lang);
  const yours = (usage.byMovement.get(mv.id) ?? []).filter((x) => x !== variantId(mv.id));
  const devSuggestions = [...new Set([...(usage.devices.get(mv.id) ?? []), ...usage.allDevices, ...BRANDS])].slice(0, 12);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      tall
      title={mv.name[lang]}
      footer={
        <button
          className="btn primary block"
          onClick={() => {
            onConfirm(id);
            onClose();
          }}
        >
          {confirmLabel}
        </button>
      }
    >
      <div className="variant-preview">
        <strong>{mv.name[lang]}</strong>
        <span className="muted">{label || t('variant.standard')}</span>
      </div>
      <p className="muted small">{t('variant.optional')}</p>

      {yours.length > 0 && (
        <div className="variant-dim">
          <span className="variant-dim-label">{t('variant.yours')}</span>
          <div className="chip-wrap">
            {yours.map((yid) => {
              const p = parseVariantId(yid);
              const ex = variantExercise(yid);
              return (
                <button key={yid} className={`chip ${yid === id ? 'active' : ''}`} onClick={() => p && setV(p.variant)} title={exName(ex)}>
                  {variantLabel(p?.variant ?? {}, lang) || t('variant.standard')}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(['eq', 'grip', 'width', 'pos', 'side'] as const).map((dim) => {
        const opts = optionsFor(mv, dim, v);
        if (!opts.length) return null;
        return (
          <div key={dim} className="variant-dim">
            <span className="variant-dim-label">{t(DIM_LABEL[dim])}</span>
            <div className="chip-wrap">
              {opts.map((o) => (
                <button key={o} className={`chip ${v[dim] === o ? 'active' : ''}`} onClick={() => toggle(dim, o)}>
                  {OPTION_LABELS[dim][o]?.[lang] ?? o}
                </button>
              ))}
            </div>
            {dim === 'eq' && v.eq && DEVICE_EQUIP.has(v.eq) && (
              <div className="device-field">
                <span className="variant-dim-label">{t('dim.dev')}</span>
                <input value={v.dev ?? ''} placeholder={t('variant.devicePlaceholder')} onChange={(e) => setV({ ...v, dev: e.target.value })} />
                <div className="chip-wrap">
                  {devSuggestions.map((d) => (
                    <button key={d} className={`chip small ${v.dev === d ? 'active' : ''}`} onClick={() => toggle('dev', d)}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </Sheet>
  );
}
