import { ReactNode } from 'react';

type Props = {
  tone?: 'success' | 'warning' | 'info';
  children: ReactNode;
};

export default function Badge({ tone = 'info', children }: Props) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
