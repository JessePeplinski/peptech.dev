import { Crown } from "lucide-react";
import { Count, RollingValue } from "./celebration";
import { useState } from "react";
import {
  follows,
  views,
  uniqueViewers,
  monthlyUniqueViewers,
  messages,
  chatters,
  monthlyChatters,
  subscriptions,
  giftedSubs,
  primeSubs,
  streamDays,
} from "./daily.json";
import s from "./wrapped.module.css";

const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const monthStart = (m: number) =>
  (Date.UTC(2026, m, 1) - Date.UTC(2026, 0, 1)) / 86400000;
const format = (n: number) => n.toLocaleString("en-US");
const sum = (a: number[]) => a.reduce((total, n) => total + n, 0);
const cumulative: number[] = [];
for (const value of follows) cumulative.push((cumulative.at(-1) ?? 0) + value);
const firstMonth = (a: number[]) =>
  new Date(Date.UTC(2026, 0, a.findIndex(Boolean) + 1)).getUTCMonth();
const monthlyTotals = (values: number[]) =>
  months.map((_, m) =>
    sum(values.slice(monthStart(m), monthStart(m + 1))),
  );
const dateLabel = (i: number) => {
  const d = new Date(Date.UTC(2026, 0, i + 1));
  return months[d.getUTCMonth()] + " " + d.getUTCDate();
};

