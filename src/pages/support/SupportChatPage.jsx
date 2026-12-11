import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, RefreshCw, ShieldCheck } from 'lucide-react';
import { supportService } from '../../api/services.js';

function formatTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export default function SupportChatPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const fetchMessages = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError('');
      const data = await supportService.getMessages();
      setMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      if (!silent) {
        setError(err?.message || 'Impossible de charger la conversation avec le support.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMessages(false);
    const handleRealtimeUpdate = () => {
      void fetchMessages(true);
    };
    window.addEventListener('vendix:support-update', handleRealtimeUpdate);
    return () => {
      window.removeEventListener('vendix:support-update', handleRealtimeUpdate);
    };
  }, [fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;

    try {
      setSending(true);
      setError('');
      const created = await supportService.sendMessage(content);
      setMessages((prev) => [...prev, created]);
      setDraft('');
    } catch (err) {
      setError(err?.message || "Impossible d'envoyer le message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-8.5rem)] max-w-3xl flex-col px-4 py-4 sm:px-6 md:h-[calc(100vh-4.5rem)]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-vendix-brand/10 text-vendix-brand">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900">
                Support Administrateur Vendix
              </h1>
              <p className="text-xs text-slate-500">
                Posez vos questions ou signalez un problème directement à l&apos;équipe.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void fetchMessages(false)}
            disabled={loading}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
            aria-label="Actualiser les messages"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {loading && messages.length === 0 ? (
              <div className="space-y-3 py-4">
                <div className="h-12 w-2/3 animate-pulse rounded-2xl bg-slate-100" />
                <div className="ml-auto h-12 w-1/2 animate-pulse rounded-2xl bg-slate-100" />
              </div>
            ) : error && messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <p className="text-sm font-medium text-rose-600">{error}</p>
                <button
                  type="button"
                  onClick={() => void fetchMessages(false)}
                  className="mt-3 rounded-xl bg-vendix-brand px-4 py-2 text-xs font-bold text-white"
                >
                  Réessayer
                </button>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <MessageSquare size={32} className="text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  Aucun message pour le moment
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Écrivez ci-dessous pour démarrer une discussion avec un administrateur Vendix.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMerchant = msg.sender_role === 'MERCHANT';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMerchant ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        isMerchant
                          ? 'rounded-br-sm bg-vendix-brand text-white'
                          : 'rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-800'
                      }`}
                    >
                      {!isMerchant && (
                        <p className="mb-1 text-[11px] font-bold text-vendix-brand">
                          {msg.sender_name || 'Support Vendix'}
                        </p>
                      )}
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    </div>
                    <span className="mt-1 px-1 text-[10px] text-slate-400">
                      {formatTime(msg.created_at)}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {error && messages.length > 0 && (
            <div className="border-t border-rose-100 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSend}
            className="flex items-end gap-2 border-t border-slate-200 bg-slate-50/70 p-3"
          >
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend(e);
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder="Écrire un message à l'administrateur..."
              className="max-h-28 flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-vendix-brand focus:ring-2 focus:ring-vendix-brand/15"
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-vendix-brand px-4 text-xs font-bold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={15} />
              <span className="hidden sm:inline">{sending ? 'Envoi...' : 'Envoyer'}</span>
            </button>
          </form>
        </div>
      </div>
  );
}
