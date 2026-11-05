import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
    variant?: 'success' | 'warning' | 'danger' | 'purple' | 'neutral' | 'info';
    size?: 'sm' | 'md';
    dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
    className,
    variant = 'purple',
    size = 'md',
    dot = false,
    children,
    ...props
}) => {
    const variants = {
        success: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
        warning: 'bg-amber-50 text-amber-700 border-amber-200/80',
        danger: 'bg-rose-50 text-rose-700 border-rose-200/80',
        purple: 'bg-violet-50 text-violet-700 border-violet-200/80',
        info: 'bg-sky-50 text-sky-700 border-sky-200/80',
        neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    };

    const dotColors = {
        success: 'bg-emerald-500',
        warning: 'bg-amber-500',
        danger: 'bg-rose-500',
        purple: 'bg-violet-600',
        info: 'bg-sky-500',
        neutral: 'bg-slate-500',
    };

    const sizes = {
        sm: 'text-[11px] px-2 py-0.5 gap-1 font-medium',
        md: 'text-xs px-2.5 py-0.5 gap-1.5 font-medium',
    };

    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full border shadow-2xs select-none tabular-nums',
                variants[variant],
                sizes[size],
                className
            )}
            {...props}
        >
            {dot && <span className={cn('w-1.5 h-1.5 rounded-full', dotColors[variant])} />}
            {children}
        </span>
    );
};
