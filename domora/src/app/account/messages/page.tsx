import { MessageSquare } from "lucide-react";

export default function MessagesIndex() {
  return (
    <div className="flex h-full min-h-[20rem] flex-col items-center justify-center rounded-3xl border border-dashed border-line text-center text-muted">
      <MessageSquare className="size-8" strokeWidth={1.25} aria-hidden="true" />
      <p className="mt-3">Оберіть діалог зі списку</p>
    </div>
  );
}
