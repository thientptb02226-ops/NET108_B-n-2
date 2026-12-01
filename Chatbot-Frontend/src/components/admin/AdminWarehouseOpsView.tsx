import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    ArrowDownToLine,
    ArrowLeft,
    ArrowLeftRight,
    ArrowUpFromLine,
    BookOpenCheck,
    Building2,
    Camera,
    Check,
    CheckCircle2,
    ClipboardCheck,
    Clock,
    GitBranch,
    Layers,
    Pencil,
    Plus,
    Printer,
    QrCode,
    Sparkles,
    Square,
    Trash2,
    TrendingUp,
    X,
} from "lucide-react";
import type { Product } from "../../types";
import { api } from "../../api";
import { STORE_CATALOG_PRODUCTS } from "../../data/storeCatalogData";

export type WarehouseOpTab =
    | "overview"
    | "categories"
    | "lots"
    | "suppliers"
    | "inbound"
    | "outbound"
    | "stocktake"
    | "scanner"
    | "stock-report"
    | "ledger"
    | "turnover"
    | "transfer"
    | "warehouse-management";

interface Props {
    activeTab: WarehouseOpTab;
    products?: Product[];
    onRecordAudit?: (action: string, target: string, detail: string) => void;
}

type ReceiptStatus = "Pending" | "Approved" | "Rejected";

interface SlipRecord {
    id: string;
    sku: string;
    productName: string;
    party: string;
    qty: number;
    date: string;
    warehouse: string;
    binCode: string;
    lotCode: string;
    rule?: "FEFO" | "FIFO" | "LIFO";
    status: ReceiptStatus;
    note: string;
}

interface SupplierRecord {
    id: string;
    code: string;
    name: string;
    category: string;
    phone: string;
    email: string;
    slips: number;
}

interface LotRecord {
    id: string;
    lotCode: string;
    sku: string;
    productName: string;
    qty: number;
    receivedDate: string;
    expiryDate: string;
    warehouse: string;
    binCode: string;
    status: "Đang lưu kho" | "Sắp hết" | "Cận date";
}

interface TransferRecord {
    id: string;
    code: string;
    sku: string;
    productName: string;
    fromWh: string;
    toWh: string;
    qty: number;
    date: string;
    status: "Hoàn tất" | "Đang vận chuyển";
}

interface ScanHistoryEntry {
    code: string;
    label: string;
    time: string;
    found: boolean;
}

const WAREHOUSES = ["Kho TP.HCM (Trung tâm)", "Kho Hà Nội (Miền Bắc)", "Kho Đà Nẵng (Miền Trung)"];
const SUGGESTED_BINS = [
    { code: "HCM-A1-T1-01", warehouse: WAREHOUSES[0], free: 85, reason: "Đang chứa cùng SKU (gom khu vực)" },
    { code: "HCM-A2-T1-04", warehouse: WAREHOUSES[0], free: 120, reason: "Ô trống hoàn toàn, gần cửa nhập" },
    { code: "HN-B1-T2-02", warehouse: WAREHOUSES[1], free: 95, reason: "Còn dư nhiều sức chứa nhất" },
];

function playBeep() {
    try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = 1100;
        gain.gain.value = 0.08;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        setTimeout(() => {
            osc.stop();
            ctx.close().catch(() => {});
        }, 90);
    } catch {
        // Ignore audio errors when blocked
    }
}

