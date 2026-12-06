import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ChatBubble, ChatComposer, cn } from '@/components';
import { useFmt, useLang, useT } from '@/i18n';
import type { ID } from '@/data/types';
import { appendYara } from '@/state/actions';
import { getDb, useDb } from '@/state/db';
import { yaraReply, yaraSuggestions } from './engine';

const EMPTY: never[] = [];

/**
 * YARA conversation. Fills the height of its parent (give the parent a height).
 * context: 'global' or `lesson:<id>` — each context keeps its own persisted history.
 */
export function YaraChat({ context, lessonId, className }: { context: string; lessonId?: ID; className?: string }) {
  const t = useT();
  const lang = useLang();
  const fmt = useFmt();
  const messages = useDb((s) => s.yara[context] ?? EMPTY);
  const [typing, setTyping] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, typing]);

  const ask = (text: string) => {
    if (!text.trim() || typing) return;
    appendYara(context, { role: 'user', text: text.trim() });
    setTyping(true);
    timer.current = window.setTimeout(
      () => {
        const reply = yaraReply(getDb(), lang, text, lessonId);
        appendYara(context, { role: 'yara', text: reply.text, suggestions: reply.suggestions });
        setTyping(false);
      },
      900 + Math.min(900, text.length * 12),
    );
  };

  const chips = messages.length ? messages[messages.length - 1].suggestions ?? yaraSuggestions(lang, lessonId) : yaraSuggestions(lang, lessonId);

  return (
    <div className={cn('flex h-full min-h-0 flex-col', className)}>
      <div ref={list} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-white">
            <Sparkles size={18} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-body font-semibold text-ink">{t(lessonId ? 'yara.introLesson' : 'yara.intro')}</p>
            <p className="mt-0.5 text-caption text-ink3">{t('yara.simulated')}</p>
          </div>
        </div>
        {messages.map((m) => (
          <ChatBubble key={m.id} mine={m.role === 'user'} time={fmt.time(m.at)}>
            {m.text}
          </ChatBubble>
        ))}
        {typing && <ChatBubble typing />}
      </div>
      {!typing && (
        <div className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto px-4 pb-2">
          {chips.map((c) => (
            <button key={c} type="button" onClick={() => ask(c)} className="press h-9 shrink-0 whitespace-nowrap rounded-full border border-line2 bg-surface px-3.5 text-caption font-semibold text-cyan-ink">
              {c}
            </button>
          ))}
        </div>
      )}
      <ChatComposer onSend={(text) => ask(text)} placeholder={t('yara.placeholder')} disabled={typing} />
    </div>
  );
}
