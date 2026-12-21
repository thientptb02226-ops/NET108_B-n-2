import { useCallback, useEffect, useState } from "react";
import { BookOpenCheck, Bot, CheckCircle2, History, Loader2, RefreshCw, Search, ShieldAlert, XCircle } from "lucide-react";
import { api } from "../../api";
import { AdminAiChatPanel } from "./AdminAiChatPanel";

interface KnowledgeDoc {
    id: string;
    slug?: string;
    title: string;
    audience?: string;
    locale?: string;
    status: "draft" | "approved" | "withdrawn" | string;
    version: number;
    effectiveFrom?: string | null;
    effectiveTo?: string | null;
    updatedAt?: string;
}

interface KnowledgeRevision {
    id: string;
    version: number;
    status: string;
    createdAt: string;
    title?: string;
}

const STATUS_META: Record<string, { label: string; cls: string }> = {
    approved: { label: "Đã duyệt", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" },
    draft: { label: "Bản nháp", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
    withdrawn: { label: "Đã thu hồi", cls: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300" },
};

export function AdminKnowledgeView() {
    const [activeSubTab, setActiveSubTab] = useState<"chat" | "knowledge">("chat");
    const [items, setItems] = useState<KnowledgeDoc[]>([]);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [confirmAction, setConfirmAction] = useState<{ doc: KnowledgeDoc; kind: "approve" | "withdraw" } | null>(null);
    const [revisionsFor, setRevisionsFor] = useState<{ doc: KnowledgeDoc; list: KnowledgeRevision[] } | null>(null);
    const [toast, setToast] = useState<string | null>(null);

    const load = useCallback(async (q = "") => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.getAdminKnowledge(q);
            setItems(res.items ?? []);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không tải được danh sách nguồn tri thức.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const handleConfirm = async () => {
        if (!confirmAction) return;
        const { doc, kind } = confirmAction;
        setBusyId(doc.id);
        setError(null);
        try {
            if (kind === "approve") {
                await api.approveAdminKnowledge(doc.id);
                setToast(`Đã duyệt nguồn tri thức "${doc.title}".`);
            } else {
                await api.withdrawAdminKnowledge(doc.id);
                setToast(`Đã thu hồi nguồn tri thức "${doc.title}".`);
            }
            setConfirmAction(null);
            await load(query);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không thể cập nhật trạng thái nguồn tri thức.");
        } finally {
            setBusyId(null);
        }
    };

    const openRevisions = async (doc: KnowledgeDoc) => {
        setBusyId(doc.id);
        try {
            const res = await api.getAdminKnowledgeRevisions(doc.id);
            setRevisionsFor({ doc, list: res.items ?? [] });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không tải được lịch sử phiên bản.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="space-y-4">
            {/* Sub-tab switcher: AI Admin Chat vs Knowledge Base */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-700 dark:bg-slate-800/80">
                    <button
                        type="button"
                        onClick={() => setActiveSubTab("chat")}
                        className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition-all cursor-pointer ${
                            activeSubTab === "chat"
                                ? "bg-[#0A5C36] text-white shadow-xs"
                                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                        }`}
                    >
                        <Bot className="h-4 w-4" />
                        Chat AI Quản trị
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSubTab("knowledge")}
                        className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition-all cursor-pointer ${
                            activeSubTab === "knowledge"
                                ? "bg-[#0A5C36] text-white shadow-xs"
                                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                        }`}
                    >
                        <BookOpenCheck className="h-4 w-4" />
                        Nguồn tri thức AI ({items.length})
                    </button>
                </div>
            </div>

            {activeSubTab === "chat" ? (
                <AdminAiChatPanel />
            ) : (
            <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
                        <BookOpenCheck className="h-5 w-5 text-emerald-600" />
                        Quản trị nguồn tri thức AI (F07.2)
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                        Duyệt hoặc thu hồi tài liệu tri thức cho Trợ lý AI. Chỉ bản đã duyệt còn hiệu lực mới được truy xuất.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => void load(query)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                    <RefreshCw className="h-4 w-4" />
                    Tải lại
                </button>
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
                    void load(query);
                }}
                className="flex gap-2"
            >
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Tìm theo tiêu đề hoặc mã tài liệu..."
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                </div>
                <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                    Tìm kiếm
                </button>
            </form>

            {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang tải nguồn tri thức...
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
                    Chưa có tài liệu tri thức nào khớp điều kiện tìm kiếm.
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                            <tr>
                                <th className="px-4 py-3">Tài liệu</th>
                                <th className="px-4 py-3">Phạm vi</th>
                                <th className="px-4 py-3">Phiên bản</th>
                                <th className="px-4 py-3">Trạng thái</th>
                                <th className="px-4 py-3 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {items.map((doc) => {
                                const meta = STATUS_META[doc.status] ?? {
                                    label: doc.status,
                                    cls: "bg-slate-100 text-slate-700",
                                };
                                return (
                                    <tr key={doc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-slate-900 dark:text-slate-100">{doc.title}</div>
                                            {doc.slug && <div className="text-xs text-slate-500">{doc.slug}</div>}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                            {doc.audience ?? "public"} · {doc.locale ?? "vi-VN"}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">v{doc.version}</td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.cls}`}>
                                                {meta.label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    disabled={busyId === doc.id}
                                                    onClick={() => void openRevisions(doc)}
                                                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                                                >
                                                    <History className="h-3.5 w-3.5" />
                                                    Lịch sử
                                                </button>
                                                {doc.status !== "approved" && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === doc.id}
                                                        onClick={() => setConfirmAction({ doc, kind: "approve" })}
                                                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                                    >
                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                        Duyệt
                                                    </button>
                                                )}
                                                {doc.status === "approved" && (
                                                    <button
                                                        type="button"
                                                        disabled={busyId === doc.id}
                                                        onClick={() => setConfirmAction({ doc, kind: "withdraw" })}
                                                        className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                                                    >
                                                        <XCircle className="h-3.5 w-3.5" />
                                                        Thu hồi
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {confirmAction && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
                    <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                            {confirmAction.kind === "approve" ? "Xác nhận duyệt nguồn tri thức" : "Xác nhận thu hồi nguồn tri thức"}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                            {confirmAction.kind === "approve"
                                ? `Tài liệu "${confirmAction.doc.title}" (v${confirmAction.doc.version}) sẽ được xuất bản cho Trợ lý AI truy xuất.`
                                : `Tài liệu "${confirmAction.doc.title}" sẽ bị gỡ khỏi kết quả truy xuất của Trợ lý AI ngay lập tức.`}
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setConfirmAction(null)}
                                className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() => void handleConfirm()}
                                className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold text-white ${
                                    confirmAction.kind === "approve" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
                                }`}
                            >
                                {busyId ? "Đang xử lý..." : "Xác nhận"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {revisionsFor && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
                    <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                Lịch sử phiên bản: {revisionsFor.doc.title}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setRevisionsFor(null)}
                                className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                Đóng
                            </button>
                        </div>
                        <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                            {revisionsFor.list.length === 0 ? (
                                <p className="text-sm text-slate-500">Chưa có bản ghi lịch sử phiên bản.</p>
                            ) : (
                                revisionsFor.list.map((rev) => (
                                    <div key={rev.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700">
                                        <div>
                                            <span className="font-mono font-semibold">v{rev.version}</span> · {rev.status}
                                        </div>
                                        <span className="text-slate-500">{new Date(rev.createdAt).toLocaleString("vi-VN")}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
            </div>
            )}
        </div>
    );
}
