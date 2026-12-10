"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";
import { genie } from "./genie";

const Ocean = dynamic(() => import("./Ocean"), { ssr: false });

gsap.registerPlugin(ScrollTrigger, useGSAP);

const NAV = [
  { id: "retreat", label: "The Retreat" },
  { id: "leader", label: "Captain Bingo" },
  { id: "wellness", label: "Food & Recovery" },
  { id: "rooms", label: "Rooms" },
  { id: "book", label: "Contact" },
];

const PHONE = "+62 811 3894 440";
const WA = "https://wa.me/628113894440";
const IG = "https://www.instagram.com/uluwatusurfandyogaretreats/";
const NEXT_DATES = "February 28 – March 7";

const ROOMS = [
  { name: "Standard Room", note: "Private, calm, everything you need", pos: "20% 50%" },
  { name: "Premium Room", note: "More space and garden light", pos: "50% 60%" },
  { name: "Junior Suite", note: "A lounge corner to unwind", pos: "35% 80%" },
  { name: "Superior Suite", note: "The most generous stay on site", pos: "75% 50%" },
];

const WORDS = ["surf", "yoga", "wellness"];

/* ---------- helpers ---------- */
function headerH() {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 76;
}

let lenisRef: Lenis | null = null;

function go(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = id === "home" ? 0 : el.getBoundingClientRect().top + window.scrollY - headerH();
  if (lenisRef) lenisRef.scrollTo(top, { duration: 1.2 });
  else window.scrollTo({ top, behavior: "smooth" });
  history.replaceState(null, "", id === "home" ? "#" : `#${id}`);
}

function useTilt<T extends HTMLElement>(max = 10) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const rx = gsap.quickTo(el, "rotationX", { duration: 0.6, ease: "power3" });
    const ry = gsap.quickTo(el, "rotationY", { duration: 0.6, ease: "power3" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      ry((px - 0.5) * max * 2);
      rx(-(py - 0.5) * max * 2);
      el.style.setProperty("--gx", `${px * 100}%`);
      el.style.setProperty("--gy", `${py * 100}%`);
    };
    const leave = () => { rx(0); ry(0); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [max]);
  return ref;
}

const Arrow = () => (
  <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/* ---------- Header ---------- */
function Header({ active }: { active: string }) {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const click = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    go(id);
  };
  return (
    <>
      <header className={`header ${solid || open ? "solid" : ""}`}>
        <div className="wrap inner">
          <a href="#home" className="logo" onClick={click("home")} aria-label="Uluwatu Surf & Yoga Retreats home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/logo-white.png" alt="Uluwatu Surf & Yoga Retreats" width={1154} height={219} />
          </a>
          <nav className="nav" aria-label="Main">
            {NAV.slice(0, 4).map((n) => (
              <a key={n.id} href={`#${n.id}`} onClick={click(n.id)} className={`link ${active === n.id ? "active" : ""}`}>
                {n.label}
              </a>
            ))}
            <a href="#book" onClick={click("book")} className="btn btn-solid">Book Now</a>
          </nav>
          <button className={`burger ${open ? "open" : ""}`} aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span /><span /><span />
          </button>
        </div>
      </header>
      <div className={`mnav ${open ? "open" : ""}`} aria-hidden={!open}>
        {NAV.map((n) => (
          <a key={n.id} href={`#${n.id}`} onClick={click(n.id)} tabIndex={open ? 0 : -1}>{n.label}</a>
        ))}
      </div>
    </>
  );
}

/* ---------- Hero ---------- */
// Chapters of the hero film (seconds, matched to the hard cuts in the footage).
// The film plays straight through; the index on the right follows it.
const CHAPTERS = [
  { k: "Float", at: [[0, 1.433]] },
  { k: "Surf", at: [[1.433, 3.033], [5.2, 7.433]] },
  { k: "Yoga", at: [[3.033, 5.2]] },
  { k: "Culture", at: [[7.433, 8.067]] },
  { k: "Food", at: [[8.067, 9.84]] },
] as const;

