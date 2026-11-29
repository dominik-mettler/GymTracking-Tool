import { useEffect, useRef, useState } from 'react';

/**
 * Number field that keeps its own text while focused (so "80," or "1:" can be typed)
 * and reports parsed values on every change.
 */
export function NumField({
  value,
  onChange,
  parse,
  format,
  placeholder,
  className,
  inputMode = 'decimal',
  ariaLabel
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  parse: (s: string) => number | undefined;
  format: (v: number) => string;
  placeholder?: string;
  className?: string;
  inputMode?: 'decimal' | 'numeric';
  ariaLabel?: string;
}) {
  const [text, setText] = useState(value == null ? '' : format(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(value == null ? '' : format(value));
  }, [value, format]);

  return (
    <input
      className={`num-field ${className ?? ''}`}
      inputMode={inputMode}
      value={text}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onFocus={(e) => {
        focused.current = true;
        e.target.select();
      }}
      onBlur={() => {
        focused.current = false;
        setText(value == null ? '' : format(value));
      }}
      onChange={(e) => {
        setText(e.target.value);
        onChange(parse(e.target.value));
      }}
    />
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="segmented">
      {options.map((o) => (
        <button key={String(o.value)} className={o.value === value ? 'active' : ''} onClick={() => onChange(o.value)} type="button">
          {o.label}
        </button>
      ))}
    </div>
  );
}
