import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Calendar, Coins, ExternalLink, Film, ImagePlus, LayoutPanelLeft, Loader2, Megaphone, Pencil, Plus, Power, RefreshCw, Search, ShieldAlert, Trash2, Upload } from "lucide-react";
import { api, formatVnd } from "../../api";
import type { AdminAdvertisement, AdvertisementFormInput, AdvertisementPlacement, ReelPlacement } from "../../types";
import { isVideoMediaUrl, REEL_POSTER_SRC } from "../hero/ReelCarouselHero";

function AdMediaPreview({
    url,
    alt,
    className,
    controls = false,
}: {
    url: string;
    alt: string;
    className: string;
    controls?: boolean;
}) {
    if (isVideoMediaUrl(url)) {
        return (
            <video
                src={url}
                autoPlay
                muted
                loop
                playsInline
                controls={controls}
                aria-label={alt}
                className={className}
            />
        );
    }
    return (
        <img
            src={url}
            alt={alt}
            className={className}
            onError={(e) => {
                if (controls) e.currentTarget.style.display = "none";
            }}
            onLoad={(e) => {
                if (controls) e.currentTarget.style.display = "block";
            }}
        />
    );
}

const VN_TZ = "Asia/Ho_Chi_Minh";

const REEL_SLOTS: { placement: ReelPlacement; index: number; label: string; col: number; row: number }[] =
    Array.from({ length: 10 }, (_, i) => ({
        placement: `reel_${i + 1}` as ReelPlacement,
        index: i + 1,
        label: `Ảnh #${i + 1}`,
        col: i % 5,
        row: Math.floor(i / 5),
    }));

