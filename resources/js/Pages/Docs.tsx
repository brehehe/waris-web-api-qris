import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    Copy,
    Check,
    Terminal,
    Key,
    Webhook,
    Smartphone,
    ExternalLink,
    Code2,
    CheckCircle2,
    AlertCircle,
    ArrowRight,
    Shield,
    Sparkles,
    Radio,
    Layers,
    Clock,
    Zap,
    Download,
    FileJson,
    Send
} from 'lucide-react';
import { Button } from '../Components/ui/Button';
import { Badge } from '../Components/ui/Badge';

interface DocsProps {
    base_url: string;
    default_fee: number;
}

type LangTab = 'curl' | 'php' | 'node' | 'python';

interface EndpointParam {
    name: string;
    type: string;
    required: boolean;
    description: string;
    example?: string;
}

interface EndpointDef {
    id: string;
    method: 'GET' | 'POST';
    path: string;
    title: string;
    desc: string;
    feeNote?: string;
    params?: EndpointParam[];
    responses: {
        code: number;
        label: string;
        body: any;
    }[];
    snippets: Record<LangTab, string>;
}

export default function Docs({ base_url, default_fee }: DocsProps) {
    const page = usePage<any>();
    const user = page.props?.auth?.user;
    const portalHref = user ? (user.role === 'admin' ? '/admin/dashboard' : '/dashboard') : '/login';
    const portalLabel = user ? (user.role === 'admin' ? 'Admin Console' : 'Portal Merchant') : 'Masuk Portal';

    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [selectedLang, setSelectedLang] = useState<LangTab>('curl');
    const [webhookLang, setWebhookLang] = useState<'php' | 'node' | 'python'>('php');
    const [activeResponseTabs, setActiveResponseTabs] = useState<Record<string, number>>({});
    const [activeViewMode, setActiveViewMode] = useState<Record<string, 'request' | 'response'>>({});

    const copyToClipboard = (text: string, key: string) => {
        navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const webhookSnippets = {
        php: `<?php
// Endpoint Webhook di Server Merchant Anda
$payload = file_get_contents('php://input');
$signatureHeader = $_SERVER['HTTP_X_WARIS_SIGNATURE'] ?? '';
$secret = 'whsec_YOUR_WEBHOOK_SECRET'; // dari menu Dashboard > Developer

// Verifikasi integritas notifikasi dengan HMAC-SHA256
$expected = hash_hmac('sha256', $payload, $secret);
$cleanSignature = str_starts_with($signatureHeader, 'sha256=') ? substr($signatureHeader, 7) : $signatureHeader;

if (hash_equals($expected, $cleanSignature)) {
    $event = json_decode($payload, true);
    $data = $event['data'] ?? [];
    $referenceId = $data['reference_id'] ?? $data['invoice_number'];
    
    // 1. Validasi nominal dan tandai invoice LUNAS di database toko Anda
    // Order::where('invoice_number', $referenceId)->update(['status' => 'lunas']);

    http_response_code(200);
    echo json_encode(['status' => 'acknowledged', 'message' => 'Payment processed successfully.']);
} else {
    http_response_code(401);
    exit('Invalid signature');
}`,
        node: `// Express.js Webhook Handler
const express = require('express');
const crypto = require('crypto');
const app = express();

// Gunakan raw body buffer untuk verifikasi HMAC
app.post('/api/webhooks/waris', express.raw({ type: 'application/json' }), (req, res) => {
    const signature = req.headers['x-waris-signature'] || '';
    const secret = 'whsec_YOUR_WEBHOOK_SECRET';

    const hmac = crypto.createHmac('sha256', secret);
    const expected = hmac.update(req.body).digest('hex');
    const cleanSignature = signature.startsWith('sha256=') ? signature.slice(7) : signature;

    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(cleanSignature))) {
        const payload = JSON.parse(req.body.toString());
        const { reference_id, amount, status } = payload.data;

        console.log(\`Pesanan \${reference_id} sebesar Rp \${amount} terverifikasi \${status}!\`);
        // Update status order di database...

        return res.status(200).json({ status: 'acknowledged' });
    }

    return res.status(401).send('Invalid signature');
});`,
        python: `# FastAPI / Flask Webhook Handler
from fastapi import FastAPI, Request, HTTPException
import hmac
import hashlib
import json

app = FastAPI()
WEBHOOK_SECRET = "whsec_YOUR_WEBHOOK_SECRET"

@app.post("/api/webhooks/waris")
async def handle_waris_webhook(request: Request):
    raw_body = await request.body()
    signature = request.headers.get("x-waris-signature", "")

    expected = hmac.new(WEBHOOK_SECRET.encode(), raw_body, hashlib.sha256).hexdigest()
    clean_sig = signature[7:] if signature.startswith("sha256=") else signature

    if hmac.compare_digest(expected, clean_sig):
        payload = json.loads(raw_body.decode())
        ref_id = payload["data"]["reference_id"]
        print(f"Transaksi {ref_id} telah LUNAS!")
        # Update database toko Anda...
        return {"status": "acknowledged"}

    raise HTTPException(status_code=401, detail="Invalid signature")`
    };

    const endpoints: EndpointDef[] = [
        {
            id: 'generate-qris',
            method: 'POST',
            path: '/qris/generate',
            title: '1. Generate QRIS Dinamis',
            desc: 'Mengubah QRIS Statis merchant menjadi QRIS Dinamis berstandar EMVCo MPM dengan menyisipkan tag nominal (Tag 54) dan menghitung ulang CRC-16 checksum secara instan.',
            feeNote: `Biaya flat: Rp ${default_fee.toLocaleString('id-ID')} / generate`,
            params: [
                {
                    name: 'amount',
                    type: 'integer',
                    required: true,
                    description: 'Nominal pembayaran yang ingin ditagihkan dalam Rupiah (minimal 1).',
                    example: '75000',
                },
                {
                    name: 'reference_id',
                    type: 'string',
                    required: true,
                    description: 'Nomor referensi atau ID invoice unik dari sistem/toko Anda (maks 100 karakter).',
                    example: 'INV-20261105-001',
                },
                {
                    name: 'qris_code',
                    type: 'string',
                    required: false,
                    description: 'Kode QRIS spesifik toko Anda, atau gunakan "random" untuk auto-rotasi antar QRIS aktif.',
                    example: 'random',
                },
                {
                    name: 'callback_url',
                    type: 'string',
                    required: false,
                    description: 'URL Webhook callback spesifik untuk transaksi ini. Jika diisi, notifikasi sukses akan langsung dikirimkan ke URL ini saat lunas.',
                    example: 'https://tokoanda.com/api/webhooks/waris',
                },
                {
                    name: 'format',
                    type: 'string',
                    required: false,
                    description: 'Format visual barcode: "data_uri" (default base64 svg), "svg", "base64", atau "string".',
                    example: 'data_uri',
                },
            ],
            snippets: {
                curl: `curl -X POST "${base_url}/qris/generate" \\
  -H "X-API-KEY: wrs_live_demo1234567890abcdef" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 75000,
    "reference_id": "INV-20261105-001",
    "qris_code": "random",
    "callback_url": "https://tokoanda.com/api/webhooks/waris",
    "format": "data_uri"
  }'`,
                php: `<?php
$curl = curl_init();

$payload = [
    "amount" => 75000,
    "reference_id" => "INV-20261105-001",
    "qris_code" => "random",
    "callback_url" => "https://tokoanda.com/api/webhooks/waris",
    "format" => "data_uri"
];

curl_setopt_array($curl, [
    CURLOPT_URL => "${base_url}/qris/generate",
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($payload),
    CURLOPT_HTTPHEADER => [
        "X-API-KEY: wrs_live_demo1234567890abcdef",
        "Content-Type: application/json"
    ],
]);

$response = curl_exec($curl);
curl_close($curl);
echo $response;`,
                node: `const axios = require('axios');

async function createDynamicQris() {
  const response = await axios.post('${base_url}/qris/generate', {
    amount: 75000,
    reference_id: 'INV-20261105-001',
    qris_code: 'random',
    callback_url: 'https://tokoanda.com/api/webhooks/waris',
    format: 'data_uri'
  }, {
    headers: {
      'X-API-KEY': 'wrs_live_demo1234567890abcdef',
      'Content-Type': 'application/json'
    }
  });

  console.log(response.data);
}

createDynamicQris();`,
                python: `import requests

url = "${base_url}/qris/generate"
headers = {
    "X-API-KEY": "wrs_live_demo1234567890abcdef",
    "Content-Type": "application/json"
}
payload = {
    "amount": 75000,
    "reference_id": "INV-20261105-001",
    "qris_code": "random",
    "callback_url": "https://tokoanda.com/api/webhooks/waris",
    "format": "data_uri"
}

response = requests.post(url, json=payload, headers=headers)
print(response.json())`,
            },
            responses: [
                {
                    code: 200,
                    label: '200 OK (Berhasil)',
                    body: {
                        success: true,
                        message: 'QRIS Dinamis berhasil di-generate',
                        data: {
                            id: '01a1aaaf-deb1-72c4-bc68-beb7063554bb',
                            reference_id: 'INV-20261105-001',
                            invoice_number: 'INV-20261105-001',
                            order_id: 'INV-20261105-001',
                            qris_code_used: 'QRS-DEMO-01',
                            merchant_name: 'Toko Demo',
                            amount: 75000,
                            fee_charged: default_fee,
                            remaining_balance: 99900,
                            qr_string: '00020101021226660014ID.CO.QRIS.WWW01189360091800000123450215ID10203040506070303UMI51440014ID.CO.QRIS.WWW0215ID10203040506070303UMI5204581253033605405750005802ID5919KOPI NUSANTARA DEMO6013JAKARTA PUSAT61051011062070703A016304C43B',
                            qr_image_data_uri: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmci...',
                            callback_url: 'https://tokoanda.com/api/webhooks/waris',
                            status: 'pending',
                            created_at: '2026-11-05T15:30:00+07:00',
                        },
                    },
                },
                {
                    code: 402,
                    label: '402 Insufficient Balance',
                    body: {
                        success: false,
                        error_code: 'INSUFFICIENT_BALANCE',
                        message: 'Saldo akun Anda tidak mencukupi untuk biaya generate (Biaya: Rp 100). Silakan lakukan topup saldo.',
                        current_balance: 50,
                        required_fee: default_fee,
                    },
                },
            ],
        },
        {
            id: 'check-status',
            method: 'GET',
            path: '/qris/status/{reference_id}',
            title: '2. Cek Status Pembayaran / Invoice',
            desc: 'Membaca status transaksi QRIS secara real-time berdasarkan nomor referensi invoice (reference_id) atau nomor order/trx. Dapat diakses secara publik oleh halaman pelacak pesanan (Track Order) maupun dengan X-API-KEY oleh server backend Anda.',
            feeNote: 'Gratis (Tanpa Biaya)',
            params: [
                {
                    name: 'reference_id',
                    type: 'string',
                    required: true,
                    description: 'Nomor invoice atau reference_id (dapat diletakkan di path URL atau via query parameter ?trx= / ?reference_id=).',
                    example: 'INV-20261105-001',
                },
            ],
            snippets: {
                curl: `curl -X GET "${base_url}/qris/status/INV-20261105-001" \\
  -H "Accept: application/json"

# Atau menggunakan query param:
# curl -X GET "${base_url}/qris/status?trx=INV-20261105-001"`,
                php: `<?php
$referenceId = "INV-20261105-001";
$url = "${base_url}/qris/status/" . urlencode($referenceId);

$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ["Accept: application/json"],
]);

$response = curl_exec($ch);
curl_close($ch);

$result = json_decode($response, true);
if ($result['data']['is_paid'] ?? false) {
    echo "Transaksi LUNAS pada: " . $result['data']['paid_at'];
} else {
    echo "Transaksi masih MENUNGGU PEMBAYARAN.";
}`,
                node: `const axios = require('axios');

async function checkPaymentStatus(referenceId) {
    const res = await axios.get(\`${base_url}/qris/status/\${referenceId}\`);
    if (res.data?.data?.is_paid) {
        console.log('Pesanan LUNAS!', res.data.data.paid_at);
    } else {
        console.log('Menunggu pembayaran...');
    }
}

checkPaymentStatus('INV-20261105-001');`,
                python: `import requests

reference_id = "INV-20261105-001"
url = f"${base_url}/qris/status/{reference_id}"

response = requests.get(url, headers={"Accept": "application/json"})
data = response.json()

if data.get("data", {}).get("is_paid"):
    print("Status: LUNAS pada", data["data"]["paid_at"])
else:
    print("Status: Menunggu Pembayaran")`,
            },
            responses: [
                {
                    code: 200,
                    label: '200 OK (Status Lunas)',
                    body: {
                        success: true,
                        message: 'Transaksi telah LUNAS.',
                        data: {
                            reference_id: 'INV-20261105-001',
                            invoice_number: 'INV-20261105-001',
                            order_id: 'INV-20261105-001',
                            trx: 'INV-20261105-001',
                            amount: 75000,
                            fee_charged: 100,
                            status: 'PAID',
                            status_lower: 'paid',
                            is_paid: true,
                            paid_at: '2026-11-05T15:35:12+07:00',
                            merchant_name: 'Toko Demo',
                            qris_code: 'QRS-DEMO-01',
                            created_at: '2026-11-05T15:30:00+07:00',
                        },
                    },
                },
                {
                    code: 200,
                    label: '200 OK (Status Menunggu)',
                    body: {
                        success: true,
                        message: 'Transaksi menunggu pembayaran.',
                        data: {
                            reference_id: 'INV-20261105-001',
                            invoice_number: 'INV-20261105-001',
                            order_id: 'INV-20261105-001',
                            trx: 'INV-20261105-001',
                            amount: 75000,
                            fee_charged: 100,
                            status: 'PENDING',
                            status_lower: 'pending',
                            is_paid: false,
                            paid_at: null,
                            merchant_name: 'Toko Demo',
                            qris_code: 'QRS-DEMO-01',
                            created_at: '2026-11-05T15:30:00+07:00',
                        },
                    },
                },
                {
                    code: 404,
                    label: '404 Not Found',
                    body: {
                        success: false,
                        error_code: 'TRANSACTION_NOT_FOUND',
                        message: "Transaksi dengan nomor invoice/reference_id 'INV-20261105-001' tidak ditemukan.",
                    },
                },
            ],
        },
        {
            id: 'resend-webhook',
            method: 'POST',
            path: '/transactions/{reference_id}/resend-webhook',
            title: '3. Kirim Ulang Webhook Callback',
            desc: 'Mengantrekan pengiriman ulang notifikasi webhook callback untuk transaksi tertentu yang telah berstatus Lunas. Sangat bermanfaat untuk rekonsiliasi data atau ketika endpoint webhook Anda sempat mengalami downtime saat pembayaran berlangsung.',
            feeNote: 'Gratis (Tanpa Biaya)',
            params: [
                {
                    name: 'reference_id',
                    type: 'string',
                    required: true,
                    description: 'Nomor referensi atau invoice transaksi yang ingin dikirimkan ulang webhook-nya.',
                    example: 'INV-20261105-001',
                },
            ],
            snippets: {
                curl: `curl -X POST "${base_url}/transactions/INV-20261105-001/resend-webhook" \\
  -H "X-API-KEY: wrs_live_demo1234567890abcdef" \\
  -H "Accept: application/json"`,
                php: `<?php
$ch = curl_init("${base_url}/transactions/INV-20261105-001/resend-webhook");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        "X-API-KEY: wrs_live_demo1234567890abcdef",
        "Accept: application/json"
    ],
]);
$res = curl_exec($ch);
curl_close($ch);
echo $res;`,
                node: `const axios = require('axios');

axios.post('${base_url}/transactions/INV-20261105-001/resend-webhook', {}, {
    headers: { 'X-API-KEY': 'wrs_live_demo1234567890abcdef' }
}).then(res => console.log(res.data));`,
                python: `import requests

res = requests.post(
    "${base_url}/transactions/INV-20261105-001/resend-webhook",
    headers={"X-API-KEY": "wrs_live_demo1234567890abcdef"}
)
print(res.json())`,
            },
            responses: [
                {
                    code: 200,
                    label: '200 OK (Queued)',
                    body: {
                        success: true,
                        message: "Webhook untuk transaksi 'INV-20261105-001' telah berhasil diantrekan.",
                        data: {
                            reference_id: 'INV-20261105-001',
                            status: 'PAID',
                            amount: 75000,
                        },
                    },
                },
                {
                    code: 404,
                    label: '404 Not Found',
                    body: {
                        success: false,
                        error_code: 'TRANSACTION_NOT_FOUND',
                        message: "Transaksi 'INV-20261105-001' tidak ditemukan.",
                    },
                },
            ],
        },
        {
            id: 'get-transactions',
            method: 'GET',
            path: '/transactions',
            title: '4. Riwayat Transaksi (Paginated)',
            desc: 'Mengambil riwayat transaksi QRIS merchant yang diurutkan dari yang terbaru, lengkap dengan status pembayaran dan metadata QRIS.',
            feeNote: 'Gratis (Tanpa Biaya)',
            params: [
                {
                    name: 'limit',
                    type: 'integer',
                    required: false,
                    description: 'Jumlah transaksi per halaman (default: 20, maks: 100).',
                    example: '20',
                },
                {
                    name: 'page',
                    type: 'integer',
                    required: false,
                    description: 'Nomor halaman riwayat transaksi.',
                    example: '1',
                },
            ],
            snippets: {
                curl: `curl -X GET "${base_url}/transactions?limit=20&page=1" \\
  -H "X-API-KEY: wrs_live_demo1234567890abcdef"`,
                php: `<?php
$ch = curl_init("${base_url}/transactions?limit=20&page=1");
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ["X-API-KEY: wrs_live_demo1234567890abcdef"],
]);
$res = curl_exec($ch);
curl_close($ch);
echo $res;`,
                node: `const axios = require('axios');

axios.get('${base_url}/transactions?limit=20&page=1', {
    headers: { 'X-API-KEY': 'wrs_live_demo1234567890abcdef' }
}).then(res => console.log(res.data));`,
                python: `import requests

res = requests.get(
    "${base_url}/transactions?limit=20&page=1",
    headers={"X-API-KEY": "wrs_live_demo1234567890abcdef"}
)
print(res.json())`,
            },
            responses: [
                {
                    code: 200,
                    label: '200 OK',
                    body: {
                        success: true,
                        data: [
                            {
                                id: '01a1aaaf-deb1-72c4-bc68-beb7063554bb',
                                reference_id: 'INV-20261105-001',
                                amount: 75000,
                                fee_charged: 100,
                                status: 'paid',
                                paid_at: '2026-11-05T15:35:12+07:00',
                                created_at: '2026-11-05T15:30:00+07:00',
                                customer_qris: {
                                    id: '8a8bc819-21b9-4a0b-932d-209827361845',
                                    qris_code: 'QRS-DEMO-01',
                                    label: 'QRIS Toko Demo',
                                },
                            },
                        ],
                        meta: {
                            current_page: 1,
                            last_page: 1,
                            total: 1,
                        },
                    },
                },
            ],
        },
        {
            id: 'check-balance',
            method: 'GET',
            path: '/account/balance',
            title: '5. Cek Saldo & Fee Aktif',
            desc: 'Mendapatkan sisa saldo deposit merchant, tarif fee aktif per transaksi, dan estimasi sisa kuota generate yang dapat dilakukan.',
            feeNote: 'Gratis (Tanpa Biaya)',
            snippets: {
                curl: `curl -X GET "${base_url}/account/balance" \\
  -H "X-API-KEY: wrs_live_demo1234567890abcdef"`,
                php: `<?php
$curl = curl_init();
curl_setopt_array($curl, [
    CURLOPT_URL => "${base_url}/account/balance",
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ["X-API-KEY: wrs_live_demo1234567890abcdef"],
]);
$response = curl_exec($curl);
curl_close($curl);
echo $response;`,
                node: `const axios = require('axios');

async function getBalance() {
  const res = await axios.get('${base_url}/account/balance', {
    headers: { 'X-API-KEY': 'wrs_live_demo1234567890abcdef' }
  });
  console.log(res.data);
}

getBalance();`,
                python: `import requests

res = requests.get(
    "${base_url}/account/balance",
    headers={"X-API-KEY": "wrs_live_demo1234567890abcdef"}
)
print(res.json())`,
            },
            responses: [
                {
                    code: 200,
                    label: '200 OK',
                    body: {
                        success: true,
                        data: {
                            merchant_id: '01a1aac8-9bd8-7208-8715-f03d3d81f236',
                            merchant_name: 'Budi Santoso',
                            balance: 100000,
                            fee_per_generate: default_fee,
                            estimated_remaining_generations: 1000,
                            active_qris_count: 2,
                        },
                    },
                },
            ],
        },
        {
            id: 'list-qris',
            method: 'GET',
            path: '/qris/list',
            title: '6. Daftar QRIS Terdaftar',
            desc: 'Mengambil daftar seluruh kode QRIS statis yang telah didaftarkan dan aktif pada akun toko Anda.',
            feeNote: 'Gratis (Tanpa Biaya)',
            snippets: {
                curl: `curl -X GET "${base_url}/qris/list" \\
  -H "X-API-KEY: wrs_live_demo1234567890abcdef"`,
                php: `<?php
$curl = curl_init();
curl_setopt_array($curl, [
    CURLOPT_URL => "${base_url}/qris/list",
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ["X-API-KEY: wrs_live_demo1234567890abcdef"],
]);
$response = curl_exec($curl);
curl_close($curl);
echo $response;`,
                node: `const axios = require('axios');

async function getQrisList() {
  const res = await axios.get('${base_url}/qris/list', {
    headers: { 'X-API-KEY': 'wrs_live_demo1234567890abcdef' }
  });
  console.log(res.data);
}

getQrisList();`,
                python: `import requests

res = requests.get(
    "${base_url}/qris/list",
    headers={"X-API-KEY": "wrs_live_demo1234567890abcdef"}
)
print(res.json())`,
            },
            responses: [
                {
                    code: 200,
                    label: '200 OK',
                    body: {
                        success: true,
                        data: [
                            {
                                id: '01a1aaca-ee49-7325-aee4-235586139fb5',
                                qris_code: 'QRS-DEMO-01',
                                label: 'QRIS Toko Utama',
                                merchant_name: 'Toko Demo',
                                nmid: 'ID1020304050607',
                                merchant_city: 'JAKARTA',
                                is_active: true,
                                created_at: '2026-11-05T08:19:48.000000Z',
                            },
                        ],
                    },
                },
            ],
        },
    ];

    return (
        <div className="min-h-dvh bg-white text-slate-900 font-sans selection:bg-violet-600 selection:text-white flex flex-col">
            <Head title="Dokumentasi API RESTful v1.0 - WARIS Gateway" />

            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/" className="flex items-center gap-2.5">
                            <img
                                src="/images/waris-logo.jpg"
                                alt="WARIS"
                                className="size-8 rounded-lg object-cover border border-slate-200 shadow-2xs"
                            />
                            <div className="leading-tight">
                                <span className="font-display font-bold text-slate-900 text-base">WARIS</span>
                                <span className="text-[10px] text-slate-400 font-semibold block uppercase">
                                    Release API v1.0
                                </span>
                            </div>
                        </Link>
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 text-xs font-semibold border border-violet-200/80">
                            <Sparkles className="size-3" />
                            <span>EMVCo MPM Compliant</span>
                        </span>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-2.5">
                        <a
                            href="/downloads/waris-postman-collection.json"
                            download="waris-postman-collection.json"
                            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
                            title="Unduh Postman Collection JSON"
                        >
                            <Download className="size-3.5 text-slate-500" />
                            <span className="hidden sm:inline">Postman</span>
                        </a>
                        <a
                            href="/api/v1/openapi.json"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 transition-colors"
                            title="Lihat Spesifikasi OpenAPI 3.0"
                        >
                            <FileJson className="size-3.5" />
                            <span className="hidden sm:inline">OpenAPI</span>
                        </a>

                        <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

                        <Link href={portalHref}>
                            <Button variant="secondary" size="sm">
                                {portalLabel}
                            </Button>
                        </Link>
                        {user ? (
                            <Link href="/logout" method="post" as="button">
                                <Button variant="outline" size="sm" className="text-slate-600 hover:text-rose-600 border-slate-200">
                                    Keluar
                                </Button>
                            </Link>
                        ) : (
                            <Link href="/register">
                                <Button variant="primary" size="sm">
                                    Daftar Merchant
                                </Button>
                            </Link>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Content Layout Container */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex-1 flex flex-col lg:flex-row gap-8 py-8">
                {/* Sticky Left Navigation Sidebar */}
                <aside className="w-full lg:w-64 shrink-0">
                    <div className="sticky top-24 space-y-6 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2">
                        {/* Group: Panduan Dasar */}
                        <div className="space-y-1.5">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3">
                                PANDUAN DASAR
                            </div>
                            <nav className="space-y-0.5 text-xs font-medium">
                                <a
                                    href="#overview"
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <span>Ikhtisar Platform</span>
                                </a>
                                <a
                                    href="#autentikasi"
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <span>Autentikasi & Header</span>
                                    <Key className="size-3 text-slate-400" />
                                </a>
                            </nav>
                        </div>

                        {/* Group: Endpoints REST */}
                        <div className="space-y-1.5">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3">
                                ENDPOINTS RESTFUL
                            </div>
                            <nav className="space-y-0.5 text-xs font-medium">
                                <a
                                    href="#generate-qris"
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <span className="truncate">1. Generate Dinamis</span>
                                    <span className="text-[10px] font-mono font-bold text-violet-700 bg-violet-50 px-1.5 py-0.5 rounded border border-violet-200">
                                        POST
                                    </span>
                                </a>
                                <a
                                    href="#check-status"
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <span className="truncate">2. Cek Status Invoice</span>
                                    <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                        GET
                                    </span>
                                </a>
                                <a
                                    href="#resend-webhook"
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <span className="truncate">3. Kirim Ulang Webhook</span>
                                    <span className="text-[10px] font-mono font-bold text-violet-700 bg-violet-50 px-1.5 py-0.5 rounded border border-violet-200">
                                        POST
                                    </span>
                                </a>
                                <a
                                    href="#get-transactions"
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <span className="truncate">4. Riwayat Transaksi</span>
                                    <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                        GET
                                    </span>
                                </a>
                                <a
                                    href="#check-balance"
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <span className="truncate">5. Cek Saldo & Fee</span>
                                    <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                        GET
                                    </span>
                                </a>
                                <a
                                    href="#list-qris"
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <span className="truncate">6. Daftar QRIS Toko</span>
                                    <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                        GET
                                    </span>
                                </a>
                            </nav>
                        </div>

                        {/* Group: Integrasi Event & Companion */}
                        <div className="space-y-1.5">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3">
                                EVENT & NOTIFIKASI
                            </div>
                            <nav className="space-y-0.5 text-xs font-medium">
                                <a
                                    href="#webhook"
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <span>Webhook Callback</span>
                                    <Webhook className="size-3 text-slate-400" />
                                </a>
                                <a
                                    href="#listener-android"
                                    className="flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <span>Android Listener HP</span>
                                    <Smartphone className="size-3 text-slate-400" />
                                </a>
                            </nav>
                        </div>

                        {/* Specs & Postman Download Callout */}
                        <div className="p-3.5 rounded-xl bg-violet-50/70 border border-violet-200 text-xs space-y-2">
                            <div className="font-semibold text-violet-900 flex items-center gap-1.5">
                                <FileJson className="size-3.5 text-violet-600" />
                                <span>Spesifikasi API</span>
                            </div>
                            <p className="text-[11px] text-violet-700 leading-relaxed">
                                Unduh koleksi siap pakai untuk pengujian di Postman, Insomnia, atau Swagger:
                            </p>
                            <div className="space-y-1.5 pt-1">
                                <a
                                    href="/downloads/waris-postman-collection.json"
                                    download="waris-postman-collection.json"
                                    className="flex items-center justify-between p-2 rounded-lg bg-white border border-violet-200 font-mono text-[11px] text-slate-800 hover:bg-violet-100/50 transition-colors"
                                >
                                    <span>Postman v2.1</span>
                                    <Download className="size-3 text-slate-400" />
                                </a>
                                <a
                                    href="/api/v1/openapi.json"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center justify-between p-2 rounded-lg bg-white border border-violet-200 font-mono text-[11px] text-slate-800 hover:bg-violet-100/50 transition-colors"
                                >
                                    <span>OpenAPI 3.0</span>
                                    <ExternalLink className="size-3 text-slate-400" />
                                </a>
                            </div>
                        </div>

                        {/* Quick Test Key Callout */}
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                                <Radio className="size-3.5 text-emerald-500 animate-pulse" />
                                <span>Sandbox Demo Key</span>
                            </div>
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                                Gunakan kunci demo sandbox untuk menguji respon API tanpa memotong saldo nyata.
                            </p>
                            <code className="block p-2 rounded bg-white border border-slate-200 font-mono text-[10px] text-slate-700 truncate select-all">
                                wrs_live_demo1234567890abcdef
                            </code>
                        </div>
                    </div>
                </aside>

                {/* Main Documentation Body */}
                <main className="flex-1 min-w-0 space-y-12">
                    {/* Section 1: Overview */}
                    <section id="overview" className="space-y-4">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-slate-600">
                            <span>Gateway REST API v1.0</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-emerald-700 font-semibold">Production Ready</span>
                        </div>

                        <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 tracking-tight">
                            Panduan Integrasi RESTful API WARIS
                        </h1>

                        <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                            WARIS menyediakan endpoint RESTful berkinerja tinggi untuk mengubah QRIS Statis toko (ShopeePay, BCA, Mandiri, BRI, BNI, DANA, GoPay, OVO) menjadi <strong>QRIS Dinamis</strong> secara instan dengan menyisipkan tag nominal EMVCo (Tag 54) dan menghitung ulang nilai checksum CRC-16 otomatis.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Base URL Endpoint
                                </span>
                                <span className="font-mono text-xs font-bold text-slate-900 mt-1 block truncate">
                                    {base_url}
                                </span>
                            </div>
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Format Payload
                                </span>
                                <span className="font-mono text-xs font-bold text-slate-900 mt-1 block">
                                    JSON (application/json)
                                </span>
                            </div>
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Tarif Fee Flat
                                </span>
                                <span className="font-mono text-xs font-bold text-emerald-700 mt-1 block">
                                    Rp {default_fee.toLocaleString('id-ID')} / generate
                                </span>
                            </div>
                        </div>
                    </section>

                    {/* Section 2: Autentikasi & Header */}
                    <section id="autentikasi" className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80 shrink-0">
                                <Key className="size-5" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold font-display text-slate-900">
                                    Autentikasi & Header Wajib
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Permintaan M2M ke API Gateway wajib menyertakan API Key merchant pada header HTTP.
                                </p>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                                    <tr>
                                        <th className="py-2.5 px-3">Header Name</th>
                                        <th className="py-2.5 px-3">Wajib</th>
                                        <th className="py-2.5 px-3">Tipe</th>
                                        <th className="py-2.5 px-3">Keterangan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-mono">
                                    <tr>
                                        <td className="py-3 px-3 font-bold text-violet-700">X-API-KEY</td>
                                        <td className="py-3 px-3">
                                            <Badge variant="success" size="sm">YA</Badge>
                                        </td>
                                        <td className="py-3 px-3 text-slate-500">string</td>
                                        <td className="py-3 px-3 font-sans text-slate-700">
                                            API Key merchant yang diterbitkan di menu Developer (contoh: <code className="text-violet-700">wrs_live_...</code>).
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="py-3 px-3 font-bold text-slate-700">X-API-SECRET</td>
                                        <td className="py-3 px-3">
                                            <Badge variant="neutral" size="sm">OPSIONAL</Badge>
                                        </td>
                                        <td className="py-3 px-3 text-slate-500">string</td>
                                        <td className="py-3 px-3 font-sans text-slate-700">
                                            Secret key merchant untuk verifikasi integritas tambahan (contoh: <code className="text-slate-700">wrs_sec_...</code>).
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="py-3 px-3 font-bold text-slate-700">Content-Type</td>
                                        <td className="py-3 px-3">
                                            <Badge variant="success" size="sm">YA</Badge>
                                        </td>
                                        <td className="py-3 px-3 text-slate-500">string</td>
                                        <td className="py-3 px-3 font-sans text-slate-700">
                                            Wajib bernilai <code className="text-slate-800 font-mono">application/json</code> untuk endpoint dengan method POST.
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Section 3: Interactive Endpoints List */}
                    {endpoints.map((ep) => {
                        const viewMode = activeViewMode[ep.id] || 'request';
                        const activeRespIdx = activeResponseTabs[ep.id] || 0;
                        const currentResp = ep.responses[activeRespIdx] || ep.responses[0];

                        return (
                            <section
                                key={ep.id}
                                id={ep.id}
                                className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6 scroll-mt-24"
                            >
                                <div className="space-y-2 pb-4 border-b border-slate-100">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-2.5">
                                            <span
                                                className={`px-2.5 py-1 rounded-md font-mono text-xs font-bold border ${
                                                    ep.method === 'POST'
                                                        ? 'bg-violet-50 text-violet-700 border-violet-200'
                                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                }`}
                                            >
                                                {ep.method}
                                            </span>
                                            <code className="text-sm sm:text-base font-mono font-bold text-slate-900">
                                                {ep.path}
                                            </code>
                                        </div>
                                        {ep.feeNote && (
                                            <Badge variant="warning" size="sm">
                                                {ep.feeNote}
                                            </Badge>
                                        )}
                                    </div>
                                    <h3 className="text-lg font-bold font-display text-slate-900">
                                        {ep.title}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                        {ep.desc}
                                    </p>
                                </div>

                                {/* Parameters Table */}
                                {ep.params && ep.params.length > 0 && (
                                    <div className="space-y-2.5">
                                        <h4 className="text-xs font-bold font-display text-slate-900 uppercase tracking-wider">
                                            Parameter Request
                                        </h4>
                                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                                            <table className="w-full text-xs text-left">
                                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                                                    <tr>
                                                        <th className="py-2.5 px-3">Field</th>
                                                        <th className="py-2.5 px-3">Tipe</th>
                                                        <th className="py-2.5 px-3">Status</th>
                                                        <th className="py-2.5 px-3">Deskripsi & Contoh</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 font-mono">
                                                    {ep.params.map((param, pIdx) => (
                                                        <tr key={pIdx}>
                                                            <td className="py-2.5 px-3 font-bold text-slate-900">
                                                                {param.name}
                                                            </td>
                                                            <td className="py-2.5 px-3 text-slate-500">
                                                                {param.type}
                                                            </td>
                                                            <td className="py-2.5 px-3">
                                                                <Badge
                                                                    variant={param.required ? 'danger' : 'neutral'}
                                                                    size="sm"
                                                                >
                                                                    {param.required ? 'REQUIRED' : 'OPTIONAL'}
                                                                </Badge>
                                                            </td>
                                                            <td className="py-2.5 px-3 font-sans text-slate-600">
                                                                <div>{param.description}</div>
                                                                {param.example && (
                                                                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                                                        Contoh: <code className="text-violet-700 bg-violet-50 px-1 py-0.2 rounded border border-violet-100">{param.example}</code>
                                                                    </div>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}

                                {/* Code Snippet & Interactive Response Viewer */}
                                <div className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        {/* Toggle Request Code vs Response Mock */}
                                        <div className="inline-flex p-1 bg-slate-100 rounded-lg text-xs font-medium">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setActiveViewMode({
                                                        ...activeViewMode,
                                                        [ep.id]: 'request',
                                                    })
                                                }
                                                className={`px-3 py-1 rounded-md transition-colors ${
                                                    viewMode === 'request'
                                                        ? 'bg-white text-slate-900 shadow-2xs font-bold'
                                                        : 'text-slate-600 hover:text-slate-900'
                                                }`}
                                            >
                                                Contoh Request Code
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setActiveViewMode({
                                                        ...activeViewMode,
                                                        [ep.id]: 'response',
                                                    })
                                                }
                                                className={`px-3 py-1 rounded-md transition-colors ${
                                                    viewMode === 'response'
                                                        ? 'bg-white text-slate-900 shadow-2xs font-bold'
                                                        : 'text-slate-600 hover:text-slate-900'
                                                }`}
                                            >
                                                Contoh Respon Server ({ep.responses.length})
                                            </button>
                                        </div>

                                        {/* Language Tab Selector (Only if in Request Mode) */}
                                        {viewMode === 'request' && (
                                            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-mono">
                                                {(['curl', 'php', 'node', 'python'] as LangTab[]).map((lang) => (
                                                    <button
                                                        key={lang}
                                                        type="button"
                                                        onClick={() => setSelectedLang(lang)}
                                                        className={`px-2.5 py-1 rounded-md transition-colors ${
                                                            selectedLang === lang
                                                                ? 'bg-violet-600 text-white font-bold'
                                                                : 'text-slate-600 hover:text-slate-900'
                                                        }`}
                                                    >
                                                        {lang.toUpperCase()}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Code Block Container */}
                                    <div className="bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-sm">
                                        <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
                                            <div className="flex items-center gap-2">
                                                <Terminal className="size-3.5 text-slate-400" />
                                                <span className="font-mono">
                                                    {viewMode === 'request'
                                                        ? `${selectedLang.toUpperCase()} Snippet`
                                                        : `HTTP Status ${currentResp.code} - ${currentResp.label}`}
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const textToCopy =
                                                        viewMode === 'request'
                                                            ? ep.snippets[selectedLang]
                                                            : JSON.stringify(currentResp.body, null, 2);
                                                    copyToClipboard(textToCopy, `${ep.id}-${viewMode}`);
                                                }}
                                                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-800 transition-colors"
                                            >
                                                {copiedKey === `${ep.id}-${viewMode}` ? (
                                                    <>
                                                        <Check className="size-3.5 text-emerald-400" />
                                                        <span className="text-emerald-400 font-medium">Tersalin</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="size-3.5" />
                                                        <span>Salin</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>

                                        {/* Sub-bar for Response status selection if in response mode */}
                                        {viewMode === 'response' && ep.responses.length > 1 && (
                                            <div className="px-4 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
                                                <span className="text-[10px] text-slate-500 font-semibold uppercase">
                                                    Status:
                                                </span>
                                                {ep.responses.map((resp, rIdx) => (
                                                    <button
                                                        key={rIdx}
                                                        type="button"
                                                        onClick={() =>
                                                            setActiveResponseTabs({
                                                                ...activeResponseTabs,
                                                                [ep.id]: rIdx,
                                                            })
                                                        }
                                                        className={`text-[11px] font-mono px-2 py-0.5 rounded transition-colors ${
                                                            activeRespIdx === rIdx
                                                                ? 'bg-slate-700 text-white font-bold'
                                                                : 'text-slate-400 hover:text-slate-200'
                                                        }`}
                                                    >
                                                        {resp.code} ({resp.label})
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        {/* Code Content Viewer */}
                                        <div className="p-4 overflow-x-auto max-h-[440px] text-xs font-mono leading-relaxed">
                                            {viewMode === 'request' ? (
                                                <pre className="text-slate-200">
                                                    <code>{ep.snippets[selectedLang]}</code>
                                                </pre>
                                            ) : (
                                                <pre className="text-emerald-400">
                                                    <code>{JSON.stringify(currentResp.body, null, 2)}</code>
                                                </pre>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </section>
                        );
                    })}

                    {/* Section: Webhook & Signature Verification */}
                    <section id="webhook" className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6 scroll-mt-24">
                        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                            <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80 shrink-0">
                                <Webhook className="size-5" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold font-display text-slate-900">
                                    Webhook Real-time & Verifikasi HMAC-SHA256
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Ketika transaksi terverifikasi lunas (baik otomatis via notifikasi Android Listener maupun manual), gateway WARIS memicu event HTTP POST seketika ke URL Webhook Anda.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                            {/* Left: Headers & Event Payload Schema */}
                            <div className="xl:col-span-6 space-y-4">
                                <div className="space-y-2">
                                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Header Notifikasi Webhook
                                    </div>
                                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 font-mono text-xs space-y-1.5 text-slate-800">
                                        <div>
                                            <span className="text-slate-400">X-WARIS-Signature:</span>{' '}
                                            <span className="text-violet-700 font-bold">sha256=4f8b2c9d...</span>
                                        </div>
                                        <div>
                                            <span className="text-slate-400">X-WARIS-Event:</span>{' '}
                                            <span className="text-emerald-700 font-bold">payment.received</span>
                                        </div>
                                        <div>
                                            <span className="text-slate-400">Content-Type:</span>{' '}
                                            <span>application/json</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Contoh Payload Event Webhook (JSON)
                                    </div>
                                    <div className="bg-slate-900 rounded-xl p-4 text-xs font-mono text-emerald-400 overflow-x-auto shadow-xs">
                                        <pre>
{`{
  "event": "payment.received",
  "action": "payment.received",
  "timestamp": "2026-11-05T15:20:59+07:00",
  "data": {
    "reference_id": "INV-20261105-001",
    "invoice_number": "INV-20261105-001",
    "order_id": "INV-20261105-001",
    "trx": "INV-20261105-001",
    "qris_code": "QRS-DEMO-01",
    "merchant_name": "Toko Demo",
    "amount": 75000,
    "fee_charged": 100,
    "bank_source": "BCA Mobile",
    "bank_sender": "BCA Mobile",
    "payment_method": "QRIS",
    "status": "PAID",
    "payment_status": "lunas",
    "is_paid": true,
    "paid_at": "2026-11-05T15:20:59+07:00",
    "created_at": "2026-11-05T15:15:00+07:00"
  }
}`}
                                        </pre>
                                    </div>
                                </div>
                            </div>

                            {/* Right: Multi-language Verification Scripts */}
                            <div className="xl:col-span-6 bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-md">
                                <div className="px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
                                    <div className="flex items-center gap-1 text-xs">
                                        {(['php', 'node', 'python'] as const).map((lang) => (
                                            <button
                                                key={lang}
                                                type="button"
                                                onClick={() => setWebhookLang(lang)}
                                                className={`px-2 py-0.5 rounded font-mono ${
                                                    webhookLang === lang
                                                        ? 'bg-violet-600 text-white font-bold'
                                                        : 'text-slate-400 hover:text-white'
                                                }`}
                                            >
                                                {lang === 'node' ? 'Node.js' : lang.toUpperCase()}
                                            </button>
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            copyToClipboard(
                                                webhookSnippets[webhookLang],
                                                `webhook-${webhookLang}`
                                            )
                                        }
                                        className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-800 transition-colors"
                                    >
                                        {copiedKey === `webhook-${webhookLang}` ? (
                                            <>
                                                <Check className="size-3.5 text-emerald-400" />
                                                <span className="text-emerald-400 font-medium">Tersalin</span>
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="size-3.5" />
                                                <span>Salin Script</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                                <div className="p-4 overflow-x-auto text-xs font-mono leading-relaxed text-slate-200 max-h-[460px]">
                                    <pre>
                                        <code>{webhookSnippets[webhookLang]}</code>
                                    </pre>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Section: Android Listener Companion */}
                    <section id="listener-android" className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6 scroll-mt-24">
                        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                            <div className="size-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center border border-violet-200/80 shrink-0">
                                <Smartphone className="size-5" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold font-display text-slate-900">
                                    Android Listener Companion v1.2.0: Deteksi Otomatis Real-time
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Aplikasi pendamping kasir toko berbasis Android yang membaca SMS/notifikasi perbankan secara lokal dan memicu rekonsiliasi seketika.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                <div className="size-7 rounded-lg bg-violet-100 text-violet-700 font-bold flex items-center justify-center text-xs">
                                    1
                                </div>
                                <h4 className="font-semibold text-slate-900 text-xs">
                                    Pairing Kode 6-Karakter
                                </h4>
                                <p className="text-[11px] text-slate-600 leading-relaxed">
                                    Generate kode pairing 6 karakter (misal: <code className="font-mono font-bold text-violet-700">WRS-8921</code>) dari portal merchant, lalu masukkan ke aplikasi Android kasir untuk mengikat lisensi perangkat.
                                </p>
                            </div>

                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                <div className="size-7 rounded-lg bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs">
                                    2
                                </div>
                                <h4 className="font-semibold text-slate-900 text-xs">
                                    Telemetri Sinyal Berkala
                                </h4>
                                <p className="text-[11px] text-slate-600 leading-relaxed">
                                    Perangkat otomatis memancarkan status daya baterai, kekuatan sinyal WiFi/4G (dBm), dan latensi ping ke server WARIS untuk memastikan perangkat selalu online.
                                </p>
                            </div>

                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                <div className="size-7 rounded-lg bg-sky-100 text-sky-700 font-bold flex items-center justify-center text-xs">
                                    3
                                </div>
                                <h4 className="font-semibold text-slate-900 text-xs">
                                    Smart Auto-Reconciliation
                                </h4>
                                <p className="text-[11px] text-slate-600 leading-relaxed">
                                    Setiap ada notifikasi pembayaran masuk (ShopeePay, BCA, Mandiri, BRI, BNI, DANA, GoPay, OVO), parser cerdas mencocokkan nominal dengan tagihan pending dan memicu Webhook.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Footer CTA */}
                    <div className="p-6 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-700 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                        <div className="space-y-1 text-center sm:text-left">
                            <h3 className="font-display font-bold text-base text-white">
                                Siap Mengintegrasikan QRIS Dinamis ke Aplikasi Anda?
                            </h3>
                            <p className="text-xs text-violet-100">
                                Buat akun merchant gratis, dapatkan API Key produksi, dan mulai terima transaksi otomatis.
                            </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <a
                                href="/downloads/waris-postman-collection.json"
                                download="waris-postman-collection.json"
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-violet-950 bg-white hover:bg-violet-50 transition-colors shadow-xs"
                            >
                                <Download className="size-3.5 text-violet-700" />
                                <span>Unduh Postman Collection</span>
                            </a>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
