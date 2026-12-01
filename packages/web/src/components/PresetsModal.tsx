import React from 'react';
import { Layers, Sparkles, X } from 'lucide-react';
import { PRESETS } from '@workspace-builder/core';
import { UI_TEXT, type Locale } from '../i18n';

interface PresetsModalProps {
  open: boolean;
  locale: Locale;
  onClose: () => void;
  onSelect: (presetId: string) => void;
}

export function PresetsModal({ open, locale, onClose, onSelect }: PresetsModalProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const t = UI_TEXT[locale];
  const isAr = locale === 'ar';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-label={t.presetsModalTitle}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="section-header" style={{ marginBlockEnd: 18 }}>
          <div>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={20} color="#818cf8" /> {t.presetsModalTitle}
            </h2>
            <p className="section-desc">{t.presetsModalSub}</p>
          </div>
          <button className="btn" onClick={onClose}>
            <X size={16} /> {t.close}
          </button>
        </div>

        <div className="cards-grid-2">
          {PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="choice-card"
              style={{ justifyContent: 'space-between', gap: 12, cursor: 'default' }}
            >
              <div style={{ display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span className="choice-name">{isAr ? preset.nameAr : preset.name}</span>
                  <span className="badge badge-brand">{preset.blueprint.scale}</span>
                </div>
                <div className="choice-desc">{isAr ? preset.taglineAr : preset.tagline}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBlockStart: 2 }}>
                  <span className="badge badge-emerald">{preset.blueprint.architecture}</span>
                  {preset.blueprint.frameworks.map((fw) => (
                    <span key={fw} className="badge">
                      {fw}
                    </span>
                  ))}
                  <span className="badge">{preset.blueprint.designPatterns.length} patterns</span>
                </div>
              </div>

              <button
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => {
                  onSelect(preset.id);
                  onClose();
                }}
              >
                <Layers size={15} /> {t.usePreset}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
