import React, { useState, useRef, useEffect } from 'react';
import { MoreVertical, MoreHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface ActionMenuItem {
    label: string;
    icon?: React.ReactNode;
    onClick?: () => void;
    href?: string;
    target?: string;
    variant?: 'default' | 'danger' | 'success' | 'warning';
    disabled?: boolean;
    divider?: boolean;
}

interface ActionMenuDropdownProps {
    items: ActionMenuItem[];
    align?: 'right' | 'left';
    triggerVariant?: 'icon-vertical' | 'icon-horizontal' | 'button';
    triggerLabel?: string;
    className?: string;
}

export const ActionMenuDropdown: React.FC<ActionMenuDropdownProps> = ({
    items,
    align = 'right',
    triggerVariant = 'icon-vertical',
    triggerLabel = 'Aksi',
    className = '',
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Close when clicking outside
    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event: MouseEvent | TouchEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('touchstart', handleClickOutside);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen]);

    const handleToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsOpen((prev) => !prev);
    };

    const handleItemClick = (e: React.MouseEvent, item: ActionMenuItem) => {
        e.stopPropagation();
        if (item.disabled) return;
        setIsOpen(false);
        if (item.onClick) {
            item.onClick();
        }
    };

    return (
        <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
            {/* Trigger Button */}
            {triggerVariant === 'button' ? (
                <button
                    type="button"
                    onClick={handleToggle}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs transition-colors focus:outline-hidden focus:ring-2 focus:ring-violet-500/20"
                >
                    <span>{triggerLabel}</span>
                    <MoreVertical className="size-3.5 text-slate-400" />
                </button>
            ) : (
                <button
                    type="button"
                    onClick={handleToggle}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    aria-label="Menu Aksi"
                    className={`p-1.5 rounded-lg border transition-colors focus:outline-hidden focus:ring-2 focus:ring-violet-500/20 ${
                        isOpen
                            ? 'bg-slate-100 border-slate-300 text-slate-900 shadow-inner'
                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800 shadow-2xs'
                    }`}
                >
                    {triggerVariant === 'icon-horizontal' ? (
                        <MoreHorizontal className="size-4" />
                    ) : (
                        <MoreVertical className="size-4" />
                    )}
                </button>
            )}

            {/* Floating Dropdown Menu */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -4 }}
                        transition={{ duration: 0.12, ease: 'easeOut' }}
                        className={`absolute top-full mt-1.5 w-48 rounded-xl bg-white border border-slate-200 shadow-xl py-1 z-50 focus:outline-hidden ${
                            align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
                        }`}
                        role="menu"
                        aria-orientation="vertical"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {items.map((item, index) => {
                            let textColor = 'text-slate-700 hover:bg-slate-50 hover:text-slate-900';
                            let iconColor = 'text-slate-400 group-hover:text-slate-600';

                            if (item.variant === 'danger') {
                                textColor = 'text-rose-600 hover:bg-rose-50 hover:text-rose-700';
                                iconColor = 'text-rose-500 group-hover:text-rose-600';
                            } else if (item.variant === 'warning') {
                                textColor = 'text-amber-700 hover:bg-amber-50 hover:text-amber-800';
                                iconColor = 'text-amber-600 group-hover:text-amber-700';
                            } else if (item.variant === 'success') {
                                textColor = 'text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800';
                                iconColor = 'text-emerald-600 group-hover:text-emerald-700';
                            }

                            if (item.disabled) {
                                textColor = 'text-slate-300 cursor-not-allowed';
                                iconColor = 'text-slate-300';
                            }

                            return (
                                <React.Fragment key={index}>
                                    {item.divider && (
                                        <div className="my-1 border-t border-slate-100" />
                                    )}

                                    {item.href ? (
                                        <a
                                            href={item.href}
                                            target={item.target}
                                            rel={item.target === '_blank' ? 'noreferrer' : undefined}
                                            onClick={(e) => handleItemClick(e, item)}
                                            className={`group w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium transition-colors ${textColor}`}
                                            role="menuitem"
                                        >
                                            {item.icon && (
                                                <span className={`shrink-0 ${iconColor}`}>
                                                    {item.icon}
                                                </span>
                                            )}
                                            <span className="truncate">{item.label}</span>
                                        </a>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={item.disabled}
                                            onClick={(e) => handleItemClick(e, item)}
                                            className={`group w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-left transition-colors ${textColor}`}
                                            role="menuitem"
                                        >
                                            {item.icon && (
                                                <span className={`shrink-0 ${iconColor}`}>
                                                    {item.icon}
                                                </span>
                                            )}
                                            <span className="truncate">{item.label}</span>
                                        </button>
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

