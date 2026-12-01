import { AdminUsersView } from './AdminUsersView';
import { AdminWarehouseOpsView } from './AdminWarehouseOpsView';
import { AdminBooksView } from './AdminBooksView';
import { AdminSupportView } from './AdminSupportView';
import { AdminReportsView } from './AdminReportsView';
import { AdminSettingsView } from './AdminSettingsView';
import { AdminSellersView, AdminKnowledgeView } from './AdminOrdersSellersAiView';
import { AdminOrdersLiveView } from './AdminOrdersLiveView';

export type PendingSection =
  | 'orders'
  | 'users'
  | 'sellers'
  | 'warehouses'
  | 'books'
  | 'knowledge'
  | 'support'
  | 'reports'
  | 'settings';

export function AdminModulePreview({ section }: { section: PendingSection }) {
  if (section === 'users') return <AdminUsersView />;
  if (section === 'warehouses') return <AdminWarehouseOpsView activeTab="overview" />;
  if (section === 'books') return <AdminBooksView />;
  if (section === 'support') return <AdminSupportView />;
  if (section === 'reports') return <AdminReportsView />;
  if (section === 'settings') return <AdminSettingsView />;
  if (section === 'orders') return <AdminOrdersLiveView />;
  if (section === 'sellers') return <AdminSellersView />;
  if (section === 'knowledge') return <AdminKnowledgeView />;
  return null;
}
