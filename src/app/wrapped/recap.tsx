"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Maximize,
  Minimize,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Volume2,
  X,
} from "lucide-react";
import { playLoop } from "./loop";
import { legendCues, useEffects } from "./effects";
import { Count, Confetti, ParticleHeart } from "./celebration";
import Trends, { TrendGroup } from "./trends";
import { chat, subs } from "./credits.json";
import s from "./wrapped.module.css";

const chapters = [
  "Welcome",
  "Day ones",
  "By the numbers",
  "Going live",
  "Growing together",
  "Showing up",
  "Watching together",
  "Chat went wild",
  "Supporting the stream",
  "Chat legends",
  "Biggest streams",
  "Rep debt",
  "Chat credits",
  "Subscribers",
  "Thank you",
];
const last = chapters.length - 1;
const dayOnes = [
  "taLntid",
  "TheDevDad",
  "wateverlolawnts",
  "ashish26940",
  "yarisdev",
];
const leaders = [
  ["Xuletz", "5,067", 88],
  ["taLntid", "4,342", 79],
  ["TheDevDad", "3,784", 98],
  ["AkiraTheDev", "2,783", 65],
  ["Shintaii84", "1,781", 59],
] as const;
const subscribers = new Set(subs);
const community = [...new Set([...chat, ...subs])].sort((a, b) =>
  a.localeCompare(b),
);

function Credits({ onlySubs }: { onlySubs: boolean }) {
  const [query, setQuery] = useState("");
  const [running, setRunning] = useState(
    () =>
      !onlySubs &&
      typeof window !== "undefined" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const list = useRef<HTMLUListElement>(null);
  const term = query.trim().replace(/^@/, "").toLowerCase();
  const names = (onlySubs ? subs : term ? community : chat).filter((name) =>
    name.toLowerCase().includes(term),
  );

  useEffect(() => {
    const element = list.current;
    if (!element || !running) return;
    let frame = 0;
    const duration = 16_000;
    let y = element.scrollTop;
    // Let the slide settle before the first row moves. Resume immediately after a pause.
    let previous = performance.now() + (y === 0 ? 900 : 0);
    const scroll = (time: number) => {
      if (time < previous) {
        frame = requestAnimationFrame(scroll);
        return;
      }
      const distance = element.scrollHeight - element.clientHeight;
      y += Math.min(time - previous, 100) * distance / duration;
      previous = time;
      element.scrollTop = y;
      if (element.scrollTop >= distance - 1)
        setRunning(false);
      else frame = requestAnimationFrame(scroll);
    };
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  function toggle() {
    const el = list.current;
    if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 1)
      el.scrollTop = 0;
    setRunning(!running);
  }

  return (
    <div className={onlySubs ? `${s.credits} ${s.subscribers}` : s.credits}>
      <h2>
        {onlySubs ? (
          <>
            To all <em><Count value={subs.length} /> subscribers.</em>
          </>
        ) : (
          <>
            <Count value={chat.length} /> names <em>in chat.</em>
          </>
        )}
      </h2>
      <div className={s.tools}>
        <label>
          <Search size={18} />
          <input
            type="search"
            value={query}
            aria-label="Find a Twitch name"
            onFocus={() => setRunning(false)}
            placeholder={
              onlySubs ? "Search subscribers" : "Search chat & subscribers"
            }
            onChange={(e) => {
              setQuery(e.target.value);
              setRunning(false);
              if (list.current) list.current.scrollTop = 0;
            }}
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery("")}>
              <X size={16} />
            </button>
          )}
        </label>
        {!onlySubs && !term && (
          <button onClick={toggle}>
            {running ? <Pause size={16} /> : <Play size={16} />}
            {running ? "Pause" : "Roll credits"}
          </button>
        )}
      </div>
      <ul
        ref={list}
        tabIndex={0}
        aria-label={onlySubs ? "Subscribers" : "Community credits"}
        onPointerDown={() => setRunning(false)}
        onWheel={() => setRunning(false)}
      >
        {names.map((name) => (
          <li key={name}>
            <span className={s.creditName}>
              {subscribers.has(name) && (
                <Crown aria-label="Subscriber" size={18} fill="currentColor" />
              )}
              {name}
            </span>
          </li>
        ))}
        {!names.length && <li>No matches. Try another Twitch name.</li>}
      </ul>
    </div>
  );
}

