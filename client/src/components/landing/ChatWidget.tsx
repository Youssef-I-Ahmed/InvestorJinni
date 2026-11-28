import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, X } from "lucide-react";
import { toast } from "sonner";

/** "Have a question?" lead-capture widget (front-end only in the rebuild). */
export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.name || !/^\S+@\S+\.\S+$/.test(form.email)) return toast.error("Add your name and a valid email");
    toast.success("Thanks! A representative will get right back to you.");
    setForm({ name: "", email: "", message: "" });
    setOpen(false);
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.form
            onSubmit={submit}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            className="absolute bottom-16 right-0 w-80 overflow-hidden rounded-2xl border border-white/10 bg-night/95 text-white shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between bg-primary/80 px-4 py-3 text-sm font-semibold text-primary-foreground">
              Have a question?
            </div>
            <div className="space-y-3 p-4">
              <p className="rounded-lg bg-white/5 p-3 text-xs text-white/70">Enter your question below and a representative will get right back to you.</p>
              {(["name", "email"] as const).map((k) => (
                <input
                  key={k}
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  placeholder={k === "name" ? "Name" : "Email"}
                  type={k === "email" ? "email" : "text"}
                  className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              ))}
              <textarea
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="I want to know more"
                rows={3}
                className="w-full resize-none rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm placeholder:text-white/35 focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button className="w-full rounded-md bg-primary py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-glow">Send</button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close chat" : "Open chat"}
        className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_10px_30px_-5px_hsl(var(--primary))] transition hover:scale-105"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>
    </div>
  );
}
