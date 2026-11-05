import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Info,
    X,
    ShieldAlert,
    HelpCircle,
    Loader2,
} from 'lucide-react';
import { Button } from './Button';

// --------------------------------------------------------------------------
// TYPES & INTERFACES
// --------------------------------------------------------------------------

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
    id: string;
    message: string;
    title?: string;
    variant: ToastVariant;
    duration?: number;
}

export interface ConfirmOptions {
    title: string;
    message: React.ReactNode;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'warning' | 'primary' | 'success';
}

interface ConfirmState extends ConfirmOptions {
    isOpen: boolean;
    resolve?: (value: boolean) => void;
}

interface ConfirmToastContextType {
    showToast: (message: string, variant?: ToastVariant, title?: string, duration?: number) => void;
    confirm: (options: ConfirmOptions) => Promise<boolean>;
}

// --------------------------------------------------------------------------
// CONTEXT
// --------------------------------------------------------------------------

const ConfirmToastContext = createContext<ConfirmToastContextType | undefined>(undefined);

export const useConfirmToast = (): ConfirmToastContextType => {
    const context = useContext(ConfirmToastContext);
    if (!context) {
        return {
            showToast: (message: string, variant?: ToastVariant, title?: string) => {
                if (typeof window !== 'undefined') {
                    console.info(`[WARIS Toast: ${variant || 'info'}] ${title ? title + ' - ' : ''}${message}`);
                }
            },
            confirm: async (_options: ConfirmOptions) => {
                return true;
            },
        };
    }
    return context;
};

// --------------------------------------------------------------------------
// STANDALONE CONFIRM DIALOG COMPONENT
// --------------------------------------------------------------------------

export interface ConfirmDialogProps {
    isOpen: boolean;
    title: string;
    message: React.ReactNode;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'warning' | 'primary' | 'success';
    isLoading?: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
    isOpen,
    title,
    message,
    confirmText = 'Lanjutkan',
    cancelText = 'Batal',
    variant = 'danger',
    isLoading = false,
    onConfirm,
    onClose,
}) => {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isLoading) onClose();
        };
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            document.body.style.overflow = 'unset';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, isLoading, onClose]);

    const variantStyles = {
        danger: {
            icon: XCircle,
            iconBg: 'bg-rose-100 text-rose-600',
            buttonVariant: 'danger' as const,
        },
        warning: {
            icon: AlertTriangle,
            iconBg: 'bg-amber-100 text-amber-600',
            buttonVariant: 'warning' as const,
        },
        primary: {
            icon: ShieldAlert,
            iconBg: 'bg-violet-100 text-violet-600',
            buttonVariant: 'primary' as const,
        },
        success: {
            icon: CheckCircle2,
            iconBg: 'bg-emerald-100 text-emerald-600',
            buttonVariant: 'success' as const,
        },
    };

    const currentStyle = variantStyles[variant] || variantStyles.warning;
    const Icon = currentStyle.icon;

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 overflow-y-auto">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => !isLoading && onClose()}
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs transition-opacity"
                    />

                    {/* Dialog Container */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 12 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 p-6 space-y-5"
                    >
                        <div className="flex items-start gap-4">
                            <div className={`p-3 rounded-2xl shrink-0 ${currentStyle.iconBg}`}>
                                <Icon className="size-6" />
                            </div>
                            <div className="space-y-1.5 min-w-0 flex-1">
                                <h3 className="font-display font-bold text-slate-900 text-base leading-snug">
                                    {title}
                                </h3>
                                <div className="text-xs text-slate-500 leading-relaxed break-words">
                                    {message}
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                disabled={isLoading}
                                onClick={onClose}
                            >
                                {cancelText}
                            </Button>
                            <Button
                                type="button"
                                variant={currentStyle.buttonVariant}
                                size="sm"
                                isLoading={isLoading}
                                onClick={onConfirm}
                            >
                                {confirmText}
                            </Button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

// --------------------------------------------------------------------------
// TOAST ITEM COMPONENT
// --------------------------------------------------------------------------

interface ToastComponentProps {
    toast: ToastItem;
    onDismiss: (id: string) => void;
}

const ToastComponent: React.FC<ToastComponentProps> = ({ toast, onDismiss }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onDismiss(toast.id);
        }, toast.duration || 4000);
        return () => clearTimeout(timer);
    }, [toast, onDismiss]);

    const icons = {
        success: <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />,
        error: <XCircle className="size-4 text-rose-600 shrink-0 mt-0.5" />,
        warning: <AlertTriangle className="size-4 text-amber-600 shrink-0 mt-0.5" />,
        info: <Info className="size-4 text-violet-600 shrink-0 mt-0.5" />,
    };

    const borders = {
        success: 'border-emerald-200 bg-white text-slate-900',
        error: 'border-rose-200 bg-white text-slate-900',
        warning: 'border-amber-200 bg-white text-slate-900',
        info: 'border-violet-200 bg-white text-slate-900',
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92, y: -10 }}
            transition={{ duration: 0.2 }}
            className={`w-full max-w-sm p-4 rounded-xl shadow-lg border ${borders[toast.variant]} flex items-start gap-3 pointer-events-auto`}
        >
            {icons[toast.variant]}
            <div className="flex-1 min-w-0">
                {toast.title && (
                    <div className="text-xs font-bold text-slate-900 leading-tight">
                        {toast.title}
                    </div>
                )}
                <div className="text-xs text-slate-600 leading-relaxed mt-0.5 break-words">
                    {toast.message}
                </div>
            </div>
            <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors"
                title="Tutup"
            >
                <X className="size-3.5" />
            </button>
        </motion.div>
    );
};

