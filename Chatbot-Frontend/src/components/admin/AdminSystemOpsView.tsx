import { useEffect, useState, type FormEvent } from "react";
import { Activity, DatabaseBackup, Download, FlaskConical, ShieldCheck } from "lucide-react";
import { api } from "../../api";
import type { AdminAuditEvent, AdminStaffAccount, Product, WmsGrant, WmsWarehouse } from "../../types";

export type SystemOpTab = "warehouse-perms" | "audit-log" | "backup-excel" | "auto-test";
interface Props { activeTab: SystemOpTab; products: Product[] }

export function AdminSystemOpsView({ activeTab, products }: Props) {
    const [audit, setAudit] = useState<AdminAuditEvent[]>([]);
    const [staff, setStaff] = useState<AdminStaffAccount[]>([]);
    const [warehouses, setWarehouses] = useState<WmsWarehouse[]>([]);
    const [grants, setGrants] = useState<WmsGrant[]>([]);
    const [staffQuery, setStaffQuery] = useState("");
    const [selectedUserId, setSelectedUserId] = useState("");
    const [selectedWarehouseId, setSelectedWarehouseId] = useState("");
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [checked, setChecked] = useState(false);
    useEffect(() => {
        if (activeTab !== "audit-log") return;
        api.getAdminStaffAudit().then((result) => setAudit(result.items))
            .catch((err) => setError(err instanceof Error ? err.message : "Không tải được nhật ký."));
    }, [activeTab]);
    useEffect(() => {
        if (activeTab !== "warehouse-perms") return;
        Promise.all([api.getAdminStaff(staffQuery), api.getWmsWarehouses(), api.getWmsGrants()])
            .then(([users, locations, assignments]) => {
                setStaff(users.items.filter((user) => user.roles.includes("InventoryManager")));
                setWarehouses(locations.items);
                setGrants(assignments.items);
            }).catch((err) => setError(err instanceof Error ? err.message : "Không tải được phân quyền kho."));
    }, [activeTab, staffQuery]);

    const grantWarehouse = async (event: FormEvent) => {
        event.preventDefault(); setError("");
        try { await api.grantWmsWarehouse(selectedUserId, selectedWarehouseId); setGrants((await api.getWmsGrants()).items); setNotice("Đã cấp quyền kho."); }
        catch (err) { setError(err instanceof Error ? err.message : "Không cấp được quyền kho."); }
    };
    const revokeWarehouse = async (grant: WmsGrant) => {
        setError("");
        try { await api.revokeWmsWarehouse(grant.userId, grant.warehouseId); setGrants((await api.getWmsGrants()).items); setNotice(`Đã thu hồi quyền ${grant.warehouseName}.`); }
        catch (err) { setError(err instanceof Error ? err.message : "Không thu hồi được quyền kho."); }
    };

    const exportVisible = () => {
        const rows = [["SKU", "Ten san pham", "Danh muc", "Gia VND", "Ton SKU"]];
        products.forEach((product) => product.variants?.forEach((variant) => rows.push([
            variant.sku, product.name, product.category ?? "", String(variant.priceVnd), String(variant.stock),
        ])));
        const csv = "\uFEFF" + rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        const link = document.createElement("a"); link.href = url; link.download = "net108khai-san-pham-dang-xem.csv"; link.click();
        URL.revokeObjectURL(url);
    };

    return <div className="space-y-5 text-[#14291D]">
        {error && <p role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
        {activeTab === "warehouse-perms" && <><h1 className="flex items-center gap-2 font-serif text-3xl font-bold"><ShieldCheck className="h-7 w-7 text-[#0D4A2E]" /> Phân quyền theo kho</h1><p className="text-sm text-[#5B695E]">Chỉ Admin cấp quyền cho tài khoản đã xác thực email và có vai trò InventoryManager. Nhân viên chỉ đọc và điều chỉnh tồn trong kho được cấp; chuyển kho cần quyền trên cả hai kho.</p><section className="rounded-2xl border border-[#DCE3D7] bg-white p-5"><label className="block text-sm font-semibold">Tìm nhân viên theo email<input value={staffQuery} onChange={(event) => setStaffQuery(event.target.value)} maxLength={100} className="mt-1 min-h-11 w-full max-w-md rounded-xl border px-3" /></label><form onSubmit={grantWarehouse} className="mt-4 grid gap-3 sm:grid-cols-3"><label className="text-sm font-semibold">Nhân viên<select required value={selectedUserId} onChange={(event) => setSelectedUserId(event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border px-3"><option value="">Chọn nhân viên</option>{staff.map((user) => <option key={user.id} value={user.id}>{user.email}</option>)}</select></label><label className="text-sm font-semibold">Kho<select required value={selectedWarehouseId} onChange={(event) => setSelectedWarehouseId(event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border px-3"><option value="">Chọn kho</option>{warehouses.filter((warehouse) => warehouse.isActive).map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.sellerName} · {warehouse.name}</option>)}</select></label><div className="flex items-end"><button className="min-h-11 rounded-xl bg-[#0D4A2E] px-4 text-sm font-semibold text-white">Cấp quyền</button></div></form></section><section className="rounded-2xl border border-[#DCE3D7] bg-white p-5"><h2 className="font-serif text-xl font-bold">Quyền đã cấp</h2><div className="mt-3 space-y-2">{grants.map((grant) => <div key={`${grant.userId}-${grant.warehouseId}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"><span><strong>{grant.sellerName} · {grant.warehouseName}</strong><small className="block break-all text-[#617064]">Tài khoản: {staff.find((user) => user.id === grant.userId)?.email ?? grant.userId}</small></span><button type="button" onClick={() => void revokeWarehouse(grant)} className="min-h-11 rounded-xl border border-rose-200 px-3 font-semibold text-rose-700">Thu hồi</button></div>)}{grants.length === 0 && <p className="text-sm text-[#617064]">Chưa cấp kho cho nhân viên.</p>}</div></section></>}
        {activeTab === "audit-log" && <><h1 className="flex items-center gap-2 font-serif text-3xl font-bold"><Activity className="h-7 w-7 text-[#0D4A2E]" /> Nhật ký hoạt động</h1><p className="text-sm text-[#5B695E]">Hiện lưu thao tác cấp, thu hồi vai trò và khóa tài khoản trong SQL Server. Biến động tồn xem ở “Thẻ kho”.</p><section className="overflow-x-auto rounded-2xl border border-[#DCE3D7] bg-white p-4"><table className="w-full min-w-[630px] text-left text-sm"><thead className="bg-[#EAF1E8]"><tr><th className="p-3">Thời gian</th><th className="p-3">Người thực hiện</th><th className="p-3">Hành động</th><th className="p-3">Tài khoản đích</th><th className="p-3">Chi tiết</th></tr></thead><tbody>{audit.map((entry) => <tr key={entry.id} className="border-b"><td className="p-3">{new Date(entry.createdAt).toLocaleString("vi-VN")}</td><td className="p-3 break-all">{entry.actorUserId}</td><td className="p-3">{entry.action}</td><td className="p-3 break-all">{entry.targetUserId}</td><td className="p-3">{entry.detail}</td></tr>)}</tbody></table>{audit.length === 0 && <p className="py-6 text-center text-sm text-[#617064]">Chưa có sự kiện phân quyền.</p>}</section></>}
        {activeTab === "backup-excel" && <><h1 className="flex items-center gap-2 font-serif text-3xl font-bold"><DatabaseBackup className="h-7 w-7 text-[#0D4A2E]" /> Xuất dữ liệu và sao lưu</h1><section className="rounded-2xl border border-[#DCE3D7] bg-white p-6"><h2 className="font-serif text-xl font-bold">Xuất các sản phẩm đang xem</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-[#5B695E]">File CSV chỉ chứa sản phẩm đã tải trong trang quản trị hiện tại, không phải bản sao lưu SQL Server. Chức năng import hàng loạt cần kiểm tra file, SKU trùng, quyền ghi và giao dịch trước khi mở.</p><button type="button" onClick={exportVisible} disabled={products.length === 0} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D4A2E] px-4 text-sm font-semibold text-white disabled:opacity-40"><Download className="h-4 w-4" /> Tải CSV trang hiện tại</button><p className="mt-5 text-sm text-[#617064]">Sao lưu/khôi phục database thực hiện ở máy chủ theo runbook vận hành, không qua tệp JSON của trình duyệt.</p></section></>}
        {activeTab === "auto-test" && <><h1 className="flex items-center gap-2 font-serif text-3xl font-bold"><FlaskConical className="h-7 w-7 text-[#0D4A2E]" /> Kiểm tra dữ liệu đang xem</h1><section className="rounded-2xl border border-[#DCE3D7] bg-white p-6"><p className="text-sm text-[#5B695E]">Kiểm tra nhanh dữ liệu của trang hiện tại; đây không thay thế bộ test backend và kiểm thử tích hợp.</p><button type="button" onClick={() => setChecked(true)} className="mt-4 min-h-11 rounded-xl bg-[#0D4A2E] px-4 text-sm font-semibold text-white">Kiểm tra trang hiện tại</button>{checked && <div className="mt-4 space-y-2 text-sm"><p>Sản phẩm đã tải: <strong>{products.length}</strong></p><p>SKU đã tải: <strong>{products.reduce((sum, product) => sum + (product.variants?.length ?? 0), 0)}</strong></p><p>SKU có tồn âm trong dữ liệu đã tải: <strong>{products.flatMap((product) => product.variants ?? []).filter((variant) => variant.stock < 0).length}</strong></p></div>}</section></>}
    </div>;
}
