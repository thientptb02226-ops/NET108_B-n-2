import { AdminUsersView } from './AdminUsersView';
import { AdminWarehouseOpsView } from './AdminWarehouseOpsView';
import { AdminBooksView } from './AdminBooksView';
import { AdminSupportView } from './AdminSupportView';
import { AdminReportsView } from './AdminReportsView';
import { AdminSettingsView } from './AdminSettingsView';
import { AdminSellersView } from './AdminOrdersSellersAiView';
import { AdminKnowledgeView } from './AdminKnowledgeView';
import { AdminAdvertisementsView } from './AdminAdvertisementsView';
import { AdminOrdersLiveView } from './AdminOrdersLiveView';
import { AdminAutomationConfigView } from './AdminAutomationConfigView';
import { AdminExceptionsView } from './AdminExceptionsView';
import { AdminExecutionLogsView } from './AdminExecutionLogsView';
import { AdminCommerceModulesView } from './AdminCommerceModulesView';

export type PendingSection =
  | 'orders'
  | 'automation'
  | 'exceptions'
  | 'execution-logs'
  | 'ai-commerce-ops'
  | 'users'
  | 'sellers'
  | 'warehouses'
  | 'books'
  | 'knowledge'
  | 'advertisements'
  | 'support'
  | 'reports'
  | 'settings';

export function AdminModulePreview({
  section,
  selectedOrderId,
  ordersRefreshNonce,
  onSelectOrder,
  onAskCopilot,
  onDataChanged,
  onNavigateSection,
}: {
  section: PendingSection;
  selectedOrderId?: string;
  ordersRefreshNonce?: number;
  onSelectOrder?: (orderId: string, orderCode?: string | null) => void;
  onAskCopilot?: (prompt: string) => void;
  onDataChanged?: () => void;
  onNavigateSection?: (sec: string) => void;
}) {
  if (section === 'automation') return <AdminAutomationConfigView onDataChanged={() => onDataChanged?.()} />;
  if (section === 'exceptions')
    return (
      <AdminExceptionsView
        onDataChanged={() => onDataChanged?.()}
        onOpenOrder={(orderId) => {
          onSelectOrder?.(orderId, null);
          onNavigateSection?.('orders');
        }}
        onAskCopilot={(prompt) => onAskCopilot?.(prompt)}
      />
    );
  if (section === 'execution-logs') return <AdminExecutionLogsView onDataChanged={() => onDataChanged?.()} />;
  if (section === 'ai-commerce-ops')
    return (
      <AdminCommerceModulesView
        onDataChanged={() => onDataChanged?.()}
        onNavigateSection={(sec) => onNavigateSection?.(sec)}
      />
    );
  if (section === 'users') return <AdminUsersView />;
  if (section === 'warehouses') return <AdminWarehouseOpsView activeTab="overview" />;
  if (section === 'books') return <AdminBooksView />;
  if (section === 'support') return <AdminSupportView />;
  if (section === 'reports') return <AdminReportsView />;
  if (section === 'settings') return <AdminSettingsView />;
  if (section === 'orders')
    return (
      <AdminOrdersLiveView
        initialOrderId={selectedOrderId}
        refreshNonce={ordersRefreshNonce}
        onSelectOrder={onSelectOrder}
        onAskCopilot={onAskCopilot}
      />
    );
  if (section === 'sellers') return <AdminSellersView />;
  if (section === 'knowledge') return <AdminKnowledgeView />;
  if (section === 'advertisements') return <AdminAdvertisementsView />;
  return null;
}
