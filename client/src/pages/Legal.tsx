import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";

const CONTENT = {
  terms: {
    title: "Terms of Service",
    sections: [
      ["Using the platform", "Investor Jinni gives subscribers access to a marketplace of real estate seller leads. Each lead is sold for a fixed number of Jincoins shown before purchase."],
      ["Exclusive leads", "An exclusive lead is removed from the marketplace once purchased and is not resold to another subscriber."],
      ["Refunds", "Refund requests can be filed within 7 days of purchase from the dashboard. Approved refunds are returned as Jincoins."],
      ["Accounts", "You are responsible for activity on your account and for keeping your password safe."],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    sections: [
      ["What we store", "Your name, email, plan, buy-box preferences, purchases and pipeline notes."],
      ["How it's used", "To show relevant leads, keep your pipeline in sync, and process refunds. We don't sell your data."],
      ["Your choices", "You can update your profile at any time or ask an admin to delete your account."],
    ],
  },
  sms: {
    title: "SMS Terms",
    sections: [
      ["Messages", "If you opt in, you may receive account and lead notifications by text. Message and data rates may apply."],
      ["Opting out", "Reply STOP to unsubscribe or HELP for help at any time."],
    ],
  },
} as const;

export default function Legal({ kind }: { kind: keyof typeof CONTENT }) {
  const page = CONTENT[kind];
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container flex h-14 items-center">
          <Logo size="sm" />
        </div>
      </header>
      <main className="container max-w-2xl py-12">
        <h1 className="text-3xl font-semibold">{page.title}</h1>
        <p className="mt-2 text-xs text-muted-foreground">Sample policy text for this demo rebuild.</p>
        <div className="mt-8 space-y-6">
          {page.sections.map(([h, body]) => (
            <section key={h}>
              <h2 className="font-semibold">{h}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
            </section>
          ))}
        </div>
        <Link to="/" className="mt-10 inline-block text-sm text-primary-glow hover:underline">
          ← Back home
        </Link>
      </main>
    </div>
  );
}
