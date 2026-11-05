import React from 'react';
import { AlertCircle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface AlertProps {
    variant?: 'success' | 'danger' | 'warning' | 'info';
    title?: string;
    children: React.ReactNode;
    className?: string;
}

export const Alert: React.FC<AlertProps> = ({
    variant = 'info',
    title,
    children,
    className,
}) => {
    const config = {
        success: {
            bg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
            icon: CheckCircle2,
            iconColor: 'text-emerald-600',
        },
        danger: {
            bg: 'bg-rose-50 border-rose-200 text-rose-800',
            icon: XCircle,
            iconColor: 'text-rose-600',
        },
        warning: {
            bg: 'bg-amber-50 border-amber-200 text-amber-800',
            icon: AlertCircle,
            iconColor: 'text-amber-600',
        },
        info: {
            bg: 'bg-violet-50 border-violet-200 text-violet-800',
            icon: Info,
            iconColor: 'text-violet-600',
        },
    };

    const current = config[variant];
    const Icon = current.icon;

    return (
        <div
            className={cn(
                'flex items-start gap-3 p-4 rounded-xl border text-sm',
                current.bg,
                className
            )}
        >
            <Icon className={cn('w-5 h-5 shrink-0 mt-0.5', current.iconColor)} />
            <div className="space-y-0.5 min-w-0 flex-1">
                {title && <h5 className="font-semibold text-slate-900">{title}</h5>}
                <div className="text-xs leading-relaxed">{children}</div>
            </div>
        </div>
    );
};
