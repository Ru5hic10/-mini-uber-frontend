import { ReactNode } from 'react';

export default function Modal({
  isOpen,
  title,
  children,
  onClose
}: {
  isOpen: boolean;
  title?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          {title && <h2>{title}</h2>}
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
