/** Fixed purple "smoke" backdrop shared by every landing section. */
export function SmokeBackdrop() {
  return (
    <div aria-hidden className="grain pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-night">
      <div className="absolute -left-[20%] top-[-10%] h-[70vh] w-[70vw] animate-smoke rounded-full bg-[radial-gradient(circle,hsl(265_45%_32%/0.55),transparent_65%)] blur-3xl" />
      <div
        className="absolute right-[-15%] top-[20%] h-[80vh] w-[60vw] animate-smoke rounded-full bg-[radial-gradient(circle,hsl(255_50%_28%/0.6),transparent_60%)] blur-3xl"
        style={{ animationDelay: "-6s" }}
      />
      <div
        className="absolute bottom-[-20%] left-[20%] h-[70vh] w-[70vw] animate-smoke rounded-full bg-[radial-gradient(circle,hsl(275_40%_25%/0.55),transparent_60%)] blur-3xl"
        style={{ animationDelay: "-12s" }}
      />
    </div>
  );
}

export function SectionHeading({ eyebrow, title, accent, sub, center = true }: { eyebrow: string; title: string; accent?: string; sub?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-display text-4xl font-black tracking-tight text-white sm:text-5xl">
        {title} {accent && <span className="text-gradient-primary">{accent}</span>}
      </h2>
      {sub && <p className="mt-4 text-white/60">{sub}</p>}
    </div>
  );
}