function getPlacementLabel(placement: AdvertisementPlacement): string {
    if (placement === "left") return "Rail Trái";
    if (placement === "right") return "Rail Phải";
    const match = /^reel_([1-9]|10)$/.exec(placement);
    if (match) return `Carousel Ảnh #${match[1]}`;
    return placement;
}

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
    const [placementFilter, setPlacementFilter] = useState<"all" | "left" | "right" | "reel">("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [toast, setToast] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<AdminAdvertisement | null>(null);
    const [form, setForm] = useState<AdvertisementFormInput>(emptyForm);
    const [formError, setFormError] = useState<string | null>(null);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<AdminAdvertisement | null>(null);
    const imageInputRef = useRef<HTMLInputElement | null>(null);

    const pageSize = 50;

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

    const openCreate = (defaultPlacement: AdvertisementPlacement = "left") => {
        setEditing(null);
        const base = emptyForm();
        if (defaultPlacement.startsWith("reel_")) {
            const now = new Date();
            const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
            const slotNum = defaultPlacement.replace("reel_", "");
            setForm({
                ...base,
                title: `Quảng cáo Carousel #${slotNum}`,
                advertiserName: "Nội bộ cửa hàng",
                contactInfo: "admin@net108khai.local",
                placement: defaultPlacement,
                targetUrl: "/",
                startsAt: toVnLocalInput(now.toISOString()),
                endsAt: toVnLocalInput(nextMonth.toISOString()),
            });
        } else {
            setForm({ ...base, placement: defaultPlacement });
        }
        setFormError(null);
        setUploadError(null);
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
        setUploadError(null);
        setFormOpen(true);
    };

    const handleUploadMedia = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        setUploadError(null);
        const lowerName = file.name.toLowerCase();
        const isImage = /^image\/(png|jpeg|webp)$/i.test(file.type) || /\.(png|jpe?g|webp)$/i.test(lowerName);
        const isVideo = /^video\/(mp4|webm)$/i.test(file.type) || /\.(mp4|webm)$/i.test(lowerName);

        if (!isImage && !isVideo) {
            setUploadError("Chỉ hỗ trợ ảnh (PNG, JPG, WebP) hoặc video (MP4, WebM).");
            return;
        }
        const maxBytes = isVideo ? 25 * 1024 * 1024 : 5 * 1024 * 1024;
        if (file.size <= 0 || file.size > maxBytes) {
            setUploadError(isVideo ? "Video tải lên tối đa 25 MB." : "Ảnh tải lên tối đa 5 MB.");
            return;
        }

        setUploadingImage(true);
        try {
            const uploaded = await api.uploadProductAsset(file);
            setForm((prev) => ({ ...prev, imageUrl: uploaded.url }));
        } catch (err) {
            setUploadError(err instanceof Error ? err.message : "Không tải được tệp lên máy chủ.");
        } finally {
            setUploadingImage(false);
        }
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

    const activeAds = items.filter((ad) => getAdScheduleStatus(ad).label === "Đang chạy");
    const activeLeft = activeAds.find((ad) => ad.placement === "left");
    const activeRight = activeAds.find((ad) => ad.placement === "right");
    const activeRailCount = (activeLeft ? 1 : 0) + (activeRight ? 1 : 0);
    const activeReelCount = REEL_SLOTS.filter((slot) => activeAds.some((ad) => ad.placement === slot.placement)).length;
    const totalFeeVnd = items.reduce((sum, ad) => sum + (ad.feeVnd || 0), 0);
    const visibleItems =
        placementFilter === "all"
            ? items
            : placementFilter === "reel"
              ? items.filter((ad) => ad.placement.startsWith("reel_"))
              : items.filter((ad) => ad.placement === placementFilter);

    const getSlotAd = (placement: ReelPlacement): AdminAdvertisement | undefined =>
        activeAds.find((ad) => ad.placement === placement) ?? items.find((ad) => ad.placement === placement);

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A5C36] text-white shadow-sm">
                        <Megaphone className="h-5 w-5" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            Quản lý Quảng cáo (Rail &amp; Carousel 10 ảnh Trang chủ)
                        </h2>
                        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                            Quản lý 2 banner Rail Trái/Phải và 10 thẻ ảnh Carousel cong 3D ở trang chủ (GMT+7). Ô chưa gắn quảng cáo sẽ hiển thị ảnh/video mặc định.
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => void load(query, page)}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                        <RefreshCw className="h-4 w-4" />
                        Tải lại
                    </button>
                    <button
                        type="button"
                        onClick={() => openCreate("reel_1")}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0A5C36] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#08492A] cursor-pointer"
                    >
                        <Plus className="h-4 w-4" />
                        Thêm quảng cáo
                    </button>
                </div>
            </div>

            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <span>Tổng hợp đồng</span>
                        <Megaphone className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{total}</div>
                    <p className="mt-1 text-xs text-slate-500">Hợp đồng quảng cáo đã tạo</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <span>Đang hiển thị</span>
                        <LayoutPanelLeft className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="mt-2 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                        {activeRailCount + activeReelCount} / 12
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                        Rail {activeRailCount}/2 · Carousel {activeReelCount}/10
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <span>Phí ghi nhận</span>
                        <Coins className="h-4 w-4 text-amber-600" />
                    </div>
                    <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                        {formatVnd(totalFeeVnd)}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Tổng giá trị hợp đồng trang hiện tại</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <span>Trạng thái Rail hai bên</span>
                        <Calendar className="h-4 w-4 text-sky-600" />
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${activeLeft ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                            Trái: {activeLeft ? "Đang bật" : "Trống"}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${activeRight ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                            Phải: {activeRight ? "Đang bật" : "Trống"}
                        </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">Carousel tự dùng ảnh mặc định khi ô trống</p>
                </div>
            </div>

            {/* 2-Column Live Slot Preview */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {([
                    { key: "left" as const, title: "Vị trí Rail Trái (Storefront Left)", ad: activeLeft },
                    { key: "right" as const, title: "Vị trí Rail Phải (Storefront Right)", ad: activeRight },
                ]).map((slot) => (
                    <div
                        key={slot.key}
                        className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                        {slot.ad ? (
                            <>
                                <div className="flex items-center gap-3 min-w-0">
                                    <AdMediaPreview
                                        url={slot.ad.imageUrl}
                                        alt={slot.ad.title}
                                        className="h-16 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                                    />
                                    <div className="min-w-0">
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                            {slot.title}
                                        </span>
                                        <div className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                                            {slot.ad.title}
                                        </div>
                                        <div className="truncate text-xs text-slate-500">
                                            {slot.ad.advertiserName} · {formatVnd(slot.ad.feeVnd)}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                    <a
                                        href={slot.ad.targetUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                                        title="Mở liên kết đích"
                                    >
                                        <ExternalLink className="h-4 w-4" />
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => openEdit(slot.ad!)}
                                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                        Sửa
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="flex w-full items-center justify-between gap-3">
                                <div>
                                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                        {slot.title}
                                    </div>
                                    <div className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                                        Vị trí đang trống — chưa có banner hiển thị
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => openCreate(slot.key)}
                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Đặt banner {slot.key === "left" ? "Trái" : "Phải"}
                                </button>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* 10-Card Homepage Carousel Slot Manager */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-[#0A5C36] dark:bg-emerald-950/60 dark:text-emerald-300">
                            <Film className="h-4 w-4" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                Carousel 10 ảnh Trang chủ (Reel #1 – #10)
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Bấm vào từng thẻ để thay ảnh quảng cáo, gắn link chuyển hướng hoặc khôi phục về video mặc định.
                            </p>
                        </div>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#0A5C36] dark:bg-emerald-950/60 dark:text-emerald-300">
                        {activeReelCount} / 10 ô đang bật quảng cáo riêng
                    </span>
                </div>

                {query.trim() !== "" && (
                    <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                        Đang lọc theo từ khóa "{query.trim()}" — danh sách ô dưới đây chỉ phản ánh các hợp đồng khớp kết quả tìm kiếm.
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
                    {REEL_SLOTS.map((slot) => {
                        const slotAd = getSlotAd(slot.placement);
                        const slotStatus = slotAd ? getAdScheduleStatus(slotAd) : null;
                        const isLive = slotStatus?.label === "Đang chạy";

                        return (
                            <div
                                key={slot.placement}
                                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800/50"
                            >
                                <div className="relative aspect-[3/4] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                                    {slotAd ? (
                                        <>
                                            <AdMediaPreview
                                                url={slotAd.imageUrl}
                                                alt={slotAd.title}
                                                className={`h-full w-full object-cover ${isLive ? "" : "opacity-65 grayscale-[30%]"}`}
                                            />
                                            {isVideoMediaUrl(slotAd.imageUrl) && (
                                                <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
                                                    VIDEO
                                                </span>
                                            )}
                                        </>
                                    ) : (
                                        <div
                                            aria-label={`Ảnh mặc định ${slot.label}`}
                                            className="h-full w-full"
                                            style={{
                                                backgroundImage: `url(${REEL_POSTER_SRC})`,
                                                backgroundSize: "500% 200%",
                                                backgroundPosition: `${(slot.col / 4) * 100}% ${slot.row * 100}%`,
                                            }}
                                        />
                                    )}

                                    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-1 bg-gradient-to-b from-black/65 via-black/25 to-transparent p-2">
                                        <span className="rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white">
                                            #{slot.index}
                                        </span>
                                        {slotStatus ? (
                                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${slotStatus.cls}`}>
                                                {slotStatus.label}
                                            </span>
                                        ) : (
                                            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-800">
                                                Mặc định
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-1 flex-col justify-between p-2.5">
                                    <div>
                                        <div className="line-clamp-1 text-xs font-bold text-slate-900 dark:text-slate-100">
                                            {slotAd ? slotAd.title : `Thẻ Reel ${slot.label}`}
                                        </div>
                                        <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                                            {slotAd ? slotAd.targetUrl : "Hiển thị video mặc định"}
                                        </div>
                                    </div>

                                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                        {slotAd ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(slotAd)}
                                                    className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                                                >
                                                    <Pencil className="h-3 w-3" />
                                                    Sửa
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyId === slotAd.id}
                                                    onClick={() => void handleToggleEnabled(slotAd)}
                                                    title={slotAd.enabled ? "Tạm tắt quảng cáo này" : "Bật quảng cáo này"}
                                                    className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                                                >
                                                    <Power className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyId === slotAd.id}
                                                    onClick={() => setDeleteTarget(slotAd)}
                                                    title="Xóa để về ảnh mặc định"
                                                    className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => openCreate(slot.placement)}
                                                className="inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#0A5C36] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#08492A] cursor-pointer"
                                            >
                                                <ImagePlus className="h-3.5 w-3.5" />
                                                Thay quảng cáo
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {toast && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                    {toast}
                </div>
            )}

            {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                    <div className="flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4 shrink-0" />
                        <span>
                            {error === "Failed to fetch"
                                ? "Chưa kết nối được tới máy chủ API (localhost:5274). Hãy kiểm tra backend đang chạy rồi bấm Thử lại."
                                : error}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => void load(query, page)}
                        className="rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                        Thử lại
                    </button>
                </div>
            )}

            {/* Search + Placement Filter */}
            <div className="flex flex-wrap items-center gap-3">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        setPage(1);
                        void load(query, 1);
                    }}
                    className="flex flex-1 min-w-[260px] gap-2"
                >
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Tìm theo tiêu đề hoặc tên bên thuê..."
                            className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm text-slate-900 focus:border-[#0A5C36] focus:outline-none focus:ring-2 focus:ring-[#0A5C36]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                    </div>
                    <button
                        type="submit"
                        className="min-h-[42px] rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-emerald-600 dark:hover:bg-emerald-700"
                    >
                        Tìm kiếm
                    </button>
                </form>

                <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
                    {([
                        { id: "all", label: "Tất cả" },
                        { id: "reel", label: "Carousel 10 ảnh" },
                        { id: "left", label: "Vị trí Trái" },
                        { id: "right", label: "Vị trí Phải" },
                    ] as const).map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setPlacementFilter(tab.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                placementFilter === tab.id
                                    ? "bg-[#0A5C36] text-white"
                                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang tải danh sách quảng cáo...
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
                    Chưa có hợp đồng quảng cáo nào. Bấm "Thêm quảng cáo" hoặc "Thay quảng cáo" trên 10 ảnh phía trên để tạo mới.
                </div>
            ) : visibleItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-10 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
                    Không có hợp đồng nào thuộc bộ lọc vị trí đã chọn.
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
                            {visibleItems.map((ad) => {
                                const status = getAdScheduleStatus(ad);
                                return (
                                    <tr key={ad.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <AdMediaPreview
                                                    url={ad.imageUrl}
                                                    alt={ad.title}
                                                    className="h-11 w-9 shrink-0 rounded-md border border-slate-200 object-cover dark:border-slate-700"
                                                />
                                                <div>
                                                    <div className="font-semibold text-slate-900 dark:text-slate-100">{ad.title}</div>
                                                    <div className="text-xs text-slate-500">
                                                        {ad.advertiserName} · {ad.contactInfo} · v{ad.version}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 font-medium">
                                            <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                                {getPlacementLabel(ad.placement)}
                                            </span>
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
                                    onChange={(e) => setForm({ ...form, placement: e.target.value as AdvertisementPlacement })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                >
                                    <optgroup label="Banner hai bên (Rail)">
                                        <option value="left">Bên trái (Left Rail)</option>
                                        <option value="right">Bên phải (Right Rail)</option>
                                    </optgroup>
                                    <optgroup label="Carousel 10 ảnh Trang chủ">
                                        {REEL_SLOTS.map((slot) => (
                                            <option key={slot.placement} value={slot.placement}>
                                                Carousel Trang chủ — {slot.label}
                                            </option>
                                        ))}
                                    </optgroup>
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
                            <div className="sm:col-span-2">
                                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                                    <label htmlFor="ad-image" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        Ảnh hoặc Video quảng cáo (URL hoặc tải trực tiếp từ máy) *
                                    </label>
                                    <div>
                                        <input
                                            ref={imageInputRef}
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,.mp4,.webm"
                                            className="hidden"
                                            onChange={(e) => void handleUploadMedia(e)}
                                        />
                                        <button
                                            type="button"
                                            disabled={uploadingImage}
                                            onClick={() => imageInputRef.current?.click()}
                                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                                        >
                                            {uploadingImage ? (
                                                <>
                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    Đang tải tệp lên...
                                                </>
                                            ) : (
                                                <>
                                                    <Upload className="h-3.5 w-3.5" />
                                                    Tải ảnh / video lên
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                                <input
                                    id="ad-image"
                                    type="text"
                                    required
                                    placeholder="/api/v1/product-assets/... (.png/.jpg/.webp/.mp4/.webm) hoặc https://..."
                                    value={form.imageUrl}
                                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                    Hỗ trợ ảnh PNG/JPG/WebP (≤ 5 MB) hoặc video MP4/WebM (≤ 25 MB).
                                </p>
                                {uploadError && (
                                    <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                                        {uploadError}
                                    </p>
                                )}
                                {form.imageUrl.trim() && (
                                    <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/60">
                                        <AdMediaPreview
                                            url={form.imageUrl.trim()}
                                            alt="Xem trước nội dung quảng cáo"
                                            controls={isVideoMediaUrl(form.imageUrl)}
                                            className={
                                                isVideoMediaUrl(form.imageUrl)
                                                    ? "h-28 w-24 shrink-0 rounded-lg border border-slate-200 bg-black object-cover dark:border-slate-700"
                                                    : "h-20 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-cover dark:border-slate-700"
                                            }
                                        />
                                        <div className="min-w-0 text-xs text-slate-600 dark:text-slate-300">
                                            <div className="font-semibold text-slate-800 dark:text-slate-100">
                                                {isVideoMediaUrl(form.imageUrl) ? "Xem trước video hiển thị" : "Xem trước ảnh hiển thị"}
                                            </div>
                                            <div className="mt-0.5 truncate text-[11px] text-slate-500">{form.imageUrl.trim()}</div>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="ad-target" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    Liên kết đích (targetUrl) *
                                </label>
                                <input
                                    id="ad-target"
                                    type="text"
                                    required
                                    placeholder="/ hoặc /events/voucher-hunt hoặc https://..."
                                    value={form.targetUrl}
                                    onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                    Hỗ trợ đường dẫn nội bộ (ví dụ: <code>/events/voucher-hunt</code>, <code>/</code>) hoặc liên kết <code>https://...</code>
                                </p>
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
                                disabled={saving || uploadingImage}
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
