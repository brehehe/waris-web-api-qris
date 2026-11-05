import React, { forwardRef } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helperText?: string;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ className, label, error, helperText, leftIcon, rightIcon, id, ...props }, ref) => {
        const inputId = id || props.name;

        return (
            <div className="w-full space-y-1.5">
                {label && (
                    <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700">
                        {label}
                    </label>
                )}
                <div className="relative rounded-xl">
                    {leftIcon && (
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                            {leftIcon}
                        </div>
                    )}
                    <input
                        id={inputId}
                        ref={ref}
                        className={cn(
                            'w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-600/15 shadow-2xs transition-colors',
                            leftIcon && 'pl-10',
                            rightIcon && 'pr-10',
                            error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15',
                            className
                        )}
                        {...props}
                    />
                    {rightIcon && (
                        <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400">
                            {rightIcon}
                        </div>
                    )}
                </div>
                {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
                {!error && helperText && <p className="text-xs text-slate-500">{helperText}</p>}
            </div>
        );
    }
);

Input.displayName = 'Input';
