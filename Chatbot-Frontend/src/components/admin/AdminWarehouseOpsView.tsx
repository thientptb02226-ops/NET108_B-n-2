import React, { useMemo, useState } from "react";
import {
    ArrowDownToLine,
    ArrowLeftRight,
    ArrowUpFromLine,
    BookOpenCheck,
    Building2,
    CheckCircle2,
    ClipboardCheck,
    Layers,
    Plus,
    QrCode,
    Search,
    TrendingUp,
} from "lucide-react";
import type { Product } from "../../types";

export type WarehouseOpTab =
    | "lots"
    | "suppliers"
    | "inbound"
    | "outbound"
    | "stocktake"
    | "scanner"
    | "ledger"
    | "turnover"
    | "transfer";

interface Props {
    activeTab: WarehouseOpTab;
    products: Product[];
    onRecordAudit?: (action: string, target: string, detail: string) => void;
}

interface SlipRecord {
    id: string;
    sku: string;
    productName: string;
    party: string;
    qty: number;
    date: string;
    warehouse: string;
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
    warehouse: string;
    status: "Đang lưu kho" | "Sắp hết" | "Đã xuất hết";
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

const WAREHOUSES = ["Kho TP.HCM (Trung tâm)", "Kho Hà Nội (Miền Bắc)", "Kho Đà Nẵng (Miền Trung)"];

export const AdminWarehouseOpsView: React.FC<Props> = ({ activeTab, products, onRecordAudit }) => {
    const skuList = useMemo(() => {
        const list: { sku: string; name: string; stock: number; priceVnd: number }[] = [];
        for (const p of products) {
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

    // 1. Suppliers state
    const [suppliers, setSuppliers] = useState<SupplierRecord[]>([
        { id: "sup-1", code: "NCC-001", name: "Xưởng May Mimosa Sài Gòn", category: "Quần áo", phone: "0903 112 889", email: "contact@mimosa-garment.vn", slips: 14 },
        { id: "sup-2", code: "NCC-002", name: "NXB Trẻ & Đối tác Sách", category: "Sách", phone: "028 3931 6289", email: "b2b@nxbtre.com.vn", slips: 22 },
        { id: "sup-3", code: "NCC-003", name: "Seabreeze Stationery VN", category: "Văn phòng phẩm", phone: "0918 445 210", email: "sales@seabreeze.vn", slips: 19 },
        { id: "sup-4", code: "NCC-004", name: "Balloon & Bloom Gift Craft", category: "Quà tặng", phone: "0932 778 541", email: "hello@balloonbloom.vn", slips: 11 },
    ]);
    const [newSup, setNewSup] = useState({ name: "", category: "Quần áo", phone: "", email: "" });

    // 2. Lots state
    const [lots, setLots] = useState<LotRecord[]>([
        { id: "lot-1", lotCode: "LOT-202611-01", sku: skuList[0]?.sku || "MIM-01", productName: skuList[0]?.name || "Áo Kiểu Tay Phồng Kem", qty: 45, receivedDate: "15/11/2026", warehouse: WAREHOUSES[0], status: "Đang lưu kho" },
        { id: "lot-2", lotCode: "LOT-202611-02", sku: skuList[1]?.sku || "SB-01", productName: skuList[1]?.name || "Sổ tay bìa cứng A5", qty: 4, receivedDate: "19/11/2026", warehouse: WAREHOUSES[1], status: "Sắp hết" },
        { id: "lot-3", lotCode: "LOT-202611-03", sku: skuList[2]?.sku || "BB-01", productName: skuList[2]?.name || "Hộp quà Bloom Box", qty: 30, receivedDate: "24/11/2026", warehouse: WAREHOUSES[0], status: "Đang lưu kho" },
    ]);
    const [newLot, setNewLot] = useState({ lotCode: "", sku: defaultSku, qty: "20", warehouse: WAREHOUSES[0] });

    // 3. Inbound & Outbound Slips
    const [inbounds, setInbounds] = useState<SlipRecord[]>([
        { id: "PN-261101", sku: skuList[0]?.sku || "MIM-01", productName: skuList[0]?.name || "Áo Kiểu Tay Phồng", party: "Xưởng May Mimosa Sài Gòn", qty: 50, date: "25/11/2026", warehouse: WAREHOUSES[0], note: "Nhập bổ sung đợt cuối tháng" },
        { id: "PN-261102", sku: skuList[1]?.sku || "SB-01", productName: skuList[1]?.name || "Sổ tay Seabreeze", party: "Seabreeze Stationery VN", qty: 80, date: "27/11/2026", warehouse: WAREHOUSES[1], note: "Nhập hàng mới về" },
    ]);
    const [outbounds, setOutbounds] = useState<SlipRecord[]>([
        { id: "PX-261101", sku: skuList[0]?.sku || "MIM-01", productName: skuList[0]?.name || "Áo Kiểu Tay Phồng", party: "Đơn hàng #ORD-992104", qty: 5, date: "28/11/2026", warehouse: WAREHOUSES[0], note: "Xuất bán trực tuyến" },
        { id: "PX-261102", sku: skuList[2]?.sku || "BB-01", productName: skuList[2]?.name || "Quà tặng cá nhân hóa", party: "Khách doanh nghiệp FPT", qty: 12, date: "29/11/2026", warehouse: WAREHOUSES[0], note: "Xuất đơn quà tặng sự kiện" },
    ]);
    const [slipForm, setSlipForm] = useState({ sku: defaultSku, party: "", qty: "10", warehouse: WAREHOUSES[0], note: "" });

    // 4. Stocktake state
    const [actualCounts, setActualCounts] = useState<Record<string, number>>({});
    const [stocktakeSaved, setStocktakeSaved] = useState("");

    // 5. Scanner state
    const [scanQuery, setScanQuery] = useState("");
    const [scannedItem, setScannedItem] = useState<{ sku: string; name: string; stock: number; priceVnd: number } | null>(null);

    // 6. Ledger filter
    const [ledgerSku, setLedgerSku] = useState<string>("all");

    // 7. Transfer state
    const [transfers, setTransfers] = useState<TransferRecord[]>([
        { id: "tr-1", code: "DC-261101", sku: skuList[0]?.sku || "MIM-01", productName: skuList[0]?.name || "Áo Kiểu Tay Phồng", fromWh: WAREHOUSES[0], toWh: WAREHOUSES[1], qty: 15, date: "26/11/2026", status: "Hoàn tất" },
    ]);
    const [transferForm, setTransferForm] = useState({ sku: defaultSku, fromWh: WAREHOUSES[0], toWh: WAREHOUSES[1], qty: "10" });

    const [bannerMsg, setBannerMsg] = useState("");

    const notify = (msg: string, auditAction?: string, auditTarget?: string) => {
        setBannerMsg(msg);
        if (auditAction && auditTarget) onRecordAudit?.(auditAction, auditTarget, msg);
        setTimeout(() => setBannerMsg(""), 3000);
    };

    const handleCreateSlip = (type: "in" | "out", e: React.FormEvent) => {
        e.preventDefault();
        const qty = Math.max(1, Number(slipForm.qty) || 1);
        const found = skuList.find((s) => s.sku === slipForm.sku);
        const rec: SlipRecord = {
            id: `${type === "in" ? "PN" : "PX"}-${Date.now().toString().slice(-6)}`,
            sku: slipForm.sku || defaultSku,
            productName: found?.name || slipForm.sku,
            party: slipForm.party.trim() || (type === "in" ? suppliers[0].name : "Khách lẻ tại sàn"),
            qty,
            date: today,
            warehouse: slipForm.warehouse,
            note: slipForm.note.trim() || (type === "in" ? "Nhập kho tiêu chuẩn" : "Xuất kho bán hàng"),
        };
        if (type === "in") {
            setInbounds((prev) => [rec, ...prev]);
            notify(`Đã lập phiếu nhập ${rec.id} (+${qty} ${rec.sku})`, "Nhập kho", rec.id);
        } else {
            setOutbounds((prev) => [rec, ...prev]);
            notify(`Đã lập phiếu xuất ${rec.id} (-${qty} ${rec.sku})`, "Xuất kho", rec.id);
        }
        setSlipForm((prev) => ({ ...prev, party: "", note: "" }));
    };

    const handleScan = (e: React.FormEvent) => {
        e.preventDefault();
        const q = scanQuery.trim().toLowerCase();
        if (!q) return;
        const match = skuList.find((s) => s.sku.toLowerCase().includes(q) || s.name.toLowerCase().includes(q));
        setScannedItem(match || null);
        if (!match) notify(`Không tìm thấy mã SKU "${scanQuery}" trong hệ thống.`);
    };

    return (
        <div className="space-y-5">
            {bannerMsg && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{bannerMsg}</span>
                </div>
            )}

            {/* 1. QUẢN LÝ LÔ HÀNG */}
            {activeTab === "lots" && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <Layers className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Quản lý lô hàng</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">Theo dõi mã lô nhập, ngày về kho và trạng thái tồn theo từng đợt hàng.</p>
                    </div>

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
                                warehouse: newLot.warehouse,
                                status: "Đang lưu kho",
                            };
                            setLots((prev) => [rec, ...prev]);
                            setNewLot((p) => ({ ...p, lotCode: "" }));
                            notify(`Đã tạo lô hàng ${rec.lotCode}`, "Tạo lô hàng", rec.lotCode);
                        }}
                        className="rounded-2xl border border-[#DCE3D7] bg-white p-5 grid gap-3 sm:grid-cols-5 items-end"
                    >
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Mã lô</label>
                            <input
                                value={newLot.lotCode}
                                onChange={(e) => setNewLot((p) => ({ ...p, lotCode: e.target.value }))}
                                placeholder="LOT-202611-04"
                                className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Mã SKU</label>
                            <select
                                value={newLot.sku}
                                onChange={(e) => setNewLot((p) => ({ ...p, sku: e.target.value }))}
                                className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs"
                            >
                                {skuList.map((s) => (
                                    <option key={s.sku} value={s.sku}>{s.sku} — {s.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Số lượng</label>
                            <input
                                type="number"
                                min={1}
                                value={newLot.qty}
                                onChange={(e) => setNewLot((p) => ({ ...p, qty: e.target.value }))}
                                className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs"
                            />
                        </div>
                        <button type="submit" className="min-h-9 rounded-xl bg-[#0D4A2E] text-white text-xs font-bold px-4 hover:bg-[#093822] cursor-pointer inline-flex items-center justify-center gap-1">
                            <Plus className="h-3.5 w-3.5" /> Thêm lô
                        </button>
                    </form>

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Mã lô</th>
                                    <th className="p-3.5">SKU</th>
                                    <th className="p-3.5">Sản phẩm</th>
                                    <th className="p-3.5">Kho lưu trữ</th>
                                    <th className="p-3.5 text-right">Số lượng</th>
                                    <th className="p-3.5">Ngày nhập</th>
                                    <th className="p-3.5 text-right">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {lots.map((l) => (
                                    <tr key={l.id} className="hover:bg-[#FAF8F3]">
                                        <td className="p-3.5 font-bold text-[#0D4A2E]">{l.lotCode}</td>
                                        <td className="p-3.5"><span className="rounded bg-sky-50 border border-sky-200 px-2 py-0.5 text-[11px] font-bold text-sky-800">{l.sku}</span></td>
                                        <td className="p-3.5 font-medium text-[#14291D]">{l.productName}</td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{l.warehouse}</td>
                                        <td className="p-3.5 text-right font-bold tabular-nums">{l.qty}</td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{l.receivedDate}</td>
                                        <td className="p-3.5 text-right">
                                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${l.status === "Đang lưu kho" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                                                {l.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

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
                            <input
                                required
                                value={newSup.name}
                                onChange={(e) => setNewSup((p) => ({ ...p, name: e.target.value }))}
                                placeholder="VD: Xưởng dệt may An Phát"
                                className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Ngành hàng</label>
                            <select
                                value={newSup.category}
                                onChange={(e) => setNewSup((p) => ({ ...p, category: e.target.value }))}
                                className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs"
                            >
                                <option>Quần áo</option>
                                <option>Sách</option>
                                <option>Văn phòng phẩm</option>
                                <option>Quà tặng</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Điện thoại</label>
                            <input
                                value={newSup.phone}
                                onChange={(e) => setNewSup((p) => ({ ...p, phone: e.target.value }))}
                                placeholder="090x xxx xxx"
                                className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs"
                            />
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

            {/* 3. NHẬP KHO & XUẤT KHO */}
            {(activeTab === "inbound" || activeTab === "outbound") && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            {activeTab === "inbound" ? (
                                <ArrowDownToLine className="h-6 w-6 text-emerald-700" />
                            ) : (
                                <ArrowUpFromLine className="h-6 w-6 text-rose-600" />
                            )}
                            <span>{activeTab === "inbound" ? "Nhập kho (Phiếu nhập)" : "Xuất kho (Phiếu xuất)"}</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">
                            {activeTab === "inbound"
                                ? "Tạo phiếu nhập hàng từ nhà cung cấp và theo dõi lịch sử nhập kho gần đây."
                                : "Tạo phiếu xuất bán, xuất mẫu hoặc xuất sự kiện và theo dõi phiếu xuất gần đây."}
                        </p>
                    </div>

                    <form
                        onSubmit={(e) => handleCreateSlip(activeTab === "inbound" ? "in" : "out", e)}
                        className="rounded-2xl border border-[#DCE3D7] bg-white p-5 grid gap-3 sm:grid-cols-5 items-end"
                    >
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Sản phẩm / SKU</label>
                            <select
                                value={slipForm.sku}
                                onChange={(e) => setSlipForm((p) => ({ ...p, sku: e.target.value }))}
                                className="w-full rounded-xl border border-[#D4DDD0] bg-white px-3 py-2 text-xs"
                            >
                                {skuList.map((s) => (
                                    <option key={s.sku} value={s.sku}>{s.sku} — {s.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">
                                {activeTab === "inbound" ? "Nhà cung cấp" : "Người nhận / Đơn"}
                            </label>
                            <input
                                value={slipForm.party}
                                onChange={(e) => setSlipForm((p) => ({ ...p, party: e.target.value }))}
                                placeholder={activeTab === "inbound" ? "Tên NCC..." : "Mã đơn / Người nhận..."}
                                className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D] mb-1">Số lượng</label>
                            <input
                                type="number"
                                min={1}
                                value={slipForm.qty}
                                onChange={(e) => setSlipForm((p) => ({ ...p, qty: e.target.value }))}
                                className="w-full rounded-xl border border-[#D4DDD0] px-3 py-2 text-xs"
                            />
                        </div>
                        <button
                            type="submit"
                            className={`min-h-9 rounded-xl text-white text-xs font-bold px-4 cursor-pointer inline-flex items-center justify-center gap-1 ${
                                activeTab === "inbound" ? "bg-[#0D4A2E] hover:bg-[#093822]" : "bg-rose-600 hover:bg-rose-700"
                            }`}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            {activeTab === "inbound" ? "Lập phiếu nhập" : "Lập phiếu xuất"}
                        </button>
                    </form>

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Mã phiếu</th>
                                    <th className="p-3.5">Sản phẩm</th>
                                    <th className="p-3.5">{activeTab === "inbound" ? "Nhà cung cấp" : "Người nhận"}</th>
                                    <th className="p-3.5">Kho</th>
                                    <th className="p-3.5 text-right">Số lượng</th>
                                    <th className="p-3.5 text-right">{activeTab === "inbound" ? "Ngày nhập" : "Ngày xuất"}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {(activeTab === "inbound" ? inbounds : outbounds).map((r) => (
                                    <tr key={r.id} className="hover:bg-[#FAF8F3]">
                                        <td className="p-3.5 font-bold text-[#0D4A2E]">{r.id}</td>
                                        <td className="p-3.5 font-medium text-[#14291D]">{r.productName}</td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{r.party}</td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{r.warehouse}</td>
                                        <td className={`p-3.5 text-right font-bold tabular-nums ${activeTab === "inbound" ? "text-emerald-700" : "text-rose-600"}`}>
                                            {activeTab === "inbound" ? `+${r.qty}` : `-${r.qty}`}
                                        </td>
                                        <td className="p-3.5 text-right text-xs text-[#5B695E]">{r.date}</td>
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
                                <span>Kiểm kê kho</span>
                            </h1>
                            <p className="text-sm text-[#5B695E]">Đối chiếu tồn kho hệ thống với số lượng kiểm đếm thực tế tại kệ.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setStocktakeSaved(`Đã chốt biên bản kiểm kê lúc ${new Date().toLocaleTimeString("vi-VN")}`);
                                notify("Đã lưu biên bản kiểm kê kho thành công.", "Kiểm kê kho", "Chốt tồn thực tế");
                            }}
                            className="min-h-10 rounded-xl bg-[#0D4A2E] text-white text-xs font-bold px-4 hover:bg-[#093822] cursor-pointer"
                        >
                            Chốt biên bản kiểm kê
                        </button>
                    </div>
                    {stocktakeSaved && <p className="text-xs font-semibold text-emerald-700">{stocktakeSaved}</p>}

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Mã SKU</th>
                                    <th className="p-3.5">Tên sản phẩm</th>
                                    <th className="p-3.5 text-right">Tồn hệ thống</th>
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

            {/* 5. QUÉT MÃ KHO */}
            {activeTab === "scanner" && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <QrCode className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Quét mã kho (Barcode / SKU)</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">Nhập hoặc dùng máy quét mã vạch để tra cứu nhanh vị trí kệ và tồn kho.</p>
                    </div>

                    <form onSubmit={handleScan} className="rounded-2xl border border-[#DCE3D7] bg-white p-5 flex gap-3">
                        <div className="relative flex-1">
                            <Search className="h-4 w-4 text-[#6B7A70] absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                value={scanQuery}
                                onChange={(e) => setScanQuery(e.target.value)}
                                placeholder="Quét hoặc nhập mã SKU / tên sản phẩm rồi nhấn Enter..."
                                className="w-full rounded-xl border border-[#D4DDD0] pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#0D4A2E]"
                            />
                        </div>
                        <button type="submit" className="rounded-xl bg-[#0D4A2E] text-white px-5 text-xs font-bold hover:bg-[#093822] cursor-pointer">
                            Tra cứu mã
                        </button>
                    </form>

                    {scannedItem && (
                        <div className="rounded-2xl border border-emerald-300 bg-white p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <span className="rounded-md bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-xs font-bold text-sky-800">{scannedItem.sku}</span>
                                <h2 className="mt-2 font-serif text-xl font-bold text-[#14291D]">{scannedItem.name}</h2>
                                <p className="text-xs text-[#5B695E] mt-1">Vị trí mặc định: {WAREHOUSES[0]} · Kệ A-04</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-[#5B695E]">Tồn kho hiện tại</p>
                                <p className="text-3xl font-bold text-[#0D4A2E] tabular-nums">{scannedItem.stock}</p>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* 6. THẺ KHO (SỔ VẬT TƯ) */}
            {activeTab === "ledger" && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                                <BookOpenCheck className="h-6 w-6 text-[#0D4A2E]" />
                                <span>Thẻ kho (Sổ vật tư)</span>
                            </h1>
                            <p className="text-sm text-[#5B695E]">Lịch sử nhập – xuất chi tiết theo từng mã SKU.</p>
                        </div>
                        <select
                            value={ledgerSku}
                            onChange={(e) => setLedgerSku(e.target.value)}
                            className="rounded-xl border border-[#D4DDD0] bg-white px-3.5 py-2 text-xs font-semibold"
                        >
                            <option value="all">Tất cả mã SKU</option>
                            {skuList.map((s) => (
                                <option key={s.sku} value={s.sku}>{s.sku} — {s.name}</option>
                            ))}
                        </select>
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
                                    ...inbounds.map((r) => ({ ...r, kind: "in" as const })),
                                    ...outbounds.map((r) => ({ ...r, kind: "out" as const })),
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

            {/* 7. PHÂN TÍCH & VÒNG QUAY */}
            {activeTab === "turnover" && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <TrendingUp className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Phân tích &amp; Vòng quay tồn kho</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">Đánh giá tốc độ luân chuyển hàng hóa và số ngày tồn kho bình quân.</p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-[#DCE3D7] bg-white p-5">
                            <p className="text-xs font-semibold text-[#5B695E]">Vòng quay tồn kho TB</p>
                            <p className="mt-2 text-3xl font-bold text-[#0D4A2E]">4.8 vòng / quý</p>
                            <p className="mt-1 text-xs text-emerald-700">+12% so với quý trước</p>
                        </div>
                        <div className="rounded-2xl border border-[#DCE3D7] bg-white p-5">
                            <p className="text-xs font-semibold text-[#5B695E]">Số ngày lưu kho (DIO)</p>
                            <p className="mt-2 text-3xl font-bold text-sky-700">18.5 ngày</p>
                            <p className="mt-1 text-xs text-[#5B695E]">Mức tối ưu cho TMĐT bán lẻ</p>
                        </div>
                        <div className="rounded-2xl border border-[#DCE3D7] bg-white p-5">
                            <p className="text-xs font-semibold text-[#5B695E]">Nhóm bán chạy nhất</p>
                            <p className="mt-2 text-2xl font-bold text-amber-700">Quần áo &amp; Sách</p>
                            <p className="mt-1 text-xs text-[#5B695E]">Chiếm 68% tổng lượng xuất kho</p>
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
                        <p className="text-sm text-[#5B695E]">Luân chuyển hàng hóa giữa các kho vùng để tối ưu thời gian giao hàng.</p>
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
        </div>
    );
};
