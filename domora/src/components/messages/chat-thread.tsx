"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, CheckCheck, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ThreadMessage } from "@/lib/data/messages";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Props = { conversationId: string; userId: string; initial: ThreadMessage[] };

const time = (iso: string) => new Date(iso).toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });
const day = (iso: string) => new Date(iso).toLocaleDateString("uk-UA", { day: "numeric", month: "long" });

export function ChatThread({ conversationId, userId, initial }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState<ThreadMessage[]>(initial);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const markRead = useCallback(async () => {
    await supabase
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("conversation_id", conversationId)
      .neq("sender_id", userId)
      .is("read_at", null);
  }, [supabase, conversationId, userId]);

  // Realtime: нові повідомлення й статус прочитання. Доступ до подій фільтрує RLS.
  useEffect(() => {
    void markRead();
    const filter = `conversation_id=eq.${conversationId}`;
    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter }, (payload) => {
        const m = payload.new as ThreadMessage;
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        if (m.sender_id !== userId) void markRead();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter }, (payload) => {
        const m = payload.new as ThreadMessage;
        setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, read_at: m.read_at } : x)));
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, conversationId, userId, markRead]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: userId, body })
      .select("id, sender_id, body, read_at, created_at")
      .single();
    setSending(false);
    if (err || !data) {
      setError(err?.code === "54000" ? "Забагато повідомлень. Зачекайте хвилину." : "Не вдалося надіслати повідомлення.");
      return;
    }
    setText("");
    setMessages((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, data as ThreadMessage]));
  }

  return (
    <div className="flex h-[calc(100dvh-17rem)] min-h-[24rem] flex-col overflow-hidden rounded-3xl border border-line bg-surface">
      <div ref={scroller} className="flex-1 space-y-2 overflow-y-auto p-4 md:p-6" aria-live="polite">
        {messages.length === 0 && <p className="pt-10 text-center text-sm text-muted">Напишіть перше повідомлення</p>}
        {messages.map((m, i) => {
          const mine = m.sender_id === userId;
          const newDay = i === 0 || day(messages[i - 1].created_at) !== day(m.created_at);
          return (
            <div key={m.id}>
              {newDay && <p className="my-3 text-center text-xs text-muted">{day(m.created_at)}</p>}
              <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2.5 text-[0.95rem] leading-relaxed md:max-w-[70%]",
                    mine ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-foreground/[0.06]",
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <p className={cn("mt-1 flex items-center justify-end gap-1 text-[0.7rem]", mine ? "text-white/70" : "text-muted")}>
                    {time(m.created_at)}
                    {mine &&
                      (m.read_at ? (
                        <CheckCheck className="size-3.5" aria-label="Прочитано" />
                      ) : (
                        <Check className="size-3.5" aria-label="Надіслано" />
                      ))}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-line p-3 md:p-4">
        {error && (
          <p role="alert" className="mb-2 text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 4000))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            rows={1}
            placeholder="Повідомлення…"
            aria-label="Повідомлення"
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-background px-4 py-2.5 outline-none focus:border-accent"
          />
          <Button onClick={() => void send()} disabled={sending || !text.trim()} aria-label="Надіслати" className="size-11 shrink-0 px-0">
            <SendHorizontal className="size-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
