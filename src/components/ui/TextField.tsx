import { InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
};

export default function TextField({ label, hint, className, ...rest }: Props) {
  return (
    <label className="field">
      {label && <span className="field-label">{label}</span>}
      <input className={className ? `field-input ${className}` : 'field-input'} {...rest} />
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}
