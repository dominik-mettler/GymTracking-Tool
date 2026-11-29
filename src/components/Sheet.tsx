import { useEffect, type ReactNode } from 'react';
import { Icon } from './Icon';

/** Bottom sheet modal (full height on phones). */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  tall
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  tall?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className={`sheet ${tall ? 'sheet-tall' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sheet-header">
          <div className="sheet-title">{title}</div>
          <button className="icon-btn" onClick={onClose} aria-label="close">
            <Icon name="x" />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-footer">{footer}</div>}
      </div>
    </div>
  );
}

export interface MenuItem {
  label: string;
  icon?: Parameters<typeof Icon>[0]['name'];
  danger?: boolean;
  onClick: () => void;
}

/** Simple action list shown in a sheet. */
export function ActionSheet({ open, onClose, items, title }: { open: boolean; onClose: () => void; items: MenuItem[]; title?: string }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="action-list">
        {items.map((it) => (
          <button
            key={it.label}
            className={`action-item ${it.danger ? 'danger' : ''}`}
            onClick={() => {
              onClose();
              it.onClick();
            }}
          >
            {it.icon && <Icon name={it.icon} size={20} />}
            <span>{it.label}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