// Twitch exports one average per calendar day. Weight it by time on air.
const firstStreamMonth = new Date(
  Date.UTC(2026, 0, streamDays[0].day + 1),
).getUTCMonth();
const streamMonths = months.slice(firstStreamMonth).map((_, i) => {
  const month = i + firstStreamMonth;
  const days = streamDays.filter(
    ({ day }) => day >= monthStart(month) && day < monthStart(month + 1),
  );
  const duration = sum(days.map((d) => d.minutes));
  const average = sum(days.map((d) => d.minutes * d.average)) / duration;
  return { duration, average, count: days.length };
});
const monthlyAverage = streamMonths.map((month) => month.average);
const durationLabel = (minutes: number) =>
  `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
const hoursSeries = {
  start: firstStreamMonth,
  daily: streamDays.map((day) => day.minutes),
  monthly: streamMonths.map((month) => month.duration),
  scale: [100 * 60, 8 * 60],
  label: "hours streamed",
};
const monthlyMessages = monthlyTotals(messages).slice(firstStreamMonth);
const messagesPerHour = (count: number, minutes: number) =>
  minutes > 0 ? (count * 60) / minutes : 0;
const overallRate = messagesPerHour(sum(monthlyMessages), sum(hoursSeries.monthly));
const streamAverage = streamDays.map((d) => d.average);
const paidSubs = subscriptions.map((total, i) => total - giftedSubs[i] - primeSubs[i]);
const monthlyGifts = monthlyTotals(giftedSubs);
const subTypes = [
  { label: "Gifted", color: "var(--gold)", daily: giftedSubs },
  { label: "Prime", color: "#62e1dc", daily: primeSubs },
  { label: "Paid", color: "var(--violet)", daily: paidSubs },
].map((type) => ({ ...type, monthly: monthlyTotals(type.daily) }));
const series = {
  days: {
    start: firstStreamMonth,
    daily: [],
    monthly: streamMonths.map((month) => month.count),
    scale: [28],
    label: "days streamed",
  },
  hours: hoursSeries,
  length: {
    start: firstStreamMonth,
    daily: [],
    monthly: streamMonths.map(({ duration, count }) => count ? duration / count : 0),
    scale: [4 * 60],
    label: "average time per stream day",
  },
  follows: {
    start: firstMonth(follows),
    daily: cumulative.slice(monthStart(firstMonth(follows))),
    monthly: [],
    scale: [700, 700],
    label: "new follows",
  },
  views: {
    start: firstMonth(views),
    daily: views.slice(monthStart(firstMonth(views))),
    monthly: monthlyTotals(views).slice(firstMonth(views)),
    scale: [10000, 1400],
    label: "live views",
  },
  uniqueViewers: {
    start: firstStreamMonth,
    daily: uniqueViewers.slice(monthStart(firstStreamMonth)),
    // Use Twitch's monthly counts so repeat visits across days count once.
    monthly: monthlyUniqueViewers,
    scale: [6000, 1200],
    label: "unique viewers",
  },
  messages: {
    start: firstStreamMonth,
    daily: messages.slice(monthStart(firstStreamMonth)),
    monthly: monthlyMessages,
    scale: [12000, 1200],
    label: "chat messages",
  },
  chatRate: {
    start: firstStreamMonth,
    daily: [],
    monthly: streamMonths.map(({ duration }, i) =>
      messagesPerHour(monthlyMessages[i], duration),
    ),
    scale: [160],
    label: "chat messages per hour",
  },
  chatters: {
    start: firstStreamMonth,
    daily: chatters.slice(monthStart(firstStreamMonth)),
    // Twitch deduplicates each month separately in its monthly export.
    monthly: monthlyChatters,
    scale: [280, 60],
    label: "unique chatters",
  },
  subscriptions: {
    start: firstStreamMonth,
    daily: subscriptions.slice(monthStart(firstStreamMonth)),
    monthly: monthlyTotals(subscriptions).slice(firstStreamMonth),
    scale: [36, 12],
    label: "subscriptions",
  },
  concurrent: {
    start: firstStreamMonth,
    daily: streamAverage,
    monthly: monthlyAverage,
    scale: [40, 80],
    label: "average concurrent viewers",
  },
};

type Metric = keyof typeof series;

// Twitch deduplicates viewers and chatters per month. Summing those counts
// would count returning people more than once.
const groups = {
  live: {
    title: "Going",
    accent: "live",
    cards: [
      ["days", "Days streamed", format(streamDays.length)],
      ["hours", "Hours streamed", durationLabel(sum(hoursSeries.daily))],
      ["length", "Avg. per stream day", durationLabel(Math.round(sum(hoursSeries.daily) / streamDays.length))],
    ],
  },
  audience: {
    title: "Showing",
    accent: "up",
    cards: [
      ["views", "Live views", format(sum(series.views.daily))],
      ["uniqueViewers", "Unique viewers · peak month", format(Math.max(...series.uniqueViewers.monthly))],
    ],
  },
  chat: {
    title: "Chat went",
    accent: "wild",
    cards: [
      ["messages", "Chat messages", format(sum(monthlyMessages))],
      ["chatRate", "Messages per hour", overallRate.toFixed(1)],
      ["chatters", "Unique chatters · peak month", format(Math.max(...series.chatters.monthly))],
    ],
  },
} as const;

export function TrendGroup({ group }: { group: keyof typeof groups }) {
  const { title, accent, cards } = groups[group];
  const [selected, setSelected] = useState(0);
  return (
    <section className={`${s.trend} ${s.grouped}`}>
      <h2>{title} <em>{accent}.</em></h2>
      <div className={s.statCards} role="group" aria-label="Choose a chart">
        {cards.map(([metric, label, value], index) => (
          <button
            key={metric}
            aria-label={value + " " + label}
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            <strong>{selected === index ? <RollingValue value={value} /> : value}</strong>
            <span>{label}</span>
          </button>
        ))}
      </div>
      <TrendChart metric={cards[selected][0]} />
    </section>
  );
}

export default function Trends({ metric }: { metric: "follows" | "concurrent" | "subscriptions" }) {
  return (
    <section className={s.trend}>
      <h2 className={metric === "subscriptions" ? undefined : s.viewerTitle}>
        {metric === "concurrent" ? (
          <>Average <em>concurrent viewers.</em></>
        ) : metric === "follows" ? (
          <><em><Count value={sum(follows)} /></em> new follows this year.</>
        ) : (
          <><em><Count value={sum(subscriptions)} /></em> {series[metric].label}.</>
        )}
      </h2>
      <TrendChart metric={metric} />
    </section>
  );
}

function TrendChart({ metric }: { metric: Metric }) {
  const [daily, setDaily] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  // Keep monthly bars mounted for interpolation, reset the old cursor before indexing.
  const [previous, setPrevious] = useState(metric);
  if (previous !== metric) {
    setPrevious(metric);
    setHover(null);
    setDaily(false);
  }
  const concurrent = metric === "concurrent";
  const chatRate = metric === "chatRate";
  const hours = metric === "hours";
  const averageLength = metric === "length";
  const duration = hours || averageLength;
  const byStreamDay = concurrent || hours;
  const chart = series[metric];
  const monthly = chart.monthly.length > 0 && (previous !== metric || !daily || !chart.daily.length);
  const stacked = monthly && metric === "subscriptions";
  const start = chart.start;
  const offset = monthStart(start);
  const data = monthly ? chart.monthly : chart.daily;
  const peak = data.indexOf(Math.max(...data));
  const active = (previous === metric ? hover : null) ?? (metric === "follows" ? data.length - 1 : peak);
  const max = chart.scale[monthly ? 0 : 1];
  const valueLabel = (v: number) =>
    duration
      ? durationLabel(Math.round(v))
      : concurrent || chatRate
        ? v.toFixed(1)
        : format(v);
  function monthIndex(i: number) {
    if (monthly) return i;
    const day = monthStart(i + start);
    return byStreamDay
      ? streamDays.findIndex((d) => d.day >= day)
      : day - offset;
  }
  const x = (i: number) =>
    (100 * (i + (monthly ? 0.5 : 0))) / (data.length - (monthly ? 0 : 1));
  const y = (v: number) => 100 - (100 * v) / max;
  const points = data.map((v, i) => x(i) + "," + y(v)).join(" ");
  const selectedDate = monthly
    ? months[active + start]
    : dateLabel(byStreamDay ? streamDays[active].day : active + offset);
  function selectionLabel() {
    const value = valueLabel(data[active]);
    if (averageLength) return value + " per stream day";
    if (hours) return value + " live";
    if (metric === "subscriptions") {
      const breakdown = subTypes.map((type) => {
        const count = monthly ? type.monthly[start + active] : type.daily[offset + active];
        return `${count} ${type.label}`;
      });
      return [`${value} ${data[active] === 1 ? "sub" : "subs"}`, ...breakdown].join(" · ");
    }
    if (metric === "follows") return `+${follows[active + offset]} that day · ${value} follows YTD`;
    return value + " " + (concurrent ? "avg. viewers" : chart.label);
  }
  const detail = selectionLabel();
  return (
    <>
      <div className={s.chartRow}>
        <div className={s.readout}>
          <strong>{selectedDate}</strong> {detail}
        </div>
        {chart.monthly.length > 0 && chart.daily.length > 0 && (
          <div className={s.period}>
            {["Monthly", byStreamDay ? "Stream days" : "Daily"].map(
              (label, i) => (
                <button
                  key={label}
                  aria-pressed={daily === Boolean(i)}
                  onClick={() => {
                    setDaily(Boolean(i));
                    setHover(null);
                  }}
                >
                  {label}
                </button>
              ),
            )}
          </div>
        )}
      </div>
      <div className={s.plot} data-stacked={stacked}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div className={s.gridline} key={i} style={{ bottom: i * 25 + "%" }}>
            <span>{duration ? (max / 60) * (i / 4) + "h" : format((max * i) / 4)}</span>
          </div>
        ))}
        {monthly ? (
          <div className={s.bars} data-hours={duration} data-compact={metric === "days" || chatRate}>
            {data.map((v, i) => (
              <div
                key={i}
                data-selected={active === i}
                style={{
                  height: 100 - y(v) + "%",
                  animationDelay: i * 55 + "ms",
                }}
              >
                <span>{valueLabel(v)}</span>
                {stacked && monthlyGifts[start + i] > 0 && (
                  <aside className={s.gift} aria-hidden style={{ animationDelay: (i * 55 + 340) + "ms" }}>
                    <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 11v10h16V11M12 11v10" />
                      <g>
                        <rect x="2" y="7" width="20" height="4" rx="1" />
                        <path d="M12 7C0 7 8-5 12 7C16-5 24 7 12 7Z" />
                      </g>
                    </svg>
                    <Crown size={20} fill="currentColor" />
                  </aside>
                )}
                {stacked && v > 0 && subTypes.map((type) => (
                  <i
                    key={type.label}
                    style={{
                      height: (100 * type.monthly[start + i]) / v + "%",
                      background: type.color,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <svg
            className={s.series}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="#ba99ff" stopOpacity=".6" />
                <stop offset="1" stopColor="#9a61ff" stopOpacity=".03" />
              </linearGradient>
            </defs>
            <polygon
              fill="url(#wash)"
              points={"0,100 " + points + " 100,100"}
            />
            <polyline
              points={points}
              stroke="#c5a5ff"
              strokeWidth={byStreamDay || metric === "follows" ? 4 : 2.5}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              fill="none"
            />
          </svg>
        )}
        {metric === "follows" && [100, 250, 500].map((target, order) => {
          const index = data.findIndex((value) => value >= target);
          if (index < 0) return null;
          return (
            <div
              key={target}
              className={s.milestone}
              style={{ left: x(index) + "%", top: y(data[index]) + "%",
                animationDelay: [740, 1020, 1860][order] + "ms" }}
            >
              <i aria-hidden className={s.firework}>
                {Array.from({length: 14}, (_, n) => (
                  <i key={n} style={{rotate: n * 360 / 14 + "deg"}} />
                ))}
              </i>
              <strong>{target} follows</strong>
              {dateLabel(index + offset)}
            </div>
          );
        })}
        {!monthly && (
          <div
            className={s.guide}
            style={{ left: x(active) + "%", top: y(data[active]) + "%" }}
          />
        )}
        {stacked ? (
          <table className={s.breakdown} aria-label="Subscriptions by month and type">
            <thead>
              <tr>
                <th scope="col">Type</th>
                {months.slice(start).map((month) => (
                  <th key={month} scope="col">{month}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subTypes.map((type) => (
                <tr key={type.label} style={{ color: type.color }}>
                  <th scope="row">{type.label}</th>
                  {type.monthly.slice(start).map((count, i) => (
                    <td key={i}>{count}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : months.slice(start).map((label, i) => (
          <span
            className={s.month}
            key={label}
            style={{
              left: x(monthIndex(i)) + "%",
            }}
          >
            {label}
          </span>
        ))}
        <input
          className={s.scrub}
          type="range"
          aria-label={"Explore " + chart.label}
          min={0}
          max={data.length - 1}
          value={active}
          aria-valuetext={selectedDate + " " + detail}
          onChange={(e) => setHover(Number(e.target.value))}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = (e.clientX - rect.left) / rect.width;
            setHover(
              Math.max(
                0,
                Math.min(
                  data.length - 1,
                  monthly
                    ? Math.floor(ratio * data.length)
                    : Math.round(ratio * (data.length - 1)),
                ),
              ),
            );
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setHover(null);
          }}
          onBlur={() => setHover(null)}
        />
      </div>
    </>
  );
}
