import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2, Megaphone, Pencil, Plus, RefreshCw, Search, ShieldAlert, Trash2 } from "lucide-react";
import { api, formatVnd } from "../../api";
import type { AdminAdvertisement, AdvertisementFormInput } from "../../types";

const VN_TZ = "Asia/Ho_Chi_Minh";

function toVnLocalInput(iso: string): string {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const parts = new Intl.DateTimeFormat("sv-SE", {
        timeZone: VN_TZ,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
    return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

function fromVnLocalInput(localVal: string): string {
    if (!localVal) return "";
    return `${localVal}:00+07:00`;
}

function formatVnDateTime(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("vi-VN", { timeZone: VN_TZ, hour12: false });
}

function getAdScheduleStatus(ad: AdminAdvertisement): { label: string; cls: string } {
    if (!ad.enabled) {
        return { label: "Đang tắt", cls: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" };
    }
    const now = Date.now();
    const start = Date.parse(ad.startsAt);
    const end = Date.parse(ad.endsAt);
    if (now < start) {
        return { label: "Sắp chạy", cls: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300" };
    }
    if (now >= end) {
        return { label: "Đã hết hạn", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" };
    }
    return { label: "Đang chạy", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" };
}

function emptyForm(): AdvertisementFormInput {
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return {
        title: "",
        advertiserName: "",
        contactInfo: "",
        placement: "left",
        imageUrl: "",
        targetUrl: "",
        startsAt: toVnLocalInput(now.toISOString()),
        endsAt: toVnLocalInput(nextWeek.toISOString()),
        feeVnd: 0,
        enabled: true,
    };
}

export function AdminAdvertisementsView() {
    const [items, setItems] = useState<AdminAdvertisement[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [toast, setToast] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<AdminAdvertisement | null>(null);
    const [form, setForm] = useState<AdvertisementFormInput>(emptyForm);
    const [formError, setFormError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<AdminAdvertisement | null>(null);

    const pageSize = 20;

    const load = useCallback(async (q = query, p = page) => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.getAdminAdvertisements(q, p, pageSize);
            setItems(res.items ?? []);
            setTotal(res.total ?? 0);
            setPage(res.page ?? p);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không tải được danh sách quảng cáo.");
        } finally {
            setLoading(false);
        }
    }, [query, page]);

    useEffect(() => {
        void load(query, page);
    }, [load, query, page]);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm());
        setFormError(null);
        setFormOpen(true);
    };

    const openEdit = (ad: AdminAdvertisement) => {
        setEditing(ad);
        setForm({
            title: ad.title,
            advertiserName: ad.advertiserName,
            contactInfo: ad.contactInfo,
            placement: ad.placement,
            imageUrl: ad.imageUrl,
            targetUrl: ad.targetUrl,
            startsAt: toVnLocalInput(ad.startsAt),
            endsAt: toVnLocalInput(ad.endsAt),
            feeVnd: ad.feeVnd,
            enabled: ad.enabled,
        });
        setFormError(null);
        setFormOpen(true);
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setFormError(null);

        if (!form.title.trim() || !form.advertiserName.trim() || !form.contactInfo.trim()) {
            setFormError("Vui lòng nhập đầy đủ tiêu đề, tên bên thuê và thông tin liên hệ.");
            return;
        }
        if (!form.imageUrl.trim() || !form.targetUrl.trim()) {
            setFormError("Vui lòng nhập đường dẫn ảnh (imageUrl) và liên kết đích (targetUrl).");
            return;
        }
        if (!form.startsAt || !form.endsAt) {
            setFormError("Vui lòng chọn thời gian bắt đầu và kết thúc.");
            return;
        }
        const startsIso = fromVnLocalInput(form.startsAt);
        const endsIso = fromVnLocalInput(form.endsAt);
        if (Date.parse(endsIso) <= Date.parse(startsIso)) {
            setFormError("Thời gian kết thúc phải sau thời gian bắt đầu.");
            return;
        }
        if (!Number.isInteger(form.feeVnd) || form.feeVnd < 0) {
            setFormError("Phí hợp đồng (VNĐ) phải là số nguyên không âm.");
            return;
        }

        const payload: AdvertisementFormInput = {
            ...form,
            title: form.title.trim(),
            advertiserName: form.advertiserName.trim(),
            contactInfo: form.contactInfo.trim(),
            imageUrl: form.imageUrl.trim(),
            targetUrl: form.targetUrl.trim(),
            startsAt: startsIso,
            endsAt: endsIso,
        };

        setSaving(true);
        try {
            if (editing) {
                await api.updateAdminAdvertisement(editing.id, { ...payload, version: editing.version });
                setToast(`Đã cập nhật hợp đồng quảng cáo "${payload.title}".`);
            } else {
                await api.createAdminAdvertisement(payload);
                setToast(`Đã tạo hợp đồng quảng cáo "${payload.title}".`);
            }
            setFormOpen(false);
            setEditing(null);
            await load(query, page);
        } catch (err) {
            const msg = err instanceof Error ? err.message : "Không thể lưu hợp đồng quảng cáo.";
            if (msg.includes("409") || msg.toLowerCase().includes("conflict")) {
                setFormError("Xung đột dữ liệu (409): Hợp đồng đã thay đổi hoặc trùng lịch đang bật ở vị trí này. Vui lòng tải lại hoặc đổi khung giờ.");
            } else {
                setFormError(msg);
            }
        } finally {
            setSaving(false);
        }
    };

    const handleToggleEnabled = async (ad: AdminAdvertisement) => {
        setBusyId(ad.id);
        setError(null);
        try {
            await api.updateAdminAdvertisement(ad.id, {
                title: ad.title,
                advertiserName: ad.advertiserName,
                contactInfo: ad.contactInfo,
                placement: ad.placement,
                imageUrl: ad.imageUrl,
                targetUrl: ad.targetUrl,
                startsAt: ad.startsAt,
                endsAt: ad.endsAt,
                feeVnd: ad.feeVnd,
                enabled: !ad.enabled,
                version: ad.version,
            });
            setToast(ad.enabled ? `Đã tắt quảng cáo "${ad.title}".` : `Đã bật quảng cáo "${ad.title}".`);
            await load(query, page);
        } catch (err) {
            const msg = err instanceof Error ? err.message : "Không thể đổi trạng thái quảng cáo.";
            setError(
                msg.includes("409") || msg.toLowerCase().includes("conflict")
                    ? "Xung đột lịch quảng cáo (409): Đã có quảng cáo khác đang bật cùng vị trí và khung giờ. Vui lòng tải lại hoặc tắt quảng cáo cũ trước."
                    : msg
            );
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setBusyId(deleteTarget.id);
        setError(null);
        try {
            await api.deleteAdminAdvertisement(deleteTarget.id);
            setToast(`Đã xóa quảng cáo "${deleteTarget.title}".`);
            const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
            setDeleteTarget(null);
            await load(query, nextPage);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không thể xóa quảng cáo.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
                        <Megaphone className="h-5 w-5 text-emerald-600" />
                        Quản lý Quảng cáo Trái / Phải
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        Mỗi vị trí (Trái/Phải) chỉ cho phép tối đa 1 quảng cáo đang bật trong cùng khung giờ (giờ Việt Nam). Phí hợp đồng chỉ ghi nhận, không thu tiền tự động.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => void load(query, page)}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                        <RefreshCw className="h-4 w-4" />
                        Tải lại
                    </button>
                    <button
                        type="button"
                        onClick={openCreate}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                        <Plus className="h-4 w-4" />
                        Thêm quảng cáo
                    </button>
                </div>
            </div>

            {toast && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                    {toast}
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    setPage(1);
                    void load(query, 1);
                }}
                className="flex gap-2"
            >
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Tìm theo tiêu đề hoặc tên bên thuê..."
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                </div>
                <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                >
                    Tìm kiếm
                </button>
            </form>

            {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang tải danh sách quảng cáo...
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
                    Chưa có hợp đồng quảng cáo nào. Bấm "Thêm quảng cáo" để tạo mới.
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                            <tr>
                                <th className="px-4 py-3">Quảng cáo / Bên thuê</th>
                                <th className="px-4 py-3">Vị trí</th>
                                <th className="px-4 py-3">Lịch thuê (VN)</th>
                                <th className="px-4 py-3">Phí hợp đồng</th>
                                <th className="px-4 py-3">Trạng thái</th>
                                <th className="px-4 py-3 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {items.map((ad) => {
                                const status = getAdScheduleStatus(ad);
                                return (
                                    <tr key={ad.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-slate-900 dark:text-slate-100">{ad.title}</div>
                                            <div className="text-xs text-slate-500">
                                                {ad.advertiserName} · {ad.contactInfo} · v{ad.version}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 font-medium">
                                            {ad.placement === "left" ? "Bên trái" : "Bên phải"}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                                            <div>Từ: {formatVnDateTime(ad.startsAt)}</div>
                                            <div>Đến: {formatVnDateTime(ad.endsAt)}</div>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                                            {formatVnd(ad.feeVnd)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.cls}`}>
                                                {status.label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    disabled={busyId === ad.id}
                                                    onClick={() => void handleToggleEnabled(ad)}
                                                    className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                                                >
                                                    {ad.enabled ? "Tắt" : "Bật"}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyId === ad.id}
                                                    onClick={() => openEdit(ad)}
                                                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Sửa
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyId === ad.id}
                                                    onClick={() => setDeleteTarget(ad)}
                                                    className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Xóa
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {total > pageSize && (
                        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                            <span>Tổng {total} hợp đồng</span>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    className="rounded border px-2.5 py-1 disabled:opacity-40"
                                >
                                    Trang trước
                                </button>
                                <button
                                    type="button"
                                    disabled={page * pageSize >= total}
                                    onClick={() => setPage((p) => p + 1)}
                                    className="rounded border px-2.5 py-1 disabled:opacity-40"
                                >
                                    Trang sau
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {formOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4" role="dialog" aria-modal="true">
                    <form
                        onSubmit={(e) => void handleSave(e)}
                        className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900 space-y-4"
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                {editing ? `Sửa hợp đồng quảng cáo (v${editing.version})` : "Tạo hợp đồng quảng cáo mới"}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setFormOpen(false)}
                                className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                Đóng
                            </button>
                        </div>

                        {formError && (
                            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                                {formError}
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label htmlFor="ad-title" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Tiêu đề quảng cáo *
                                </label>
                                <input
                                    id="ad-title"
                                    type="text"
                                    required
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <div>
                                <label htmlFor="ad-advertiser" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Tên bên thuê *
                                </label>
                                <input
                                    id="ad-advertiser"
                                    type="text"
                                    required
                                    value={form.advertiserName}
                                    onChange={(e) => setForm({ ...form, advertiserName: e.target.value })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <div>
                                <label htmlFor="ad-contact" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Thông tin liên hệ *
                                </label>
                                <input
                                    id="ad-contact"
                                    type="text"
                                    required
                                    value={form.contactInfo}
                                    onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <div>
                                <label htmlFor="ad-placement" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Vị trí hiển thị *
                                </label>
                                <select
                                    id="ad-placement"
                                    value={form.placement}
                                    onChange={(e) => setForm({ ...form, placement: e.target.value as "left" | "right" })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                >
                                    <option value="left">Bên trái (Left Rail)</option>
                                    <option value="right">Bên phải (Right Rail)</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="ad-fee" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Phí hợp đồng (VNĐ) *
                                </label>
                                <input
                                    id="ad-fee"
                                    type="number"
                                    min={0}
                                    step={1000}
                                    required
                                    value={form.feeVnd}
                                    onChange={(e) => setForm({ ...form, feeVnd: Number.parseInt(e.target.value || "0", 10) })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <div>
                                <label htmlFor="ad-image" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    URL ảnh (HTTPS hoặc nội bộ) *
                                </label>
                                <input
                                    id="ad-image"
                                    type="text"
                                    required
                                    value={form.imageUrl}
                                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <div>
                                <label htmlFor="ad-target" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Liên kết đích (targetUrl) *
                                </label>
                                <input
                                    id="ad-target"
                                    type="text"
                                    required
                                    value={form.targetUrl}
                                    onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <div>
                                <label htmlFor="ad-starts" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Bắt đầu (Giờ Việt Nam) *
                                </label>
                                <input
                                    id="ad-starts"
                                    type="datetime-local"
                                    required
                                    value={form.startsAt}
                                    onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <div>
                                <label htmlFor="ad-ends" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Kết thúc (Giờ Việt Nam) *
                                </label>
                                <input
                                    id="ad-ends"
                                    type="datetime-local"
                                    required
                                    value={form.endsAt}
                                    onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                                <input
                                    id="ad-enabled"
                                    type="checkbox"
                                    checked={form.enabled}
                                    onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                                />
                                <label htmlFor="ad-enabled" className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                    Bật hiển thị quảng cáo theo lịch thuê
                                </label>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setFormOpen(false)}
                                className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="min-h-[40px] rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                                {saving ? "Đang lưu..." : editing ? "Lưu thay đổi" : "Tạo quảng cáo"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
                    <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Xác nhận xóa quảng cáo</h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                            Quảng cáo "{deleteTarget.title}" sẽ bị xóa mềm và không còn hiển thị trên cửa hàng.
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(null)}
                                className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() => void handleDelete()}
                                className="min-h-[40px] rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                                {busyId ? "Đang xóa..." : "Xác nhận xóa"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
