import React from 'react';
import { CheckCircle2, AlertCircle, X, Info } from 'lucide-react';

export interface ToastMessage {
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ToastProps {
  message: ToastMessage | null;
  onClose?: () => void;
  className?: string;
}

export default function Toast({ message, onClose, className = '' }: ToastProps) {
  if (!message) return null;

  const styles = {
    success: 'bg-emerald-500/10 border-emerald-500/30 text-accent',
    error: 'bg-rose-500/10 border-rose-500/30 text-danger',
    info: 'bg-cyan-500/10 border-cyan-500/30 text-accent',
  };

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />,
    error: <AlertCircle className="w-4 h-4 text-danger shrink-0" />,
    info: <Info className="w-4 h-4 text-accent shrink-0" />,
  };

  return (
    <div
      className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${styles[message.type]} ${className}`}
    >
      <div className="flex items-center gap-2.5">
        {icons[message.type]}
        <span>{message.text}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-muted hover:text-foreground p-0.5 rounded transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
