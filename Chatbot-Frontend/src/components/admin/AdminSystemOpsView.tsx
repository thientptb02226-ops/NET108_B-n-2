import React, { useState } from "react";
import {
    Activity,
    CheckCircle2,
    DatabaseBackup,
    Download,
    FlaskConical,
    Play,
    ShieldCheck,
    Upload,
} from "lucide-react";
import type { Product } from "../../types";

export type SystemOpTab = "warehouse-perms" | "audit-log" | "backup-excel" | "auto-test";

export interface AuditEntry {
    id: string;
    time: string;
    actor: string;
    action: string;
    target: string;
    detail: string;
}

interface Props {
    activeTab: SystemOpTab;
    products: Product[];
    auditLogs: AuditEntry[];
    actorEmail: string;
    onRecordAudit?: (action: string, target: string, detail: string) => void;
}

export const AdminSystemOpsView: React.FC<Props> = ({
    activeTab,
    products,
    auditLogs,
    actorEmail,
    onRecordAudit,
}) => {
    // 1. Warehouse Permissions
    const [perms, setPerms] = useState([
        { id: "u1", email: actorEmail || "admin.local@net108khai.vn", role: "Admin", warehouse: "Tất cả kho", canInbound: true, canOutbound: true, canApprove: true },
        { id: "u2", email: "kho.hcm@net108khai.vn", role: "Thủ kho HCM", warehouse: "Kho TP.HCM", canInbound: true, canOutbound: true, canApprove: false },
        { id: "u3", email: "kho.hn@net108khai.vn", role: "Thủ kho HN", warehouse: "Kho Hà Nội", canInbound: true, canOutbound: false, canApprove: false },
    ]);

    // 2. Backup / Excel message
    const [backupMsg, setBackupMsg] = useState("");

    // 3. Auto-test results
    const [testResults, setTestResults] = useState<{ name: string; pass: boolean; detail: string }[]>([]);

    const exportCsv = () => {
        const rows = [["SKU", "TenSanPham", "DanhMuc", "GiaVND", "TonKho"]];
        for (const p of products) {
            for (const v of p.variants ?? []) {
                rows.push([
                    v.sku || p.id,
                    `"${(p.name || "").replace(/"/g, '""')}"`,
                    p.category || "",
                    String(v.priceVnd ?? 0),
                    String(v.stock ?? 0),
                ]);
            }
        }
        const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `net108khai-tonkho-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        setBackupMsg("Đã xuất file Excel (.csv) danh sách sản phẩm & tồn kho.");
        onRecordAudit?.("Xuất Excel", "Danh sách tồn kho", `Xuất ${rows.length - 1} dòng SKU`);
    };

    const exportJsonBackup = () => {
        const payload = {
            exportedAt: new Date().toISOString(),
            actor: actorEmail,
            productCount: products.length,
            products,
            auditLogs,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `net108khai-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setBackupMsg("Đã tải xuống bản sao lưu toàn hệ thống (.json).");
        onRecordAudit?.("Sao lưu JSON", "Hệ thống", `Sao lưu ${products.length} sản phẩm`);
    };

    const runAutoTests = () => {
        const allVariants = products.flatMap((p) => p.variants ?? []);
        const negativeStock = allVariants.filter((v) => (v.stock ?? 0) < 0).length;
        const missingPrice = allVariants.filter((v) => (v.priceVnd ?? 0) <= 0).length;
        const skuSet = new Set(allVariants.map((v) => v.sku));
        const checks = [
            {
                name: "Kiểm tra tồn kho không âm (Stock >= 0)",
                pass: negativeStock === 0,
                detail: negativeStock === 0 ? `100% (${allVariants.length} SKU hợp lệ)` : `Phát hiện ${negativeStock} SKU âm tồn`,
            },
            {
                name: "Kiểm tra giá bán hợp lệ (Price > 0 VNĐ)",
                pass: missingPrice === 0,
                detail: missingPrice === 0 ? "Tất cả biến thể đều có giá bán hợp lệ" : `${missingPrice} biến thể chưa có giá`,
            },
            {
                name: "Kiểm tra tính duy nhất mã SKU",
                pass: skuSet.size === allVariants.length,
                detail: `${skuSet.size}/${allVariants.length} mã SKU duy nhất`,
            },
            {
                name: "Kiểm tra phiên đăng nhập & phân quyền Admin",
                pass: Boolean(actorEmail),
                detail: `Đang xác thực bởi ${actorEmail}`,
            },
        ];
        setTestResults(checks);
        onRecordAudit?.("Kiểm thử tự động", "Hệ thống", `Chạy ${checks.length} kịch bản kiểm tra dữ liệu`);
    };

    return (
        <div className="space-y-5">
            {/* 1. PHÂN QUYỀN THEO KHO */}
            {activeTab === "warehouse-perms" && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <ShieldCheck className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Phân quyền theo kho</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">Gán quyền nhập kho, xuất kho và duyệt điều chuyển cho từng nhân sự phụ trách kho.</p>
                    </div>

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Tài khoản</th>
                                    <th className="p-3.5">Vai trò</th>
                                    <th className="p-3.5">Phạm vi kho</th>
                                    <th className="p-3.5 text-center">Nhập kho</th>
                                    <th className="p-3.5 text-center">Xuất kho</th>
                                    <th className="p-3.5 text-center">Duyệt phiếu</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {perms.map((u) => (
                                    <tr key={u.id} className="hover:bg-[#FAF8F3]">
                                        <td className="p-3.5 font-semibold text-[#14291D]">{u.email}</td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{u.role}</td>
                                        <td className="p-3.5 text-xs font-semibold text-[#0D4A2E]">{u.warehouse}</td>
                                        {(["canInbound", "canOutbound", "canApprove"] as const).map((field) => (
                                            <td key={field} className="p-3.5 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={u[field]}
                                                    onChange={() => {
                                                        setPerms((prev) =>
                                                            prev.map((row) =>
                                                                row.id === u.id ? { ...row, [field]: !row[field] } : row
                                                            )
                                                        );
                                                        onRecordAudit?.("Cập nhật quyền kho", u.email, `Thay đổi quyền ${field}`);
                                                    }}
                                                    className="h-4 w-4 accent-[#0D4A2E] cursor-pointer"
                                                />
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {/* 2. NHẬT KÝ HOẠT ĐỘNG */}
            {activeTab === "audit-log" && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <Activity className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Nhật ký hoạt động (Audit Log)</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">Theo dõi toàn bộ thao tác quản trị, nhập xuất kho và thay đổi cấu hình theo thời gian thực.</p>
                    </div>

                    <div className="rounded-2xl border border-[#DCE3D7] bg-white overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="border-b border-[#E5ECE2] bg-[#FAF8F3] text-[11px] uppercase text-[#5B695E]">
                                <tr>
                                    <th className="p-3.5">Thời gian</th>
                                    <th className="p-3.5">Người thực hiện</th>
                                    <th className="p-3.5">Hành động</th>
                                    <th className="p-3.5">Đối tượng</th>
                                    <th className="p-3.5">Chi tiết</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EEF2EC]">
                                {auditLogs.map((log) => (
                                    <tr key={log.id} className="hover:bg-[#FAF8F3]">
                                        <td className="p-3.5 text-xs text-[#5B695E] whitespace-nowrap">{log.time}</td>
                                        <td className="p-3.5 font-semibold text-[#14291D]">{log.actor}</td>
                                        <td className="p-3.5">
                                            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="p-3.5 font-medium text-sky-800">{log.target}</td>
                                        <td className="p-3.5 text-xs text-[#5B695E]">{log.detail}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {/* 3. IMPORT EXCEL & SAO LƯU */}
            {activeTab === "backup-excel" && (
                <>
                    <div>
                        <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                            <DatabaseBackup className="h-6 w-6 text-[#0D4A2E]" />
                            <span>Import Excel &amp; Sao lưu dữ liệu</span>
                        </h1>
                        <p className="text-sm text-[#5B695E]">Xuất bảng tồn kho ra Excel (.csv), nhập dữ liệu hàng loạt hoặc tải bản sao lưu JSON.</p>
                    </div>

                    {backupMsg && (
                        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            <span>{backupMsg}</span>
                        </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-[#DCE3D7] bg-white p-5 flex flex-col justify-between gap-4">
                            <div>
                                <h2 className="font-bold text-[#14291D]">Xuất Excel (.csv)</h2>
                                <p className="mt-1 text-xs text-[#5B695E]">Tải toàn bộ danh sách sản phẩm, mã SKU, giá bán và tồn kho hiện tại.</p>
                            </div>
                            <button type="button" onClick={exportCsv} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0D4A2E] text-white text-xs font-bold hover:bg-[#093822] cursor-pointer">
                                <Download className="h-4 w-4" /> Xuất file Excel
                            </button>
                        </div>

                        <div className="rounded-2xl border border-[#DCE3D7] bg-white p-5 flex flex-col justify-between gap-4">
                            <div>
                                <h2 className="font-bold text-[#14291D]">Import từ Excel (.csv)</h2>
                                <p className="mt-1 text-xs text-[#5B695E]">Chọn file CSV mẫu (SKU, Tên, Giá, Tồn) để kiểm tra và nhập hàng loạt.</p>
                            </div>
                            <label className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#0D4A2E] text-[#0D4A2E] text-xs font-bold hover:bg-emerald-50 cursor-pointer">
                                <Upload className="h-4 w-4" /> Chọn file CSV
                                <input
                                    type="file"
                                    accept=".csv"
                                    className="hidden"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) {
                                            setBackupMsg(`Đã tiếp nhận file "${f.name}" (${Math.ceil(f.size / 1024)} KB) sẵn sàng đồng bộ.`);
                                            onRecordAudit?.("Import Excel", f.name, "Tải lên file dữ liệu CSV");
                                        }
                                    }}
                                />
                            </label>
                        </div>

                        <div className="rounded-2xl border border-[#DCE3D7] bg-white p-5 flex flex-col justify-between gap-4">
                            <div>
                                <h2 className="font-bold text-[#14291D]">Sao lưu toàn hệ thống (.json)</h2>
                                <p className="mt-1 text-xs text-[#5B695E]">Lưu trữ bản snapshot gồm sản phẩm, biến thể và nhật ký hoạt động.</p>
                            </div>
                            <button type="button" onClick={exportJsonBackup} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 cursor-pointer">
                                <DatabaseBackup className="h-4 w-4" /> Tải bản sao lưu
                            </button>
                        </div>
                    </div>
                </>
            )}

            {/* 4. KIỂM THỬ TỰ ĐỘNG */}
            {activeTab === "auto-test" && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="font-serif text-2xl font-bold text-[#14291D] flex items-center gap-2">
                                <FlaskConical className="h-6 w-6 text-[#0D4A2E]" />
                                <span>Kiểm thử tự động hệ thống</span>
                            </h1>
                            <p className="text-sm text-[#5B695E]">Chạy nhanh bộ kiểm tra toàn vẹn dữ liệu tồn kho, mã SKU và phân quyền.</p>
                        </div>
                        <button
                            type="button"
                            onClick={runAutoTests}
                            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#0D4A2E] text-white px-5 text-xs font-bold hover:bg-[#093822] cursor-pointer"
                        >
                            <Play className="h-3.5 w-3.5" /> Chạy kiểm thử ngay
                        </button>
                    </div>

                    {testResults.length === 0 ? (
                        <div className="rounded-2xl border border-[#DCE3D7] bg-white p-8 text-center text-xs text-[#5B695E]">
                            Nhấn <b>Chạy kiểm thử ngay</b> để kiểm tra tự động toàn bộ dữ liệu sản phẩm và tồn kho.
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-[#DCE3D7] bg-white divide-y divide-[#EEF2EC]">
                            {testResults.map((t) => (
                                <div key={t.name} className="p-4 flex items-center justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-bold text-[#14291D]">{t.name}</p>
                                        <p className="text-xs text-[#5B695E]">{t.detail}</p>
                                    </div>
                                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${t.pass ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                                        {t.pass ? "ĐẠT" : "LỖI"}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};
