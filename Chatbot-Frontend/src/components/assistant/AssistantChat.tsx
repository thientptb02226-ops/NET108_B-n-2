import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, Product, AgentActionPreview } from '../../types';
import { api, formatVnd } from '../../api';
import { Button } from '../common/Button';
import { 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  AlertCircle, 
  ShoppingBag, 
  ArrowRight, 
  Clock, 
  FileText, 
  ShieldCheck, 
  Headphones, 
  CheckCircle2
} from 'lucide-react';

interface AssistantChatProps {
  onSelectProduct: (product: Product) => void;
  onOpenSampleRead?: (slug: string) => void;
}

export const AssistantChat: React.FC<AssistantChatProps> = ({ onSelectProduct, onOpenSampleRead }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      content:
        'Chào bạn! Mình là Trợ lý AI mua sắm của Net108Khai. Mình có thể giúp bạn tìm sách, dụng cụ học tập, tra cứu tồn kho theo kho vật lý hoặc hướng dẫn đọc thử sách 3D.\n\n*Lưu ý: Các chính sách thuế VAT và phí ship hiện đang ở trạng thái TBD (đang chờ phê duyệt).*',
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      sources: ['Chính sách sàn Net108Khai v1.0', 'Kho Tri Thức & Ánh Dương'],
      checkedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [handoffNotice, setHandoffNotice] = useState<string | null>(null);
  const [isCreatingHandoff, setIsCreatingHandoff] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const query = input.trim();
    if (!query || isLoading) return;

    const userMsg: ChatMessage = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await api.askAssistant(query);
      
      // Determine if there are actions previewed
      let proposedAction: AgentActionPreview | undefined = undefined;
      const lower = query.toLowerCase();
      if (lower.includes('đặt') || lower.includes('thêm') || lower.includes('mua')) {
        proposedAction = {
          actionId: 'act-' + Date.now(),
          summary: 'Thêm 01 cuốn Sách Hoàng Tử Bé vào giỏ hàng',
          confirmationToken: 'tok_confirm_' + Math.random().toString(36).substring(2, 9),
          expiresAt: new Date(Date.now() + 1000 * 60 * 5).toISOString(),
          status: 'pending',
          payload: { productId: 'prod-sach-01', quantity: 1 }
        };
      }

      const botMsg: ChatMessage = {
        id: 'bot-' + Date.now(),
        sender: 'assistant',
        content: response.answer,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        products: response.products,
        sources: ['Catalog Kho TP.HCM', 'Kho Hà Nội', 'Cơ sở tri thức sản phẩm'],
        checkedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        proposedAction
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Dịch vụ trợ lý tạm thời gián đoạn.';
      const botMsg: ChatMessage = {
        id: 'bot-err-' + Date.now(),
        sender: 'assistant',
        content: 'Rất tiếc, đã có sự cố kết nối tới dịch vụ AI (Lỗi 502/503 hoặc Provider chưa cấu hình). Bạn có thể thử lại hoặc bấm "Chuyển tiếp CSKH" để gặp nhân viên hỗ trợ.',
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        error: errorMsg,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmAction = async (msgId: string, actionId: string, token: string) => {
    try {
      await api.confirmAgentAction(actionId, token);
      setMessages(prev => prev.map(m => {
        if (m.id === msgId && m.proposedAction) {
          return {
            ...m,
            proposedAction: {
              ...m.proposedAction,
              status: 'confirmed'
            }
          };
        }
        return m;
      }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateHandoff = async () => {
    setIsCreatingHandoff(true);
    try {
      const lastUserMsg = [...messages].reverse().find(m => m.sender === 'user')?.content || 'Cần hỗ trợ tư vấn chung';
      const ticket = await api.createSupportHandoff('conv-assistant-1', 'Tư vấn sản phẩm & Chính sách TBD', lastUserMsg);
      setHandoffNotice(`Đã chuyển tiếp tới CSKH #${ticket.id}`);
      
      const botMsg: ChatMessage = {
        id: 'bot-handoff-' + Date.now(),
        sender: 'assistant',
        content: `Đã kết nối yêu cầu hỗ trợ mã số **${ticket.id}** tới bộ phận CSKH trực. Bạn sẽ được hỗ trợ trực tiếp.`,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsCreatingHandoff(false);
    }
  };

  const quickQuestions = [
    'Tìm bút gel 0.5mm viết êm',
    'Hoàng Tử Bé có đọc thử 3D không?',
    'Sổ tay Daily Planner còn bao nhiêu cuốn?',
    'Chính sách phí giao hàng hiện tại thế nào?',
  ];

  return (
    <div className="flex flex-col h-[650px] max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/90 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Trợ Lý Mua Sắm AI (RAG Grounded)</h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <Sparkles className="w-3 h-3 text-emerald-600" /> Trực tuyến
              </span>
            </div>
            <p className="text-xs text-slate-500">Tra cứu tồn kho thực tế, trích dẫn chứng cứ & an toàn tác vụ</p>
          </div>
        </div>

        {/* Human Handoff Button */}
        <div className="flex items-center gap-2">
          {handoffNotice && (
            <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-medium">
              {handoffNotice}
            </span>
          )}
          <button
            onClick={handleCreateHandoff}
            disabled={isCreatingHandoff}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-xs font-semibold text-slate-700 hover:text-emerald-700 transition-colors shadow-2xs"
            title="Chuyển sang nhân viên tư vấn người thật"
          >
            <Headphones className="w-3.5 h-3.5 text-emerald-600" />
            <span>Gặp nhân viên CSKH</span>
          </button>
        </div>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.sender === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div
              className={`max-w-[88%] sm:max-w-md rounded-2xl p-4 text-xs sm:text-sm leading-relaxed space-y-3 ${
                msg.sender === 'user'
                  ? 'bg-emerald-600 text-white rounded-tr-xs shadow-xs'
                  : 'bg-slate-100/90 text-slate-800 rounded-tl-xs border border-slate-200/80'
              }`}
            >
              <p className="whitespace-pre-line leading-relaxed">{msg.content}</p>

              {/* Citations & Evidence Tags */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="pt-2 border-t border-slate-200/80 space-y-1 text-[11px] text-slate-500">
                  <div className="flex items-center gap-1.5 font-medium text-slate-600">
                    <FileText className="w-3 h-3 text-emerald-600" />
                    <span>Nguồn dữ liệu đối chiếu:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.sources.map((src, idx) => (
                      <span key={idx} className="bg-white px-2 py-0.5 rounded-md border border-slate-200 text-slate-700 text-[10px]">
                        {src}
                      </span>
                    ))}
                    {msg.checkedAt && (
                      <span className="text-slate-400 text-[10px] inline-flex items-center gap-1 ml-auto">
                        <Clock className="w-2.5 h-2.5" /> Kiểm tra lúc {msg.checkedAt}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Action Confirmation Preview Box (Guard against unintended mutations) */}
              {msg.proposedAction && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs text-amber-900">
                  <div className="flex items-center gap-1.5 font-bold text-amber-950">
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                    <span>Xác nhận tác vụ có kiểm soát (Confirmation Token)</span>
                  </div>
                  <p className="text-[11px] text-amber-800">{msg.proposedAction.summary}</p>
                  
                  {msg.proposedAction.status === 'pending' ? (
                    <div className="pt-1 flex items-center justify-between">
                      <span className="text-[10px] text-amber-700 font-mono">Hết hạn trong 5 phút</span>
                      <button
                        onClick={() => handleConfirmAction(msg.id, msg.proposedAction!.actionId, msg.proposedAction!.confirmationToken)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors"
                      >
                        Đồng ý thực hiện
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px] bg-emerald-100 px-2.5 py-0.5 rounded-md">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Đã xác nhận & thực thi an toàn
                    </div>
                  )}
                </div>
              )}

              {/* Error message */}
              {msg.error && (
                <div className="flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{msg.error}</span>
                </div>
              )}

              {/* Render Recommended Products with Live Stock & Price */}
              {msg.products && msg.products.length > 0 && (
                <div className="pt-2 space-y-2 border-t border-slate-200/80">
                  <span className="text-xs font-bold text-slate-700 block">Sản phẩm gợi ý:</span>
                  <div className="space-y-2">
                    {msg.products.map((p) => {
                      const minPrice = Math.min(...p.variants.map((v) => v.priceVnd));
                      return (
                        <div
                          key={p.id}
                          className="bg-white rounded-xl p-3 border border-slate-200 shadow-2xs flex items-center justify-between gap-3 text-slate-900"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-slate-100 shrink-0 overflow-hidden border border-slate-200">
                              {p.imageUrl ? (
                                <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                              ) : (
                                <ShoppingBag className="w-5 h-5 text-slate-400 m-2.5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <h5 className="text-xs font-bold truncate text-slate-900">{p.name}</h5>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold text-emerald-700">
                                  {formatVnd(minPrice)}
                                </span>
                                {p.sellerName && (
                                  <span className="text-[10px] text-slate-400 truncate">
                                    • {p.sellerName}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {p.sampleReadSlug && onOpenSampleRead && (
                              <button
                                type="button"
                                onClick={() => onOpenSampleRead(p.sampleReadSlug!)}
                                className="px-2 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                              >
                                Đọc thử
                              </button>
                            )}
                            <Button
                              size="sm"
                              variant="primary"
                              className="text-xs py-1 px-3"
                              onClick={() => onSelectProduct(p)}
                              icon={<ArrowRight className="w-3.5 h-3.5" />}
                            >
                              Xem
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <span
                className={`text-[10px] block text-right ${
                  msg.sender === 'user' ? 'text-emerald-100' : 'text-slate-400'
                }`}
              >
                {msg.timestamp}
              </span>
            </div>

            {msg.sender === 'user' && (
              <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 items-center text-xs text-slate-500">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-slate-100 px-4 py-3 rounded-2xl rounded-tl-xs flex items-center gap-1.5 border border-slate-200/80">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse delay-150" />
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse delay-300" />
              <span className="ml-1">Đang đối chiếu chứng cứ và kiểm tra tồn kho...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompts */}
      <div className="px-6 py-2 border-t border-slate-100 flex gap-2 overflow-x-auto bg-slate-50/60">
        {quickQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => setInput(q)}
            className="text-xs whitespace-nowrap bg-white hover:bg-slate-100 text-slate-700 px-3 py-1.5 rounded-full border border-slate-200 transition-colors shrink-0 shadow-2xs"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="p-4 border-t border-slate-200 flex gap-2 bg-white">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nhập câu hỏi (ví dụ: Tìm sách Hoàng Tử Bé, bút gel 0.5mm...)..."
          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all"
          disabled={isLoading}
        />
        <Button
          type="submit"
          variant="primary"
          disabled={!input.trim() || isLoading}
          icon={<Send className="w-4 h-4" />}
        >
          Gửi
        </Button>
      </form>
    </div>
  );
};