// --------------------------------------------------------------------------
// FLASH TOAST HANDLER (Auto triggers from Laravel Inertia flash props)
// --------------------------------------------------------------------------

export const FlashToastHandler: React.FC<{ flash?: { success?: string; error?: string; message?: string } }> = ({ flash }) => {
    const { showToast } = useConfirmToast();
    const lastFlash = React.useRef<string | null>(null);

    React.useEffect(() => {
        if (flash?.success && lastFlash.current !== flash.success) {
            lastFlash.current = flash.success;
            showToast(flash.success, 'success', 'Berhasil');
        } else if (flash?.error && lastFlash.current !== flash.error) {
            lastFlash.current = flash.error;
            showToast(flash.error, 'error', 'Peringatan');
        } else if (flash?.message && lastFlash.current !== flash.message) {
            lastFlash.current = flash.message;
            showToast(flash.message, 'info', 'Informasi');
        }
    }, [flash, showToast]);

    return null;
};

// --------------------------------------------------------------------------
// PROVIDER (Renders Global Confirm Dialog & Toast Container)
// --------------------------------------------------------------------------

export const ConfirmToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const [confirmState, setConfirmState] = useState<ConfirmState>({
        isOpen: false,
        title: '',
        message: '',
    });

    const showToast = useCallback((
        message: string,
        variant: ToastVariant = 'info',
        title?: string,
        duration: number = 4000
    ) => {
        const id = 'toast-' + Math.random().toString(36).substring(2, 9);
        setToasts((prev) => [...prev, { id, message, variant, title, duration }]);
    }, []);

    const dismissToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
        return new Promise<boolean>((resolve) => {
            setConfirmState({
                isOpen: true,
                ...options,
                resolve,
            });
        });
    }, []);

    const handleConfirm = () => {
        confirmState.resolve?.(true);
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
    };

    const handleClose = () => {
        confirmState.resolve?.(false);
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
    };

    return (
        <ConfirmToastContext.Provider value={{ showToast, confirm }}>
            {children}

            {/* Global Animated Confirmation Dialog */}
            <ConfirmDialog
                isOpen={confirmState.isOpen}
                title={confirmState.title}
                message={confirmState.message}
                confirmText={confirmState.confirmText}
                cancelText={confirmState.cancelText}
                variant={confirmState.variant}
                onConfirm={handleConfirm}
                onClose={handleClose}
            />

            {/* Global Floating Toast Container */}
            <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm pointer-events-none">
                <AnimatePresence mode="popLayout">
                    {toasts.map((toast) => (
                        <ToastComponent
                            key={toast.id}
                            toast={toast}
                            onDismiss={dismissToast}
                        />
                    ))}
                </AnimatePresence>
            </div>
        </ConfirmToastContext.Provider>
    );
};
