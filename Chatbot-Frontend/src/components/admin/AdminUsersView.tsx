import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LockKeyhole, RefreshCw, Search, ShieldCheck, UserRoundCheck, Users } from "lucide-react";
import { api } from "../../api";
import type { AdminAuditEvent, AdminStaffAccount } from "../../types";

const staffRoles = [
    { id: "CatalogManager", name: "Quản lý sản phẩm", scope: "Danh mục và sản phẩm" },
    { id: "InventoryManager", name: "Quản lý kho", scope: "Tồn SKU và điều chỉnh" },
    { id: "SupportAgent", name: "Chăm sóc khách hàng", scope: "Hỗ trợ và đổi trả" },
] as const;

export function AdminUsersView() {
    const [accounts, setAccounts] = useState<AdminStaffAccount[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [selectedId, setSelectedId] = useState("");
    const [ownId, setOwnId] = useState("");
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [tab, setTab] = useState<"accounts" | "permissions" | "audit">("accounts");
    const [audit, setAudit] = useState<AdminAuditEvent[]>([]);
    const [auditPage, setAuditPage] = useState(1);
    const [auditTotal, setAuditTotal] = useState(0);

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const result = await api.getAdminStaff(search, page);
            setAccounts(result.items);
            setTotal(result.total);
            setSelectedId((id) => result.items.some((item) => item.id === id) ? id : result.items[0]?.id ?? "");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không tải được tài khoản.");
            setAccounts([]);
        } finally {
            setLoading(false);
        }
    }, [search, page]);

    useEffect(() => { void load(); }, [load]);
    useEffect(() => { void api.getMe().then((me) => setOwnId(me.id)).catch(() => {}); }, []);
    useEffect(() => {
        if (tab !== "audit") return;
        api.getAdminStaffAudit(auditPage).then((result) => { setAudit(result.items); setAuditTotal(result.total); })
            .catch((err) => setError(err instanceof Error ? err.message : "Không tải được nhật ký."));
    }, [tab, auditPage, notice]);
    const selected = accounts.find((item) => item.id === selectedId);

    const changeRole = async (account: AdminStaffAccount, role: string, enabled: boolean) => {
        setBusy(`${account.id}:${role}`);
        setError("");
        try {
            await api.setAdminStaffRole(account.id, role, enabled);
            await load();
            setNotice(`${enabled ? "Đã cấp" : "Đã thu hồi"} vai trò ${staffRoles.find((item) => item.id === role)?.name || role} cho ${account.email}.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không cập nhật được vai trò.");
        } finally {
            setBusy("");
        }
    };

    const changeLock = async (account: AdminStaffAccount) => {
        setBusy(`${account.id}:lock`);
        setError("");
        try {
            await api.setAdminStaffLock(account.id, !account.isLocked);
            await load();
            setNotice(`${account.isLocked ? "Đã mở khóa" : "Đã khóa"} ${account.email}.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không cập nhật được trạng thái tài khoản.");
        } finally {
            setBusy("");
        }
    };

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        setPage(1);
        setSearch(query.trim());
    };

    return <div className="space-y-5 text-[#1E2B22]">
        <div className="flex flex-wrap items-start justify-between gap-3"><div>
            <h1 className="font-serif text-3xl font-bold text-[#14291D]">Tài khoản & Vai trò</h1>
            <p className="mt-1 text-sm text-[#5B695E]">Phân quyền nhân viên vận hành sàn từ tài khoản đã đăng ký và xác thực email.</p>
        </div><button type="button" onClick={() => void load()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#C9D5C9] bg-white px-4 text-sm font-semibold"><RefreshCw className="h-4 w-4" /> Làm mới</button></div>
        {error && <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900">{error}</div>}
        {notice && <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</div>}
        <div className="grid gap-3 sm:grid-cols-3">
            {[
                { icon: Users, label: "Tổng tài khoản", value: total },
                { icon: UserRoundCheck, label: "Đã xác thực trong trang", value: accounts.filter((item) => item.emailConfirmed).length },
                { icon: LockKeyhole, label: "Đang khóa trong trang", value: accounts.filter((item) => item.isLocked).length },
            ].map(({ icon: Icon, label, value }) => <div key={label} className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-4"><Icon className="h-5 w-5 text-[#0D4A2E]" /><p className="mt-2 text-xs text-[#617064]">{label}</p><strong className="text-2xl">{value}</strong></div>)}
        </div>
        <div className="flex gap-6 border-b border-[#DCE3D7] text-sm font-semibold">{([['accounts', 'Danh sách tài khoản'], ['permissions', 'Ma trận quyền'], ['audit', 'Nhật ký quản trị']] as const).map(([id, label]) => <button key={id} type="button" onClick={() => setTab(id)} className={`min-h-11 border-b-2 px-1 ${tab === id ? 'border-[#0D4A2E] text-[#0D4A2E]' : 'border-transparent text-[#617064]'}`}>{label}</button>)}</div>
        {tab === "audit" ? <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5"><h2 className="font-serif text-xl font-bold">Lịch sử phân quyền và khóa tài khoản</h2><div className="mt-4 space-y-2">{audit.length === 0 ? <p className="text-sm text-[#617064]">Chưa có thao tác quản trị nào.</p> : audit.map((entry) => <div key={entry.id} className="rounded-xl border border-[#DCE3D7] p-3 text-sm"><strong>{entry.action === 'role_granted' ? 'Cấp quyền' : entry.action === 'role_revoked' ? 'Thu hồi quyền' : entry.action === 'account_locked' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}</strong><span className="ml-2 text-[#617064]">{new Date(entry.createdAt).toLocaleString('vi-VN')}</span><p className="mt-1 break-all">Đối tượng: {entry.targetUserId} · Người thực hiện: {entry.actorUserId} · {entry.detail}</p></div>)}</div><div className="mt-4 flex items-center gap-2 text-sm"><button type="button" disabled={auditPage <= 1} onClick={() => setAuditPage(auditPage - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Trước</button><span>Trang {auditPage} · {auditTotal} sự kiện</span><button type="button" disabled={auditPage * 20 >= auditTotal} onClick={() => setAuditPage(auditPage + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Sau</button></div></section> : tab === "permissions" ? <div className="overflow-x-auto rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5"><h2 className="mb-3 font-serif text-xl font-bold">Quyền vận hành</h2><table className="w-full min-w-[540px] text-left text-sm"><thead className="bg-[#EAF1E8]"><tr><th className="p-3">Vai trò</th><th className="p-3">Phạm vi</th><th className="p-3">Cách cấp</th></tr></thead><tbody><tr className="border-b"><td className="p-3 font-semibold">Admin</td><td className="p-3">Toàn bộ khu quản trị</td><td className="p-3">Chỉ cấp qua lệnh quản trị máy chủ</td></tr>{staffRoles.map((role) => <tr key={role.id} className="border-b"><td className="p-3 font-semibold">{role.name}</td><td className="p-3">{role.scope}</td><td className="p-3">Admin cấp cho email đã xác thực</td></tr>)}</tbody></table></div> :
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
                <section className="min-w-0 rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-4 sm:p-5"><form onSubmit={submitSearch} className="mb-4 flex gap-2"><label className="relative flex-1"><span className="sr-only">Tìm theo email</span><Search className="absolute left-3 top-3 h-4 w-4 text-[#617064]" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm email tài khoản" className="min-h-11 w-full rounded-xl border border-[#D4DDD0] bg-white pl-10 pr-3 text-sm" /></label><button type="submit" className="min-h-11 rounded-xl bg-[#0D4A2E] px-4 text-sm font-semibold text-white">Tìm</button></form>
                    {loading ? <p role="status" className="py-10 text-center text-sm text-[#617064]">Đang tải tài khoản…</p> : accounts.length === 0 ? <p className="py-10 text-center text-sm text-[#617064]">Không có tài khoản phù hợp. Người dùng cần đăng ký và xác thực email trước khi được cấp vai trò.</p> : <div className="space-y-2">{accounts.map((account) => <button key={account.id} type="button" onClick={() => setSelectedId(account.id)} className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-xl border px-4 text-left ${selectedId === account.id ? 'border-[#0D4A2E] bg-[#EAF4E9]' : 'border-[#DCE3D7] bg-white hover:border-[#0D4A2E]'}`}><div className="min-w-0"><strong className="block truncate text-sm">{account.email}</strong><span className="text-xs text-[#617064]">{account.roles.length ? account.roles.join(", ") : "Khách hàng"}</span></div><span className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${account.isLocked ? 'bg-rose-100 text-rose-800' : account.emailConfirmed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{account.isLocked ? 'Đã khóa' : account.emailConfirmed ? 'Đã xác thực' : 'Chưa xác thực'}</span></button>)}</div>}
                    <div className="mt-4 flex items-center justify-between text-xs text-[#617064]"><span>Trang {page} · {total} tài khoản</span><div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="min-h-9 rounded-lg border px-3 disabled:opacity-40">Trước</button><button type="button" disabled={page * 20 >= total} onClick={() => setPage(page + 1)} className="min-h-9 rounded-lg border px-3 disabled:opacity-40">Sau</button></div></div>
                </section>
                <aside className="h-fit rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5"><div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-[#0D4A2E]" /><h2 className="font-serif text-xl font-bold">Phân quyền</h2></div>{selected ? <div className="mt-4 space-y-4"><div><strong className="break-all text-sm">{selected.email}</strong><p className="text-xs text-[#617064]">{selected.emailConfirmed ? 'Email đã xác thực' : 'Cần xác thực email trước khi cấp quyền'}</p></div><div className="space-y-2">{staffRoles.map((role) => <label key={role.id} className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-[#DCE3D7] bg-white p-3"><span><strong className="block text-sm">{role.name}</strong><small className="text-[#617064]">{role.scope}</small></span><input type="checkbox" checked={selected.roles.includes(role.id)} disabled={!selected.emailConfirmed || selected.id === ownId || !!busy} onChange={(event) => void changeRole(selected, role.id, event.target.checked)} className="h-5 w-5 accent-[#0D4A2E]" /></label>)}</div><button type="button" disabled={selected.id === ownId || !!busy} onClick={() => void changeLock(selected)} className={`min-h-11 w-full rounded-xl border px-4 text-sm font-semibold disabled:opacity-40 ${selected.isLocked ? 'border-emerald-400 text-emerald-800' : 'border-rose-300 text-rose-800'}`}>{selected.isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}</button><p className="text-xs text-[#617064]">Không thể tự khóa hoặc đổi vai trò của chính mình. Quyền Admin chỉ cấp qua lệnh quản trị máy chủ.</p></div> : <p className="mt-4 text-sm text-[#617064]">Chọn tài khoản để xem quyền.</p>}</aside>
            </div>}
    </div>;
}
