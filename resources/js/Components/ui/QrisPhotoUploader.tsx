import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
    UploadCloud,
    Camera,
    QrCode,
    CheckCircle2,
    AlertCircle,
    Sparkles,
    RefreshCw,
    Store,
    MapPin,
    ShieldCheck,
    X,
    Image as ImageIcon,
} from 'lucide-react';
import { Badge } from './Badge';

export interface QrisDecodedData {
    raw_payload: string;
    merchant_name: string | null;
    merchant_city: string | null;
    postal_code: string | null;
    mcc: string | null;
    currency: string | null;
    nmid: string | null;
    is_valid_crc: boolean;
    amount?: number | null;
    point_of_initiation?: 'static' | 'dynamic';
}

interface QrisPhotoUploaderProps {
    onDetected: (data: QrisDecodedData, file?: File) => void;
    apiUrl?: string;
    compact?: boolean;
    title?: string;
    subtitle?: string;
}

export const QrisPhotoUploader: React.FC<QrisPhotoUploaderProps> = ({
    onDetected,
    apiUrl = '/dashboard/qris/decode-image',
    compact = false,
    title = 'Unggah Foto Barcode QRIS',
    subtitle = 'Pindai otomatis dari foto kamera, screenshot m-banking, atau file gambar QRIS toko Anda',
}) => {
    const [isDragging, setIsDragging] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [detectedData, setDetectedData] = useState<QrisDecodedData | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Try decoding with browser's native BarcodeDetector if available
    const tryClientBarcodeDetection = async (file: File): Promise<string | null> => {
        try {
            if ('BarcodeDetector' in window) {
                const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
                const bitmap = await createImageBitmap(file);
                const barcodes = await detector.detect(bitmap);
                if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                    const raw = String(barcodes[0].rawValue).trim();
                    if (raw.length >= 20 && raw.includes('000201')) {
                        return raw;
                    }
                }
            }
        } catch {
            // Ignore client detection error, fallback to server
        }
        return null;
    };

    const processFile = async (file: File) => {
        if (!file.type.startsWith('image/')) {
            setErrorMessage('Harap unggah file gambar (PNG, JPG, JPEG, WEBP).');
            return;
        }

        setErrorMessage(null);
        setIsScanning(true);
        setDetectedData(null);

        // Create local preview URL
        const objectUrl = URL.createObjectURL(file);
        setPreviewUrl(objectUrl);

        try {
            // Step 1: Quick check with browser native detector
            const clientRaw = await tryClientBarcodeDetection(file);

            // Step 2: Send to server decoder API (which also parses full EMVCo metadata)
            const formData = new FormData();
            formData.append('image', file);
            if (clientRaw) {
                formData.append('hint_raw_payload', clientRaw);
            }

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
                    Accept: 'application/json',
                },
                body: formData,
            });

            const result = await response.json();

            if (response.ok && result.success) {
                const data: QrisDecodedData = {
                    raw_payload: result.raw_payload,
                    merchant_name: result.merchant_name,
                    merchant_city: result.merchant_city,
                    postal_code: result.postal_code,
                    mcc: result.mcc,
                    currency: result.currency,
                    nmid: result.nmid,
                    is_valid_crc: result.is_valid_crc,
                    amount: result.amount,
                    point_of_initiation: result.point_of_initiation,
                };
                setDetectedData(data);
                onDetected(data, file);
            } else {
                throw new Error(result.message || 'QR code tidak terdeteksi pada gambar. Pastikan gambar cukup terang dan barcode terlihat penuh.');
            }
        } catch (err: any) {
            setErrorMessage(err.message || 'Gagal mengidentifikasi gambar QRIS.');
        } finally {
            setIsScanning(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            processFile(e.target.files[0]);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            processFile(e.dataTransfer.files[0]);
        }
    };

    const handleReset = () => {
        setPreviewUrl(null);
        setDetectedData(null);
        setErrorMessage(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <div className="space-y-3">
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
            />

            {/* Dropzone Container */}
            {!previewUrl ? (
                <div
                    onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
                        isDragging
                            ? 'border-violet-500 bg-violet-50/70 scale-[0.99]'
                            : 'border-slate-300 hover:border-violet-400 bg-slate-50/60 hover:bg-violet-50/30'
                    }`}
                >
                    <div className="size-12 rounded-2xl bg-white border border-slate-200 shadow-xs text-violet-600 flex items-center justify-center mx-auto mb-2.5">
                        <UploadCloud className="size-6" />
                    </div>

                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight">
                        {title}
                    </h4>
                    <p className="text-[11px] text-slate-500 max-w-sm mx-auto mt-0.5 leading-relaxed">
                        {subtitle}
                    </p>

                    <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold shadow-2xs">
                            <Camera className="size-3 text-violet-600" />
                            Foto Kamera
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold shadow-2xs">
                            <ImageIcon className="size-3 text-violet-600" />
                            Pilih Galeri
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold shadow-2xs">
                            <QrCode className="size-3 text-violet-600" />
                            Auto-Scan EMVCo
                        </span>
                    </div>
                </div>
            ) : (
                /* Preview & Scanning Animation Card */
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                            <Sparkles className="size-4 text-violet-600" />
                            <span className="font-bold text-xs text-slate-900">
                                {isScanning ? 'Sedang Memindai Barcode...' : 'Hasil Identifikasi QRIS'}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={handleReset}
                            className="text-xs text-slate-500 hover:text-slate-800 p-1 rounded-lg hover:bg-slate-100 transition-colors inline-flex items-center gap-1"
                        >
                            <RefreshCw className="size-3" />
                            <span>Ganti Foto</span>
                        </button>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        {/* Image Preview with Scanning Beam */}
                        <div className="relative size-32 sm:size-36 rounded-xl border border-slate-200 overflow-hidden shrink-0 bg-slate-900 flex items-center justify-center">
                            <img
                                src={previewUrl}
                                alt="Preview QRIS"
                                className="w-full h-full object-contain"
                            />

                            {/* Viewfinder Corners */}
                            <div className="absolute top-1 left-1 size-3 border-t-2 border-l-2 border-violet-400 pointer-events-none" />
                            <div className="absolute top-1 right-1 size-3 border-t-2 border-r-2 border-violet-400 pointer-events-none" />
                            <div className="absolute bottom-1 left-1 size-3 border-b-2 border-l-2 border-violet-400 pointer-events-none" />
                            <div className="absolute bottom-1 right-1 size-3 border-b-2 border-r-2 border-violet-400 pointer-events-none" />

                            {/* Laser Scanning Animation */}
                            {isScanning && (
                                <motion.div
                                    className="absolute left-1 right-1 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_rgba(52,211,153,1)] z-10"
                                    animate={{ top: ['5%', '92%', '5%'] }}
                                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                                />
                            )}
                        </div>

                        {/* Scan Results */}
                        <div className="flex-1 min-w-0 space-y-2 w-full text-xs">
                            {isScanning ? (
                                <div className="space-y-1.5 py-2">
                                    <div className="flex items-center gap-2 text-violet-700 font-semibold text-xs">
                                        <RefreshCw className="size-4 animate-spin" />
                                        <span>Membaca spesifikasi EMVCo QRIS...</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500">
                                        Mengekstrak nama merchant, NMID toko, dan menghitung validitas CRC-16.
                                    </p>
                                </div>
                            ) : detectedData ? (
                                <div className="space-y-2">
                                    <div className="flex items-center gap-1.5">
                                        <Badge variant="success" size="sm" className="font-bold flex items-center gap-1">
                                            <CheckCircle2 className="size-3" />
                                            QRIS Valid Berhasil Diidentifikasi
                                        </Badge>
                                        {detectedData.point_of_initiation === 'dynamic' ? (
                                            <Badge variant="purple" size="sm">Dinamis</Badge>
                                        ) : (
                                            <Badge variant="neutral" size="sm">Statis</Badge>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 text-[11px]">
                                        <div>
                                            <span className="text-slate-400 block text-[10px]">Nama Toko / Merchant:</span>
                                            <span className="font-bold text-slate-900 truncate block">
                                                {detectedData.merchant_name || 'Terdeteksi'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-slate-400 block text-[10px]">Kota Toko:</span>
                                            <span className="font-semibold text-slate-800 truncate block">
                                                {detectedData.merchant_city || '-'}
                                            </span>
                                        </div>
                                        <div className="col-span-2">
                                            <span className="text-slate-400 block text-[10px]">NMID (National Merchant ID):</span>
                                            <span className="font-mono font-bold text-violet-700 truncate block">
                                                {detectedData.nmid || 'Terdaftar di ASPI'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ) : null}

                            {errorMessage && (
                                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                                    <AlertCircle className="size-4 shrink-0 mt-0.5" />
                                    <span>{errorMessage}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