function Art({ name, floating = false }: { name: string; floating?: boolean }) {
  return (
    <div className={floating ? s.floater : s.art}>
      <Image
        unoptimized
        loading="eager"
        width={900}
        height={900}
        src={"/wrapped/" + name + ".webp"}
        alt=""
      />
    </div>
  );
}

const defaultVolume = 42;
const closingGain = 8 / defaultVolume;
const toggleSeconds = 1;

function fadeMusic(output: GainNode, target: number, seconds: number) {
  const now = output.context.currentTime;
  const gain = output.gain;
  const level = gain.value;
  // A second click can reverse an unfinished fade without a volume jump.
  if (typeof gain.cancelAndHoldAtTime === "function") {
    gain.cancelAndHoldAtTime(now);
  } else {
    gain.cancelScheduledValues(now);
  }
  gain.setValueAtTime(level, now);
  gain.linearRampToValueAtTime(target, now + seconds);
  return now + seconds;
}

export default function Recap() {
  const play = useEffects();
  const [step, setStep] = useState(0);
  const [music, setMusic] = useState(false);
  const [volume, setVolume] = useState(defaultVolume);
  const [full, setFull] = useState(false);
  const [error, setError] = useState("");
  const audio = useRef<{ context: AudioContext; output: GainNode; level: GainNode } | null>(null);
  const switching = useRef(false);
  const fadeIn = useRef<number | null>(null);
  const pauseTimer = useRef<number | undefined>(undefined);
  const input = useRef<HTMLDivElement>(null);

  const [backward, setBackward] = useState(false);
  const closing = step === last;
  useEffect(() => () => {
    window.clearTimeout(pauseTimer.current);
    const player = audio.current;
    audio.current = null;
    if (player) void player.context.close();
  }, []);

  useEffect(() => {
    const player = audio.current;
    if (!player || !music) return;
    fadeMusic(player.output, closing ? closingGain : 1, fadeIn.current ?? (closing ? 4 : 0.8));
    fadeIn.current = null;
  }, [closing, music]);

  const go = useCallback((n: number) => {
    if (n !== step) play(chapters[n]);
    setBackward(n < step && n !== 0);
    setStep(n);
    if (input.current) input.current.scrollTop = 0;
  }, [step, play]);
  function changeVolume(percent: number) {
    setVolume(percent);
    const player = audio.current;
    if (!player) return;
    const gain = player.level.gain;
    const now = player.context.currentTime;
    const current = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(current, now);
    gain.linearRampToValueAtTime(percent / 100, now + 0.025);
  }

  const sound = useCallback(async (opening = false) => {
    if (switching.current) return;
    switching.current = true;
    setError("");
    try {
      const player = audio.current;
      window.clearTimeout(pauseTimer.current);
      if (player && music) {
        const end = fadeMusic(player.output, 0, toggleSeconds);
        // Wait for the audio clock, which can lag the browser timer.
        const pauseWhenSilent = () => {
          if (audio.current !== player || player.context.state !== "running") return;
          const remaining = end - player.context.currentTime;
          if (remaining > 0) {
            pauseTimer.current = window.setTimeout(pauseWhenSilent, remaining * 1000 + 16);
          } else {
            void player.context.suspend().catch(() => setError("Could not pause audio."));
          }
        };
        pauseTimer.current = window.setTimeout(pauseWhenSilent, toggleSeconds * 1000 + 16);
        setMusic(false);
        return;
      }
      if (player) {
        await player.context.resume();
      } else {
        const context = new AudioContext();
        const output = context.createGain();
        // Keep the presentation fade independent of the presenter's level.
        const level = context.createGain();
        level.gain.value = volume / 100;
        audio.current = { context, output, level };
        // Stay silent through decoding. The fade starts when playback is ready.
        output.gain.value = 0;
        output.connect(level).connect(context.destination);
        await context.resume();
        await playLoop(context, output, "/wrapped/lofi.m4a");
      }
      fadeIn.current = opening ? 3 : toggleSeconds;
      if (audio.current) setMusic(true);
    } catch {
      const player = audio.current;
      audio.current = null;
      if (player) void player.context.close();
      setMusic(false);
      setError("Audio unavailable. Try again.");
    } finally {
      switching.current = false;
    }
  }, [music, volume]);

  const advance = useCallback(() => {
    if (step === 0 && !music) void sound(true);
    go(step === last ? 0 : step + 1);
  }, [step, music, sound, go]);

  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.fullscreenElement) setFull(false);
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.target instanceof HTMLInputElement
      )
        return;
      if (e.key === "ArrowRight" && step < last) advance();
      if (e.key === "ArrowLeft" && step > 0) go(step - 1);
    }
    const resize = () => setFull(Boolean(document.fullscreenElement));
    window.addEventListener("keydown", keys);
    document.addEventListener("fullscreenchange", resize);
    return () => {
      window.removeEventListener("keydown", keys);
      document.removeEventListener("fullscreenchange", resize);
    };
  }, [step, go, advance]);

  const pages = [
    <div key="welcome" className={s.hero}>
      <div>
        <h1>
          <span className={s.titleLine}>
            Our year{" "}
            <span className={s.year} onAnimationStart={() => play("Year stamp")}>
              2026
            </span>
          </span>
          <br />
          <em>
            on Twitch.
            <svg viewBox="0 0 480 40" aria-hidden>
              <path d="M6 31 Q206 -6 474 18 Q223 9 39 38Z" />
            </svg>
          </em>
        </h1>
        <p>
          I went live to build things with my friend Brent. <br />
          Then you all showed up.
        </p>
        <button
          className={s.primary}
          onClick={advance}
        >
          Start recap <ArrowRight />
        </button>
      </div>
      <Art name="heart" />
      <div className={s.orbit} aria-hidden>
        {["ship", "cook", "hype10", "banger", "repdebt"].map((name) => (
          <Art key={name} name={name} floating />
        ))}
      </div>
    </div>,
    <div key="early" className={s.split}>
      <div>
        <h2>
          My <em>day ones.</em>
        </h2>
        <p>
          I went live for the first time on May 16, 2026. Five of you said hi.
          Between us, we sent 81 messages.
        </p>
        <div className={s.tags}>
          {dayOnes.map((name) => (
            <span key={name}>{name} 👋</span>
          ))}
        </div>
      </div>
      <Art name="ship" />
    </div>,
    <div key="numbers" className={`${s.split} ${s.messageScene}`}>
      <div className={s.burst} aria-hidden>
        {chat.slice(0, 30).map((name, i) => (
          <span key={name} style={{
            left: (i % 6) * 17 + 7 + "%",
            top: Math.floor(i / 6) * 18 + 12 + "%",
            animationDelay: (i * 7 % 13) * 30 + 250 + "ms",
          }}>{name}</span>
        ))}
      </div>
      <div>
        <h2>
          <em><Count value={45350} /></em>
          <br />
          messages.
        </h2>
        <p>
          From May 16 to December 30, we spent 123 days on stream together.
          Whether you sent one message or quietly hung out, I’m glad you were
          there.
        </p>
      </div>
      <Art name="cook" />
    </div>,
    <TrendGroup key="live" group="live" />,
    <Trends key="follows" metric="follows" />,
    <TrendGroup key="audience" group="audience" />,
    <Trends key="concurrent" metric="concurrent" />,
    <TrendGroup key="chat" group="chat" />,
    <Trends key="subscriptions" metric="subscriptions" />,
    <div key="leaders" className={s.board}>
      <h2>
        Chat <em>legends.</em>
      </h2>
      <ol className={s.podium}>
        {leaders.map(([name, count, days], i) => (
          <li key={name} style={{ "--reveal": `${legendCues[leaders.length - i - 1]}s` } as CSSProperties}>
            <Crown size={30} fill="currentColor" aria-hidden />
            <strong>{name}</strong>
            <div>{count} messages</div>
            <div>{days} days in chat</div>
            <b>#{i + 1}</b>
          </li>
        ))}
      </ol>
      <Confetti delay={legendCues[legendCues.length - 1] + 0.45} />
    </div>,
    <div key="records" className={s.split}>
      <div>
        <h2>
          Biggest <em>streams.</em>
        </h2>
        <p>
          <b><Count value={1015} /> unique viewers</b>December 28 · Building games with Astra &
          Opus
        </p>
        <p>
          <b><Count value={1055} /> chat messages</b>October 1 · Building Postede
        </p>
      </div>
      <Art name="banger" />
    </div>,
    <div key="debt" className={`${s.split} ${s.debt}`}>
      <div>
        <h2>
          I still owe<br />
          <em><Count value={710} duration={2500} /> push-ups</em><br />
          and <em><Count value={4785} duration={3800} /> squats.</em>
        </h2>
        <p>I may have made a mistake.</p>
      </div>
      <div className={s.debtArt}>
        <Art name="repdebt" />
        <strong>OVERDUE</strong>
      </div>
    </div>,
    <Credits key="chatCredits" onlySubs={false} />,
    <Credits key="subs" onlySubs />,
    <div key="thanks" className={`${s.split} ${s.finale}`}>
      <div>
        <p>I started streaming to build things with Brent.<br />
          I never expected to build a community like this.</p>
        <h2>Thank you for <em>being part of it.</em> ❤️</h2>
        <p>See you in 2027.</p>
        <button className={s.primary} onClick={() => go(0)}>
          Back to the start <RotateCcw size={19} />
        </button>
      </div>
      <ParticleHeart />
    </div>,
  ];

  return (
    <div className={s.stage} data-presenting={full}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const style = event.currentTarget.style;
        style.setProperty("--mx", (event.clientX / window.innerWidth - .5) * 24 + "px");
        style.setProperty("--my", (event.clientY / window.innerHeight - .5) * 18 + "px");
      }}>
      <div className={s.mesh} aria-hidden />
      <div className={s.top}>
        <Link href="/" aria-label="Pep Tech Dev home">
          <Image
            width={196}
            height={26}
            src="/brand/logo-dark.svg"
            alt="Pep Tech Dev"
          />
        </Link>
        <div className={s.actions}>
          <button aria-label="Lo-fi music" aria-pressed={music} onClick={() => void sound()}>
            {music ? <Volume2 size={18} /> : <Music2 size={18} />}
            <span>Lo-fi {music ? "on" : "off"}</span>
          </button>
          <div className={s.volume}>
            <input
              type="range"
              aria-label="Lo-fi volume"
              aria-valuetext={`${volume}%`}
              min={0}
              max={100}
              value={volume}
              onChange={(event) => changeVolume(event.currentTarget.valueAsNumber)}
            />
            <span aria-hidden="true">{volume}%</span>
          </div>
          <button
            title={full ? "Exit presentation (Esc)" : "Present fullscreen"}
            aria-label={full ? "Exit fullscreen" : "Enter fullscreen"}
            onClick={async () => {
              setError("");
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else if (full) setFull(false);
                else await document.documentElement.requestFullscreen();
              } catch {
                // Browser sources and embedded previews can deny native fullscreen.
                setFull(!document.fullscreenElement);
              }
            }}
          >
            {full ? <Minimize size={19} /> : <Maximize size={19} />}
          </button>
        </div>
      </div>
      {error && (
        <button className={s.error} onClick={() => setError("")}>
          {error} <X size={16} />
        </button>
      )}
      <div className={s.body} ref={input}>
        <div key={step} className={s.scene} data-backward={backward} data-slide={pages[step].key}>
          {pages[step]}
          {step === 1 && !backward && (
            <div className={s.zoom} aria-hidden><Art name="heart" /></div>
          )}
          {["live", "chat", "leaders", "chatCredits"].includes(String(pages[step].key)) && (
            <div className={s.wave} aria-hidden>
              <svg viewBox="0 0 1200 700" preserveAspectRatio="none">
                {["#ffc35a", "#f974b1", "#9253ff", "#432381"].map((fill, i) => (
                  <path key={fill} fill={fill} transform={`translate(${-i * 42} 0)`}
                    d="M280 -10 H965 C1350 250 610 455 1100 710 H360 C-100 470 730 210 280 -10Z" />
                ))}
              </svg>
            </div>
          )}
        </div>
      </div>
      {closing && <Confetti />}
      <nav aria-label="Recap chapters" className={s.nav}>
        <div aria-live="polite">
          <strong>{String(step + 1).padStart(2, "0")}</strong> /{" "}
          {chapters.length} <span>{chapters[step]}</span>
        </div>
        <div className={s.track}>
          <i aria-hidden style={{ left: ((step + .5) * 100 / chapters.length) + "%" }} />
          {chapters.map((name, i) => (
            <button
              key={name}
              title={name}
              aria-label={name}
              aria-current={i === step ? "step" : undefined}
              data-past={i < step}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <div className={s.arrows}>
          <button
            aria-label="Previous chapter"
            disabled={!step}
            onClick={() => go(step - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            aria-label={step === last ? "Restart" : "Next chapter"}
            onClick={advance}
          >
            {step === last ? <RotateCcw /> : <ArrowRight />}
          </button>
        </div>
      </nav>
    </div>
  );
}