function chapterAt(t: number) {
  for (let i = 0; i < CHAPTERS.length; i++) {
    for (const [s, e] of CHAPTERS[i].at) if (t >= s && t < e) return { i, p: (t - s) / (e - s) };
  }
  return { i: CHAPTERS.length - 1, p: 1 };
}

function Hero() {
  const vid = useRef<HTMLVideoElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [a, setA] = useState(0);
  const [cut, setCut] = useState(0); // bumps a soft veil over manual jumps

  // follow the film: active chapter + its progress (written straight to CSS, no re-render per frame)
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    let cur = -1;
    let raf = 0;
    let vfc = 0;
    const read = () => {
      const { i, p } = chapterAt(v.currentTime);
      if (i !== cur) { cur = i; setA(i); }
      list.current?.style.setProperty("--p", p.toFixed(4));
    };
    const hasVfc = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
    const onFrame = () => { read(); vfc = v.requestVideoFrameCallback(onFrame); };
    const onRaf = () => { read(); raf = requestAnimationFrame(onRaf); };
    if (hasVfc) vfc = v.requestVideoFrameCallback(onFrame);
    else raf = requestAnimationFrame(onRaf);
    v.addEventListener("seeked", read);

    // only decode while the hero is on screen
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.05 });
    io.observe(v);

    return () => {
      if (hasVfc) v.cancelVideoFrameCallback(vfc);
      cancelAnimationFrame(raf);
      v.removeEventListener("seeked", read);
      io.disconnect();
    };
  }, []);

  // jump to a chapter: every chapter start is a keyframe in the encode, so the seek is instant
  const pick = (i: number) => {
    const v = vid.current;
    if (!v || i === a) return;
    v.currentTime = CHAPTERS[i].at[0][0] + 0.001;
    v.play().catch(() => {});
    setCut((c) => c + 1);
  };

  return (
    <section id="home" className="hero">
      <div className="hero-media">
        <div className="media-inner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="poster" src="/media/hero-poster.webp" alt="" fetchPriority="high" />
          <video ref={vid} className="hero-video" autoPlay muted loop playsInline preload="auto" poster="/media/hero-poster.webp"
            disablePictureInPicture disableRemotePlayback aria-hidden="true" tabIndex={-1}>
            <source src="/media/hero-720.mp4" type="video/mp4" media="(max-width: 767px)" />
            <source src="/media/hero-1440.mp4" type="video/mp4" media="(min-width: 1700px)" />
            <source src="/media/hero-1080.mp4" type="video/mp4" />
          </video>
          <div key={cut} className={`veil ${cut ? "go" : ""}`} />
          <div className="shade" />
        </div>
      </div>
      <div className="wrap content">
        <h1 className="sr-only">Surf &amp; Yoga Retreats in Uluwatu, Bali</h1>
        <div ref={list} className="scenes hero-in" role="tablist" aria-label="Scenes from the retreat">
          {CHAPTERS.map((c, i) => (
            <button key={c.k} role="tab" aria-selected={i === a} className={i === a ? "on" : ""} onClick={() => pick(i)}>
              <span className="w">{c.k}</span>
              <span className="w fill" aria-hidden="true">{c.k}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Week ---------- */
function Card({ img, title, text, alt, pos }: { img: string; title: string; text: string; alt: string; pos?: string }) {
  const ref = useTilt<HTMLDivElement>(9);
  return (
    <div ref={ref} className="tilt week-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt={alt} loading="lazy" style={pos ? { objectPosition: pos } : undefined} />
      <div className="glare" />
      <div className="cap">
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </div>
  );
}

function Week() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % WORDS.length), 2000);
    return () => clearInterval(t);
  }, []);
  return (
    <section id="retreat" className="week frame">
      <div className="wrap grid">
        <div className="copy">
          <h2 className="h2 week-title" style={{ color: "var(--navy)" }}>Your Surf &amp; Wellness Week</h2>
          <div className="rotator">
            The week moves between
            <span className="word" aria-live="polite">
              <AnimatePresence mode="sync" initial={false}>
                <motion.span key={WORDS[i]} initial={{ y: "100%" }} animate={{ y: "0%" }} exit={{ y: "-100%" }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
                  {WORDS[i]}
                </motion.span>
              </AnimatePresence>
            </span>
          </div>
          <ul className="ticks">
            <li>Run from within Padang Padang Surf Camp</li>
            <li>Daily yoga, breathwork &amp; wellness talks</li>
            <li>Surf sessions with land coaching</li>
            <li>Small groups: two to six guests</li>
          </ul>
          <div>
            <a className="btn btn-navy" href="#book" onClick={(e) => { e.preventDefault(); go("book"); }}>Check dates <Arrow /></a>
          </div>
        </div>
        <div className="cards">
          <Card img="/media/surf.webp" alt="Clean wave peeling at Uluwatu" title="Surf" text="Daily sessions and land coaching on Bukit's reef breaks." />
          <Card pos="34% 50%" img="/media/stretch.webp" alt="Guest stretching in a yoga pose on the deck" title="Yoga" text="Classes paced for what surfing asks of your body." />
          <Card img="/media/group.webp" alt="Retreat group by the pool" title="Wellness" text="Breathwork, journaling and talks that stick at home." />
        </div>
      </div>
    </section>
  );
}

