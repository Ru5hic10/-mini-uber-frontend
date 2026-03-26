import { ButtonHTMLAttributes, ReactNode } from 'react';
import { clsx } from '../../utils/clsx';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'outline';
  block?: boolean;
  children: ReactNode;
};

export default function Button({
  variant = 'primary',
  block = false,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={clsx(
        'btn',
        `btn-${variant}`,
        block && 'btn-block',
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
