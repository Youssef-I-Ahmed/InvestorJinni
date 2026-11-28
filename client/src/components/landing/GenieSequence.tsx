import { useEffect, useRef } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";

const FRAME_COUNT = 192;
const frameUrl = (i: number) => `/genie/${i}.webp`;

/**
 * Scroll-scrubbed image sequence: the lamp is rubbed and the genie rises as
 * the user scrolls through a tall sticky section. Frames are drawn to a
 * canvas (no layout thrash) and preloaded progressively.
 */
export function GenieSequence() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frames = useRef<HTMLImageElement[]>([]);
  const current = useRef(1);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const headline = useTransform(scrollYProgress, [0.55, 0.75], [0, 1]);
  const headlineY = useTransform(scrollYProgress, [0.55, 0.75], [40, 0]);
  const kicker = useTransform(scrollYProgress, [0, 0.12, 0.3], [0, 1, 0]);

  const draw = (index: number) => {
    const canvas = canvasRef.current;
    const img = frames.current[index];
    if (!canvas || !img?.complete || !img.naturalWidth) return;
    const ctx = canvas.getContext("2d")!;
    const { width, height } = canvas;
    const scale = Math.min(width / img.naturalWidth, height / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
  };

  useEffect(() => {
    const canvas = canvasRef.current!;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      draw(current.current);
    };
    // First frame eagerly, the rest in the background.
    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new Image();
      img.decoding = "async";
      if (i === 1) img.onload = resize;
      img.src = frameUrl(i);
      frames.current[i] = img;
    }
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const index = Math.min(FRAME_COUNT, Math.max(1, Math.round(p * (FRAME_COUNT - 1)) + 1));
    if (index !== current.current) {
      current.current = index;
      requestAnimationFrame(() => draw(index));
    }
  });

  return (
    <section ref={sectionRef} className="relative h-[320vh]" aria-label="Meet your Jinni">
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
        <canvas ref={canvasRef} className="h-[78vh] w-full max-w-5xl" />
        <motion.p style={{ opacity: kicker }} className="eyebrow absolute top-[18%]">Meet your Jinni</motion.p>
        <motion.h2
          style={{ opacity: headline, y: headlineY }}
          className="absolute bottom-[8%] px-4 text-center font-display text-4xl font-black tracking-tight text-white sm:text-6xl"
        >
          Rub the lamp. Summon your next deal.
        </motion.h2>
      </div>
    </section>
  );
}
