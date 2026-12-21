import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, Product } from '../../types';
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
  featuredProducts?: Product[];
}

export const AssistantChat: React.FC<AssistantChatProps> = ({ onSelectProduct, onOpenSampleRead, featuredProducts = [] }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: 'welcome',
    sender: 'assistant',
    content: 'Mình có thể giúp bạn tìm sách và đồ dùng học tập từ dữ liệu cửa hàng. Nếu chưa có đủ thông tin, mình sẽ nói rõ.',
    timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
  }]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [handoffNotice, setHandoffNotice] = useState<string | null>(null);
  const [isCreatingHandoff, setIsCreatingHandoff] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    const list = messagesRef.current;
    list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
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
      
      const botMsg: ChatMessage = {
        id: 'bot-' + Date.now(),
        sender: 'assistant',
        content: response.answer,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        products: response.products,
        sources: response.sources,
        checkedAt: response.checkedAt,
        hasSufficientEvidence: response.hasSufficientEvidence,
        proposedAction: response.proposedAction,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Dịch vụ trợ lý tạm thời gián đoạn.';
      const botMsg: ChatMessage = {
        id: 'bot-err-' + Date.now(),
        sender: 'assistant',
        content: 'Chưa thể kết nối trợ lý lúc này. Bạn có thể thử lại sau.',
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        error: errorMsg,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const handleConfirmAction = async (msgId: string, actionId: string, token: string) => {
    if (actionBusyId) return;
    setActionBusyId(actionId);
    try {
      const result = await api.confirmAgentAction(actionId, token);
      const ok = result.success === true || result.status === 'confirmed' || Boolean(result.id);
      if (!ok) throw new Error(result.resultSummary || 'Hành động chưa được xác nhận.');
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
      setHandoffNotice(err instanceof Error ? err.message : 'Không xác nhận được hành động.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRejectAction = async (msgId: string, actionId: string) => {
    if (actionBusyId) return;
    setActionBusyId(actionId);
    try {
      await api.rejectAgentAction(actionId);
      setMessages(prev => prev.map(m => {
        if (m.id === msgId && m.proposedAction) {
          return {
            ...m,
            proposedAction: {
              ...m.proposedAction,
              status: 'cancelled'
            }
          };
        }
        return m;
      }));
    } catch (err) {
      setHandoffNotice(err instanceof Error ? err.message : 'Không thể từ chối hành động.');
    } finally {
      setActionBusyId(null);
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
      setHandoffNotice(err instanceof Error ? err.message : 'Chưa tạo được yêu cầu hỗ trợ.');
    } finally {
      setIsCreatingHandoff(false);
    }
  };

  const quickQuestions = [
    'Gợi ý một cuốn tiểu thuyết văn học Việt Nam',
    'Tìm sổ tay để ghi chép hằng ngày',
    'So sánh bút viết cho người mới bắt đầu',
    'Có sách nào đọc thử miễn phí?',
  ];

  return (
    <div className="assistant-page mx-auto flex h-[min(760px,calc(100dvh-190px))] min-h-[550px] max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#ded7c9] bg-[#fffdf8]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4ded1] bg-[#fffdf8] px-5 py-6 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#fff1d4] text-[#b77d27]">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-3xl font-semibold text-[#1b3023]">Trợ lý AI Net108Khai</h1>
            </div>
            <p className="mt-1 max-w-lg text-sm text-[#657267]">Hỏi gì cũng được: tìm sách, gợi ý đồ dùng học tập, so sánh lựa chọn hoặc nhờ gợi ý theo nhu cầu của bạn.</p>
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
      <div ref={messagesRef} className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-[#fbf8f1] p-5 sm:p-8">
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
              className={`${msg.products?.length ? 'w-full max-w-4xl' : 'max-w-[88%] sm:max-w-xl'} rounded-2xl p-4 text-xs sm:text-sm leading-relaxed space-y-3 ${
                msg.sender === 'user'
                  ? 'bg-[#dce8d0] text-[#1d3023] rounded-tr-xs'
                  : 'bg-white text-[#253729] rounded-tl-xs border border-[#e8e3d9]'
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
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] text-amber-700 font-mono">Hết hạn trong 5 phút</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={actionBusyId === msg.proposedAction.actionId}
                          onClick={() => void handleRejectAction(msg.id, msg.proposedAction!.actionId)}
                          className="px-2.5 py-1 border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                          Từ chối
                        </button>
                        <button
                          type="button"
                          disabled={actionBusyId === msg.proposedAction.actionId}
                          onClick={() => void handleConfirmAction(msg.id, msg.proposedAction!.actionId, msg.proposedAction!.confirmationToken)}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
                        >
                          {actionBusyId === msg.proposedAction.actionId ? 'Đang xử lý...' : 'Đồng ý thực hiện'}
                        </button>
                      </div>
                    </div>
                  ) : msg.proposedAction.status === 'cancelled' ? (
                    <div className="inline-flex items-center gap-1 text-rose-700 font-semibold text-[11px] bg-rose-100 px-2.5 py-0.5 rounded-md">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Đã từ chối — Không thực thi tác vụ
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
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {msg.products.map((p) => {
                      const minPrice = p.variants.length ? Math.min(...p.variants.map((v) => v.priceVnd)) : null;
                      return (
                        <div
                          key={p.id}
                          className="flex min-w-0 flex-col gap-3 rounded-xl border border-[#e2ded3] bg-white p-3 text-[#1d3023]"
                        >
                          <div className="min-w-0">
                            <div className="h-28 overflow-hidden rounded-lg bg-[#eee8dc]">
                              {p.imageUrl ? (
                                <img src={p.imageUrl} alt={p.name} className="h-full w-full object-contain" />
                              ) : (
                                <ShoppingBag className="mx-auto mt-10 h-8 w-8 text-[#9ba89b]" />
                              )}
                            </div>
                            <div className="mt-2 min-w-0">
                              <h5 className="line-clamp-2 font-serif text-sm font-semibold text-[#1d3023]">{p.name}</h5>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold text-emerald-700">
                                  {minPrice === null ? 'Liên hệ nhà bán' : formatVnd(minPrice)}
                                </span>
                                {p.sellerName && (
                                  <span className="text-[10px] text-slate-400 truncate">
                                    • {p.sellerName}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="mt-auto flex items-center gap-1.5">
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
                  msg.sender === 'user' ? 'text-[#5d755f]' : 'text-slate-400'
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
        {messages.length === 1 && featuredProducts.length > 0 && <div className="ml-11 max-w-3xl"><p className="mb-3 text-xs font-semibold uppercase tracking-[.13em] text-[#68806b]">Sách và sản phẩm tại cửa hàng</p><div className="grid gap-3 sm:grid-cols-3">{featuredProducts.slice(0, 3).map(product => <button type="button" key={product.id} onClick={() => onSelectProduct(product)} className="overflow-hidden rounded-xl border border-[#e2ded3] bg-white text-left transition hover:-translate-y-0.5 hover:shadow-sm"><div className="h-32 bg-[#f0eadf]">{product.imageUrl ? <img src={product.imageUrl} alt="" className="h-full w-full object-contain" /> : <div className="grid h-full place-items-center text-[#9aab98]"><ShoppingBag size={30} /></div>}</div><div className="p-3"><p className="line-clamp-2 font-serif text-sm font-semibold text-[#1d3023]">{product.name}</p><p className="mt-1 text-xs text-[#637b66]">{product.sellerName || 'Xem thông tin sản phẩm'}</p></div></button>)}</div></div>}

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
      </div>

      {/* Suggested Quick Prompts */}
      <div className="flex gap-2 overflow-x-auto border-t border-[#e4ded1] bg-[#fffdf8] px-5 py-3 sm:px-8">
        {quickQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => setInput(q)}
            className="min-h-9 shrink-0 whitespace-nowrap rounded-full border border-[#d5dfd0] bg-[#f5f8f1] px-3 text-xs text-[#29503a] transition-colors hover:bg-[#e7f0e2]"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="flex gap-2 border-t border-[#e4ded1] bg-[#fffdf8] p-4 sm:px-8">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nhập câu hỏi hoặc nhu cầu của bạn..."
          className="min-h-12 flex-1 rounded-xl border border-[#d5dfd0] bg-[#fbf9f3] px-4 text-sm text-[#1d3023] transition-all focus:bg-white"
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
