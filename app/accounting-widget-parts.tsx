import { useId, useState, type ReactNode } from "react";
import { rangeProgressStyle } from "./widget-shell";

export type ComparisonWidth = { id: string; expanded: boolean; onToggle: () => void };

export function WidgetResult({ label, result, children, explanation, className = "" }: {
  className?: string; label: string; result: ReactNode; children: ReactNode; explanation: ReactNode;
}) {
  const labelId = useId();
  return (
    <div className={`accounting-result present-value-visual ${className}`}>
      <div className="accounting-visual">
        <div>
          <p className="field-label" id={labelId}>{label}</p>
          <output className="key-number" aria-labelledby={labelId}>{result}</output>
        </div>
        {children}
      </div>
      <div className="present-value-explanation">{explanation}</div>
    </div>
  );
}

export function ExactRange({ label, exactLabel, range, value, onChange, format, disabled }: {
  label: string;
  exactLabel: string;
  range: { min: number; max: number; step: number };
  value: number;
  onChange: (value: number) => void;
  format: (value: number) => string;
  disabled: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState<{ base: number; text: string; invalid: boolean } | null>(null);
  const shown = draft?.base === value ? draft : null;
  const { min, max, step } = range;

  return (
    <div className="rate-fields accounting-controls">
      <div className="range-field">
        <div className="accounting-control-label field-label">
          <label htmlFor={id}>{label}</label><span aria-hidden="true">{format(value)}</span>
        </div>
        <input type="range" id={id} min={min} max={max} step={step} value={value} aria-valuetext={format(value)} disabled={disabled}
          style={rangeProgressStyle(value, min, max)}
          onChange={(event) => {
            setDraft(null);
            onChange(event.currentTarget.valueAsNumber);
          }} />
      </div>
      <div>
        <label className="field-label" htmlFor={`${id}-exact`}>{exactLabel}</label>
        <input type="number" id={`${id}-exact`} min={min} max={max} step={step} className="text-input" inputMode="numeric"
          disabled={disabled} value={shown?.text ?? value} aria-invalid={shown?.invalid || undefined}
          aria-describedby={shown?.invalid ? `${id}-error` : undefined}
          onChange={(event) => {
            const input = event.currentTarget;
            const next = input.valueAsNumber;
            const valid = input.validity.valid && Number.isFinite(next);
            setDraft({ base: valid ? next : value, text: input.value, invalid: !valid });
            if (valid) onChange(next);
          }} />
      </div>
      {shown?.invalid && <p id={`${id}-error`} className="field-error">
        Enter {format(range.min)} to {format(range.max)} in increments of {format(range.step)}.
      </p>}
    </div>
  );
}

export function WidgetSelect({ label, options, value, onChange, disabled }: {
  label: string;
  options: readonly { id: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const id = useId();
  return (
    <div className="accounting-choice">
      <label className="field-label" htmlFor={id}>{label}</label>
      <select id={id} className="text-input" value={value} disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.value)}>
        {options.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
    </div>
  );
}