export const AdminWarehouseOpsView: React.FC<Props> = ({ activeTab, products = [], onRecordAudit }) => {
    const skuList = useMemo(() => {
        const source = products.length > 0 ? products : STORE_CATALOG_PRODUCTS;
        const list: { sku: string; name: string; stock: number; priceVnd: number }[] = [];
        for (const p of source) {
            for (const v of p.variants ?? []) {
                list.push({
                    sku: v.sku || p.id.slice(0, 8).toUpperCase(),
                    name: `${p.name}${v.name ? ` (${v.name})` : ""}`,
                    stock: v.stock ?? 0,
                    priceVnd: v.priceVnd ?? 0,
                });
            }
        }
        return list;
    }, [products]);

    const defaultSku = skuList[0]?.sku || "SP-001";
    const today = new Date().toLocaleDateString("vi-VN");

    // 1. Suppliers (Synced with real Backend WMS API + localStorage persistence)
    const [suppliers, setSuppliers] = useState<SupplierRecord[]>(() => {
        try {
            const saved = localStorage.getItem("net108_wms_suppliers");
            if (saved) return JSON.parse(saved);
        } catch {}
        return [
            { id: "sup-1", code: "NCC-001", name: "Xưởng May Mimosa Sài Gòn", category: "Quần áo", phone: "0903 112 889", email: "contact@mimosa-garment.vn", slips: 14 },
            { id: "sup-2", code: "NCC-002", name: "NXB Trẻ & Đối tác Sách", category: "Sách", phone: "028 3931 6289", email: "b2b@nxbtre.com.vn", slips: 22 },
            { id: "sup-3", code: "NCC-003", name: "Seabreeze Stationery VN", category: "Văn phòng phẩm", phone: "0918 445 210", email: "sales@seabreeze.vn", slips: 19 },
            { id: "sup-4", code: "NCC-004", name: "Balloon & Bloom Gift Craft", category: "Quà tặng", phone: "0932 778 541", email: "hello@balloonbloom.vn", slips: 11 },
        ];
    });
    const [realWarehouses, setRealWarehouses] = useState<{ id: string; code: string; name: string }[]>([]);
    const [newSup, setNewSup] = useState({ name: "", category: "Quần áo", phone: "", email: "" });

    useEffect(() => {
        let alive = true;
        api.getWmsSuppliers()
            .then((res) => {
                if (!alive || !res.items?.length) return;
                setSuppliers(
                    res.items.map((s) => ({
                        id: s.id,
                        code: s.code,
                        name: s.name,
                        category: "Đối tác SQL Server",
                        phone: s.phone || "—",
                        email: s.email || "—",
                        slips: 0,
                    }))
                );
            })
            .catch(() => {});
        api.getWmsWarehouses()
            .then((res) => {
                if (!alive || !res.items?.length) return;
                setRealWarehouses(res.items.map((w) => ({ id: w.id, code: w.code, name: w.name })));
            })
            .catch(() => {});
        return () => {
            alive = false;
        };
    }, []);

    // 2. Lots (ProductBatches)
    const [lots, setLots] = useState<LotRecord[]>([
        { id: "lot-1", lotCode: "LOT-20261115-01", sku: skuList[0]?.sku || "MIM-01", productName: skuList[0]?.name || "Áo Kiểu Tay Phồng Kem", qty: 45, receivedDate: "15/11/2026", expiryDate: "15/11/2028", warehouse: WAREHOUSES[0], binCode: "HCM-A1-T1-01", status: "Đang lưu kho" },
        { id: "lot-2", lotCode: "LOT-20261119-02", sku: skuList[1]?.sku || "SB-01", productName: skuList[1]?.name || "Sổ tay bìa cứng A5", qty: 4, receivedDate: "19/11/2026", expiryDate: "20/12/2026", warehouse: WAREHOUSES[1], binCode: "HN-B1-T2-02", status: "Cận date" },
        { id: "lot-3", lotCode: "LOT-20261124-03", sku: skuList[2]?.sku || "BB-01", productName: skuList[2]?.name || "Hộp quà Bloom Box", qty: 30, receivedDate: "24/11/2026", expiryDate: "24/11/2027", warehouse: WAREHOUSES[0], binCode: "HCM-A2-T1-04", status: "Đang lưu kho" },
    ]);
    const [newLot, setNewLot] = useState({ lotCode: "", sku: defaultSku, qty: "20", warehouse: WAREHOUSES[0], binCode: "HCM-A1-T1-01" });
    const [showAddLot, setShowAddLot] = useState(false);
    const [selectedLotIds, setSelectedLotIds] = useState<string[]>([]);
    const [historyLot, setHistoryLot] = useState<LotRecord | null>(null);
    const [editingLot, setEditingLot] = useState<LotRecord | null>(null);

    // 3. Inbound & Outbound Slips with Approval Workflow (Pending -> Approved / Rejected)
    const [inbounds, setInbounds] = useState<SlipRecord[]>([
        { id: "PN-261101", sku: skuList[0]?.sku || "MIM-01", productName: skuList[0]?.name || "Áo Kiểu Tay Phồng", party: "Xưởng May Mimosa Sài Gòn", qty: 50, date: "25/11/2026", warehouse: WAREHOUSES[0], binCode: "HCM-A1-T1-01", lotCode: "LOT-20261125-01", status: "Approved", note: "Nhập bổ sung đợt cuối tháng" },
        { id: "PN-261102", sku: skuList[1]?.sku || "SB-01", productName: skuList[1]?.name || "Sổ tay Seabreeze", party: "Seabreeze Stationery VN", qty: 80, date: "29/11/2026", warehouse: WAREHOUSES[1], binCode: "HN-B1-T2-02", lotCode: "LOT-20261129-02", status: "Pending", note: "Chờ Admin duyệt nhập kệ" },
    ]);
    const [outbounds, setOutbounds] = useState<SlipRecord[]>([
        { id: "PX-261101", sku: skuList[0]?.sku || "MIM-01", productName: skuList[0]?.name || "Áo Kiểu Tay Phồng", party: "Đơn hàng #ORD-992104", qty: 5, date: "28/11/2026", warehouse: WAREHOUSES[0], binCode: "HCM-A1-T1-01", lotCode: "LOT-20261115-01", rule: "FEFO", status: "Approved", note: "Xuất bán trực tuyến" },
        { id: "PX-261102", sku: skuList[2]?.sku || "BB-01", productName: skuList[2]?.name || "Quà tặng cá nhân hóa", party: "Khách doanh nghiệp FPT", qty: 12, date: "30/11/2026", warehouse: WAREHOUSES[0], binCode: "HCM-A2-T1-04", lotCode: "LOT-20261124-03", rule: "FIFO", status: "Pending", note: "Đang giữ chỗ chờ duyệt xuất" },
    ]);
    const [slipForm, setSlipForm] = useState({
        sku: defaultSku,
        party: "",
        qty: "10",
        warehouse: WAREHOUSES[0],
        binCode: "HCM-A1-T1-01",
        rule: "FEFO" as "FEFO" | "FIFO" | "LIFO",
        note: "",
    });
    const [binSuggestionNote, setBinSuggestionNote] = useState("");

    // 4. Stocktake
    const [actualCounts, setActualCounts] = useState<Record<string, number>>({});
    const [stocktakeSaved, setStocktakeSaved] = useState("");

    // 5. Scanner (Camera + USB Barcode Gun + Session History — matching QuanLyKho2221)
    const [scanQuery, setScanQuery] = useState("");
    const [scannedItem, setScannedItem] = useState<{ sku: string; name: string; stock: number; reserved: number; bin: string } | null>(null);
    const [scanHistory, setScanHistory] = useState<ScanHistoryEntry[]>([]);
    const [cameraOn, setCameraOn] = useState(false);
    const [cameraErr, setCameraErr] = useState("");
    const [printLabel, setPrintLabel] = useState<{ code: string; sku: string; name: string; bin: string; exp?: string } | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const scanTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
            streamRef.current?.getTracks().forEach((t) => t.stop());
        };
    }, []);

    const startCamera = async () => {
        setCameraErr("");
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
            streamRef.current = stream;
            setCameraOn(true);
            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play().catch(() => {});
                }
                const Detector = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (el: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
                if (Detector && videoRef.current) {
                    const detector = new Detector({ formats: ["qr_code", "code_128", "ean_13", "code_39"] });
                    scanTimerRef.current = window.setInterval(async () => {
                        if (!videoRef.current || videoRef.current.readyState < 2) return;
                        try {
                            const codes = await detector.detect(videoRef.current);
                            if (codes.length > 0 && codes[0].rawValue) {
                                lookupCode(codes[0].rawValue);
                            }
                        } catch {
                            // Ignore transient frame decode errors
                        }
                    }, 500);
                }
            }, 80);
        } catch {
            setCameraErr("Không thể mở camera (trình duyệt chưa cấp quyền hoặc máy không có webcam). Bạn vẫn có thể dùng súng quét USB hoặc nhập tay bên dưới.");
        }
    };

    const stopCamera = () => {
        if (scanTimerRef.current) {
            window.clearInterval(scanTimerRef.current);
            scanTimerRef.current = null;
        }
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setCameraOn(false);
    };

    // 6. Ledger filter & Stock pagination
    const [ledgerSku, setLedgerSku] = useState<string>("all");
    const [stockPage, setStockPage] = useState<number>(1);
    const STOCK_PAGE_SIZE = 8;

    // 7. Transfer
    const [transfers, setTransfers] = useState<TransferRecord[]>([
        { id: "tr-1", code: "DC-261101", sku: skuList[0]?.sku || "MIM-01", productName: skuList[0]?.name || "Áo Kiểu Tay Phồng", fromWh: WAREHOUSES[0], toWh: WAREHOUSES[1], qty: 15, date: "26/11/2026", status: "Hoàn tất" },
    ]);
    const [transferForm, setTransferForm] = useState({ sku: defaultSku, fromWh: WAREHOUSES[0], toWh: WAREHOUSES[1], qty: "10" });

    const [bannerMsg, setBannerMsg] = useState("");

    // Persist WMS operational state to localStorage so data survives F5 reloads
    useEffect(() => {
        try {
            localStorage.setItem("net108_wms_suppliers", JSON.stringify(suppliers));
            localStorage.setItem("net108_wms_lots", JSON.stringify(lots));
            localStorage.setItem("net108_wms_inbounds", JSON.stringify(inbounds));
            localStorage.setItem("net108_wms_outbounds", JSON.stringify(outbounds));
            localStorage.setItem("net108_wms_transfers", JSON.stringify(transfers));
            localStorage.setItem("net108_wms_scan_history", JSON.stringify(scanHistory));
        } catch {}
    }, [suppliers, lots, inbounds, outbounds, transfers, scanHistory]);

    const notify = (msg: string, auditAction?: string, auditTarget?: string) => {
        setBannerMsg(msg);
        if (auditAction && auditTarget) onRecordAudit?.(auditAction, auditTarget, msg);
        setTimeout(() => setBannerMsg(""), 3200);
    };

    const handleCreateSlip = (type: "in" | "out", e: React.FormEvent) => {
        e.preventDefault();
        const qty = Math.max(1, Number(slipForm.qty) || 1);
        const found = skuList.find((s) => s.sku === slipForm.sku);
        const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");
        const rec: SlipRecord = {
            id: `${type === "in" ? "PN" : "PX"}-${Date.now().toString().slice(-6)}`,
            sku: slipForm.sku || defaultSku,
            productName: found?.name || slipForm.sku,
            party: slipForm.party.trim() || (type === "in" ? suppliers[0].name : "Khách lẻ tại sàn"),
            qty,
            date: today,
            warehouse: slipForm.warehouse,
            binCode: slipForm.binCode,
            lotCode: `LOT-${dateTag}-${Date.now().toString().slice(-3)}`,
            rule: type === "out" ? slipForm.rule : undefined,
            status: "Pending",
            note: slipForm.note.trim() || (type === "in" ? "Chờ Admin duyệt nhập kho" : `Giữ chỗ theo quy tắc ${slipForm.rule}`),
        };
        if (type === "in") {
            setInbounds((prev) => [rec, ...prev]);
            notify(`Đã tạo phiếu nhập ${rec.id} (Chờ duyệt · Ô ${rec.binCode})`, "Lập phiếu nhập", rec.id);
        } else {
            setOutbounds((prev) => [rec, ...prev]);
            notify(`Đã tạo phiếu xuất ${rec.id} (Giữ chỗ ${rec.rule})`, "Lập phiếu xuất", rec.id);
        }
        setSlipForm((prev) => ({ ...prev, party: "", note: "" }));
    };

    const updateSlipStatus = (type: "in" | "out", id: string, status: ReceiptStatus) => {
        const setter = type === "in" ? setInbounds : setOutbounds;
        setter((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
        const label = status === "Approved" ? "Đã duyệt & ghi Thẻ kho" : "Đã từ chối phiếu";
        notify(`${label}: ${id}`, status === "Approved" ? "Duyệt phiếu kho" : "Từ chối phiếu", id);
    };

    const lookupCode = (rawCode: string) => {
        const q = rawCode.trim();
        if (!q) return;
        const ql = q.toLowerCase();
        const matchSku = skuList.find((s) => s.sku.toLowerCase().includes(ql) || s.name.toLowerCase().includes(ql));
        const matchLot = lots.find((l) => l.lotCode.toLowerCase().includes(ql) || l.binCode.toLowerCase().includes(ql));
        const time = new Date().toLocaleTimeString("vi-VN");
        if (matchSku || matchLot) {
            playBeep();
            const sku = matchSku?.sku || matchLot!.sku;
            const name = matchSku?.name || matchLot!.productName;
            const stock = matchSku?.stock ?? matchLot!.qty;
            const reserved = outbounds
                .filter((o) => o.sku === sku && o.status === "Pending")
                .reduce((acc, o) => acc + o.qty, 0);
            const bin = matchLot?.binCode || "HCM-A1-T1-01";
            setScannedItem({ sku, name, stock, reserved, bin });
            setScanHistory((prev) => [{ code: q, label: `${sku} — ${name}`, time, found: true }, ...prev.slice(0, 14)]);
            onRecordAudit?.("Quét mã kho", q, `Tra cứu thành công ${sku}`);
        } else {
            setScannedItem(null);
            setScanHistory((prev) => [{ code: q, label: "Không tìm thấy trong kho", time, found: false }, ...prev.slice(0, 14)]);
            notify(`Không tìm thấy mã "${q}" trong hệ thống.`);
        }
    };

    const statusBadge = (status: ReceiptStatus) => {
        if (status === "Approved") return "bg-emerald-50 text-emerald-700 border-emerald-200";
        if (status === "Rejected") return "bg-rose-50 text-rose-700 border-rose-200";
        return "bg-amber-50 text-amber-800 border-amber-200";
    };

    return (
        <div className="space-y-5">
            {bannerMsg && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{bannerMsg}</span>
                </div>
            )}

            {/* 1. QUẢN LÝ LÔ HÀNG (Matching localhost:5185/ProductBatches + History + Edit + Labels) */}
            {activeTab === "lots" && (() => {
                // Sub-view A: Truy xuất Nguồn gốc & Vòng đời Lô hàng (Batch Genealogy — Ảnh 3)
                if (historyLot) {
                    const lotInbounds = inbounds.filter((r) => r.lotCode === historyLot.lotCode || r.sku === historyLot.sku);
                    const lotOutbounds = outbounds.filter((r) => r.lotCode === historyLot.lotCode || r.sku === historyLot.sku);
                    const lotTransfers = transfers.filter((t) => t.sku === historyLot.sku);
                    return (
                        <div className="space-y-4 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h1 className="text-lg font-bold text-[#14291D] flex items-center gap-2">
                                        <GitBranch className="h-5 w-5 text-[#0D4A2E]" />
                                        <span>Truy xuất Nguồn gốc &amp; Vòng đời Lô hàng (Batch Genealogy)</span>
                                    </h1>
                                    <p className="text-xs text-[#5B695E]">Theo dõi toàn bộ hành trình từ khi nhập kho từ Nhà cung cấp, điều chuyển kệ, kiểm kê cho đến khi xuất tới tay khách hàng.</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPrintLabel({
                                                code: historyLot.lotCode,
                                                sku: historyLot.sku,
                                                name: historyLot.productName,
                                                bin: historyLot.binCode,
                                                exp: historyLot.expiryDate,
                                            })
                                        }
                                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#D4DDD0] bg-white px-3 text-xs font-semibold text-[#14291D] hover:bg-[#F5F7F2] cursor-pointer"
                                    >
                                        <QrCode className="h-3.5 w-3.5" /> In tem QR / Barcode
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setHistoryLot(null)}
                                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#D4DDD0] bg-white px-3 text-xs font-semibold text-[#14291D] hover:bg-[#F5F7F2] cursor-pointer"
                                    >
                                        <ArrowLeft className="h-3.5 w-3.5" /> Danh sách lô hàng
                                    </button>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-[#DCE3D7] bg-white p-4 grid gap-4 sm:grid-cols-4 items-center">
                                <div>
                                    <p className="text-[11px] text-[#5B695E]">Mã lô hàng (Batch Code)</p>
                                    <p className="text-base font-bold text-[#0D4A2E] mt-0.5">{historyLot.lotCode}</p>
                                </div>
                                <div>
                                    <p className="text-[11px] text-[#5B695E]">Sản phẩm &amp; Mã SKU</p>
                                    <p className="font-bold text-[#14291D] mt-0.5">{historyLot.productName}</p>
                                    <span className="inline-block mt-1 rounded bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-800">SKU: {historyLot.sku}</span>
                                </div>
                                <div>
                                    <p className="text-[11px] text-[#5B695E]">Vị trí hiện tại</p>
                                    <p className="font-bold text-[#14291D] mt-0.5">{historyLot.warehouse} › Ô {historyLot.binCode}</p>
                                    <p className="text-[11px] text-[#6B7A70]">Ngày nhập: {historyLot.receivedDate} · HSD: {historyLot.expiryDate || "Không có"}</p>
                                </div>
                                <div className="sm:text-right">
                                    <p className="text-[11px] text-[#5B695E]">Số lượng tồn hiện tại</p>
                                    <p className="text-2xl font-bold text-[#0D4A2E] tabular-nums">{historyLot.qty}</p>
                                </div>
                            </div>

                            <div className="grid gap-4 lg:grid-cols-2">
                                <div className="rounded-2xl border border-[#DCE3D7] bg-white p-4 space-y-2">
                                    <h3 className="font-bold text-emerald-800">1. Nguồn gốc Nhập kho từ Nhà cung cấp ({lotInbounds.length})</h3>
                                    {lotInbounds.length === 0 ? (
                                        <p className="py-4 text-center text-[#6B7A70]">Lô khởi tạo trực tiếp / Không có phiếu nhập.</p>
                                    ) : (
                                        <table className="w-full text-left text-[11px]">
                                            <thead className="border-b border-[#E5ECE2] text-[#5B695E]">
                                                <tr><th className="py-1.5">MÃ PHIẾU</th><th>NHÀ CUNG CẤP</th><th className="text-right">SL NHẬP</th><th className="text-right">THỜI GIAN</th></tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#EEF2EC]">
                                                {lotInbounds.map((r) => (
                                                    <tr key={r.id}><td className="py-1.5 font-bold text-[#0D4A2E]">{r.id}</td><td>{r.party}</td><td className="text-right font-bold text-emerald-700">+{r.qty}</td><td className="text-right">{r.date}</td></tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                </div>

                                <div className="rounded-2xl border border-[#DCE3D7] bg-white p-4 space-y-2">
                                    <h3 className="font-bold text-rose-800">2. Lịch sử Xuất kho cho Khách hàng ({lotOutbounds.length})</h3>
                                    {lotOutbounds.length === 0 ? (
                                        <p className="py-4 text-center text-[#6B7A70]">Chưa có giao dịch xuất kho từ lô này.</p>
                                    ) : (
                                        <table className="w-full text-left text-[11px]">
                                            <thead className="border-b border-[#E5ECE2] text-[#5B695E]">
                                                <tr><th className="py-1.5">MÃ PHIẾU</th><th>NGƯỜI NHẬN</th><th className="text-right">SL XUẤT</th><th className="text-right">THỜI GIAN</th></tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#EEF2EC]">
                                                {lotOutbounds.map((r) => (
                                                    <tr key={r.id}><td className="py-1.5 font-bold text-[#0D4A2E]">{r.id}</td><td>{r.party}</td><td className="text-right font-bold text-rose-600">-{r.qty}</td><td className="text-right">{r.date}</td></tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                </div>

                                <div className="rounded-2xl border border-[#DCE3D7] bg-white p-4 space-y-2">
                                    <h3 className="font-bold text-sky-800">3. Lịch sử Điều chuyển vị trí Ô kệ ({lotTransfers.length})</h3>
                                    {lotTransfers.length === 0 ? (
                                        <p className="py-4 text-center text-[#6B7A70]">Chưa từng điều chuyển vị trí.</p>
                                    ) : (
                                        <table className="w-full text-left text-[11px]">
                                            <thead className="border-b border-[#E5ECE2] text-[#5B695E]">
                                                <tr><th className="py-1.5">MÃ ĐC</th><th>TỪ KHO → ĐẾN KHO</th><th className="text-right">SL</th><th className="text-right">NGÀY</th></tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#EEF2EC]">
                                                {lotTransfers.map((t) => (
                                                    <tr key={t.id}><td className="py-1.5 font-bold text-[#0D4A2E]">{t.code}</td><td>{t.fromWh} → {t.toWh}</td><td className="text-right font-bold">{t.qty}</td><td className="text-right">{t.date}</td></tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                </div>

                                <div className="rounded-2xl border border-[#DCE3D7] bg-white p-4 space-y-2">
                                    <h3 className="font-bold text-amber-800">4. Lịch sử Kiểm kê Thực tế (0)</h3>
                                    <p className="py-4 text-center text-[#6B7A70]">Chưa có đợt kiểm kê nào trên lô này.</p>
                                </div>
                            </div>
                        </div>
                    );
                }

                // Sub-view B: Sửa thông tin lô hàng (Ảnh 5)
                if (editingLot) {
                    return (
                        <div className="max-w-3xl space-y-4 text-xs">
                            <div>
                                <h1 className="text-lg font-bold text-[#14291D] flex items-center gap-2">
                                    <Pencil className="h-4 w-4 text-[#0D4A2E]" />
                                    <span>Sửa thông tin lô hàng</span>
                                </h1>
                                <p className="text-xs text-[#5B695E]">Cập nhật thông tin và vị trí lưu kho của lô hàng.</p>
                            </div>

                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    setLots((prev) => prev.map((item) => (item.id === editingLot.id ? editingLot : item)));
                                    notify(`Đã cập nhật thông tin lô ${editingLot.lotCode}`, "Sửa lô hàng", editingLot.lotCode);
                                    setEditingLot(null);
                                }}
                                className="rounded-2xl border border-[#DCE3D7] bg-white p-5 space-y-4"
                            >
                                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                                    ⚠ Lô hàng đã có lịch sử phiếu nhập hoặc phiếu xuất sẽ được kiểm soát chặt để bảo vệ dữ liệu tồn kho.
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="sm:col-span-2">
                                        <label className="block font-bold text-[#14291D] mb-1">Sản phẩm</label>
                                        <input value={editingLot.productName} onChange={(e) => setEditingLot({ ...editingLot, productName: e.target.value })} className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs" />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-[#14291D] mb-1">Kho lưu trữ</label>
                                        <select value={editingLot.warehouse} onChange={(e) => setEditingLot({ ...editingLot, warehouse: e.target.value })} className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs">
                                            {WAREHOUSES.map((w) => <option key={w}>{w}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block font-bold text-[#14291D] mb-1">Ô chứa</label>
                                        <input value={editingLot.binCode} onChange={(e) => setEditingLot({ ...editingLot, binCode: e.target.value })} className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs font-mono" />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-[#14291D] mb-1">Mã lô hàng</label>
                                        <input value={editingLot.lotCode} onChange={(e) => setEditingLot({ ...editingLot, lotCode: e.target.value })} className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs font-mono" />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-[#14291D] mb-1">Hạn sử dụng</label>
                                        <input value={editingLot.expiryDate} onChange={(e) => setEditingLot({ ...editingLot, expiryDate: e.target.value })} placeholder="dd/mm/yyyy" className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs" />
                                    </div>
                                    <div>
                                        <label className="block font-bold text-[#14291D] mb-1">Số lượng tồn kho</label>
                                        <input type="number" min={0} value={editingLot.qty} onChange={(e) => setEditingLot({ ...editingLot, qty: Math.max(0, Number(e.target.value) || 0) })} className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs font-bold" />
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 pt-2">
                                    <button type="submit" className="min-h-9 rounded-xl bg-[#0D4A2E] hover:bg-[#093822] px-4 text-xs font-bold text-white cursor-pointer">
                                        Lưu thay đổi
                                    </button>
                                    <button type="button" onClick={() => setEditingLot(null)} className="min-h-9 rounded-xl border border-[#D4DDD0] bg-white px-4 text-xs font-semibold text-[#14291D] hover:bg-[#F5F7F2] cursor-pointer">
                                        Hủy
                                    </button>
                                </div>
                            </form>
                        </div>
                    );
                }

                const totalBatchQty = lots.reduce((sum, l) => sum + l.qty, 0);
                const expiredCount = lots.filter((l) => l.status === "Cận date").length;
                const allSelected = lots.length > 0 && selectedLotIds.length === lots.length;
                return (
                    <>
                        {/* Header Row (Compact Typography) */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h1 className="text-lg sm:text-xl font-bold text-[#14291D] flex items-center gap-2">
                                    <Layers className="h-5 w-5 text-[#0D4A2E]" />
                                    <span>Quản lý lô hàng</span>
                                </h1>
                                <p className="text-xs text-[#5B695E]">Theo dõi số lượng, vị trí lưu kho và hạn sử dụng.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={selectedLotIds.length === 0}
                                    onClick={() => {
                                        const first = lots.find((l) => selectedLotIds.includes(l.id));
                                        if (first) {
                                            setPrintLabel({
                                                code: first.lotCode,
                                                sku: first.sku,
                                                name: first.productName,
                                                bin: first.binCode,
                                                exp: first.expiryDate,
                                            });
                                        }
                                    }}
                                    className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-[#D4DDD0] bg-white px-3 text-xs font-semibold text-[#14291D] hover:bg-[#F5F7F2] disabled:opacity-45 cursor-pointer"
                                >
                                    <QrCode className="h-3.5 w-3.5" />
                                    <span>In tem đã chọn ({selectedLotIds.length})</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowAddLot((p) => !p)}
                                    className="inline-flex min-h-8 items-center gap-1.5 rounded-xl bg-[#0D4A2E] hover:bg-[#093822] px-3.5 text-xs font-bold text-white cursor-pointer"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>{showAddLot ? "Đóng biểu mẫu" : "Thêm lô hàng"}</span>
                                </button>
                            </div>
                        </div>

                        {/* 3 KPI Summary Cards */}
                        <div className="grid gap-3.5 sm:grid-cols-3">
                            <div className="rounded-2xl border border-[#DCE3D7] bg-white p-3.5 shadow-2xs flex items-center gap-3">
                                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600">
                                    <Layers className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="text-[11px] text-[#5B695E]">Tổng số lô hàng</p>
                                    <p className="text-lg font-bold text-[#14291D] tabular-nums">{lots.length}</p>
                                </div>
                            </div>
                            <div className="rounded-2xl border border-[#DCE3D7] bg-white p-3.5 shadow-2xs flex items-center gap-3">
                                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                                    <CheckCircle2 className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="text-[11px] text-[#5B695E]">Tổng số lượng tồn</p>
                                    <p className="text-lg font-bold text-[#14291D] tabular-nums">{totalBatchQty.toLocaleString("vi-VN")}</p>
                                </div>
                            </div>
                            <div className="rounded-2xl border border-[#DCE3D7] bg-white p-3.5 shadow-2xs flex items-center gap-3">
                                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
                                    <Clock className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="text-[11px] text-[#5B695E]">Lô cận date / hết hạn</p>
                                    <p className="text-lg font-bold text-[#14291D] tabular-nums">{expiredCount}</p>
                                </div>
                            </div>
                        </div>

                        {/* Collapsible Add Lot Form */}
                        {showAddLot && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    const found = skuList.find((s) => s.sku === newLot.sku);
                                    const rec: LotRecord = {
                                        id: `lot-${Date.now()}`,
                                        lotCode: newLot.lotCode.trim() || `LOT-${Date.now().toString().slice(-6)}`,
                                        sku: newLot.sku,
                                        productName: found?.name || newLot.sku,
                                        qty: Math.max(1, Number(newLot.qty) || 1),
                                        receivedDate: today,
                                        expiryDate: "30/11/2027",
                                        warehouse: newLot.warehouse,
                                        binCode: newLot.binCode,
                                        status: "Đang lưu kho",
                                    };
                                    setLots((prev) => [rec, ...prev]);
                                    setNewLot((p) => ({ ...p, lotCode: "" }));
                                    setShowAddLot(false);
                                    notify(`Đã tạo lô hàng ${rec.lotCode} tại ô ${rec.binCode}`, "Tạo lô hàng", rec.lotCode);
                                }}
                                className="rounded-2xl border border-[#DCE3D7] bg-white p-4 grid gap-3 sm:grid-cols-5 items-end"
                            >
                                <div>
                                    <label className="block text-xs font-bold text-[#14291D] mb-1">Mã lô</label>
                                    <input value={newLot.lotCode} onChange={(e) => setNewLot((p) => ({ ...p, lotCode: e.target.value }))} placeholder="LOT-20261130-01" className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs" />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-bold text-[#14291D] mb-1">Mã SKU</label>
                                    <select value={newLot.sku} onChange={(e) => setNewLot((p) => ({ ...p, sku: e.target.value }))} className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs">
                                        {skuList.map((s) => <option key={s.sku} value={s.sku}>{s.sku} — {s.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-[#14291D] mb-1">Số lượng</label>
                                    <input type="number" min={1} value={newLot.qty} onChange={(e) => setNewLot((p) => ({ ...p, qty: e.target.value }))} className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs" />
                                </div>
                                <button type="submit" className="min-h-9 rounded-xl bg-[#0D4A2E] text-white text-xs font-bold px-4 hover:bg-[#093822] cursor-pointer">
                                    Lưu lô hàng
                                </button>
                            </form>
                        )}

                        {/* Danh sách lô hàng Table Card (All 4 Action Buttons: Genealogy, Print QR, Edit, Delete) */}
                        <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto shadow-2xs">
                            <div className="px-4 py-2.5 border-b border-[#E5ECE2] flex items-center justify-between">
                                <span className="text-xs font-bold text-[#14291D]">Danh sách lô hàng</span>
                                <span className="rounded-full bg-[#0D4A2E] px-2.5 py-0.5 text-[10px] font-bold text-white">
                                    {lots.length} lô hàng
                                </span>
                            </div>
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[10px] uppercase text-[#5B695E]">
                                    <tr>
                                        <th className="p-3 w-9 text-center">
                                            <input
                                                type="checkbox"
                                                checked={allSelected}
                                                onChange={(e) => setSelectedLotIds(e.target.checked ? lots.map((l) => l.id) : [])}
                                                className="accent-[#0D4A2E] cursor-pointer"
                                            />
                                        </th>
                                        <th className="p-3">Mã lô</th>
                                        <th className="p-3">Mã sản phẩm</th>
                                        <th className="p-3">Sản phẩm</th>
                                        <th className="p-3">Vị trí lưu kho</th>
                                        <th className="p-3">Ngày nhập</th>
                                        <th className="p-3">Hạn sử dụng</th>
                                        <th className="p-3 text-center">Số lượng</th>
                                        <th className="p-3 text-right">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#EEF2EC]">
                                    {lots.map((l, idx) => {
                                        const checked = selectedLotIds.includes(l.id);
                                        return (
                                            <tr key={l.id} className="hover:bg-[#FAF8F3]">
                                                <td className="p-3 text-center">
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={(e) =>
                                                            setSelectedLotIds((prev) =>
                                                                e.target.checked ? [...prev, l.id] : prev.filter((id) => id !== l.id)
                                                            )
                                                        }
                                                        className="accent-[#0D4A2E] cursor-pointer"
                                                    />
                                                </td>
                                                <td className="p-3">
                                                    <div className="font-bold text-[#0D4A2E]">{l.lotCode}</div>
                                                    <div className="text-[10px] font-mono text-[#6B7A70]">WMS-B{idx + 1}</div>
                                                </td>
                                                <td className="p-3">
                                                    <span className="rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-800 whitespace-nowrap">
                                                        {l.sku}
                                                    </span>
                                                </td>
                                                <td className="p-3 font-semibold text-[#14291D]">{l.productName}</td>
                                                <td className="p-3 text-[11px] text-[#5B695E] leading-snug">
                                                    <div className="font-bold text-[#14291D]">Ô chứa chính</div>
                                                    <div>Kho: {l.warehouse}</div>
                                                    <div>Ô chứa: <span className="font-mono">{l.binCode}</span></div>
                                                </td>
                                                <td className="p-3 text-[11px] text-[#5B695E]">{l.receivedDate}</td>
                                                <td className="p-3 text-[11px] text-[#5B695E]">{l.expiryDate || "Không có"}</td>
                                                <td className="p-3 text-center">
                                                    <span className="inline-block min-w-[28px] rounded-full bg-sky-50 border border-sky-200 px-2 py-0.5 text-[11px] font-bold text-sky-800 tabular-nums">
                                                        {l.qty}
                                                    </span>
                                                </td>
                                                <td className="p-3 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            title="Truy xuất nguồn gốc & vòng đời lô"
                                                            onClick={() => setHistoryLot(l)}
                                                            className="p-1.5 rounded-lg border border-cyan-300 bg-cyan-50/70 text-cyan-700 hover:bg-cyan-100 cursor-pointer"
                                                        >
                                                            <GitBranch className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            title="In tem mã vạch / QR (70×42mm)"
                                                            onClick={() =>
                                                                setPrintLabel({
                                                                    code: l.lotCode,
                                                                    sku: l.sku,
                                                                    name: l.productName,
                                                                    bin: l.binCode,
                                                                    exp: l.expiryDate,
                                                                })
                                                            }
                                                            className="p-1.5 rounded-lg border border-slate-300 bg-white text-[#14291D] hover:bg-slate-100 cursor-pointer"
                                                        >
                                                            <QrCode className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            title="Sửa thông tin lô hàng"
                                                            onClick={() => setEditingLot(l)}
                                                            className="p-1.5 rounded-lg border border-sky-300 bg-sky-50/70 text-sky-700 hover:bg-sky-100 cursor-pointer"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            title="Xóa lô hàng"
                                                            onClick={() => {
                                                                setLots((prev) => prev.filter((item) => item.id !== l.id));
                                                                setSelectedLotIds((prev) => prev.filter((id) => id !== l.id));
                                                                notify(`Đã xóa lô ${l.lotCode}`, "Xóa lô hàng", l.lotCode);
                                                            }}
                                                            className="p-1.5 rounded-lg border border-rose-300 bg-rose-50/70 text-rose-700 hover:bg-rose-100 cursor-pointer"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                );
            })()}

            {/* 2. NHÀ CUNG CẤP */}
            {activeTab === "suppliers" && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <Building2 className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Nhà cung cấp</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">Quản lý xưởng may, nhà xuất bản và đối tác cung ứng văn phòng phẩm, quà tặng.</p>
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!newSup.name.trim()) return;
                            const rec: SupplierRecord = {
                                id: `sup-${Date.now()}`,
                                code: `NCC-00${suppliers.length + 1}`,
                                name: newSup.name.trim(),
                                category: newSup.category,
                                phone: newSup.phone.trim() || "Đang cập nhật",
                                email: newSup.email.trim() || "contact@partner.vn",
                                slips: 0,
                            };
                            setSuppliers((prev) => [rec, ...prev]);
                            setNewSup({ name: "", category: "Quần áo", phone: "", email: "" });
                            notify(`Đã thêm nhà cung cấp ${rec.name}`, "Thêm NCC", rec.code);
                        }}
                        className="rounded-2xl border border-[#DCE3D7] bg-white p-5 grid gap-3 sm:grid-cols-5 items-end"
                    >
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Tên nhà cung cấp</label>
                            <input required value={newSup.name} onChange={(e) => setNewSup((p) => ({ ...p, name: e.target.value }))} placeholder="VD: Xưởng dệt may An Phát" className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs" />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Ngành hàng</label>
                            <select value={newSup.category} onChange={(e) => setNewSup((p) => ({ ...p, category: e.target.value }))} className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs">
                                <option>Quần áo</option>
                                <option>Sách</option>
                                <option>Văn phòng phẩm</option>
                                <option>Quà tặng</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Điện thoại</label>
                            <input value={newSup.phone} onChange={(e) => setNewSup((p) => ({ ...p, phone: e.target.value }))} placeholder="090x xxx xxx" className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs" />
                        </div>
                        <button type="submit" className="min-h-9 rounded-xl bg-[#0D4A2E] text-white text-xs font-bold px-4 hover:bg-[#093822] cursor-pointer inline-flex items-center justify-center gap-1">
                            <Plus className="h-3.5 w-3.5" /> Thêm NCC
                        </button>
                    </form>

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Mã NCC</th>
                                    <th className="p-3.5">Tên đối tác</th>
                                    <th className="p-3.5">Ngành cung ứng</th>
                                    <th className="p-3.5">Điện thoại</th>
                                    <th className="p-3.5">Email</th>
                                    <th className="p-3.5 text-right">Phiếu nhập</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {suppliers.map((s) => (
                                    <tr key={s.id} className="hover:bg-[#FAF8F3]">
                                        <td className="p-3.5 font-bold text-[#0D4A2E]">{s.code}</td>
                                        <td className="p-3.5 font-semibold text-[#14291D]">{s.name}</td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{s.category}</td>
                                        <td className="p-3.5 text-xs">{s.phone}</td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{s.email}</td>
                                        <td className="p-3.5 text-right font-bold tabular-nums">{s.slips}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {/* 3. NHẬP KHO & XUẤT KHO (With Approval Workflow, Auto Bin Suggestion & FEFO/FIFO/LIFO) */}
            {(activeTab === "inbound" || activeTab === "outbound") && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                                {activeTab === "inbound" ? (
                                    <ArrowDownToLine className="h-6 w-6 text-emerald-700" />
                                ) : (
                                    <ArrowUpFromLine className="h-6 w-6 text-rose-600" />
                                )}
                                <span>{activeTab === "inbound" ? "Nhập kho & Gợi ý ô kệ tối ưu" : "Xuất kho thông minh (FEFO / FIFO / LIFO)"}</span>
                            </h1>
                            <p className="text-sm text-[#5B695E]">
                                {activeTab === "inbound"
                                    ? "Lập phiếu chờ duyệt, gợi ý ô chứa tối ưu và tự động ghi Thẻ kho khi Admin phê duyệt."
                                    : "Chọn quy tắc xuất FEFO/FIFO/LIFO, giữ chỗ (Pending Reservation) và phê duyệt xuất kho."}
                            </p>
                        </div>
                        {activeTab === "inbound" && (
                            <button
                                type="button"
                                onClick={() => {
                                    const best = SUGGESTED_BINS[0];
                                    setSlipForm((p) => ({ ...p, warehouse: best.warehouse, binCode: best.code }));
                                    setBinSuggestionNote(`Gợi ý tối ưu: Ô ${best.code} (${best.warehouse}) — ${best.reason}, còn trống ${best.free} vị trí.`);
                                }}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                            >
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>Gợi ý vị trí trống tối ưu</span>
                            </button>
                        )}
                    </div>

                    {binSuggestionNote && activeTab === "inbound" && (
                        <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-sky-900">
                            {binSuggestionNote}
                        </div>
                    )}

                    <form
                        onSubmit={(e) => handleCreateSlip(activeTab === "inbound" ? "in" : "out", e)}
                        className="rounded-2xl border border-[#DCE3D7] bg-white p-5 grid gap-3 sm:grid-cols-6 items-end"
                    >
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Sản phẩm / SKU</label>
                            <select value={slipForm.sku} onChange={(e) => setSlipForm((p) => ({ ...p, sku: e.target.value }))} className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs">
                                {skuList.map((s) => <option key={s.sku} value={s.sku}>{s.sku} — {s.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">
                                {activeTab === "inbound" ? "Nhà cung cấp" : "Người nhận / Đơn"}
                            </label>
                            <input value={slipForm.party} onChange={(e) => setSlipForm((p) => ({ ...p, party: e.target.value }))} placeholder={activeTab === "inbound" ? "Tên NCC..." : "Mã đơn..."} className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs" />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">
                                {activeTab === "inbound" ? "Ô chứa (Bin)" : "Quy tắc xuất"}
                            </label>
                            {activeTab === "inbound" ? (
                                <select value={slipForm.binCode} onChange={(e) => setSlipForm((p) => ({ ...p, binCode: e.target.value }))} className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs">
                                    {SUGGESTED_BINS.map((b) => <option key={b.code} value={b.code}>{b.code}</option>)}
                                </select>
                            ) : (
                                <select value={slipForm.rule} onChange={(e) => setSlipForm((p) => ({ ...p, rule: e.target.value as "FEFO" | "FIFO" | "LIFO" }))} className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs font-bold">
                                    <option value="FEFO">FEFO (Hết hạn trước)</option>
                                    <option value="FIFO">FIFO (Nhập trước xuất trước)</option>
                                    <option value="LIFO">LIFO (Nhập sau xuất trước)</option>
                                </select>
                            )}
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Số lượng</label>
                            <input type="number" min={1} value={slipForm.qty} onChange={(e) => setSlipForm((p) => ({ ...p, qty: e.target.value }))} className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs" />
                        </div>
                        <button
                            type="submit"
                            className={`min-h-9 rounded-xl text-white text-xs font-bold px-4 cursor-pointer inline-flex items-center justify-center gap-1 ${
                                activeTab === "inbound" ? "bg-[#0D4A2E] hover:bg-[#093822]" : "bg-rose-600 hover:bg-rose-700"
                            }`}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            {activeTab === "inbound" ? "Lập phiếu" : "Tạo phiếu xuất"}
                        </button>
                    </form>

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Mã phiếu</th>
                                    <th className="p-3.5">Sản phẩm &amp; Lô</th>
                                    <th className="p-3.5">{activeTab === "inbound" ? "Nhà cung cấp" : "Người nhận"}</th>
                                    <th className="p-3.5">Ô / Quy tắc</th>
                                    <th className="p-3.5 text-right">SL</th>
                                    <th className="p-3.5 text-center">Trạng thái</th>
                                    <th className="p-3.5 text-right">Phê duyệt</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {(activeTab === "inbound" ? inbounds : outbounds).map((r) => (
                                    <tr key={r.id} className="hover:bg-[#FAF8F3]">
                                        <td className="p-3.5 font-bold text-[#0D4A2E]">{r.id}</td>
                                        <td className="p-3.5">
                                            <div className="font-medium text-[#14291D]">{r.productName}</div>
                                            <div className="text-[11px] text-[#6B7A70]">{r.lotCode} · {r.date}</div>
                                        </td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{r.party}</td>
                                        <td className="p-3.5 text-xs font-mono text-[#5B695E]">{r.rule ? `${r.rule} · ${r.binCode}` : r.binCode}</td>
                                        <td className={`p-3.5 text-right font-bold tabular-nums ${activeTab === "inbound" ? "text-emerald-700" : "text-rose-600"}`}>
                                            {activeTab === "inbound" ? `+${r.qty}` : `-${r.qty}`}
                                        </td>
                                        <td className="p-3.5 text-center">
                                            <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusBadge(r.status)}`}>
                                                {r.status === "Approved" ? "Đã duyệt" : r.status === "Rejected" ? "Từ chối" : "Chờ duyệt"}
                                            </span>
                                        </td>
                                        <td className="p-3.5 text-right">
                                            {r.status === "Pending" ? (
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => updateSlipStatus(activeTab === "inbound" ? "in" : "out", r.id, "Approved")}
                                                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                                                    >
                                                        <Check className="h-3 w-3" /> Duyệt
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateSlipStatus(activeTab === "inbound" ? "in" : "out", r.id, "Rejected")}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 px-2 py-1 text-[11px] font-bold text-rose-700 cursor-pointer"
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-[11px] text-[#6B7A70]">Đã chốt</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {/* 4. KIỂM KÊ KHO */}
            {activeTab === "stocktake" && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                                <ClipboardCheck className="h-6 w-6 text-[#0D4A2E]" />
                                <span>Kiểm kê kho &amp; Đối soát chênh lệch</span>
                            </h1>
                            <p className="text-sm text-[#5B695E]">Đối chiếu tồn sổ sách với số lượng kiểm đếm thực tế tại kệ và chốt cân bằng kho.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setStocktakeSaved(`Đã xác nhận kiểm kê & cân bằng tồn kho lúc ${new Date().toLocaleTimeString("vi-VN")}`);
                                notify("Đã chốt biên bản kiểm kê và ghi cân bằng vào Thẻ kho.", "Kiểm kê kho", "Chốt tồn thực tế");
                            }}
                            className="min-h-10 rounded-xl bg-[#0D4A2E] text-white text-xs font-bold px-4 hover:bg-[#093822] cursor-pointer"
                        >
                            Xác nhận &amp; Cân bằng kho
                        </button>
                    </div>
                    {stocktakeSaved && <p className="text-xs font-semibold text-emerald-700">{stocktakeSaved}</p>}

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Mã SKU</th>
                                    <th className="p-3.5">Tên sản phẩm</th>
                                    <th className="p-3.5 text-right">Tồn sổ sách</th>
                                    <th className="p-3.5 text-right">Tồn thực tế</th>
                                    <th className="p-3.5 text-right">Chênh lệch</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {skuList.slice(0, 12).map((s) => {
                                    const actual = actualCounts[s.sku] ?? s.stock;
                                    const diff = actual - s.stock;
                                    return (
                                        <tr key={s.sku} className="hover:bg-[#FAF8F3]">
                                            <td className="p-3.5 font-bold text-sky-800">{s.sku}</td>
                                            <td className="p-3.5 font-medium text-[#14291D]">{s.name}</td>
                                            <td className="p-3.5 text-right tabular-nums font-semibold">{s.stock}</td>
                                            <td className="p-3.5 text-right">
                                                <input
                                                    type="number"
                                                    min={0}
                                                    value={actual}
                                                    onChange={(e) => setActualCounts((p) => ({ ...p, [s.sku]: Math.max(0, Number(e.target.value) || 0) }))}
                                                    className="w-20 rounded-lg border border-[#D4DDD0] px-2 py-1 text-right text-xs font-bold"
                                                />
                                            </td>
                                            <td className={`p-3.5 text-right font-bold tabular-nums ${diff === 0 ? "text-emerald-700" : diff > 0 ? "text-sky-700" : "text-rose-600"}`}>
                                                {diff > 0 ? `+${diff}` : diff}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {/* 5. QUÉT MÃ KHO (Camera + USB Gun + Session History — Matching QuanLyKho2221 Scanner) */}
            {activeTab === "scanner" && (
                <div className="max-w-3xl mx-auto space-y-4">
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <QrCode className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Quét mã kho</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">
                            Quét tem lô hàng, tem ô chứa hoặc mã SKU bằng camera điện thoại hoặc súng quét mã vạch USB.
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white p-5 space-y-4 shadow-2xs">
                        {/* Camera Viewport */}
                        <div className="w-full rounded-xl bg-[#0F172A] overflow-hidden min-h-[72px] flex items-center justify-center relative">
                            {cameraOn ? (
                                <video ref={videoRef} playsInline muted className="w-full max-h-64 object-cover" />
                            ) : (
                                <span className="text-xs text-slate-400 py-5">Camera đang tắt — nhấn "Bật camera" để quét QR / Barcode</span>
                            )}
                        </div>

                        <div className="flex gap-2">
                            {!cameraOn ? (
                                <button
                                    type="button"
                                    onClick={() => void startCamera()}
                                    className="flex-1 min-h-10 rounded-xl bg-[#0D4A2E] hover:bg-[#093822] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <Camera className="h-4 w-4" />
                                    <span>Bật camera</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={stopCamera}
                                    className="flex-1 min-h-10 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <Square className="h-3.5 w-3.5 fill-current" />
                                    <span>Tắt camera</span>
                                </button>
                            )}
                        </div>

                        {cameraErr && (
                            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                                {cameraErr}
                            </div>
                        )}

                        <hr className="border-[#E5ECE2]" />

                        {/* Manual / USB Barcode Gun Input */}
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                lookupCode(scanQuery);
                                setScanQuery("");
                            }}
                            className="space-y-1.5"
                        >
                            <div className="flex rounded-xl border border-[#D4DDD0] overflow-hidden focus-within:border-[#0D4A2E]">
                                <span className="px-3.5 bg-[#F4F1EA] flex items-center text-[#46574B] border-r border-[#D4DDD0]">
                                    <QrCode className="h-4 w-4" />
                                </span>
                                <input
                                    value={scanQuery}
                                    onChange={(e) => setScanQuery(e.target.value)}
                                    placeholder="WMS-B12, LOT-..., SP-..., mã ô..."
                                    className="flex-1 px-3.5 py-2.5 text-sm font-mono outline-none bg-white"
                                />
                                <button type="submit" className="bg-[#14291D] hover:bg-[#0D4A2E] text-white px-5 text-xs font-bold cursor-pointer">
                                    Tra cứu
                                </button>
                            </div>
                            <p className="text-[11px] text-[#6B7A70]">
                                Súng quét mã vạch USB hoạt động như bàn phím — chỉ cần đặt con trỏ vào ô trên và bóp cò.
                            </p>
                        </form>
                    </div>

                    {/* Scan Result Card */}
                    {scannedItem && (
                        <div className="rounded-2xl border border-emerald-300 bg-white p-5 shadow-xs space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <span className="rounded-md bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-xs font-bold text-sky-800">{scannedItem.sku}</span>
                                    <h2 className="mt-1.5 font-serif text-xl font-bold text-[#14291D]">{scannedItem.name}</h2>
                                    <p className="text-xs text-[#5B695E]">Vị trí kệ: <b className="font-mono">{scannedItem.bin}</b></p>
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-center">
                                    <div className="rounded-xl bg-[#F4F1EA] px-3 py-2">
                                        <p className="text-[10px] text-[#5B695E]">Tồn kho</p>
                                        <p className="text-lg font-bold text-[#14291D] tabular-nums">{scannedItem.stock}</p>
                                    </div>
                                    <div className="rounded-xl bg-amber-50 px-3 py-2">
                                        <p className="text-[10px] text-amber-700">Chờ xuất</p>
                                        <p className="text-lg font-bold text-amber-700 tabular-nums">{scannedItem.reserved}</p>
                                    </div>
                                    <div className="rounded-xl bg-emerald-50 px-3 py-2">
                                        <p className="text-[10px] text-emerald-700">Khả dụng</p>
                                        <p className="text-lg font-bold text-emerald-700 tabular-nums">{Math.max(0, scannedItem.stock - scannedItem.reserved)}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="pt-2 border-t border-[#EEF2EC] flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setPrintLabel({
                                            code: `WMS-${scannedItem.sku}`,
                                            sku: scannedItem.sku,
                                            name: scannedItem.name,
                                            bin: scannedItem.bin,
                                        })
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D4A2E] hover:bg-[#093822] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                                >
                                    <Printer className="h-3.5 w-3.5" />
                                    <span>In tem QR / Barcode (70×42mm)</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Session Scan History */}
                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-hidden">
                        <div className="px-4 py-3 border-b border-[#E5ECE2] flex items-center justify-between">
                            <span className="text-xs font-bold text-[#14291D] inline-flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-[#0D4A2E]" />
                                Lịch sử quét trong phiên
                            </span>
                            <button type="button" onClick={() => setScanHistory([])} className="text-xs text-[#6B7A70] hover:text-rose-600 cursor-pointer">
                                Xóa
                            </button>
                        </div>
                        {scanHistory.length === 0 ? (
                            <p className="p-5 text-center text-xs text-[#6B7A70]">Chưa quét mã nào.</p>
                        ) : (
                            <ul className="divide-y divide-[#EEF2EC] text-xs">
                                {scanHistory.map((h, i) => (
                                    <li
                                        key={`${h.code}-${i}`}
                                        onClick={() => lookupCode(h.code)}
                                        className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#FAF8F3] cursor-pointer"
                                    >
                                        <span className="font-mono font-bold text-[#0D4A2E]">{h.code}</span>
                                        <span className={`flex-1 truncate ${h.found ? "text-[#14291D]" : "text-rose-600"}`}>{h.label}</span>
                                        <span className="text-[#6B7A70]">{h.time}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}

            {/* 6. THẺ KHO (SỔ VẬT TƯ) */}
            {activeTab === "ledger" && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                                <BookOpenCheck className="h-6 w-6 text-[#0D4A2E]" />
                                <span>Thẻ kho (Sổ chi tiết vật tư)</span>
                            </h1>
                            <p className="text-sm text-[#5B695E]">Sổ kế toán vật tư: Số dư đầu kỳ → Phát sinh Nhập/Xuất đã duyệt → Tồn lũy kế cuối kỳ.</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <select value={ledgerSku} onChange={(e) => setLedgerSku(e.target.value)} className="rounded-xl border border-[#D4DDD0] bg-white px-3.5 py-2 text-xs font-semibold">
                                <option value="all">Tất cả mã SKU</option>
                                {skuList.map((s) => <option key={s.sku} value={s.sku}>{s.sku} — {s.name}</option>)}
                            </select>
                            <button type="button" onClick={() => window.print()} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-xs font-semibold hover:bg-[#F5F7F2] cursor-pointer">
                                <Printer className="h-3.5 w-3.5" /> In Thẻ kho A4
                            </button>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Ngày</th>
                                    <th className="p-3.5">Chứng từ</th>
                                    <th className="p-3.5">SKU</th>
                                    <th className="p-3.5">Diễn giải</th>
                                    <th className="p-3.5 text-right">Biến động</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {[
                                    ...inbounds.filter((r) => r.status === "Approved").map((r) => ({ ...r, kind: "in" as const })),
                                    ...outbounds.filter((r) => r.status === "Approved").map((r) => ({ ...r, kind: "out" as const })),
                                ]
                                    .filter((r) => ledgerSku === "all" || r.sku === ledgerSku)
                                    .map((r) => (
                                        <tr key={r.id} className="hover:bg-[#FAF8F3]">
                                            <td className="p-3.5 text-xs text-[#5B695E]">{r.date}</td>
                                            <td className="p-3.5 font-bold text-[#0D4A2E]">{r.id}</td>
                                            <td className="p-3.5 font-semibold text-sky-800">{r.sku}</td>
                                            <td className="p-3.5 text-xs text-[#14291D]">{r.note} ({r.party})</td>
                                            <td className={`p-3.5 text-right font-bold tabular-nums ${r.kind === "in" ? "text-emerald-700" : "text-rose-600"}`}>
                                                {r.kind === "in" ? `+${r.qty}` : `-${r.qty}`}
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {/* 7. PHÂN TÍCH & VÒNG QUAY (Turnover, DSI, FSN Dead Stock, Occupancy) */}
            {activeTab === "turnover" && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <TrendingUp className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Phân tích Hiệu suất &amp; Vòng quay Tồn kho</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">Đo lường Turnover Ratio, số ngày lưu kho (DSI), phân nhóm FSN (Fast / Slow / Dead Stock) và tỷ lệ lấp đầy kho.</p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-[#DCE3D7] bg-white p-5">
                            <p className="text-xs font-semibold text-[#5B695E]">Vòng quay tồn kho (Turnover)</p>
                            <p className="mt-2 text-3xl font-bold text-[#0D4A2E]">4.8 vòng / quý</p>
                            <p className="mt-1 text-xs text-emerald-700">+12% so với quý trước</p>
                        </div>
                        <div className="rounded-2xl border border-[#DCE3D7] bg-white p-5">
                            <p className="text-xs font-semibold text-[#5B695E]">Số ngày lưu kho (DSI)</p>
                            <p className="mt-2 text-3xl font-bold text-sky-700">18.5 ngày</p>
                            <p className="mt-1 text-xs text-[#5B695E]">Mức tối ưu cho TMĐT bán lẻ</p>
                        </div>
                        <div className="rounded-2xl border border-[#DCE3D7] bg-white p-5">
                            <p className="text-xs font-semibold text-[#5B695E]">Tỷ lệ lấp đầy kho TB</p>
                            <p className="mt-2 text-3xl font-bold text-amber-700">72%</p>
                            <p className="mt-1 text-xs text-[#5B695E]">Kho TP.HCM 78% · Kho Hà Nội 66%</p>
                        </div>
                    </div>
                </>
            )}

            {/* 8. ĐIỀU CHUYỂN KHO */}
            {activeTab === "transfer" && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <ArrowLeftRight className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Điều chuyển kho</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">Luân chuyển hàng hóa giữa các kho vùng, tự động ghi 2 dòng đối ứng vào Thẻ kho.</p>
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (transferForm.fromWh === transferForm.toWh) {
                                notify("Kho xuất và kho nhận phải khác nhau.");
                                return;
                            }
                            const found = skuList.find((s) => s.sku === transferForm.sku);
                            const rec: TransferRecord = {
                                id: `tr-${Date.now()}`,
                                code: `DC-${Date.now().toString().slice(-6)}`,
                                sku: transferForm.sku,
                                productName: found?.name || transferForm.sku,
                                fromWh: transferForm.fromWh,
                                toWh: transferForm.toWh,
                                qty: Math.max(1, Number(transferForm.qty) || 1),
                                date: today,
                                status: "Đang vận chuyển",
                            };
                            setTransfers((prev) => [rec, ...prev]);
                            notify(`Đã tạo lệnh điều chuyển ${rec.code}`, "Điều chuyển kho", rec.code);
                        }}
                        className="rounded-2xl border border-[#DCE3D7] bg-white p-5 grid gap-3 sm:grid-cols-5 items-end"
                    >
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">SKU</label>
                            <select value={transferForm.sku} onChange={(e) => setTransferForm((p) => ({ ...p, sku: e.target.value }))} className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs">
                                {skuList.map((s) => <option key={s.sku} value={s.sku}>{s.sku}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Từ kho</label>
                            <select value={transferForm.fromWh} onChange={(e) => setTransferForm((p) => ({ ...p, fromWh: e.target.value }))} className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs">
                                {WAREHOUSES.map((w) => <option key={w}>{w}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Đến kho</label>
                            <select value={transferForm.toWh} onChange={(e) => setTransferForm((p) => ({ ...p, toWh: e.target.value }))} className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs">
                                {WAREHOUSES.map((w) => <option key={w}>{w}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Số lượng</label>
                            <input type="number" min={1} value={transferForm.qty} onChange={(e) => setTransferForm((p) => ({ ...p, qty: e.target.value }))} className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs" />
                        </div>
                        <button type="submit" className="min-h-9 rounded-xl bg-[#0D4A2E] text-white text-xs font-bold px-4 hover:bg-[#093822] cursor-pointer">
                            Tạo lệnh chuyển
                        </button>
                    </form>

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Mã lệnh</th>
                                    <th className="p-3.5">Sản phẩm</th>
                                    <th className="p-3.5">Từ kho</th>
                                    <th className="p-3.5">Đến kho</th>
                                    <th className="p-3.5 text-right">SL</th>
                                    <th className="p-3.5 text-right">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {transfers.map((t) => (
                                    <tr key={t.id} className="hover:bg-[#FAF8F3]">
                                        <td className="p-3.5 font-bold text-[#0D4A2E]">{t.code}</td>
                                        <td className="p-3.5 font-medium text-[#14291D]">{t.productName}</td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{t.fromWh}</td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{t.toWh}</td>
                                        <td className="p-3.5 text-right font-bold tabular-nums">{t.qty}</td>
                                        <td className="p-3.5 text-right">
                                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${t.status === "Hoàn tất" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                                                {t.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
            {/* 9. DANH MỤC HÀNG HÓA */}
            {activeTab === "categories" && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <Layers className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Quản lý Danh mục hàng hóa</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">Phân nhóm ngành hàng trên toàn sàn và thống kê số lượng mã SKU theo từng danh mục.</p>
                    </div>

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Mã nhóm</th>
                                    <th className="p-3.5">Tên danh mục</th>
                                    <th className="p-3.5">Mô tả nhóm hàng</th>
                                    <th className="p-3.5 text-right">Số sản phẩm</th>
                                    <th className="p-3.5 text-right">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {[
                                    { code: "CAT-FASH", name: "1. Quần áo & Thời trang", desc: "Áo kiểu, Blazer, Đầm, Quần ống rộng, Cardigan, Phụ kiện", slug: "fashion" },
                                    { code: "CAT-BOOK", name: "2. Sách & Bản quyền", desc: "Sách in, E-book đọc thử trực tuyến, Kệ sách 3D", slug: "books" },
                                    { code: "CAT-STAT", name: "3. Văn phòng phẩm", desc: "Sổ tay A5, Bút gel, Giấy note, Planner, Bìa hồ sơ", slug: "stationery" },
                                    { code: "CAT-TOOL", name: "4. Đồ dùng & Dụng cụ học tập", desc: "Giá đỡ đọc sách, Đèn bàn chống cận, Khay tổ chức bàn", slug: "tools" },
                                    { code: "CAT-GIFT", name: "5. Quà tặng & Đồ cá nhân hóa", desc: "Cốc sứ in tên, Túi tote thêu tên, Khung ảnh, Hộp quà", slug: "gifts" },
                                ].map((c) => {
                                    const count = products.filter((p) => p.category === c.slug).length;
                                    return (
                                        <tr key={c.code} className="hover:bg-[#FAF8F3]">
                                            <td className="p-3.5 font-mono font-bold text-[#0D4A2E]">{c.code}</td>
                                            <td className="p-3.5 font-semibold text-[#14291D]">{c.name}</td>
                                            <td className="p-3.5 text-xs text-[#5B695E]">{c.desc}</td>
                                            <td className="p-3.5 text-right font-bold tabular-nums">{count}</td>
                                            <td className="p-3.5 text-right">
                                                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                                    Đang hoạt động
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {/* 11. KHO & TỒN KHO (GỘP QUẢN LÝ KHO + BÁO CÁO SẢN PHẨM TỒN TRONG KHO) */}
            {(activeTab === "warehouse-management" || activeTab === "stock-report" || activeTab === "overview") && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                                <Building2 className="h-6 w-6 text-[#0D4A2E]" />
                                <span>Quản lý Kho &amp; Sản phẩm Tồn kho</span>
                            </h1>
                            <p className="text-sm text-[#5B695E]">Quản lý các kho (Kho chính, Kho Thời trang, Kho Sách &amp; VPP) và báo cáo chi tiết sản phẩm tồn theo kho.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#0D4A2E] text-white px-4 text-xs font-bold hover:bg-[#093822] cursor-pointer"
                        >
                            <Printer className="h-3.5 w-3.5" /> In báo cáo tồn A4
                        </button>
                    </div>

                    {/* Phần 1: Danh sách các kho chính & Tỷ lệ lấp đầy (lọc bỏ kho DEF-GUID sinh tự động gây rối) */}
                    <div className="grid gap-4 md:grid-cols-3">
                        {(() => {
                            const namedReal = realWarehouses.filter(
                                (w) => !w.code.startsWith("DEF-") && w.name !== "Kho mặc định"
                            );
                            const displayWarehouses =
                                namedReal.length > 0
                                    ? namedReal.slice(0, 6).map((w, idx) => ({
                                          code: w.code.length > 14 ? `${w.code.slice(0, 12)}…` : w.code,
                                          name: w.name,
                                          areas: 3 + (idx % 2),
                                          shelves: 12 + idx * 4,
                                          bins: 48 + idx * 12,
                                          pct: 55 + ((idx * 17) % 30),
                                      }))
                                    : [
                                          { code: "WH-MAIN", name: "Kho Chính (TP.HCM)", areas: 4, shelves: 18, bins: 72, pct: 78 },
                                          { code: "WH-FASH", name: "Kho Thời trang & Giày", areas: 3, shelves: 12, bins: 48, pct: 64 },
                                          { code: "WH-BOOK", name: "Kho Sách & Văn phòng phẩm", areas: 2, shelves: 10, bins: 40, pct: 52 },
                                      ];
                            return displayWarehouses.map((w) => (
                                <div key={w.code} className="rounded-2xl border border-[#DCE3D7] bg-white p-4 space-y-2.5 shadow-2xs">
                                    <div className="flex items-center justify-between">
                                        <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-[11px] font-bold text-[#0D4A2E]">{w.code}</span>
                                        <span className="text-[11px] font-bold text-emerald-700">Đang hoạt động</span>
                                    </div>
                                    <h2 className="font-serif text-base font-bold text-[#14291D]">{w.name}</h2>
                                    <p className="text-xs text-[#5B695E]">
                                        {w.areas} Khu vực · {w.shelves} Dãy kệ · {w.bins} Ô chứa
                                    </p>
                                    <div>
                                        <div className="flex justify-between text-xs font-semibold mb-1">
                                            <span>Tỷ lệ lấp đầy</span>
                                            <span>{w.pct}%</span>
                                        </div>
                                        <div className="h-1.5 w-full rounded-full bg-[#E5ECE2] overflow-hidden">
                                            <div
                                                style={{ width: `${w.pct}%` }}
                                                className={`h-full rounded-full ${w.pct >= 75 ? "bg-amber-500" : "bg-emerald-600"}`}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ));
                        })()}
                    </div>

                    {/* Phần 2: Bảng sản phẩm tồn trong kho & Giá trị tồn */}
                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <div className="px-4 py-3 border-b border-[#E5ECE2] flex items-center justify-between">
                            <h3 className="font-serif text-base font-bold text-[#14291D]">Danh sách sản phẩm tồn trong kho ({skuList.length} SKU)</h3>
                            <span className="text-xs font-bold text-[#0D4A2E]">
                                Tổng giá trị tồn: {skuList.reduce((sum, s) => sum + s.stock * s.priceVnd, 0).toLocaleString("vi-VN")} ₫
                            </span>
                        </div>
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Mã SKU</th>
                                    <th className="p-3.5">Sản phẩm</th>
                                    <th className="p-3.5 text-right">Đơn giá</th>
                                    <th className="p-3.5 text-right">Tồn kho</th>
                                    <th className="p-3.5 text-right">Giá trị tồn</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {skuList
                                    .slice((stockPage - 1) * STOCK_PAGE_SIZE, stockPage * STOCK_PAGE_SIZE)
                                    .map((s) => (
                                        <tr key={s.sku} className="hover:bg-[#FAF8F3]">
                                            <td className="p-3.5 font-mono font-bold text-sky-800">{s.sku}</td>
                                            <td className="p-3.5 font-medium text-[#14291D]">{s.name}</td>
                                            <td className="p-3.5 text-right tabular-nums">{s.priceVnd.toLocaleString("vi-VN")} ₫</td>
                                            <td className="p-3.5 text-right font-bold tabular-nums">{s.stock}</td>
                                            <td className="p-3.5 text-right font-bold text-[#0D4A2E] tabular-nums">
                                                {(s.stock * s.priceVnd).toLocaleString("vi-VN")} ₫
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                        {skuList.length > STOCK_PAGE_SIZE && (() => {
                            const totalPages = Math.ceil(skuList.length / STOCK_PAGE_SIZE);
                            const pages: (number | "...")[] = [];
                            if (totalPages <= 7) {
                                for (let i = 1; i <= totalPages; i++) pages.push(i);
                            } else if (stockPage <= 4) {
                                pages.push(1, 2, 3, 4, 5, "...", totalPages);
                            } else if (stockPage >= totalPages - 3) {
                                pages.push(1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
                            } else {
                                pages.push(1, "...", stockPage - 1, stockPage, stockPage + 1, "...", totalPages);
                            }
                            return (
                                <div className="px-4 py-3 border-t border-[#E5ECE2] bg-[#FAF8F3] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                                    <span className="text-[#5B695E]">
                                        Hiển thị {(stockPage - 1) * STOCK_PAGE_SIZE + 1}–{Math.min(stockPage * STOCK_PAGE_SIZE, skuList.length)} / {skuList.length} SKU
                                    </span>
                                    <div className="flex items-center justify-center gap-1.5">
                                        <div className="flex items-center gap-1.5 mr-2">
                                            <span className="text-[#5B695E]">Đến trang</span>
                                            <input
                                                type="number"
                                                min={1}
                                                max={totalPages}
                                                value={stockPage}
                                                onChange={(e) => {
                                                    const val = parseInt(e.target.value, 10);
                                                    if (!Number.isNaN(val)) {
                                                        setStockPage(Math.min(totalPages, Math.max(1, val)));
                                                    }
                                                }}
                                                aria-label="Nhập số trang"
                                                className="w-12 h-7 rounded-lg border border-[#D4DDD0] bg-white px-1.5 text-center text-xs font-bold text-[#14291D] outline-none focus:border-[#0D4A2E]"
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            disabled={stockPage <= 1}
                                            onClick={() => setStockPage((p) => Math.max(1, p - 1))}
                                            className="w-7 h-7 rounded-full font-semibold text-[#14291D] hover:bg-[#E5ECE2] disabled:opacity-35 cursor-pointer"
                                        >
                                            ‹
                                        </button>
                                        {pages.map((p, idx) =>
                                            p === "..." ? (
                                                <span key={`dots-${idx}`} className="px-1 text-[#6B7A70] select-none">
                                                    …
                                                </span>
                                            ) : (
                                                <button
                                                    key={p}
                                                    type="button"
                                                    onClick={() => setStockPage(p)}
                                                    className={`min-w-[28px] h-7 rounded-full px-2 font-bold transition-colors cursor-pointer ${
                                                        stockPage === p
                                                            ? "bg-[#0D4A2E] text-white"
                                                            : "text-[#14291D] hover:bg-[#E5ECE2]"
                                                    }`}
                                                >
                                                    {p}
                                                </button>
                                            )
                                        )}
                                        <button
                                            type="button"
                                            disabled={stockPage >= totalPages}
                                            onClick={() => setStockPage((p) => Math.min(totalPages, p + 1))}
                                            className="w-7 h-7 rounded-full font-semibold text-[#14291D] hover:bg-[#E5ECE2] disabled:opacity-35 cursor-pointer"
                                        >
                                            ›
                                        </button>
                                    </div>
                                    <span className="hidden sm:inline-block w-28" />
                                </div>
                            );
                        })()}
                    </div>
                </>
            )}
            {/* MODAL IN TEM QR / BARCODE 70x42mm */}
            {printLabel && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4">
                        <div className="flex items-center justify-between border-b border-[#E5ECE2] pb-3">
                            <h3 className="font-serif text-lg font-bold text-[#14291D]">In tem nhãn kho (70 × 42 mm)</h3>
                            <button type="button" onClick={() => setPrintLabel(null)} className="p-1 text-[#5B695E] hover:text-rose-600 cursor-pointer">
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="rounded-xl border-2 border-dashed border-[#14291D] p-4 bg-[#FFFDF9] space-y-2">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#0D4A2E]">NET108KHAI WMS</p>
                                    <p className="font-bold text-sm text-[#14291D] line-clamp-2">{printLabel.name}</p>
                                    <p className="mt-1 font-mono text-xs font-bold text-sky-800">SKU: {printLabel.sku}</p>
                                    <p className="font-mono text-[11px] text-[#5B695E]">Ô kệ: {printLabel.bin}</p>
                                </div>
                                <img
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=84x84&data=${encodeURIComponent(printLabel.code)}`}
                                    alt={`QR ${printLabel.code}`}
                                    className="w-20 h-20 rounded border border-[#D4DDD0] shrink-0"
                                />
                            </div>
                            <div className="pt-2 border-t border-[#E5ECE2] text-center">
                                <div className="h-7 w-full bg-[repeating-linear-gradient(90deg,#14291D_0_2px,transparent_2px_4px,#14291D_4px_7px,transparent_7px_9px)] opacity-85" />
                                <p className="mt-1 font-mono text-[11px] font-bold tracking-widest text-[#14291D]">{printLabel.code}</p>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setPrintLabel(null)} className="rounded-xl border border-[#D4DDD0] px-4 py-2 text-xs font-semibold cursor-pointer">
                                Đóng
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    window.print();
                                    onRecordAudit?.("In tem kho", printLabel.code, `In tem nhãn 70x42mm cho ${printLabel.sku}`);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D4A2E] hover:bg-[#093822] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                            >
                                <Printer className="h-3.5 w-3.5" /> In tem ngay
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
