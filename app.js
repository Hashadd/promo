/* New Year Promo 2027 — web portal.
   Single-page app, no dependencies. Screens are plain template functions; a tiny stack router
   mirrors the iOS NavigationStack (push / pop / back to landing) and maps the browser/Android
   back gesture onto it. Deep links: #landing, #landing2, #sheetBooster, #raffle2m … (see DEEP_LINKS). */
(() => {
  "use strict";

  const IMG = "assets/img/";
  const app = document.getElementById("app");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  const state = {
    stack: [{ s: "intro" }],
    sheet: null,            // { kind: 'transactions'|'booster'|'alreadyCollected'|'congratsGift'|'congratsCash', src }
    giftsToRedeem: 3,
    giftsTab: 0,
    selectedAnswer: null,
    answerConfirmed: false,
    openRules: new Set([0, 1, 2, 3]),
    megaLive: false,
    raffleLevel: 0,         // Raffle component variant: 0 None · 1 500k · 2 1M · 3 1.5M · 4 2M (tiers unlocked)
    justUnlocked: null,     // { from, to } medal range to animate when we land back on the landing page
  };
  const top = () => state.stack[state.stack.length - 1];

  // Demo progression: the preview opens on Day 4 (days 1–3 collected). Every completed transaction
  // collects today's gift, moves to the next day and enters the next Mega Gift raffle
  // (500K → 1M → 1.5M → 2M), so four transactions finish Week 1 and unlock all four raffles.
  const START_DAY = 4;
  const daysDone = () => Math.min(START_DAY - 1 + state.raffleLevel, 7);
  const today = () => Math.min(START_DAY + state.raffleLevel, 7);
  const weekDone = () => daysDone() >= 7;

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  /** Figma "image fill with crop": [file, width%, height%, left%, top%] */
  const CROPS = {
    gift: ["gift_box", 135.15, 110.85, -17.58, -5.3],
    rewind: ["rewind_icon", 149, 122.21, -24.5, -10.82],
    rocket: ["rocket", 137.46, 112.75, -17.96, -6.82],
    sim: ["sim_stack", 146.67, 120.3, -20.49, -9.01],
    money: ["money_stack", 146.67, 120.3, -20.49, -9.01],
    emoney: ["wallet_emoney", 146.67, 120.3, -20.49, -9.01],
    flame: ["flame", 137.48, 112.76, -18.74, -3.59],
    activeDays: ["active_days_icon", 117.5, 117.5, -8.75, -4.41],
  };
  const art = (key, size, cls = "") => {
    const [n, w, h, l, t] = CROPS[key];
    return `<span class="crop ${cls}" style="width:${size}px;height:${size}px"><img src="${IMG}${n}.webp" alt="" style="width:${w}%;height:${h}%;left:${l}%;top:${t}%"></span>`;
  };
  /** Entrance animation vars (mirrors SwiftUI .entrance(delay:x:y:scale:blur:)) */
  const ent = (d, { x = 0, y = 24, s = 0.96, b = 6 } = {}) =>
    `--d:${d}s;--ex:${x}px;--ey:${y}px;--es:${s};--eb:${b}px`;

  const backButton = (bordered = true) =>
    `<button class="back press ${bordered ? "" : "borderless"}" data-act="back" aria-label="Back"><img src="${IMG}icon_back.svg" alt=""></button>`;
  const header = (trailing = "", bordered = true, act = "back") =>
    `<div class="header">${backButton(bordered).replace('data-act="back"', `data-act="${act}"`)}${trailing}</div>`;
  const cta = (title, act, style = "primary", disabled = false) =>
    `<button class="cta press ${style}" data-act="${act}" ${disabled ? "disabled" : ""}>${title}</button>`;

  // ---------------------------------------------------------------------------
  // Screens
  // ---------------------------------------------------------------------------
  const SCREENS = {};

  // Promo Intro (940:4555): dark "BG 1" background, white copy, no tiles
  SCREENS.intro = () => `
    <div class="intro-bg"><img src="${IMG}bg_raffle.webp" alt=""></div>
    <div class="scroll">
      ${header("", true, "none")}
      <div class="intro-body">
        <div class="rewind-logo ent bouncy" style="${ent(0.1, { y: 24, s: 0.85, b: 6 })}" aria-label="2026 Rewind">
          <img src="${IMG}logo_cash.svg" alt="" style="width:139.92px;height:36.72px;left:106.94px;top:-6px">
          <img src="${IMG}logo_title.svg" alt="" style="width:264.07px;height:91px;left:-2.08px;top:20px">
          <img src="${IMG}logo_vodafone.svg" alt="" style="width:52px;height:52px;left:71px;top:39px">
          <img src="${IMG}logo_rewind.svg" alt="" style="width:192px;height:37px;left:11.62px;top:88.79px">
        </div>
        <p class="intro-copy ent" style="${ent(0.25, { y: 16 })}">5 questions about your year with Vodafone Cash.<br>Every correct answer earns you a gift, and even if you get it wrong, you won't leave empty-handed.</p>
        <div class="ent" style="${ent(0.35, { y: 20, b: 0 })};align-self:stretch">${cta("Let’s get started", "startQuiz", "primary on-dark")}</div>
      </div>
    </div>`;

  // Question (812:6364 / 814:7112 / 814:7217)
  const OPTIONS = [
    { ini: "AH", name: "Ahmed Hashad", dm: false },
    { ini: "AB", name: "Ahmed Bebars", dm: true },
    { ini: "MM", name: "Mariam Mahmoud", dm: false },
    { ini: "OS", name: "Omar Sebak", dm: false },
  ];
  const CORRECT = 0;
  SCREENS.question = () => {
    const rows = OPTIONS.map((o, i) => {
      const sel = state.selectedAnswer === i;
      const ok = state.answerConfirmed && i === CORRECT;
      const radio = ok ? "icon_tick_green" : sel ? "radio_selected" : "radio_empty";
      return `<button class="answer ${ok ? "ok" : sel ? "sel" : ""}" data-act="answer" data-i="${i}">
          <span class="ini">${o.ini}</span>
          <span class="name ${o.dm ? "dmn" : "vfn"}">${o.name}</span>
          <img class="radio" src="${IMG}${radio}.svg" alt="">
        </button>`;
    }).join("");
    return `
    <div class="scroll">
      ${header()}
      <div class="q-body">
        <div class="progress"><span class="cur"></span><span></span><span></span><span></span><span></span></div>
        <div class="q-head">
          <h1 class="q-title" style="margin:0">Who did you transfer the most to in 2026?</h1>
          <div class="q-prize">${art("gift", 40)}<div><small>Answer correctly and win</small><b>10 free transfers</b></div></div>
        </div>
        <div class="answers">${rows}</div>
        <div class="q-ctas">
          ${state.answerConfirmed ? cta("Next question", "toResults") : cta("Confirm answer", "confirm", "primary", state.selectedAnswer === null)}
          ${cta("Skip for now", "toResults", "text")}
        </div>
      </div>
    </div>`;
  };

  // Results (814:7403)
  SCREENS.results = () => {
    const rows = [
      ["10 free transfers", "Who did you transfer to the most in 2026?", true],
      ["2x Cashback on your next electricity bill", "What was the last bill you paid?", true],
      ["2x Cashback on your next recharge", "What service did you use the most this year?", true],
      ["500 units", "How many times did you recharge in 2026?", true],
      ["100 units", "In which month did you use Vodafone Cash the most?", false],
    ].map(([g, q, ok]) => `<div class="srow"><span class="mark ${ok ? "y" : "n"}">${ok ? "✓" : "✗"}</span><div class="txt"><b>${g}</b><small>${q}</small></div></div>`).join("");
    return `
    <div class="scroll">
      ${header()}
      <div class="r-body">
        <div class="r-top">
          <div class="score"><span class="got">4</span><span class="of">/5</span></div>
          <div class="r-title">You know your year well!</div>
          <p class="r-sub">You earned 5 gifts that you will find in you gifts page</p>
          <div class="summary">${rows}</div>
        </div>
        <div class="q-ctas" style="padding:0">
          ${cta("Redeem your gifts", "redeemResults")}
          ${cta("Skip for now", "goLanding", "text")}
        </div>
      </div>
    </div>`;
  };

  // Landing (907:2247)
  const STEPS = () => [
    { label: ["200", "units"], icon: "sim", h: 20 },
    { label: ["500", "units"], icon: "sim", h: 31 },
    { label: ["700", "units"], icon: "sim", h: 42 },
    { label: ["1000", "eMoney"], icon: "emoney", h: 54 },
    { label: ["EGP", "5"], icon: "money", h: 64 },
    { label: ["EGP", "10"], icon: "money", h: 75 },
    { label: ["EGP", "15"], icon: "money", h: 85 },
  ].map((s, i) => ({ ...s, done: i < daysDone() }));
  // "Raffle" component (921:2864): grey locked medallion → coloured once that tier is unlocked.
  const MEDALS = [
    { grey: "medal_500k", color: "coin_500k", date: "5 days", tier: "k500" },
    { grey: "medal_1m", color: "coin_1m", date: "10 days", tier: "m1" },
    { grey: "medal_15m", color: "coin_15m", date: "15 days", tier: "m15" },
    { grey: "medal_2m", color: "coin_2m", date: "20 days", tier: "m2", big: true },
  ];
  /** Red track fill per variant, in pt on the 319pt track (None, 500k, 1M, 1.5M, 2M). */
  const RAFFLE_FILL = [28, 68, 136, 213, 294];
  const medalImage = (m, unlocked) => {
    if (!unlocked) return `<img class="coinimg" src="${IMG}${m.grey}.webp" alt="">`;
    if (m.big) return `<span class="coinimg crop2m"><img src="${IMG}${m.color}.webp" alt=""></span>`;
    return `<img class="coinimg color ${m.tier === "k500" ? "round" : ""}" src="${IMG}${m.color}.webp" alt="">`;
  };
  const raffleChip = () => {
    if (state.raffleLevel === 0) { const n = Math.max(5 - daysDone(), 1); return `${n} ${n === 1 ? "day" : "days"} to EGP 500K`; }
    if (state.raffleLevel >= 4) return "All raffles entered";
    return `Next: EGP ${["", "1M", "1.5M", "2M"][state.raffleLevel]}`;
  };
  const RULES = [
    ["rule_calendar", "What counts as an active day",
      "A calendar day (00:00–23:59 Cairo time) with at least one successful eligible transaction through the app or USSD, above the minimum amount for that service. One gift per day, however many transactions you make."],
    ["rule_bolt", "Double jump booster",
      "Utilities, Sahl, installments and remittances move you 2 days up the ladder instead of 1. Send money, recharge &amp; bills, cash in and AVL = +1 day."],
    ["rule_trophy", "Raffles up to EGP 2,000,000",
      "Reach active day 5, 10, 15 and 20 to enter the EGP 500,000, EGP 1,000,000, EGP 1,500,000 and EGP 2,000,000 draws. One entry per draw. Days don’t need to be in a row."],
    ["rule_gift", "Redeeming gifts",
      "Redeem from the gift pop-up, this page, Cashback gifts on the home screen, or the USSD short code in your SMS. Gifts must be redeemed within 7 days."],
  ];
  SCREENS.landing = () => {
    const weeks = [["Week 1", "1–7 Jan"], ["Week 2", "8–14 Jan"], ["Week 3", "15–21 Jan"], ["Week 4", "22–28 Jan"]];
    const tabs = weeks.map(([w, d], i) =>
      `<button class="tab ${i === 0 ? "on" : ""}" data-act="week" data-i="${i}"><b>${w}</b><span>${d}</span></button>`).join("");

    const steps = STEPS().map((s, i) => {
      const d = 0.85 + i * 0.08;
      return `<div class="step ${s.done ? "done" : "todo"}" style="--d:${d}s;--h:${s.h + 8}px">
        <div class="badge once">
          <span class="ic ${s.icon}">${art(s.icon, 35)}</span>
          <span class="lb">${s.label.join("<br>")}</span>
        </div>
        <span class="bar once" style="height:${s.h}px"></span>
        <span class="dn once">Day ${i + 1}</span>
      </div>`;
    }).join("");

    const medals = MEDALS.map((m, i) => {
      const unlocked = i < state.raffleLevel;
      return `<div class="m-ent" style="${ent(0.55 + i * 0.09, { y: 14, s: 0.5, b: 2 })}">
        <button class="medal press ${m.big ? "big" : ""} ${unlocked ? "unlocked" : ""}" data-act="raffle" data-tier="${m.tier}" aria-label="Raffle after ${m.date}${unlocked ? "" : " (locked)"}">
          ${medalImage(m, unlocked)}
          <span class="date">${m.date}</span>
          ${unlocked ? "" : `<span class="lock"><img src="${IMG}icon_lock.svg" alt=""></span>`}
        </button>
      </div>`;
    }).join("");

    const rules = RULES.map(([ic, t, body], i) => {
      const open = state.openRules.has(i);
      return `<div class="rule ${open ? "open" : ""}">
        <button class="rule-sum" data-act="rule" data-i="${i}" aria-expanded="${open}">
          <span class="ib"><img src="${IMG}${ic}.svg" alt=""></span><span class="rule-t">${t}</span>
          <img class="chev" src="${IMG}icon_chevron_down.svg" alt="">
        </button>
        <div class="rule-body"><div><p>${body}</p></div></div>
      </div>`;
    }).join("");

    return `
    <div class="scroll">
      <div class="landing-content">
        <div class="landing-bg"><img src="${IMG}bg_landing.webp" alt=""></div>

        <div class="ent" style="${ent(0.05, { y: -12, s: 1, b: 0 })}">
          ${header(`<div class="ent bouncy" style="${ent(0.15, { x: 40, y: 0, s: 0.85 })}">
              <button class="pill press" data-act="gifts">${art("gift", 24)}My Gifts!</button>
            </div>`)}
        </div>

        <div class="hero">
          <div class="ent bouncy" style="${ent(0.1, { y: -60, s: 0.4, b: 10 })}">${art("flame", 100, "flame")}</div>
          <div class="ent" style="${ent(0.2, { y: 18 })}">
            <div class="day">Day <span data-count="${today()}" data-fmt="day"></span>/ 7</div>
            <div class="week">Week 1</div>
          </div>
          <div>
            <div class="tag ent" style="${ent(0.28, { y: 18 })}">Make a transaction!</div>
            <div class="tag ent" style="${ent(0.36, { y: 18 })}">Enjoy a gift every single day</div>
          </div>
        </div>

        <div class="ent" style="${ent(0.5, { y: 40, s: 0.94 })}">
          <div class="card ladder">
            <div class="tabs">${tabs}</div>
            <div class="steps">${steps}</div>
          </div>
        </div>

        <div class="reveal">
          <div class="card mega ${state.megaLive ? "live" : ""}">
            <div class="coin m-ent" style="${ent(0.1, { y: -40, s: 0.5, b: 6 })}"><img src="${IMG}coin_mega.webp" alt=""></div>
            <div class="mega-title">
              <h2>A Chance to win EGP 2,000,000</h2>
              <p>Every active day with Vodafone Cash brings you closer to <span style="white-space:nowrap">EGP 2,000,000</span></p>
            </div>
            <div class="raffle">
              <div class="track"><div class="fill tr" style="--fill:${(RAFFLE_FILL[state.raffleLevel] / 319 * 100).toFixed(2)}%"></div></div>
              <div class="medals">${medals}</div>
            </div>
            <div class="active-row">
              ${art("activeDays", 24, "ad")}
              <span class="cnt"><span data-count="${daysDone()}" data-fmt="active"></span>/30 active days</span>
              <span class="chip m-ent" style="${ent(0.5, { x: 20, y: 0, s: 0.7, b: 2 })}">${raffleChip()}</span>
            </div>
            <button class="boost press" data-act="booster">
              ${art("rocket", 60, "float")}
              <span class="txt"><b>Pay your utilities or receive a remittance</b><span>to climb 2 days at once, that day and the next</span></span>
              <img class="chev" src="${IMG}icon_chevron_right_white.svg" alt="">
            </button>
          </div>
        </div>

        <div class="reveal" style="display:flex;justify-content:center">
          <button class="rewind-card press" data-act="root" aria-label="2026 Rewind">
            <img class="bg" src="${IMG}bg_raffle.webp" alt="">
            <span class="mini-logo">
              <img src="${IMG}logo_cash.svg" alt="" style="width:73.67px;height:19.33px;left:56.31px;top:-2.83px">
              <img src="${IMG}logo_title.svg" alt="" style="width:139.04px;height:47.91px;left:-1.1px;top:10.86px">
              <img src="${IMG}logo_vodafone.svg" alt="" style="width:27.38px;height:27.38px;left:37.38px;top:20.86px">
              <img src="${IMG}logo_rewind.svg" alt="" style="width:101.09px;height:19.48px;left:6.12px;top:47.08px">
            </span>
          </button>
        </div>

        <div class="how reveal">
          <h3>How it works</h3>
          <div class="rules">${rules}</div>
        </div>
      </div>
    </div>
    <div class="dock ent bouncy" style="${ent(0.9, { y: 140, s: 1, b: 0 })}">
      ${cta("Make a transaction", "makeTransaction")}
    </div>`;
  };

  // My New Year gifts (664:30872 / 664:31356)
  SCREENS.gifts = () => {
    const row = (active, i) => `
      <div class="grow-row" data-row="${i}">
        <span class="ph"><img src="${IMG}icon_phone.svg" alt=""></span>
        <div class="txt"><b>700 units</b><small>Day 5 gift · 19 Dec · redeem by 26 Dec</small></div>
        ${active ? `<span class="active-tag">✓ Active</span>` : `<button class="redeem press" data-act="redeemGift" data-i="${i}">Redeem</button>`}
      </div>`;
    const list = state.giftsTab === 0
      ? Array.from({ length: state.giftsToRedeem }, (_, i) => row(false, i)).join("")
      : [0, 1, 2].map((i) => row(true, i)).join("");
    return `
    <div class="scroll">
      <div class="gifts-top">
        ${header()}
        <div class="inner">
          <h1>My New Year gifts</h1>
          <div class="seg">
            <button class="${state.giftsTab === 0 ? "on" : ""}" data-act="giftsTab" data-i="0">To redeem (1)</button>
            <button class="${state.giftsTab === 1 ? "on" : ""}" data-act="giftsTab" data-i="1">Active (4)</button>
          </div>
        </div>
      </div>
      <div class="gift-list">${list}</div>
    </div>`;
  };

  // Processing transaction (121:7277)
  SCREENS.processing = () => `
    <div class="processing">
      <svg class="spinner" viewBox="0 0 46 46" aria-hidden="true">
        <circle cx="23" cy="23" r="19" fill="none" stroke="rgba(230,0,0,.08)" stroke-width="4"/>
        <circle cx="23" cy="23" r="19" fill="none" stroke="#E60000" stroke-width="4" stroke-linecap="round" stroke-dasharray="29.85 89.54"/>
      </svg>
      <p>Processing transaction</p>
    </div>`;

  // Celebration (798:5610 Actual Cash / 878:4611 Teleco units)
  // + "Celebration - eMoney" (931:4043): wallet art on the shared "BG 1" background.
  const REWARDS = {
    cash: { amount: "EGP 10", art: () => art("money", 180) },
    units: { amount: "700 units", art: () => art("sim", 180) },
    emoney: { amount: "10 eMoney", art: () => `<span class="wallet"><img src="${IMG}wallet_emoney.webp" alt=""></span>` },
  };
  const DEFAULT_TX = { cash: 0, units: 1, emoney: 2 };
  SCREENS.celebration = (e) => {
    const r = REWARDS[e.kind];
    const tx = TX_OPTIONS[e.tx ?? DEFAULT_TX[e.kind]];
    const day = e.day || Math.max(daysDone(), 1);
    const next = STEPS()[day];
    const tomorrow = next ? `Tomorrow, Day ${day + 1}: ${next.label.join(" ")}` : "Week 1 complete. Week 2 starts tomorrow";
    const amounts = [r.amount];
    const artwork = r.art();
    const bg = e.kind === "emoney"
      ? `<div class="rcel-bg"><img src="${IMG}bg_raffle.webp" alt=""></div>`
      : "";
    return `
    <div class="cel ${e.kind}" ${bg ? "" : `style="background-image:url(${IMG}bg_celebration_red.webp);background-size:cover;background-position:center"`}>
      ${bg}
      ${header("", false, "leave")}
      <div class="art ent bouncy" style="${ent(0.1, { y: 30, s: 0.6, b: 8 })}">${artwork}</div>
      <div class="msg">
        <div class="kicker ent" style="${ent(0.2, { y: 12 })}">${tx.done} · ${(e.jump || 1) > 1 ? `+${e.jump} DAYS · DAYS ${day - e.jump + 1}–${day}` : `+1 DAY · DAY ${day}`}</div>
        ${amounts.map((a, i) => `<div class="amount ent" style="${ent(0.26 + i * 0.06, { y: 16 })}">${a}</div>`).join("")}
        <div class="sentence ent" style="${ent(0.38, { y: 16 })}">${day} active ${day === 1 ? "day" : "days"} so far. Your rewards keep climbing.</div>
      </div>
      <div class="pill2 ent" style="${ent(0.46, { y: 12 })}"><img src="${IMG}icon_calendar_pill.svg" alt="">${tomorrow}</div>
      <div class="spacer"></div>
      <div class="ctas ent" style="${ent(0.55, { y: 30, b: 0 })}">
        ${cta("Redeem reward", "redeemReward", "white")}
        ${cta("Maybe later", "leave", "outline-white")}
      </div>
    </div>`;
  };
  // Raffle entry celebrations (812:6292 500k / 812:6239 1M / 798:6053 1.5M / 812:6133 2M).
  // One shared background ("BG 1") with a per-tier radial tint on top.
  const RAFFLE_CEL = {
    k500: { amount: "EGP 500,000", coin: "coin_500k", round: true, opacity: 0.7,
      tint: "radial-gradient(50% 50% at 50% 50%, rgb(217,128,68) 0%, rgb(232,127,49) 100%)" },
    m1: { amount: "EGP 1,000,000", coin: "coin_1m", opacity: 0.8,
      tint: "radial-gradient(50% 50% at 50% 50%, rgb(201,203,209) 0%, rgb(169,171,178) 50%, rgb(137,139,146) 100%)" },
    m15: { amount: "EGP 1,500,000", coin: "coin_15m", opacity: 0.5,
      tint: "radial-gradient(50% 50% at 50% 50%, rgb(246,162,142) 0%, rgb(213,124,104) 50%, rgb(179,86,65) 100%)" },
    m2: { amount: "EGP 2,000,000", coin: "coin_2m", crop: true, opacity: 0.6,
      tint: "radial-gradient(59.94% 59.94% at 50% 40.06%, rgb(255,234,0) 0%, rgb(244,210,15) 25%, rgb(233,186,29) 50%, rgb(210,138,58) 100%)" },
  };
  SCREENS.raffle = (e) => {
    const r = RAFFLE_CEL[e.tier];
    const coin = r.crop
      ? `<span class="rcel-coin gold"><img src="${IMG}${r.coin}.webp" alt=""></span>`
      : `<span class="rcel-coin ${r.round ? "round" : ""}"><img src="${IMG}${r.coin}.webp" alt=""></span>`;
    return `
    <div class="rcel">
      <div class="rcel-bg"><img src="${IMG}bg_raffle.webp" alt=""><i style="background:${r.tint};opacity:${r.opacity}"></i></div>
      ${header("", true, "leave")}
      <div class="rcel-art ent bouncy" style="${ent(0.1, { y: 30, s: 0.5, b: 8 })}">${coin}</div>
      <div class="rcel-msg">
        <h1 class="ent" style="${ent(0.25, { y: 16 })}">Congratulations!</h1>
        <p class="ent" style="${ent(0.33, { y: 16 })}">You've entered the Mega Gift raffle for a chance to win<br>${r.amount}!</p>
      </div>
      <div class="rcel-actions ent" style="${ent(0.45, { y: 24, b: 0 })}">${cta("Done", "leave", "white")}</div>
    </div>`;
  };

  // ---------------------------------------------------------------------------
  // Sheets
  // ---------------------------------------------------------------------------
  const TX_OPTIONS = [
    { icon: "svc_send_money", title: "Send money", reward: "cash", done: "MONEY SENT" },
    { icon: "svc_recharge", title: "Recharge or bill", reward: "units", done: "RECHARGE DONE" },
    { icon: "svc_add_money", title: "Cash in", sub: "Add money to your wallet", reward: "emoney", done: "CASH IN DONE" },
    { icon: "svc_utilities", title: "Pay utilities", sub: "Electricity, gas, water, Sahl, installments", reward: "units", done: "BILL PAID", boost: true },
    { icon: "svc_remittance", title: "Receive remittance", sub: "International remittance", reward: "cash", done: "REMITTANCE RECEIVED", boost: true },
  ];
  // Raffle details overlays (940:5172 500K / 940:5157 1M / 940:5142 1.5M / 940:5011 2M)
  const RAFFLE_INFO = {
    k500: { amount: "EGP 500,000", date: "Jan 7, 2027", days: 5, coin: "coin_500k", round: true },
    m1: { amount: "EGP 1,000,000", date: "Jan 14, 2027", days: 10, coin: "coin_1m" },
    m15: { amount: "EGP 1,500,000", date: "Jan 21, 2027", days: 15, coin: "coin_15m" },
    m2: { amount: "EGP 2,000,000", date: "Jan 28, 2027", days: 20, coin: "coin_2m_full", big: true },
  };
  const raffleInfoHTML = (tier) => {
    const r = RAFFLE_INFO[tier];
    return `
      <div class="ri-coin ${r.round ? "round" : ""} ${r.big ? "big" : ""}"><img src="${IMG}${r.coin}.webp" alt=""></div>
      <div class="ri-body">
        <div class="ri-text">
          <h2>${r.amount} Mega Gift</h2>
          <div class="ri-date">${art("activeDays", 24, "ri-cal")}<span>${r.date}</span></div>
          <p>Complete ${r.days} active days and enter the raffle with a big chance to win ${r.amount} with Vodafone Cash</p>
        </div>
        ${cta("Make a transaction", "raffleTx")}
      </div>`;
  };
  const sheetHTML = (sh) => {
    if (sh.kind === "raffleInfo") return raffleInfoHTML(sh.src);
    const grab = `<div class="grabber"><i></i></div>`;
    if (sh.kind === "congratsGift" || sh.kind === "congratsCash") {
      const cash = sh.kind === "congratsCash";
      return `
        <div class="band">
          ${cash ? `<img class="tick" src="${IMG}tick_animated.gif?${Date.now()}" alt="">` : `<img class="cover" src="${IMG}congrats_hero_band.webp" alt="">`}
          ${grab}
        </div>
        <div class="congrats">
          <h2>Congratulations!</h2>
          <p>${cash ? "EGP 10 has been added to your wallet balance." : "You won 700 telecom units!"}</p>
        </div>
        <div class="congrats-cta">${cta("Done", "congratsDone")}</div>`;
    }
    const booster = sh.kind === "booster";
    const collected = sh.kind === "alreadyCollected";
    const opts = TX_OPTIONS.map((o, i) => ({ ...o, i })).slice(booster ? -2 : 0).map((o) =>
      `<button class="opt press" data-act="txOption" data-reward="${o.reward}" data-tx="${o.i}">
        <img src="${IMG}${o.icon}.png" alt="">
        <span class="txt"><b>${o.title}</b>${o.sub ? `<small>${o.sub}</small>` : ""}</span>
        <img class="chev" src="${IMG}icon_chevron_right.svg" alt="">
      </button>`).join("");
    const head = booster
      ? `<div class="tt">${art("rocket", 60)}<h2>Make a booster transaction</h2><p>Make your first eligible booster transaction today to unlock your next gift and jump 2 days in the 30 day Mega Gift Challenge.</p></div>`
      : `<div class="tt"><h2>Make a transaction</h2><p>Your first eligible transaction today earns your next gift.</p></div>
         ${collected ? `<div class="collected"><img src="${IMG}tick_collected.png" alt=""><span>Today’s gift (Day ${today()}) is already collected. More transactions today won’t add a gift. Come back tomorrow to start Week 2.</span></div>` : ""}`;
    return `<div class="sh-head">${grab}${head}</div><div class="options">${opts}</div>`;
  };

  let sheetEls = null;
  function present(kind, src) {
    if (sheetEls) removeSheet(true);
    state.sheet = { kind, src };
    const scrim = document.createElement("div");
    scrim.className = "scrim";
    scrim.dataset.act = "dismissSheet";
    const sheet = document.createElement("div");
    sheet.className = "sheet" + (kind.startsWith("congrats") ? " white" : "") + (kind === "raffleInfo" ? " raffle-info" : "");
    sheet.setAttribute("role", "dialog");
    sheet.innerHTML = sheetHTML(state.sheet);
    app.append(scrim, sheet);
    sheetEls = { scrim, sheet };
    enableSheetDrag(sheet);
    updateDeepLink();
  }
  function removeSheet(instant) {
    if (!sheetEls) return;
    const { scrim, sheet } = sheetEls;
    sheetEls = null;
    state.sheet = null;
    if (instant || reduceMotion) { scrim.remove(); sheet.remove(); return; }
    sheet.style.transform = "";
    sheet.classList.remove("dragging");
    scrim.classList.add("out");
    sheet.classList.add("out");
    setTimeout(() => { scrim.remove(); sheet.remove(); }, 230);
  }
  const dismissSheet = () => { removeSheet(false); updateDeepLink(); };

  /** Swipe the sheet down to dismiss (> 80px), like the iOS DragGesture. */
  function enableSheetDrag(sheet) {
    let y0 = null, dy = 0;
    sheet.addEventListener("touchstart", (e) => {
      if (sheet.scrollTop > 0) return;
      y0 = e.touches[0].clientY; dy = 0;
    }, { passive: true });
    sheet.addEventListener("touchmove", (e) => {
      if (y0 === null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      if (dy > 0) { sheet.classList.add("dragging"); sheet.style.transform = `translateY(${dy}px)`; }
    }, { passive: true });
    sheet.addEventListener("touchend", () => {
      if (y0 === null) return;
      y0 = null;
      if (dy > 80) { dismissSheet(); return; }
      sheet.style.transition = "transform .25s var(--spring)";
      sheet.style.transform = "";
      setTimeout(() => { sheet.style.transition = ""; sheet.classList.remove("dragging"); }, 260);
    });
  }

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------
  let current = null;   // the visible .screen element
  let processingTimer = null;

  function buildScreen(entry, fresh) {
    const el = document.createElement("section");
    const name = entry.s;
    el.className = `screen screen-${name}${fresh ? "" : " no-enter"}`;
    el.innerHTML = SCREENS[entry.s](entry);
    return el;
  }

  function show(kind) {
    clearTimeout(processingTimer);
    const entry = top();
    const fresh = kind !== "pop";
    const el = buildScreen(entry, fresh);
    const old = current;
    app.querySelectorAll(".screen.leaving").forEach((n) => n.remove());
    app.insertBefore(el, app.querySelector(".scrim") || null);
    current = el;
    if (old) {
      if (kind === "none" || reduceMotion) {
        old.remove();
      } else {
        old.classList.add("leaving", kind === "push" ? "nav-push-out" : "nav-pop-out");
        el.classList.add(kind === "push" ? "nav-push-in" : "nav-pop-in");
        setTimeout(() => { old.remove(); el.classList.remove("nav-push-in", "nav-pop-in"); }, 400);
      }
    }
    mount(el, entry, fresh);
    updateChrome();
    updateDeepLink();
  }

  /** Re-render the visible screen after a state change, keeping scroll and skipping entrances. */
  function refresh() {
    if (!current) return;
    const scrollers = [...current.querySelectorAll(".scroll")].map((s) => s.scrollTop);
    current.classList.add("no-enter");
    current.innerHTML = SCREENS[top().s](top());
    current.querySelectorAll(".scroll").forEach((s, i) => { s.scrollTop = scrollers[i] || 0; });
    mount(current, top(), false);
  }

  const push = (entry) => { state.stack.push(entry); show("push"); };
  const pop = () => { if (state.stack.length > 1) { state.stack.pop(); show("pop"); } };
  const replaceTop = (entry) => { state.stack[state.stack.length - 1] = entry; show("none"); };
  function goToLanding() {
    const i = state.stack.findIndex((e) => e.s === "landing");
    if (i >= 0) { state.stack = state.stack.slice(0, i + 1); show("pop"); return; }
    // First arrival (e.g. after the quiz): open the landing fresh so all its entrance motions play.
    state.stack = [state.stack[0], { s: "landing" }];
    state.megaLive = false;
    show("push");
  }
  /** After a reward celebration: show the raffle that transaction just entered. */
  function toRaffle() {
    const e = top();
    if (e.s !== "celebration") return goToLanding();
    const tiers = e.tiers || [e.tier || MEDALS[Math.max(state.raffleLevel - 1, 0)].tier];
    state.stack[state.stack.length - 1] = { s: "raffle", tier: tiers[0], queue: tiers.slice(1) };
    show("push");
  }
  const goRoot = () => { state.stack = [state.stack[0]]; show("pop"); };

  // Browser / Android back: keep one "trap" history entry and translate back presses into pops.
  function armBackTrap() { if (!history.state || !history.state.trap) history.pushState({ trap: true }, "", location.href); }
  window.addEventListener("popstate", () => {
    // A hash typed into the address bar (or a #link) creates an entry with no state: treat it as a deep link.
    if (history.state === null) { boot(true); return; }
    if (state.sheet) { dismissSheet(); armBackTrap(); return; }
    if (state.stack.length > 1) { pop(); armBackTrap(); return; }
    history.back(); // already at the intro: leave the app
  });

  // Status-bar / browser chrome colour per screen.
  const THEME = { landing: "#550909", cash: "#520202", units: "#520202", emoney: "#4C0100", k500: "#B8582C", m1: "#8C7F84", m15: "#9A2E29", m2: "#B07A14" };
  function updateChrome() {
    const e = top();
    const key = e.s === "landing" ? "landing" : e.s === "celebration" ? e.kind : e.s === "raffle" ? e.tier : null;
    document.querySelector('meta[name="theme-color"]').content = THEME[key] || (e.s === "intro" ? "#3F0102" : "#F8F8F8");
  }

  // ---------------------------------------------------------------------------
  // Per-screen behaviour (motion hooks)
  // ---------------------------------------------------------------------------
  function mount(el, entry, fresh) {
    if (entry.s === "landing") mountLanding(el, fresh);
    if (entry.s === "processing") {
      processingTimer = setTimeout(() => {
        if (top() !== entry) return;
        // A booster transaction (utilities / remittance) climbs 2 days at once: that day and the next.
        const opt = TX_OPTIONS[entry.tx];
        const from = Math.min(state.raffleLevel, 3);
        const to = Math.min(from + (opt && opt.boost ? 2 : 1), 4);
        state.raffleLevel = to;
        state.justUnlocked = { from, to };
        replaceTop({ s: "celebration", kind: entry.kind, tx: entry.tx, day: daysDone(), jump: to - from,
          tiers: MEDALS.slice(from, to).map((m) => m.tier) });
      }, 1800);
    }
  }

  function countUp(node, target, { initialDelay = 0, step = 0.1, fmt = (v) => v, animate = true }) {
    if (!animate || reduceMotion) { node.textContent = fmt(target); return; }
    let v = 0;
    node.textContent = fmt(0);
    const tick = () => {
      v += 1;
      node.innerHTML = `<span class="roll">${fmt(v)}</span>`;
      if (v < target) timer = setTimeout(tick, step * 1000);
    };
    let timer = setTimeout(tick, (initialDelay + step) * 1000);
  }

  function mountLanding(el, fresh) {
    const scroll = el.querySelector(".scroll");
    const hero = el.querySelector(".hero");
    const bg = el.querySelector(".landing-bg");
    const mega = el.querySelector(".mega");
    const k = el.clientWidth / 375;
    const bgH = 676 * k;

    // Day N/7 count-up (hero) — counts once the hero has faded in.
    const day = el.querySelector('[data-count][data-fmt="day"]');
    countUp(day, today(), { initialDelay: 0.45, step: 0.11, animate: fresh });

    // Mega card: comes alive once mostly visible.
    const active = el.querySelector('[data-count][data-fmt="active"]');
    if (state.megaLive || !fresh) {
      active.textContent = String(daysDone());
    } else {
      active.textContent = "0";
      const io = new IntersectionObserver((entries) => {
        if (entries.some((x) => x.isIntersecting)) {
          io.disconnect();
          state.megaLive = true;
          mega.classList.add("live");
          countUp(active, daysDone(), { initialDelay: 0.4, step: 0.12 });
        }
      }, { root: scroll, threshold: 0.35 });
      io.observe(mega);
    }

    // Back from a raffle entry: bring the Mega Gifts card into view and animate the newly unlocked tier.
    if (state.justUnlocked !== null && !fresh) playUnlock(el, scroll, mega, state.justUnlocked);
    state.justUnlocked = null;

    // Scroll reveal for the lower cards.
    const reveals = el.querySelectorAll(".reveal");
    if (!fresh || reduceMotion) {
      reveals.forEach((r) => r.classList.add("in"));
    } else {
      const ro = new IntersectionObserver((entries) => {
        entries.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("in"); ro.unobserve(x.target); } });
      }, { root: scroll, threshold: 0.15 });
      reveals.forEach((r) => ro.observe(r));
    }

    // Parallax: hero drifts slower and fades; background stretches on pull-down (iOS rubber band).
    if (!reduceMotion) {
      let raf = 0;
      const onScroll = () => {
        raf = 0;
        const y = scroll.scrollTop;
        const s = Math.max(0, y);
        hero.style.transform = `translateY(${s * 0.45}px) scale(${1 - Math.min(s, 300) / 1500})`;
        hero.style.opacity = String(1 - Math.min(s, 260) / 320);
        bg.style.transform = y < 0 ? `translateY(${y}px) scale(${1 + (-y) / bgH * 1.2})` : `translateY(${y * 0.4}px)`;
      };
      scroll.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
      onScroll();
    }
  }

  function playUnlock(el, scroll, mega, { from, to }) {
    const fill = mega.querySelector(".track .fill");
    const medals = [...mega.querySelectorAll(".medal")].slice(from, to);
    const pct = (lvl) => `${(RAFFLE_FILL[lvl] / 319 * 100).toFixed(2)}%`;
    if (reduceMotion) return;
    fill.style.setProperty("transition", "none", "important");
    fill.style.setProperty("width", pct(from), "important");
    medals.forEach((m) => m.classList.add("pre-unlock"));
    const y = mega.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop;
    setTimeout(() => scroll.scrollTo({ top: Math.max(0, y - 90), behavior: "smooth" }), 380);
    setTimeout(() => {
      fill.style.setProperty("transition", `width ${0.9 + (to - from - 1) * 0.4}s cubic-bezier(.34,1.3,.64,1)`, "important");
      fill.style.setProperty("width", pct(to), "important");
    }, 950);
    medals.forEach((medal, k) => setTimeout(() => {
      medal.classList.remove("pre-unlock");
      medal.classList.add("just-unlocked");
      if (navigator.vibrate) navigator.vibrate(20);
    }, 1550 + k * 450));
  }

  // ---------------------------------------------------------------------------
  // Actions (event delegation on data-act)
  // ---------------------------------------------------------------------------
  const ACTIONS = {
    none() {},
    back: pop,
    startQuiz() { state.selectedAnswer = null; state.answerConfirmed = false; push({ s: "question" }); },
    answer(t) { if (state.answerConfirmed) return; state.selectedAnswer = +t.dataset.i; refresh(); },
    confirm() { if (state.selectedAnswer === null) return; state.answerConfirmed = true; refresh(); },
    toResults() { push({ s: "results" }); },
    redeemResults() { present("congratsGift", "results"); },
    goLanding: goToLanding,
    gifts() { push({ s: "gifts" }); },
    week(t) {
      if (t.dataset.i === "0") return;
      if (navigator.vibrate) navigator.vibrate([12, 40, 12]);
      t.classList.remove("shake"); void t.offsetWidth; t.classList.add("shake");
    },
    raffle(t) { present("raffleInfo", t.dataset.tier); },
    raffleTx() {
      // Close the raffle details, then open the transaction sheet.
      dismissSheet();
      setTimeout(() => present(weekDone() ? "alreadyCollected" : "transactions"), reduceMotion ? 0 : 240);
    },
    booster() { present("booster"); },
    root: goRoot,
    rule(t) {
      const i = +t.dataset.i;
      state.openRules.has(i) ? state.openRules.delete(i) : state.openRules.add(i);
      const open = t.parentElement.classList.toggle("open");
      t.setAttribute("aria-expanded", open);
    },
    makeTransaction() { present(weekDone() ? "alreadyCollected" : "transactions"); },
    giftsTab(t) { state.giftsTab = +t.dataset.i; refresh(); },
    redeemGift() { present("congratsCash", "gifts"); },
    dismissSheet,
    txOption(t) {
      const collected = state.sheet && state.sheet.kind === "alreadyCollected";
      dismissSheet();
      if (collected) return;
      if (weekDone()) { present("alreadyCollected"); return; }
      push({ s: "processing", kind: t.dataset.reward, tx: +t.dataset.tx });
    },
    congratsDone() {
      const src = state.sheet && state.sheet.src;
      dismissSheet();
      if (src === "results") goToLanding();
      else if (src === "celebration") toRaffle();
      else if (src === "gifts") {
        if (state.giftsToRedeem > 0) state.giftsToRedeem -= 1;
        const row = current && current.querySelector(".grow-row");
        if (row && state.giftsTab === 0) { row.classList.add("leaving"); setTimeout(refresh, 250); } else refresh();
      }
    },
    redeemReward() {
      const e = top();
      if (e.s === "raffle") pop();
      else present(e.kind === "units" ? "congratsGift" : "congratsCash", "celebration");
    },
    leave() {
      const e = top();
      if (e.s === "raffle" && e.queue && e.queue.length) {
        // Booster entered two raffles: show the next one before going back.
        state.stack[state.stack.length - 1] = { s: "raffle", tier: e.queue[0], queue: e.queue.slice(1) };
        show("push");
      } else if (e.s === "raffle") pop();
      else toRaffle();
    },
  };

  app.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t || t.disabled || !app.contains(t)) return;
    const fn = ACTIONS[t.dataset.act];
    if (fn) fn(t);
  });

  // ---------------------------------------------------------------------------
  // Deep links (same ids as the iOS -startScreen launch argument)
  // ---------------------------------------------------------------------------
  const DEEP_LINKS = {
    question: () => [{ s: "question" }],
    questionSelected: () => { state.selectedAnswer = 1; return [{ s: "question" }]; },
    questionAnswered: () => { state.selectedAnswer = 1; state.answerConfirmed = true; return [{ s: "question" }]; },
    results: () => [{ s: "results" }],
    congratsGift: () => { pendingSheet = ["congratsGift", "results"]; return [{ s: "results" }]; },
    landing: () => [{ s: "landing" }],
    // Raffle component variants on the landing page
    landingRaffle500k: () => { state.raffleLevel = 1; return [{ s: "landing" }]; },
    landingRaffle1m: () => { state.raffleLevel = 2; return [{ s: "landing" }]; },
    landingRaffle15m: () => { state.raffleLevel = 3; return [{ s: "landing" }]; },
    landingRaffle2m: () => { state.raffleLevel = 4; return [{ s: "landing" }]; },
    sheetTransactions: () => { pendingSheet = ["transactions"]; return [{ s: "landing" }]; },
    sheetBooster: () => { pendingSheet = ["booster"]; return [{ s: "landing" }]; },
    // Raffle details overlays (tap a coin in the Mega Gifts card)
    raffleInfo500k: () => { pendingSheet = ["raffleInfo", "k500"]; return [{ s: "landing" }]; },
    raffleInfo1m: () => { pendingSheet = ["raffleInfo", "m1"]; return [{ s: "landing" }]; },
    raffleInfo15m: () => { pendingSheet = ["raffleInfo", "m15"]; return [{ s: "landing" }]; },
    raffleInfo2m: () => { pendingSheet = ["raffleInfo", "m2"]; return [{ s: "landing" }]; },
    sheetCollected: () => { state.raffleLevel = 4; pendingSheet = ["alreadyCollected"]; return [{ s: "landing" }]; },
    processing: () => [{ s: "landing" }, { s: "processing", kind: "cash" }],
    celebrationCash: () => { state.raffleLevel = 1; return [{ s: "landing" }, { s: "celebration", kind: "cash", tier: "k500" }]; },
    celebrationUnits: () => { state.raffleLevel = 1; return [{ s: "landing" }, { s: "celebration", kind: "units", tier: "k500" }]; },
    celebrationEmoney: () => { state.raffleLevel = 1; return [{ s: "landing" }, { s: "celebration", kind: "emoney", tier: "k500" }]; },
    congratsCash: () => { state.raffleLevel = 1; pendingSheet = ["congratsCash", "celebration"]; return [{ s: "landing" }, { s: "celebration", kind: "cash", tier: "k500" }]; },
    gifts: () => [{ s: "landing" }, { s: "gifts" }],
    giftsActive: () => { state.giftsTab = 1; return [{ s: "landing" }, { s: "gifts" }]; },
    gifts2: () => { state.giftsToRedeem = 2; return [{ s: "landing" }, { s: "gifts" }]; },
    raffle500k: () => { state.raffleLevel = 1; return [{ s: "landing" }, { s: "raffle", tier: "k500" }]; },
    raffle1m: () => { state.raffleLevel = 2; return [{ s: "landing" }, { s: "raffle", tier: "m1" }]; },
    raffle15m: () => { state.raffleLevel = 3; return [{ s: "landing" }, { s: "raffle", tier: "m15" }]; },
    raffle2m: () => { state.raffleLevel = 4; return [{ s: "landing" }, { s: "raffle", tier: "m2" }]; },
  };
  let pendingSheet = null;

  /** Keep the address bar pointing at the visible screen, so a reload lands in the same place. */
  function updateDeepLink() {
    const e = top();
    let id = e.s;
    if (e.s === "landing" && state.raffleLevel) id = ["", "landingRaffle500k", "landingRaffle1m", "landingRaffle15m", "landingRaffle2m"][state.raffleLevel];
    if (e.s === "processing") id = "processing";
    if (e.s === "celebration") id = { cash: "celebrationCash", units: "celebrationUnits", emoney: "celebrationEmoney" }[e.kind];
    if (e.s === "raffle") id = { k500: "raffle500k", m1: "raffle1m", m15: "raffle15m", m2: "raffle2m" }[e.tier];
    if (e.s === "intro") id = "";
    const url = location.pathname + location.search + (id ? "#" + id : "");
    history.replaceState(history.state, "", url);
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  function setScale() { document.documentElement.style.setProperty("--k", String(app.clientWidth / 375)); }
  window.addEventListener("resize", setScale);
  setScale();

  function boot(reset) {
    if (reset) {
      removeSheet(true);
      Object.assign(state, { stack: [{ s: "intro" }], justUnlocked: null, giftsToRedeem: 3, giftsTab: 0,
        selectedAnswer: null, answerConfirmed: false, openRules: new Set([0, 1, 2, 3]), megaLive: false, raffleLevel: 0 });
    }
    pendingSheet = null;
    const link = decodeURIComponent(location.hash.slice(1));
    if (DEEP_LINKS[link]) state.stack = [{ s: "intro" }, ...DEEP_LINKS[link]()];
    history.replaceState({ base: true }, "", location.href);
    show("none");
    if (pendingSheet) present(...pendingSheet);
    armBackTrap();
  }
  boot(false);

  // Warm the image cache for the next screens.
  window.addEventListener("load", () => {
    ["bg_landing.webp", "flame.webp", "coin_mega.webp", "bg_celebration_red.webp", "money_stack.webp", "sim_stack.webp", "congrats_hero_band.webp", "bg_raffle.webp", "coin_500k.webp", "coin_1m.webp", "coin_15m.webp", "coin_2m.webp", "coin_2m_full.webp"]
      .forEach((f) => { const i = new Image(); i.src = IMG + f; });
  });
})();