/* ---------- Leader ---------- */
function Leader() {
  return (
    <section id="leader" className="leader frame">
      <div className="split">
        <div className="img leader-img">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/bingo.webp" alt="Captain Bingo in a yoga pose by the pool" loading="lazy" />
        </div>
        <div className="body">
          <h2 className="h2">Captain Bingo</h2>
          <blockquote className="quote">
            Rather than working from a fixed script, he shapes each session around the group in the room.
          </blockquote>
          <div className="facts">
            <div className="fact"><b>ERYT500</b><span>Qualified to certify other yoga teachers</span></div>
            <div className="fact"><b>30+ years</b><span>Teaching, and he leads every class himself</span></div>
          </div>
          <div className="practice">
            <span>Yoga</span><span>Breathwork</span><span>Meditation</span>
          </div>
          <div>
            <a className="btn btn-solid" href="#book" onClick={(e) => { e.preventDefault(); go("book"); }}>Practise with Bingo <Arrow /></a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Food & recovery bento ---------- */
function Photo({ cls, img, alt, title, text, children }: { cls: string; img: string; alt: string; title: string; text: string; children?: React.ReactNode }) {
  const ref = useTilt<HTMLDivElement>(5);
  return (
    <div ref={ref} className={`tile photo genie-tile ${cls}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt={alt} loading="lazy" />
      <div className="cap">
        <h3>{title}</h3>
        <p>{text}</p>
        {children}
      </div>
    </div>
  );
}


function Bento() {
  return (
    <section id="wellness" className="bento-sec frame">
      <div className="wrap bento">
        <div className="title">
          <h2 className="h2" style={{ color: "var(--navy)" }}>Food &amp; Recovery</h2>
          <p className="lead">Real food for active days, and recovery built into the week, not around it.</p>
        </div>
        <Photo cls="food" img="/media/food.webp" alt="Balinese nasi campur with fresh local ingredients" title="Nourishing Food" text="Cooked from scratch daily with local ingredients.">
          <div className="pills"><span>Gluten-free</span><span>Vegetarian</span><span>Vegan</span><span>Allergy-aware</span></div>
        </Photo>
        <Photo cls="sauna" img="/media/sauna.webp" alt="Sauna and ice bath at Padang Padang Surf Camp" title="Sauna & Ice Bath" text="Contrast therapy on site, alternating heat and cold between sessions." />
        <div className="tile side">
          <h3 style={{ margin: 0, fontSize: "clamp(20px,1.8vw,28px)", fontWeight: 800, textTransform: "uppercase" }}>A week built around a reset</h3>
          <ul>
            <li><b>Breathwork</b>Daily, alongside surf and yoga</li>
            <li><b>Journaling</b>Wellness talks that outlast the week</li>
            <li><b>Massage</b>Arranged by camp staff, any time</li>
          </ul>
        </div>
        <div className="tile pool genie-tile">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/pool.webp" alt="Guests floating on surfboards in the camp pool" loading="lazy" />
          <h3 style={{ margin: "0 0 6px", fontSize: "clamp(20px,1.8vw,28px)", fontWeight: 800, textTransform: "uppercase" }}>The Pool</h3>
          <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.5 }}>After a session, float and do nothing for a while.</p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Rooms ---------- */
function Rooms() {
  const [r, setR] = useState(0);
  const stage = useTilt<HTMLDivElement>(4);
  return (
    <section id="rooms" className="rooms frame">
      <div className="wrap grid">
        <div ref={stage} className="stage rooms-stage">
          <AnimatePresence mode="sync" initial={false}>
            <motion.img
              key={r}
              src="/media/room.webp"
              alt={`${ROOMS[r].name} interior`}
              style={{ objectPosition: ROOMS[r].pos }}
              initial={{ opacity: 0, scale: 1.12 }}
              animate={{ opacity: 1, scale: 1.02 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
          </AnimatePresence>
          <span className="chip badge" style={{ color: "#fff", background: "rgba(17,51,84,.55)" }}>{ROOMS[r].name}</span>
        </div>
        <div className="right">
          <h2 className="h2" style={{ color: "var(--navy)" }}>All-Private Rooms</h2>
          <p className="lead" style={{ color: "#3c4c5e" }}>Inside the surf camp, with private bathrooms and air-conditioning throughout.</p>
          <div style={{ display: "grid", gridTemplateRows: "auto 1fr", gap: 18, minHeight: 0 }}>
            <ul className="list">
              {ROOMS.map((room, idx) => (
                <li key={room.name} className="room-row">
                  <button className={idx === r ? "on" : ""} onMouseEnter={() => setR(idx)} onFocus={() => setR(idx)} onClick={() => setR(idx)}>
                    <span>{room.name}<small>{room.note}</small></span>
                    <span className="arr"><Arrow /></span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="loc">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/shala.webp" alt="Guests in the open-air yoga shala" loading="lazy" />
              <div className="cap"><b>Open-air yoga shala</b><span className="tracked" style={{ fontSize: 12 }}>On site</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Book ---------- */
function Book() {
  return (
    <section id="book" className="book frame last">
      <div className="ocean" aria-hidden="true"><Ocean /></div>
      <div className="veil" />
      <div className="wrap inner">
        <div className="copy book-copy">
          <h2 className="h2">Join the next<br />retreat</h2>
          <p className="lead" style={{ maxWidth: "40ch", opacity: 0.9 }}>Eight days of surf and yoga in Uluwatu, kept small on purpose.</p>
          <div className="ctas">
            <a className="btn btn-solid" href={WA} target="_blank" rel="noopener noreferrer">Book on WhatsApp <Arrow /></a>
            <a className="btn btn-ghost" href={`tel:${PHONE.replace(/\s/g, "")}`}>Call us</a>
          </div>
        </div>
        <div className="book-visual book-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/aerial.webp" alt="Aerial view of Padang Padang and the Uluwatu coastline" loading="lazy" />
          <div className="card">
          <div className="row"><span>Next retreat</span><b>{NEXT_DATES}</b></div>
          <div className="row"><span>Length</span><b>8 days, 7 nights</b></div>
          <div className="row"><span>Group</span><b>2 – 6 guests</b></div>
          <div className="row"><span>Where</span><b>Padang Padang Surf Camp</b></div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Footer ---------- */
function Footer() {
  return (
    <footer className="footer">
      <div className="wrap inner">
        <a href="#home" className="logo" onClick={(e) => { e.preventDefault(); go("home"); }} aria-label="Back to top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/logo-white.png" alt="Uluwatu Surf & Yoga Retreats" width={1154} height={219} />
        </a>
        <nav className="foot-links" aria-label="Footer">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={(e) => { e.preventDefault(); go(n.id); }}>{n.label}</a>
          ))}
        </nav>
        <div className="contact">
          <a href={`tel:${PHONE.replace(/\s/g, "")}`}>{PHONE}</a>
          <a href={IG} target="_blank" rel="noopener noreferrer">Instagram</a>
        </div>
        <p className="copy">© 2026 Uluwatu Surf &amp; Yoga Retreats · Padang Padang, Bali</p>
      </div>
    </footer>
  );
}

/* ---------- Root ---------- */
export default function Site() {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState("");

  // Smooth scroll
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenisRef = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    // land on hash on first load
    const h = location.hash.slice(1);
    if (h) setTimeout(() => go(h), 300);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef = null;
    };
  }, []);

  // Active nav
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    document.querySelectorAll("main > section[id]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        { desk: "(min-width: 1024px)", motion: "(prefers-reduced-motion: no-preference)" },
        (ctx) => {
          const { desk, motion } = ctx.conditions as { desk: boolean; motion: boolean };
          if (!motion) return;
          const end = () => `top ${headerH()}px`;
          const q = <T extends HTMLElement>(sel: string) => gsap.utils.toArray<T>(sel);

          // Hero intro
          gsap.from(".hero-in", { y: 24, opacity: 0, duration: 1, stagger: 0.12, ease: "power3.out", delay: 0.5 });

          // Hero: the video "minimises" like a genie as you scroll past it
          const heroMedia = document.querySelector<HTMLElement>(".hero-media");
          if (heroMedia) genie(heroMedia, { trigger: "#home", start: "top top", end: "bottom top", reverse: true, min: 0.12, tailX: 0.5, inner: heroMedia.querySelector(".media-inner") });
          gsap.to(".hero .content", { yPercent: -8, opacity: 0, ease: "power1.in", scrollTrigger: { trigger: "#home", start: "top top", end: "32% top", scrub: true } });

          // Genie entrances. Desktop: tied to the section so they finish exactly when a menu click lands.
          // Phone: tied to each element.
          const entrance = (el: HTMLElement, section: string, i: number, tailX = 0.5) =>
            genie(el, desk
              ? { trigger: section, start: `top ${100 - i * 7}%`, end, tailX }
              : { trigger: el, start: "top bottom", end: "top 45%", tailX });

          q<HTMLElement>(".week-card").forEach((el, i) => entrance(el, "#retreat", i, [0.15, 0.5, 0.85][i]));
          q<HTMLElement>(".leader-img").forEach((el) => entrance(el, "#leader", 0, 0.92));
          q<HTMLElement>(".genie-tile").forEach((el, i) => entrance(el, "#wellness", i, [0.2, 0.5, 0.8][i] ?? 0.5));
          q<HTMLElement>(".rooms-stage").forEach((el) => entrance(el, "#rooms", 0, 0.9));
          q<HTMLElement>(".book-visual").forEach((el) => entrance(el, "#book", 0, 0.1));

          // Text: short one-time reveals (never left hidden)
          const reveal = (sel: string, trigger: string, from: gsap.TweenVars) =>
            gsap.from(sel, { ...from, duration: 0.6, stagger: 0.06, ease: "power3.out", clearProps: "transform,opacity",
              scrollTrigger: { trigger, start: "top 85%", once: true } });
          reveal("#retreat .copy > *", "#retreat", { y: 28, opacity: 0 });
          reveal("#leader .body > *", "#leader", { x: 40, opacity: 0 });
          reveal("#wellness .title > *, .tile.side", "#wellness", { y: 28, opacity: 0 });
          reveal(".room-row, #rooms .right > .h2, #rooms .right > .lead, .loc", "#rooms", { x: 36, opacity: 0 });
          reveal(".book-copy > *", "#book", { y: 30, opacity: 0 });
        }
      );

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh);
      document.fonts?.ready.then(refresh);
      return () => window.removeEventListener("load", refresh);
    },
    { scope: root }
  );

  return (
    <div ref={root}>
      <Header active={active} />
      <main>
        <Hero />
        <Week />
        <Leader />
        <Bento />
        <Rooms />
        <Book />
      </main>
      <Footer />
    </div>
  );
}
