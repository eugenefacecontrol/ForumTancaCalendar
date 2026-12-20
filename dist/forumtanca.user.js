// ==UserScript==
// @name         Forum Tańca Calendar
// @namespace    forumtanca-calendar
// @version      0.7.1
// @description  Dodaj zajęcia Forum Tańca do Apple Calendar lub Google Calendar.
// @match        https://forumtanca.pl/*
// @match        https://www.forumtanca.pl/*
// @run-at       document-idle
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/eugenefacecontrol/ForumTancaCalendar/main/dist/forumtanca.user.js
// @updateURL    https://raw.githubusercontent.com/eugenefacecontrol/ForumTancaCalendar/main/dist/forumtanca.user.js
// ==/UserScript==
"use strict";
(() => {
  // src/event.ts
  var ZONE = "Europe/Warsaw";
  var address = "ul. Marii Konopnickiej 29, 30-302 Krak\xF3w, Polska";
  function calendarTitle(e) {
    const firstName = e.instructor?.split("&")[0].trim().split(/\s+/)[0];
    return firstName ? `${e.title} \u2014 ${firstName}` : e.title;
  }
  function description(e) {
    return [e.notes, e.instructor && `Instruktor: ${e.instructor}`, e.room && `Sala: ${e.room}`, e.level && `Poziom: ${e.level}`, e.source].filter(Boolean).join("\n");
  }
  function shiftDate(date, days2) {
    const d = /* @__PURE__ */ new Date(`${date}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days2);
    return d.toISOString().slice(0, 10);
  }
  function warsawInstant(date, time) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error("Nieprawid\u0142owa data lub godzina");
    const target = `${date}T${time}`;
    const wall = Date.parse(`${target}:00Z`);
    const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const matches = [60, 120].map((offset) => new Date(wall - offset * 6e4)).filter((d) => fmt.format(d).replace(" ", "T") === target);
    if (matches.length !== 1) throw new Error("Niejednoznaczna lub nieistniej\u0105ca godzina (zmiana czasu). Wybierz inn\u0105 dat\u0119.");
    return matches[0];
  }
  function instants(e) {
    const start2 = warsawInstant(e.date, e.start), end = warsawInstant(e.end <= e.start ? shiftDate(e.date, 1) : e.date, e.end);
    return [start2, end];
  }
  function stamp(d) {
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }

  // src/parser.ts
  var days = ["Poniedzia\u0142ek", "Wtorek", "\u015Aroda", "Czwartek", "Pi\u0105tek", "Sobota", "Niedziela"];
  var dayKeys = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  function selectedDay(root) {
    return days.findIndex((day) => [...root.querySelectorAll("button")].some((b) => b.textContent?.trim() === day && b.classList.contains("bg-card")));
  }
  function parse(root, data = []) {
    const schedule = root.querySelector('main[aria-label^="Grafik zaj\u0119\u0107"]');
    if (!schedule) return [];
    const weekday = selectedDay(root);
    if (weekday < 0) return [];
    return [...schedule.querySelectorAll("h3")].flatMap((h) => {
      const element = h.closest("div.h-full.rounded-xl.overflow-hidden");
      if (!element) return [];
      const time = element.querySelector("span.uppercase")?.textContent?.match(/^(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2})$/);
      if (!time) return [];
      const title = h.textContent?.trim();
      if (!title) return [];
      const instructor = h.parentElement?.querySelector("svg.lucide-users")?.parentElement?.querySelector("span")?.textContent?.trim();
      const candidates = data.filter((c) => c.name === title && c.start_time === time[1] && c.day_of_week === dayKeys[weekday] && (!instructor || Array.isArray(c.instructors) && c.instructors.join(" & ") === instructor));
      const extra = candidates.length === 1 ? candidates[0] : void 0;
      if (extra?.is_cancelled || /odwołane|szkoła zamknięta|koniec cyklu/i.test(element.textContent ?? "")) return [];
      return [{ element, weekday, startDate: extra?.start_date ?? void 0, event: { title, start: time[1], end: time[2], instructor, room: typeof extra?.room_number === "number" && Number.isInteger(extra.room_number) && extra.room_number > 0 ? String(extra.room_number) : void 0, level: extra?.level, notes: h.parentElement?.querySelector("p")?.textContent ?? void 0, address, source: "https://forumtanca.pl/grafik" } }];
    });
  }

  // src/ics.ts
  var escapeText = (s) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r/g, "");
  function fold(s) {
    let line = "", out = "";
    for (const c of s) {
      if (new TextEncoder().encode(line + c).length > 75) {
        out += line + "\r\n";
        line = " ";
      }
      line += c;
    }
    return out + line;
  }
  function ics(e, now = /* @__PURE__ */ new Date()) {
    const [start2, end] = instants(e);
    let hash = 2166136261;
    for (const c of [e.title, e.date, e.start, e.room, e.instructor].join("|")) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Forum Tanca Calendar//PL", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-TIMEZONE:Europe/Warsaw", "BEGIN:VEVENT", `UID:${(hash >>> 0).toString(16)}-${stamp(start2)}@forumtanca-calendar`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(start2)}`, `DTEND:${stamp(end)}`, `SUMMARY:${escapeText(calendarTitle(e))}`, `DESCRIPTION:${escapeText(description(e))}`, `LOCATION:${escapeText([e.address, e.room && `Sala ${e.room}`].filter(Boolean).join(", "))}`, `URL:${e.source}`, "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
  }

  // src/google.ts
  function googleUrl(e) {
    const [start2, end] = instants(e);
    return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: calendarTitle(e), dates: `${stamp(start2)}/${stamp(end)}`, ctz: ZONE, details: description(e), location: [e.address, e.room && `Sala ${e.room}`].filter(Boolean).join(", ") });
  }

  // src/platform.ts
  function calendarFile(content) {
    return new File([content], "forumtanca.ics", { type: "text/calendar;charset=utf-8" });
  }
  function download(file) {
    const url = URL.createObjectURL(file), a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.textContent = "Pobierz ICS";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 12e4);
  }
  async function apple(file) {
    if (navigator.canShare?.({ files: [file] }) && navigator.share) {
      await navigator.share({ files: [file] });
      return "shared";
    }
    download(file);
    return "downloaded";
  }

  // src/icons.ts
  var paths = { calendar: ["M8 2v4m8-4v4M3 10h18", "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z", "M8 14h2m4 0h2m-8 4h2"], download: ["M12 3v12m-5-5 5 5 5-5", "M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"], chevron: ["m9 5 7 7-7 7"], left: ["m14 6-6 6 6 6", "M8 12h13"], right: ["m10 6 6 6-6 6", "M3 12h13"], close: ["m6 6 12 12M6 18 18 6"], filter: ["M4 6h16M7 12h10M10 18h4"], grid: ["M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"], list: ["M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"] };
  function icon(name) {
    const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "20");
    svg.setAttribute("height", "20");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    for (const d of paths[name]) {
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", d);
      svg.append(path);
    }
    return svg;
  }
  function buttonContent(button, text, name) {
    const label = document.createElement("span");
    label.textContent = text;
    button.replaceChildren(icon(name), label);
  }

  // src/ui-style.ts
  var calendarStyle = `
.ft-room{display:inline-flex;align-items:center;margin:3px 0 2px;padding:3px 9px;border-radius:999px;background:#f1e9f8;color:#70448b;font:700 11px/1.4 "Open Sans",system-ui;white-space:nowrap}
.ft-calendar,[data-ft-dialog]{--ft-violet:#7225b5;--ft-pink:#c12880;--ft-ink:#261b36;--ft-soft:#f6f1fb;--ft-line:#e9dfef;font-family:Montserrat,"Open Sans",system-ui,sans-serif}
.ft-calendar{display:flex;align-items:center;justify-content:center;gap:8px;position:relative;z-index:30;margin:8px;max-width:calc(100% - 16px);min-height:44px;padding:11px 16px;border:0;border-radius:999px;font-size:12px;line-height:1.35;font-weight:700;color:white;background:linear-gradient(110deg,#301747,#622b83);box-shadow:0 3px 10px #51217c20;cursor:pointer;transition:background .18s,box-shadow .18s,transform .18s}
.ft-calendar svg{flex-shrink:0;width:17px;height:17px;color:#edc8ff}
.ft-calendar:hover{background:linear-gradient(110deg,#642699,#942564);box-shadow:0 5px 16px #7225b530}
.ft-calendar:active{transform:scale(.98)}
.ft-calendar:focus-visible,[data-ft-dialog] button:focus-visible,[data-ft-dialog] summary:focus-visible,[data-ft-dialog] input:focus-visible{outline:3px solid #9a55ce;outline-offset:3px}
[data-ft-dialog]{box-sizing:border-box;width:min(440px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:90vh;max-height:calc(100dvh - 24px);margin:auto;padding:26px;border:1px solid #eee5f4;border-radius:26px;overflow:auto;background:linear-gradient(155deg,#fff,#fcfaff);color:var(--ft-ink);box-shadow:0 24px 80px #23133240;font-size:14px;line-height:1.5;color-scheme:light}
[data-ft-dialog]::backdrop{background:#1b102c85;backdrop-filter:blur(5px)}
[data-ft-dialog] .ft-dialog-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
[data-ft-dialog] .ft-eyebrow{display:flex;align-items:center;gap:7px;color:var(--ft-violet);font-size:10px;font-weight:800;letter-spacing:1.3px;text-transform:uppercase}
[data-ft-dialog] .ft-eyebrow::before{content:'';width:7px;height:7px;border-radius:50%;background:linear-gradient(135deg,#a855f7,#ec4899)}
[data-ft-dialog] .ft-close{display:grid;place-items:center;flex-shrink:0;width:36px;height:36px;border:0;border-radius:50%;background:#f1eaf7;color:#715981;cursor:pointer}
[data-ft-dialog] .ft-close:hover{background:#e8dcf2}
[data-ft-dialog] h2{margin:0 0 4px;font-size:22px;line-height:1.25;font-weight:800;letter-spacing:-.4px;color:var(--ft-ink)}
[data-ft-dialog] .ft-teachers{margin:0 0 18px;font-size:12px;color:#7a6c85}
[data-ft-dialog] details{margin:18px 0}
[data-ft-dialog] summary{display:flex;align-items:center;gap:12px;min-height:68px;padding:12px 14px;list-style:none;border:1px solid var(--ft-line);border-radius:16px;background:var(--ft-soft);cursor:pointer;transition:border-color .18s,background .18s}
[data-ft-dialog] summary::-webkit-details-marker{display:none}
[data-ft-dialog] summary::marker{content:''}
[data-ft-dialog] summary:hover{border-color:#c3a0dc;background:#f1e8f9}
[data-ft-dialog] .ft-date-icon{display:grid;place-items:center;flex-shrink:0;width:36px;height:36px;border-radius:11px;background:#fff;color:var(--ft-violet);box-shadow:0 2px 6px #54216e09}
[data-ft-dialog] .ft-date-text{flex:1;min-width:0}
[data-ft-dialog] [data-ft-date]{margin:0;font-size:13px;font-weight:700;color:var(--ft-ink);overflow-wrap:anywhere}
[data-ft-dialog] .ft-date-change{display:block;margin-top:3px;font-size:11px;font-weight:600;color:var(--ft-violet)}
[data-ft-dialog] .ft-date-chevron{width:16px;height:16px;flex-shrink:0;color:#9c80af;transition:transform .18s}
[data-ft-dialog] details[open] .ft-date-chevron{transform:rotate(90deg)}
[data-ft-dialog] .ft-date-fields{padding:14px 2px 0}
[data-ft-dialog] label{display:block;font-size:11px;font-weight:600;color:#7a6c85}
[data-ft-dialog] input[type=date]{display:block;box-sizing:border-box;appearance:none;-webkit-appearance:none;width:100%;min-width:0;min-height:48px;margin:6px 0 10px;padding:11px 14px;border:1px solid #dfcfe9;border-radius:12px;background:white;color:var(--ft-ink);font:600 16px "Open Sans",system-ui;text-align:left}
[data-ft-dialog] input::-webkit-date-and-time-value{text-align:left}
[data-ft-dialog] input::-webkit-calendar-picker-indicator{cursor:pointer;opacity:.65}
[data-ft-dialog] .ft-week-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}
[data-ft-dialog] .ft-week-actions button{display:flex;align-items:center;justify-content:center;gap:5px;min-height:42px;padding:9px 6px;border:1px solid var(--ft-line);border-radius:12px;background:#fff;color:#715483;font:600 11px "Open Sans",system-ui;cursor:pointer}
[data-ft-dialog] .ft-week-actions svg{width:14px;height:14px;flex-shrink:0}
[data-ft-dialog] .ft-actions{display:grid;grid-template-columns:1fr;gap:9px}
[data-ft-dialog] .ft-actions button{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:12px 16px;border:1px solid var(--ft-line);border-radius:16px;background:#fff;color:var(--ft-ink);font:600 13px/1.35 Montserrat,"Open Sans",system-ui;text-align:left;cursor:pointer;box-shadow:0 2px 5px #36174d04;transition:background .18s,border-color .18s,transform .18s}
[data-ft-dialog] .ft-actions button svg{flex-shrink:0;width:21px;height:21px;color:var(--ft-violet)}
[data-ft-dialog] .ft-actions button:hover{border-color:#cba6e3;background:#faf5fe}
[data-ft-dialog] .ft-actions button:active{transform:scale(.99)}
[data-ft-dialog] .ft-actions .ft-action-primary{background:linear-gradient(110deg,#592082,#872771);border-color:transparent;color:#fff;box-shadow:0 5px 16px #6c258529}
[data-ft-dialog] .ft-actions .ft-action-primary svg{color:#f3d9ff}
[data-ft-dialog] .ft-actions .ft-action-primary:hover{background:linear-gradient(110deg,#6e2b9d,#a22c83);border-color:transparent}
[data-ft-dialog] .ft-note{margin:16px 0 0;color:#93839d;font:11px/1.5 "Open Sans",system-ui;text-align:center}
[data-ft-dialog] [role=status]{margin:12px 0 0;color:#745188;font-size:12px;line-height:1.5}
[data-ft-dialog] [role=status]:empty{display:none}
@media(prefers-reduced-motion:reduce){.ft-calendar,[data-ft-dialog] *{transition:none!important}}
`;

  // src/observe.ts
  var mainSelector = 'main[aria-label^="Grafik zaj\u0119\u0107"]';
  var ownSelector = ".ft-calendar,.ft-room,.ft-mobile-tools,.ft-person,.ft-deck-controls,.ft-deck-footer,.ft-deck-room,.ft-deck-open,[data-ft-dialog],[data-ft-profile]";
  var listeners = /* @__PURE__ */ new Set();
  var observer;
  var pending = false;
  function refreshSchedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      for (const listener of listeners) listener();
    });
  }
  function owned(node) {
    return node instanceof Element && node.matches(ownSelector);
  }
  function watchSchedule(listener) {
    listeners.add(listener);
    if (!observer) {
      observer = new MutationObserver((records) => {
        const main2 = document.querySelector(mainSelector);
        if (records.some((r) => {
          const target = r.target instanceof Element ? r.target : r.target.parentElement;
          if (target?.closest(ownSelector)) return false;
          if (r.type === "childList" && [...r.addedNodes, ...r.removedNodes].length && [...r.addedNodes, ...r.removedNodes].every(owned)) return false;
          if (main2?.contains(r.target)) return !target?.closest("nav,footer");
          return r.type === "childList" && [...r.addedNodes, ...r.removedNodes].some((n) => n instanceof Element && (n.matches(mainSelector) || !!n.querySelector(mainSelector)));
        })) refreshSchedule();
      });
      observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class"] });
    }
    listener();
    return () => {
      listeners.delete(listener);
      if (!listeners.size) {
        observer?.disconnect();
        observer = void 0;
      }
    };
  }

  // src/ui.ts
  function nextOccurrenceDate(weekday, today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(/* @__PURE__ */ new Date())) {
    const current = ((/* @__PURE__ */ new Date(`${today}T12:00:00Z`)).getUTCDay() + 6) % 7;
    return shiftDate(today, (weekday - current + 7) % 7);
  }
  function show(lesson) {
    document.querySelector("[data-ft-dialog]")?.remove();
    const dialog = document.createElement("dialog");
    dialog.dataset.ftDialog = "";
    dialog.setAttribute("aria-labelledby", "ft-calendar-heading");
    const heading = document.createElement("h2");
    heading.id = "ft-calendar-heading";
    heading.textContent = lesson.event.title;
    const top = document.createElement("div");
    top.className = "ft-dialog-top";
    const brand = document.createElement("span");
    brand.className = "ft-eyebrow";
    brand.textContent = "Forum Ta\u0144ca \xB7 Kalendarz";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "ft-close";
    close.setAttribute("aria-label", "Zamknij");
    close.append(icon("close"));
    close.onclick = () => {
      dialog.close();
      dialog.remove();
    };
    top.append(brand, close);
    const teachers = document.createElement("p");
    teachers.className = "ft-teachers";
    teachers.textContent = [lesson.event.instructor, lesson.event.room && `Sala ${lesson.event.room}`].filter(Boolean).join(" \xB7 ");
    const label = document.createElement("label");
    label.textContent = "Data zaj\u0119\u0107 (Europe/Warsaw) ";
    const date = document.createElement("input");
    date.type = "date";
    date.required = true;
    date.value = nextOccurrenceDate(lesson.weekday);
    label.append(date);
    const datePreview = document.createElement("span");
    datePreview.dataset.ftDate = "";
    const updateDate = () => {
      datePreview.textContent = date.value ? new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(/* @__PURE__ */ new Date(`${date.value}T12:00:00Z`)) : "Wybierz dat\u0119";
    };
    date.oninput = updateDate;
    updateDate();
    const options = document.createElement("details"), summary = document.createElement("summary");
    const dateIcon = document.createElement("span");
    dateIcon.className = "ft-date-icon";
    dateIcon.append(icon("calendar"));
    const dateText = document.createElement("span");
    dateText.className = "ft-date-text";
    const change = document.createElement("span");
    change.className = "ft-date-change";
    change.textContent = "Zmie\u0144 dat\u0119";
    dateText.append(datePreview, change);
    const chevron = icon("chevron");
    chevron.classList.add("ft-date-chevron");
    summary.append(dateIcon, dateText, chevron);
    const weeks = document.createElement("div");
    weeks.className = "ft-week-actions";
    const fields = document.createElement("div");
    fields.className = "ft-date-fields";
    fields.append(label, weeks);
    options.append(summary, fields);
    const note = document.createElement("p");
    note.className = "ft-note";
    note.textContent = "Data na podstawie dnia tygodnia (Europe/Warsaw).";
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    const buttons = document.createElement("div");
    buttons.className = "ft-actions";
    function action(text, fn, target = buttons, name = "calendar") {
      const b = document.createElement("button");
      b.type = "button";
      buttonContent(b, text, name);
      b.onclick = async () => {
        try {
          await fn();
        } catch (e) {
          if (e instanceof Error && e.name === "AbortError") return;
          status.textContent = e instanceof Error ? e.message : "Nie uda\u0142o si\u0119 otworzy\u0107 kalendarza. Pobierz ICS lub wybierz Google Calendar.";
        }
      };
      target.append(b);
      return b;
    }
    function event() {
      if (!date.value) throw new Error("Wybierz dat\u0119.");
      return { ...lesson.event, date: date.value };
    }
    action("Poprzedni tydzie\u0144", () => {
      date.value = shiftDate(date.value, -7);
      updateDate();
    }, weeks, "left");
    action("Nast\u0119pny tydzie\u0144", () => {
      date.value = shiftDate(date.value, 7);
      updateDate();
    }, weeks, "right");
    const appleButton = action("Add to Apple Calendar (.ics)", async () => {
      const result = await apple(calendarFile(ics(event())));
      status.textContent = result === "shared" ? "Plik przekazany. Potwierd\u017A import w aplikacji kalendarza." : "Pobrano ICS. Otw\xF3rz plik w Apple Calendar; je\u015Bli Safari go nie otwiera, u\u017Cyj Google Calendar lub przenie\u015B plik na Maca.";
    });
    appleButton.className = "ft-action-primary";
    action("Add to Google Calendar", () => {
      const a = document.createElement("a");
      a.href = googleUrl(event());
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.click();
    });
    action("Download ICS file", () => {
      download(calendarFile(ics(event())));
      status.textContent = "Je\u015Bli plik nie otwiera si\u0119 w iOS, wybierz Google Calendar lub zaimportuj ICS na komputerze.";
    }, buttons, "download");
    dialog.append(top, heading, teachers, options, buttons, note, status);
    document.body.append(dialog);
    dialog.showModal();
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
  }
  function start(data = []) {
    if (!document.getElementById("ft-calendar-style")) {
      const style = document.createElement("style");
      style.id = "ft-calendar-style";
      style.textContent = calendarStyle;
      document.head.append(style);
    }
    const lessons = /* @__PURE__ */ new WeakMap();
    const scan = () => {
      const found = parse(document, data);
      const active = new Set(found.map((l) => l.element));
      for (const b of document.querySelectorAll(".ft-calendar")) if (!b.parentElement || !active.has(b.parentElement)) b.remove();
      for (const badge of document.querySelectorAll(".ft-room")) if (!badge.closest("div.h-full.rounded-xl.overflow-hidden") || !active.has(badge.closest("div.h-full.rounded-xl.overflow-hidden"))) badge.remove();
      for (const lesson of found) {
        lessons.set(lesson.element, lesson);
        const existing = lesson.element.querySelector(".ft-room");
        if (lesson.event.room) {
          const text = `Sala ${lesson.event.room}`;
          if (existing) {
            if (existing.textContent !== text) existing.textContent = text;
          } else {
            const badge = document.createElement("span");
            badge.className = "ft-room";
            badge.textContent = text;
            lesson.element.querySelector("h3")?.insertAdjacentElement("afterend", badge);
          }
        } else existing?.remove();
        if (lesson.element.querySelector(".ft-calendar")) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "ft-calendar";
        buttonContent(button, "Dodaj do kalendarza", "calendar");
        button.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const current = lessons.get(lesson.element);
          if (current) show(current);
        };
        lesson.element.append(button);
      }
    };
    const disconnect = watchSchedule(scan);
    return { disconnect, update: (next) => {
      data = next;
      refreshSchedule();
    } };
  }

  // src/deck-style.ts
  var deckStyle = `
.ft-deck-controls,.ft-deck-footer,.ft-view-switch,.ft-deck-open,.ft-deck-room{display:none}
@media(max-width:767px){
 [data-ft-view=cards] [data-ft-hero]{display:none!important}
 .ft-mobile-tools{gap:8px}
 .ft-mobile-tools > button{min-width:84px;padding:8px 12px}
 .ft-mobile-hint{display:none}
 .ft-view-switch{display:flex;flex:1;padding:3px;gap:3px;border:1px solid #e8dcef;border-radius:999px;background:#f6f1fa}
 .ft-view-switch button{min-width:0!important;min-height:38px;flex:1;border:0;background:transparent;padding:7px 10px;color:#836a91;font-size:12px}
 .ft-view-switch button[aria-pressed=true]{background:linear-gradient(110deg,#632697,#93266c);color:white;box-shadow:0 2px 6px #7225b52b}
 [data-ft-view=cards] .ft-deck-controls{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 0 10px}
 .ft-deck-zoom{display:flex;gap:3px;padding:3px;border-radius:999px;background:#f3eef8;min-width:0}
 .ft-deck-zoom button{min-height:38px;padding:8px 10px;border:0;border-radius:999px;background:transparent;color:#887294;font:700 11px Montserrat,system-ui;white-space:nowrap;cursor:pointer}
 .ft-deck-zoom button[aria-pressed=true]{background:white;color:#6b2889;box-shadow:0 2px 7px #3b1a5815}
 .ft-deck-count{font:700 11px Montserrat,system-ui;color:#856b96;white-space:nowrap}
 [data-ft-view=cards] [data-ft-schedule]{height:var(--ft-deck-height,calc(100svh - 200px));touch-action:pan-y pinch-zoom!important;scroll-snap-type:y mandatory;scroll-padding:0;overscroll-behavior:contain;scrollbar-width:none;overflow:auto!important;padding-bottom:0!important}
 [data-ft-view=cards] [data-ft-schedule]::-webkit-scrollbar{display:none}
 [data-ft-view=cards] [data-ft-grid]{display:grid!important;grid-template-columns:repeat(var(--ft-deck-columns),calc(var(--ft-deck-width,100vw) - 32px))!important;grid-template-rows:repeat(var(--ft-room-count),36px calc(var(--ft-room-page,400px) - 60px))!important;align-items:stretch;gap:12px!important;width:max-content!important;min-width:0!important;padding:0 32px 60px 0;box-sizing:content-box}
 [data-ft-view=cards] .ft-deck-room{display:block;position:sticky;left:0;scroll-snap-align:start none;scroll-snap-stop:always;grid-column:1 / -1;grid-row:var(--ft-room-row);width:var(--ft-deck-width,calc(100vw - 32px));height:36px;box-sizing:border-box;margin:0;padding:8px 12px;border-radius:12px;background:#f5eef9;color:#70488a;font:800 14px Montserrat,system-ui}
 [data-ft-view=cards] [data-ft-deck-empty]{display:none!important}
 [data-ft-view=cards] [data-ft-slot]{position:relative;width:100%!important;grid-column:var(--ft-room-column)!important;grid-row:var(--ft-room-row)!important;height:100%;min-height:0!important}
 [data-ft-view=cards] [data-ft-slot] > .h-full{height:100%!important}
 [data-ft-view=cards] [data-ft-slot] .overflow-hidden.h-full{height:100%!important;display:flex;flex-direction:column;border-radius:24px!important;box-shadow:0 5px 16px #2b153414}
 [data-ft-view=cards] [data-ft-slot] h3{font-size:22px!important;line-height:1.3!important;letter-spacing:-.3px}
 [data-ft-view=cards] [data-ft-slot] .p-3{padding:16px!important;flex:1;min-height:0;overflow-y:auto}
 [data-ft-view=cards] [data-ft-slot] .text-xs{font-size:13px;line-height:1.5}
 [data-ft-view=cards] [data-ft-slot] .ft-room{margin-top:8px;font-size:12px}
 [data-ft-view=cards] [data-ft-slot] .ft-calendar{margin:12px 16px 16px;max-width:calc(100% - 32px);width:calc(100% - 32px);min-height:48px;font-size:13px}
 [data-ft-view=cards] [data-ft-slot] .overflow-hidden:has(.absolute.bottom-2.right-2) > .ft-calendar{margin-bottom:64px}
 [data-ft-view=cards][data-ft-zoom="2"] [data-ft-grid]{grid-template-columns:repeat(var(--ft-deck-columns),calc((var(--ft-deck-width,100vw) - 44px)/2))!important}
 [data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot]{min-height:0}
 [data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] h3{font-size:16px!important}
 [data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] .p-3{padding:12px!important}
 [data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] .p-3 > :not(h3):not(.ft-room),[data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] .ft-calendar,[data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] .absolute.bottom-2.right-2,[data-ft-view=cards][data-ft-zoom="2"] [data-ft-slot] .justify-end{display:none!important}
 [data-ft-view=cards][data-ft-zoom="2"] .ft-deck-open{display:block;position:absolute;inset:0;z-index:35;border:0;border-radius:24px;background:transparent;cursor:zoom-in;-webkit-tap-highlight-color:transparent}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-schedule]{height:auto;overflow:visible!important;scroll-snap-type:none}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-grid]{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;grid-template-rows:none!important;gap:8px!important;width:100%!important;padding:4px 0;box-sizing:border-box}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot]{width:auto!important;min-height:112px!important;height:auto;scroll-snap-align:none;grid-row:var(--ft-overview-row)!important;grid-column:var(--ft-overview-column)!important}
 [data-ft-view=cards][data-ft-zoom=all] .ft-deck-room{grid-row:var(--ft-overview-row);position:static;width:100%}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .overflow-hidden.h-full{border-radius:14px!important;box-shadow:0 2px 7px #2b15340b}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .px-3.py-2{padding:5px!important}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .uppercase{font-size:8px!important;white-space:nowrap}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .justify-end{display:none!important}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .p-3{padding:8px!important}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] h3{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:11px!important;line-height:1.35!important;letter-spacing:0}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .p-3 > :not(h3):not(.ft-room),[data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .ft-calendar,[data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .absolute.bottom-2.right-2{display:none!important}
 [data-ft-view=cards][data-ft-zoom=all] [data-ft-slot] .ft-room{margin-top:5px;padding:2px 5px;font-size:9px}
 [data-ft-view=cards][data-ft-zoom=all] .ft-deck-open{display:block;position:absolute;inset:0;z-index:35;border:0;border-radius:14px;background:transparent;cursor:zoom-in;-webkit-tap-highlight-color:transparent}
 .ft-deck-open:focus-visible{outline:3px solid #a855f7;outline-offset:2px}
 [data-ft-view=cards] .ft-deck-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 0 14px}
 .ft-deck-footer button{display:grid;place-items:center;min-width:44px;min-height:44px;border:1px solid #e8dcef;border-radius:50%;background:#faf6fd;color:#784b91;cursor:pointer}
 .ft-deck-footer button:disabled{opacity:.3;cursor:default}
 .ft-deck-footer span{font:11px/1.4 system-ui;color:#907b9d;text-align:center}
 [data-ft-view=cards][data-ft-zoom=all] .ft-deck-footer{display:none}
 [data-ft-schedule]:focus-visible{outline:2px solid #a855f7;outline-offset:3px}
}
`;

  // src/deck.ts
  function preference(key, fallback) {
    try {
      return localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
    }
  }
  function startDeck() {
    const style = document.createElement("style");
    style.id = "ft-deck-style";
    style.textContent = deckStyle;
    document.head.append(style);
    let view = preference("ft.schedule.view", "cards") === "grid" ? "grid" : "cards";
    const stored = preference("ft.schedule.zoom", "1");
    let zoom = stored === "2" || stored === "all" ? stored : "1";
    const media = matchMedia("(max-width:767px)"), decks = /* @__PURE__ */ new Map();
    let main2 = null, viewButtons = /* @__PURE__ */ new Map();
    const size = () => zoom === "2" ? 2 : 1;
    function chooseView(next) {
      view = next;
      save("ft.schedule.view", view);
      for (const deck of decks.values()) if (view === "cards") {
        deck.aligned = false;
        deck.layoutDirty = true;
        deck.target = { room: deck.activeRoom, index: deck.index };
      }
      apply();
      if (view === "grid") for (const deck of decks.values()) deck.scroll.scrollTo({ left: 0, top: 0 });
    }
    function chooseZoom(next, deck, index, slot) {
      if (deck && index !== void 0) {
        deck.index = index;
        deck.activeRoom = slot ? deck.roomFor.get(slot) ?? 0 : deck.activeRoom;
        deck.aligned = false;
      }
      zoom = next;
      save("ft.schedule.zoom", zoom);
      for (const item of decks.values()) {
        item.layoutDirty = true;
        clearTimeout(item.settleTimer);
        item.target = zoom === "all" ? void 0 : { room: item.activeRoom, index: item.index };
      }
      apply();
    }
    function currentRoom(deck) {
      return deck.rooms[deck.activeRoom];
    }
    function updateCounter(deck) {
      const total = currentRoom(deck)?.slots.length ?? 0, start2 = total ? Math.min(deck.index + 1, total) : 0, end = Math.min(deck.index + size(), total);
      deck.count.textContent = zoom === "all" ? `${deck.slots.length} zaj\u0119\u0107` : `${start2}${end > start2 ? `\u2013${end}` : ""} / ${total}`;
      deck.caption.textContent = `${currentRoom(deck)?.name ?? ""} \xB7 W d\xF3\u0142: nast\u0119pna sala`;
      deck.previous.disabled = deck.index === 0;
      deck.next.disabled = deck.index + size() >= total;
    }
    function nearestRoom(deck) {
      let best = 0, distance = Infinity;
      deck.rowOffsets.forEach((offset, index) => {
        const d = Math.abs(deck.scroll.scrollTop - offset);
        if (d < distance) {
          distance = d;
          best = index;
        }
      });
      return best;
    }
    function measure(deck, restore) {
      if (!media.matches || view !== "cards" || zoom === "all") {
        updateCounter(deck);
        return;
      }
      const width = deck.scroll.clientWidth, stickyHeight = main2?.querySelector("[data-ft-sticky]")?.getBoundingClientRect().height ?? 0, controlsHeight = deck.controls.getBoundingClientRect().height;
      let height = Math.max(320, Math.min(zoom === "2" ? 360 : 640, innerHeight - stickyHeight - controlsHeight - 16));
      if (width === deck.viewportWidth && Math.abs(height - deck.paneHeight) < 40) height = deck.paneHeight;
      const geometryChanged = width !== deck.viewportWidth || height !== deck.paneHeight;
      if (width !== deck.viewportWidth) {
        deck.viewportWidth = width;
        deck.root.style.setProperty("--ft-deck-width", `${width}px`);
      }
      if (height !== deck.paneHeight) {
        deck.paneHeight = height;
        deck.root.style.setProperty("--ft-room-page", `${height - 48}px`);
        deck.scroll.style.setProperty("--ft-deck-height", `${height}px`);
      }
      const first = deck.slots.find((s) => deck.columnFor.get(s) === 0), following = deck.slots.find((s) => deck.columnFor.get(s) === 1);
      if (!first) return;
      const a = first.getBoundingClientRect(), b = following?.getBoundingClientRect();
      deck.step = b ? Math.abs(b.left - a.left) : a.width + 12;
      const rootTop = deck.root.getBoundingClientRect().top;
      deck.rowOffsets = deck.rooms.map((room) => room.head.getBoundingClientRect().top - rootTop);
      deck.activeRoom = Math.max(0, Math.min(deck.activeRoom, deck.rooms.length - 1));
      deck.index = Math.max(0, Math.min(deck.index, Math.max(0, (currentRoom(deck)?.slots.length ?? 1) - size())));
      if (restore && (geometryChanged || deck.layoutDirty || deck.target)) {
        const target = deck.target ?? { room: deck.activeRoom, index: deck.index };
        const room = Math.max(0, Math.min(target.room, deck.rooms.length - 1)), index = Math.min(target.index, Math.max(0, (deck.rooms[room]?.slots.length ?? 1) - size()));
        deck.scroll.scrollTo({ left: index * deck.step, top: deck.rowOffsets[room] ?? 0 });
        deck.target = void 0;
      }
      deck.layoutDirty = false;
      if (!deck.aligned) {
        deck.aligned = true;
        const top = deck.scroll.getBoundingClientRect().top + scrollY - stickyHeight - controlsHeight;
        window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
      }
      updateCounter(deck);
    }
    function scheduleMeasure(deck, restore = false) {
      if (deck.frame) return;
      deck.frame = true;
      requestAnimationFrame(() => {
        deck.frame = false;
        measure(deck, restore);
      });
    }
    function navigate(deck, room, index) {
      deck.target = { room, index };
      requestAnimationFrame(() => {
        measure(deck, false);
        const target = deck.target;
        if (!target) return;
        const row = Math.max(0, Math.min(target.room, deck.rooms.length - 1)), column = Math.max(0, Math.min(target.index, Math.max(0, (deck.rooms[row]?.slots.length ?? 1) - size())));
        deck.scroll.scrollTo({ left: column * deck.step, top: deck.rowOffsets[row] ?? 0, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
      });
    }
    function move(deck, direction) {
      const room = deck.target?.room ?? deck.activeRoom, index = deck.target?.index ?? deck.index;
      const target = Math.max(0, Math.min(Math.max(0, (deck.rooms[room]?.slots.length ?? 1) - size()), index + direction * size()));
      navigate(deck, room, target);
    }
    function moveRoom(deck, direction) {
      const room = Math.max(0, Math.min(deck.rooms.length - 1, (deck.target?.room ?? deck.activeRoom) + direction));
      navigate(deck, room, deck.target?.index ?? deck.index);
    }
    function settle(deck) {
      if (!media.matches || view !== "cards" || zoom === "all") return;
      deck.activeRoom = Math.max(0, Math.min(deck.rooms.length - 1, deck.target?.room ?? nearestRoom(deck)));
      const maximum = Math.max(0, (currentRoom(deck)?.slots.length ?? 1) - size());
      deck.index = Math.min(maximum, Math.max(0, deck.target?.index ?? Math.round(deck.scroll.scrollLeft / Math.max(1, deck.step))));
      const left = deck.index * deck.step, top = deck.rowOffsets[deck.activeRoom] ?? 0;
      if (Math.abs(left - deck.scroll.scrollLeft) > 1 || Math.abs(top - deck.scroll.scrollTop) > 1) deck.scroll.scrollTo({ left, top, behavior: "auto" });
      else deck.target = void 0;
      updateCounter(deck);
    }
    function apply(restore = true) {
      if (!main2) return;
      main2.dataset.ftView = view;
      main2.dataset.ftZoom = zoom;
      for (const [key, button] of viewButtons) button.setAttribute("aria-pressed", String(key === view));
      for (const deck of decks.values()) {
        for (const [key, button] of deck.zoomButtons) button.setAttribute("aria-pressed", String(key === zoom));
        if (media.matches && view === "cards") {
          deck.scroll.setAttribute("tabindex", "0");
          deck.scroll.setAttribute("role", "region");
          deck.scroll.setAttribute("aria-label", "Karty zaj\u0119\u0107 \u2014 sale w pionie, zaj\u0119cia w poziomie");
        } else {
          deck.scroll.removeAttribute("tabindex");
          deck.scroll.removeAttribute("role");
          deck.scroll.removeAttribute("aria-label");
        }
        updateCounter(deck);
        if (restore || deck.step <= 1) scheduleMeasure(deck, true);
      }
    }
    function create(root, scroll) {
      const controls = document.createElement("div");
      controls.className = "ft-deck-controls";
      const group = document.createElement("div");
      group.className = "ft-deck-zoom";
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", "Rozmiar kart");
      const count = document.createElement("span");
      count.className = "ft-deck-count";
      const zoomButtons = /* @__PURE__ */ new Map();
      const footer = document.createElement("div");
      footer.className = "ft-deck-footer";
      const previous = document.createElement("button"), next = document.createElement("button"), caption = document.createElement("span");
      for (const [button, label, drawing] of [[previous, "Poprzednie zaj\u0119cia", "left"], [next, "Nast\u0119pne zaj\u0119cia", "right"]]) {
        button.type = "button";
        button.setAttribute("aria-label", label);
        button.append(icon(drawing));
      }
      const deck = { root, scroll, slots: [], controls, footer, count, caption, previous, next, zoomButtons, index: 0, step: 1, frame: false, day: "", roomSignature: "", columns: 0, rooms: [], roomFor: /* @__PURE__ */ new Map(), activeRoom: 0, rowOffsets: [], aligned: false, settleTimer: void 0, paneHeight: 0, viewportWidth: 0, layoutDirty: true, target: void 0, heads: /* @__PURE__ */ new Map(), columnFor: /* @__PURE__ */ new Map(), stop: () => {
      } };
      for (const [key, text] of [["1", "1 karta"], ["2", "2 karty"], ["all", "Wszystkie"]]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        button.onclick = () => chooseZoom(key);
        zoomButtons.set(key, button);
        group.append(button);
      }
      controls.append(group, count);
      footer.append(previous, caption, next);
      scroll.before(controls);
      scroll.after(footer);
      previous.onclick = () => move(deck, -1);
      next.onclick = () => move(deck, 1);
      let scrollPending = false;
      const onScroll = () => {
        if (!media.matches || view !== "cards" || zoom === "all") return;
        clearTimeout(deck.settleTimer);
        deck.settleTimer = setTimeout(() => settle(deck), 140);
        if (scrollPending) return;
        scrollPending = true;
        requestAnimationFrame(() => {
          scrollPending = false;
          const room = nearestRoom(deck), index = Math.max(0, Math.min((deck.rooms[room]?.slots.length ?? 1) - 1, Math.round(scroll.scrollLeft / Math.max(1, deck.step))));
          if (room !== deck.activeRoom || index !== deck.index) {
            deck.activeRoom = room;
            deck.index = index;
            updateCounter(deck);
          }
        });
      };
      const onEnd = () => settle(deck);
      const onKey = (e) => {
        if (e.target !== scroll || view !== "cards" || zoom === "all") return;
        if (["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(e.key)) {
          e.preventDefault();
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") move(deck, e.key === "ArrowRight" ? 1 : -1);
          else moveRoom(deck, e.key === "ArrowDown" ? 1 : -1);
        }
      };
      let start2;
      const cancelSwipe = () => {
        start2 = void 0;
      };
      const onTouchStart = (e) => {
        start2 = media.matches && view === "cards" && zoom !== "all" && e.touches.length === 1 ? e.touches[0] : void 0;
      };
      const onTouchMove = (e) => {
        if (media.matches && view === "cards") e.stopImmediatePropagation();
        if (!start2) return;
        const point = e.touches[0];
        if (e.touches.length !== 1 || Math.abs(point.clientY - start2.clientY) > 16 && Math.abs(point.clientY - start2.clientY) >= Math.abs(point.clientX - start2.clientX)) cancelSwipe();
      };
      const onTouchEnd = (e) => {
        const origin = start2;
        cancelSwipe();
        if (!origin || !media.matches || view !== "cards" || zoom === "all") return;
        const point = e.changedTouches[0];
        const dx = point.clientX - origin.clientX, dy = point.clientY - origin.clientY;
        if (Math.abs(dx) >= 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) move(deck, dx < 0 ? 1 : -1);
      };
      scroll.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
      scroll.addEventListener("touchend", onTouchEnd, { passive: true, capture: true });
      scroll.addEventListener("touchcancel", cancelSwipe, { passive: true, capture: true });
      const interrupt = () => {
        deck.target = void 0;
        clearTimeout(deck.settleTimer);
      };
      scroll.addEventListener("pointerdown", interrupt, { passive: true });
      scroll.addEventListener("wheel", interrupt, { passive: true });
      scroll.addEventListener("touchmove", onTouchMove, { passive: true, capture: true });
      scroll.addEventListener("scroll", onScroll, { passive: true });
      scroll.addEventListener("scrollend", onEnd);
      scroll.addEventListener("keydown", onKey);
      const resizeObserver = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(() => scheduleMeasure(deck, true));
      const sticky = main2?.querySelector("[data-ft-sticky]");
      if (sticky) resizeObserver?.observe(sticky);
      deck.stop = () => {
        scroll.removeEventListener("touchstart", onTouchStart, true);
        scroll.removeEventListener("touchend", onTouchEnd, true);
        scroll.removeEventListener("touchcancel", cancelSwipe, true);
        scroll.removeEventListener("pointerdown", interrupt);
        scroll.removeEventListener("wheel", interrupt);
        clearTimeout(deck.settleTimer);
        resizeObserver?.disconnect();
        scroll.removeEventListener("touchmove", onTouchMove, true);
        scroll.removeEventListener("scroll", onScroll);
        scroll.removeEventListener("scrollend", onEnd);
        scroll.removeEventListener("keydown", onKey);
        controls.remove();
        footer.remove();
        for (const head of deck.heads.values()) head.remove();
      };
      return deck;
    }
    function scan() {
      main2 = document.querySelector('main[aria-label^="Grafik zaj\u0119\u0107"]');
      for (const [root, deck] of decks) if (!root.isConnected || !main2?.contains(root)) {
        deck.stop();
        decks.delete(root);
      }
      if (!main2) return;
      const tools = main2.querySelector(".ft-mobile-tools");
      if (tools && !tools.querySelector(".ft-view-switch")) {
        const group = document.createElement("div");
        group.className = "ft-view-switch";
        group.setAttribute("role", "group");
        group.setAttribute("aria-label", "Widok grafiku");
        viewButtons = /* @__PURE__ */ new Map();
        for (const [key, text] of [["cards", "Karty"], ["grid", "Siatka"]]) {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = text;
          button.onclick = () => chooseView(key);
          group.append(button);
          viewButtons.set(key, button);
        }
        tools.append(group);
      }
      const day = main2.querySelector("[data-ft-selected=true]")?.getAttribute("aria-label") ?? "";
      for (const root of main2.querySelectorAll("[data-ft-grid]")) {
        const scroll = root.closest("[data-ft-schedule]");
        if (!scroll) continue;
        let deck = decks.get(root);
        if (!deck) {
          deck = create(root, scroll);
          decks.set(root, deck);
        }
        const ordered = [...root.querySelectorAll(":scope > [data-ft-slot]")].map((slot, index) => {
          const text = slot.querySelector("span.uppercase")?.textContent ?? "", match = text.match(/^(\d{2}):(\d{2})/);
          return { slot, index, time: match ? Number(match[1]) * 60 + Number(match[2]) : 9999 };
        }).sort((a, b) => a.time - b.time || a.index - b.index).map((e) => e.slot);
        const changed = deck.day !== day || deck.slots.length !== ordered.length || ordered.some((slot, i) => slot !== deck.slots[i]);
        if (changed) {
          deck.layoutDirty = true;
          deck.target = { room: 0, index: 0 };
          deck.index = 0;
          deck.activeRoom = 0;
          deck.day = day;
          deck.slots = ordered;
          for (const child of root.children) if (child instanceof HTMLElement && !child.classList.contains("ft-deck-room")) child.toggleAttribute("data-ft-deck-empty", !child.hasAttribute("data-ft-slot"));
        }
        const groups = /* @__PURE__ */ new Map();
        for (const slot of ordered) {
          const badge = slot.querySelector(".ft-room")?.textContent?.trim() ?? "";
          const room = /^Sala \d+$/.test(badge) ? badge : "Pozosta\u0142e zaj\u0119cia";
          const items = groups.get(room) ?? [];
          items.push(slot);
          groups.set(room, items);
        }
        const rooms = [...groups.keys()].sort((a, b) => {
          const x = Number(a.match(/\d+/)?.[0] ?? Infinity), y = Number(b.match(/\d+/)?.[0] ?? Infinity);
          return x - y;
        });
        const roomSignature = ordered.map((slot) => slot.querySelector(".ft-room")?.textContent ?? "").join("|");
        const groupChanged = roomSignature !== deck.roomSignature;
        if (groupChanged) {
          deck.layoutDirty = true;
          deck.target = { room: 0, index: 0 };
          deck.roomSignature = roomSignature;
          deck.index = 0;
          deck.activeRoom = 0;
        }
        let overviewRow = 1;
        deck.columns = Math.max(0, ...[...groups.values()].map((items) => items.length));
        root.style.setProperty("--ft-deck-columns", String(Math.max(1, deck.columns)));
        deck.columnFor.clear();
        deck.roomFor.clear();
        deck.rooms = [];
        root.style.setProperty("--ft-room-count", String(Math.max(1, rooms.length)));
        for (const [key, head] of deck.heads) if (!groups.has(key)) {
          head.remove();
          deck.heads.delete(key);
        }
        rooms.forEach((room, roomIndex) => {
          const slots = groups.get(room);
          let head = deck.heads.get(room);
          if (!head || !head.isConnected || head.parentElement !== root) {
            head = document.createElement("h2");
            head.className = "ft-deck-room";
            root.append(head);
            deck.heads.set(room, head);
          }
          deck.rooms.push({ name: room, slots, head });
          head.style.removeProperty("transform");
          const label = `${room} \xB7 ${slots.length}`;
          if (head.textContent !== label) head.textContent = label;
          head.style.setProperty("--ft-room-row", String(roomIndex * 2 + 1));
          head.style.setProperty("--ft-overview-row", String(overviewRow));
          slots.forEach((slot, column) => {
            deck.columnFor.set(slot, column);
            deck.roomFor.set(slot, roomIndex);
            slot.style.setProperty("--ft-room-row", String(roomIndex * 2 + 2));
            slot.style.setProperty("--ft-room-column", String(column + 1));
            slot.style.setProperty("--ft-overview-row", String(overviewRow + 1 + Math.floor(column / 3)));
            slot.style.setProperty("--ft-overview-column", String(column % 3 + 1));
            let button = slot.querySelector(":scope > .ft-deck-open");
            if (!button) {
              button = document.createElement("button");
              button.type = "button";
              button.className = "ft-deck-open";
              slot.append(button);
            }
            button.setAttribute("aria-label", `Poka\u017C zaj\u0119cia: ${slot.querySelector("h3")?.textContent ?? ""}`);
            button.onclick = (e) => {
              e.preventDefault();
              e.stopPropagation();
              chooseZoom("1", deck, column, slot);
            };
          });
          overviewRow += 1 + Math.ceil(slots.length / 3);
        });
        deck.index = Math.max(0, Math.min(deck.index, deck.columns - 1));
      }
      apply(false);
      for (const deck of decks.values()) if (deck.layoutDirty) measure(deck, true);
    }
    const stop = watchSchedule(scan);
    const resize = () => {
      for (const deck of decks.values()) scheduleMeasure(deck, true);
    };
    window.addEventListener("resize", resize, { passive: true });
    media.addEventListener("change", refreshSchedule);
    return () => {
      stop();
      window.removeEventListener("resize", resize);
      media.removeEventListener("change", refreshSchedule);
      for (const deck of decks.values()) deck.stop();
    };
  }

  // src/mobile.ts
  function startMobile() {
    const css = document.createElement("style");
    css.id = "ft-mobile-style";
    css.textContent = `
.ft-mobile-tools{display:none}
@media(max-width:767px){
 [data-ft-mobile]{min-width:0}
 [data-ft-mobile] > nav{position:relative!important;top:auto!important;padding:8px 0!important;min-height:56px;background:linear-gradient(110deg,#3b2060,#1a2a4a)!important}
 [data-ft-hero]{padding:12px 16px 16px!important}
 [data-ft-hero] h1{font-size:26px!important;line-height:1.2!important;margin:0!important}
 [data-ft-hero] p{font-size:13px!important;margin:6px 0 0!important}
 [data-ft-promo]{display:none!important}
 [data-ft-mobile] [data-ft-sticky]{top:0!important;z-index:40}
 [data-ft-sticky] > .container{padding:8px 12px!important;display:flex!important;flex-direction:column;gap:8px!important}
 [data-ft-sticky] > .container > *{margin-top:0!important;margin-bottom:0!important}
 [data-ft-days]{display:grid!important;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px!important;overflow:visible!important;width:100%;padding-bottom:0!important}
 [data-ft-day]{position:relative;min-width:0!important;min-height:44px;padding:8px 0!important;border-radius:999px!important;white-space:normal!important;text-align:center;background:#f4f1f7!important;color:#6b6174!important;-webkit-tap-highlight-color:transparent;transition:none!important}
 [data-ft-day] > span{font-size:0!important}
 [data-ft-day] > div.absolute{display:none!important}
 [data-ft-day]::after{content:attr(data-ft-day);position:relative;z-index:2;font-size:13px;font-weight:700;color:inherit;pointer-events:none}
 [data-ft-day][data-ft-selected=true]{background:linear-gradient(135deg,#632697,#93266c)!important;color:#fff!important;box-shadow:0 3px 10px #7225b52b!important}
 .ft-mobile-tools{display:flex;align-items:center;gap:12px;width:100%}
 .ft-mobile-tools button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;min-width:120px;padding:8px 16px;border:1px solid #e8dcef;border-radius:999px;background:#f8f3fc;color:#69447d;font:700 12px Montserrat,system-ui;-webkit-tap-highlight-color:transparent}
 .ft-mobile-tools svg{width:16px;height:16px;flex-shrink:0}
 .ft-mobile-hint{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex:1;font:11px system-ui;color:#887294}
 .ft-mobile-tools button[aria-expanded=true]{background:linear-gradient(110deg,#592082,#872771);border-color:transparent;color:white}
 .ft-mobile-tools button:focus-visible{outline:3px solid #a855f7}
 [data-ft-filters]{display:none!important;overflow:visible!important;flex-wrap:wrap;gap:8px!important;padding-bottom:0!important}
 [data-ft-filters-open] [data-ft-filters]{display:flex!important}
 [data-ft-filters] > *,[data-ft-filters] button{min-height:44px}
 [data-ft-schedule]{--ft-column-width:clamp(150px,43vw,180px);overflow-x:auto!important;overflow-y:hidden!important;max-width:100%;margin:0!important;padding:0 0 8px!important;touch-action:pan-x pan-y pinch-zoom!important;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:#bca2ce #f5f0f8}
 [data-ft-grid]{display:grid!important;grid-template-columns:repeat(var(--ft-columns),var(--ft-column-width))!important;gap:8px!important;width:max-content;min-width:100%}
 [data-ft-slot]{min-width:0!important}
 [data-ft-slot] h3{font-size:15px!important;line-height:1.35!important;overflow-wrap:anywhere}
 [data-ft-slot] .ft-calendar{margin:8px;max-width:calc(100% - 16px);min-height:44px;padding:10px;font-size:11px;gap:6px}
 [data-ft-slot] .ft-calendar svg{width:16px;height:16px}
 [data-ft-slot] .ft-person{min-height:44px;white-space:normal;display:inline-flex;align-items:center;border-bottom:0;text-decoration:underline dotted;text-underline-offset:3px}
 [data-ft-slot] .overflow-hidden:has(.absolute.bottom-2.right-2) > .ft-calendar{margin-bottom:64px}
 [data-ft-slot] .snake-border{animation:none!important;filter:none!important}
 [data-ft-slot] [style*="shimmer"]{animation:none!important}
 body:has([data-ft-mobile]) #ai-chat-popup{display:none!important}
 [data-ft-dialog]{width:calc(100vw - 24px);max-height:calc(100dvh - 24px)!important;padding:20px!important}
 [data-ft-dialog] .ft-actions{display:grid;grid-template-columns:1fr}
 [data-ft-dialog] .ft-actions button{width:100%;font-size:14px}
}
`;
    document.head.append(css);
    let filtersOpen = false;
    const scan = () => {
      const main2 = document.querySelector('main[aria-label^="Grafik zaj\u0119\u0107"]');
      if (!main2) return;
      main2.dataset.ftMobile = "";
      const buttons = [...main2.querySelectorAll("button")];
      const navigation = days.map((day) => buttons.find((b) => b.textContent?.trim() === day));
      const strip = navigation[0]?.parentElement;
      if (strip && navigation.every((b) => b?.parentElement === strip)) {
        strip.dataset.ftDays = "";
        const short = ["Pn", "Wt", "\u015Ar", "Cz", "Pt", "So", "Nd"];
        navigation.forEach((b, i) => {
          if (b) {
            b.dataset.ftDay = short[i];
            const selected = String(b.classList.contains("bg-card"));
            b.dataset.ftSelected = selected;
            b.setAttribute("aria-label", days[i]);
            b.setAttribute("aria-pressed", selected);
          }
        });
        const sticky = strip.closest("div.sticky"), container = strip.parentElement;
        if (sticky && container) {
          sticky.dataset.ftSticky = "";
          const filters = [...container.children].find((e) => e !== strip && !e.classList.contains("ft-mobile-tools"));
          if (filters) {
            filters.dataset.ftFilters = "";
            filters.id = "ft-mobile-filter-panel";
          }
          if (!container.querySelector(".ft-mobile-tools")) {
            const tools = document.createElement("div");
            tools.className = "ft-mobile-tools";
            const filterButton = document.createElement("button");
            filterButton.type = "button";
            buttonContent(filterButton, "Filtry", "filter");
            filterButton.setAttribute("aria-expanded", String(filtersOpen));
            filterButton.setAttribute("aria-controls", "ft-mobile-filter-panel");
            filterButton.onclick = () => {
              filtersOpen = !filtersOpen;
              sticky.toggleAttribute("data-ft-filters-open", filtersOpen);
              filterButton.setAttribute("aria-expanded", String(filtersOpen));
            };
            const hint = document.createElement("span");
            hint.className = "ft-mobile-hint";
            hint.append("Przesu\u0144 grafik", icon("right"));
            tools.append(filterButton, hint);
            container.insertBefore(tools, filters ?? null);
          }
          sticky.toggleAttribute("data-ft-filters-open", filtersOpen);
        }
      }
      for (const child of main2.children) {
        if (child.tagName === "SECTION" && child.querySelector("h1")) child.dataset.ftHero = "";
        if (child.textContent?.includes("Nie musisz mie\u0107 pary!") && child.textContent.includes("Wystarczy przyj\u015B\u0107!") && child.tagName !== "FOOTER") child.dataset.ftPromo = "";
      }
      for (const h of main2.querySelectorAll("h3")) {
        const card = h.closest("div.h-full.rounded-xl.overflow-hidden");
        if (!card) continue;
        const scroll = card.closest("div.overflow-x-auto");
        if (!scroll) continue;
        const root = scroll.firstElementChild;
        if (!(root instanceof HTMLElement) || !root.classList.contains("grid")) continue;
        const count = root.style.gridTemplateColumns.match(/^repeat\(\s*(\d+)\s*,/);
        if (!count) continue;
        root.dataset.ftGrid = "";
        scroll.dataset.ftSchedule = "";
        if (root.style.getPropertyValue("--ft-columns") !== count[1]) root.style.setProperty("--ft-columns", count[1]);
        let slot = card;
        while (slot.parentElement && slot.parentElement !== root) slot = slot.parentElement;
        if (slot.parentElement === root) slot.dataset.ftSlot = "";
      }
    };
    const stop = watchSchedule(scan), stopDeck = startDeck();
    return () => {
      stop();
      stopDeck();
    };
  }

  // src/data/instructors.json
  var instructors_default = {
    source: "https://forumtanca.pl/o-nas",
    fetchedAt: "2026-12-01T15:28:05.574Z",
    profiles: [
      {
        name: "Julka Pawlik",
        bio: "Koloruje ruchem, karmi\u0105c si\u0119 ta\u0144cem :) Jestem instruktork\u0105, choreografk\u0105 i trenerk\u0105 \u015Bwiadomej pracy z cia\u0142em na pe\u0142en etat. Ucz\u0119 ta\u0144ca bez filtr\xF3w. Podr\xF3\u017Cuj\u0105c w bachacie zara\u017Cam mi\u0142o\u015Bci\u0105 do ta\u0144ca socialowego. Wpadaj do mnie na zaj\u0119cia na\u0142adowa\u0107 swoje akumulatory poszerzaj\u0105c wachlarz swoich umiej\u0119tno\u015Bci. Poka\u017Ce Ci jak wyta\u0144czy\u0107 siebie w ta\u0144cu. ps. To co, porze\u017Abimy co\u015B wsp\xF3lnie? ;) ",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/ea5dab33-e643-4c70-8fdf-0119ff554c40.jpg",
        styles: [
          "Bachata",
          "Solo",
          "Izolacje"
        ]
      },
      {
        name: 'Aga "Monter" Kolasa',
        bio: "Agnieszka lubi pieski i troch\u0119 ta\u0144czy\u0107. ",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/b0bf2c14-8f3d-4a5a-a658-a8288c4c289a.jpg",
        styles: [
          "Salsa"
        ]
      },
      {
        name: 'Michalina "Misia" Kukli\u0144ska',
        bio: "Taniec to moja codzienno\u015B\u0107 i spos\xF3b wyra\u017Cania siebie. \u0141\u0105cz\u0119 kobiec\u0105 energi\u0119, luz i konkretne podej\u015Bcie do techniki. Na zaj\u0119ciach dbam o to, \u017Ceby by\u0142o swobodnie, ale z efektem ;)",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/25d92c49-c489-431f-a6d2-b1a81bc87de5.jpeg",
        styles: [
          "Bachata",
          "Izolacje"
        ]
      },
      {
        name: 'Micha\u0142 "Majki" Jewu\u0142a',
        bio: "Kwintesencj\u0105 ta\u0144ca jest dla mnie dobra zabawa, dlatego na moich zaj\u0119ciach nie do\u015Bwiadczysz czego\u015B takiego jak nuda. ",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/3c135c12-0f29-4269-9d06-6865b68fca6d.PNG",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Justyna Sarzy\u0144ska",
        bio: "Dyplomowana pedago\u017Cka, tancerka i instruktorka z 10 letnim do\u015Bwiadczeniem. Certyfikowana instruktorka bachaty pierwszej edycji ESENCIA Method, stworzonej przez Marco & Sar\u0119 oraz Gero w Madrycie. Trenerka presti\u017Cowej formacji Grupo Esencia w Polsce oraz wsp\xF3\u0142organizatorka festiwalu Vibras - Cracow Bachata Festival. Jej zaj\u0119cia to mieszanka techniki, humoru i kobieco\u015Bci :)",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/98c04c1e-ec77-4fe3-8f78-931c2c857121.jpeg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Kuba Tracz",
        bio: "Certyfikowany instruktor bachaty pierwszej edycji ESENCIA Method, stworzonej przez Gero, Marco i Sar\u0119. Trener presti\u017Cowej Grupo Esencia w Polsce oraz wsp\xF3\u0142organizator VIBRAS Cracow Bachata Festival. Zaj\u0119cia ze mn\u0105 to wybuchowa mieszkanka energii, techniki i musicality!",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/7c9295ea-2a7c-4350-b5ea-a9adc350f844.jpeg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "\u0141ukasz Zawora",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/49619171-1733-43c8-bc70-bde0b9976e09.jpg",
        styles: [
          "Salsa",
          "Izolacje"
        ]
      },
      {
        name: "Pawe\u0142 Bulenda",
        bio: 'Ju\u017C od dekady - "Cubana" przede wszystkim! Z naciskiem na technik\u0119, socjal i musicality. W wolnych chwilach muzyk i "El Jefe" w kuba\u0144skim zespole "Tingo Talango"',
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/345a021a-b57f-4f0e-8c3e-160d5c2aa3fc.jpg",
        styles: [
          "Salsa"
        ]
      },
      {
        name: "Catharine Zaidan",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/77392052-e8fe-48a4-a698-6c93b8e4fea0.JPG",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Kornel Cebulski",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/b6dcdc35-7b97-4e0c-bbbf-ab322ae2d34d.JPG",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Dominik Sambor",
        bio: "Sztuki walki, czasem taniec. G\u0142\xF3wnie nie wie o co chodzi. ",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/b989ffe6-57b9-48cd-86de-9127a114d34a.jpg",
        styles: [
          "Bachata",
          "Izolacje",
          "Solo"
        ]
      },
      {
        name: "Paulina Czachor",
        bio: "Pasjonatka szeroko pojetego TA\u0143CA! Nie ucz\u0119 perfekcji \u2014 ucz\u0119 czucia. Kocham ludzi, spontaniczne procesy i momenty. W mojej przestrzeni kobieco\u015B\u0107 wychodzi na swoich zasadach \u2014 bez schemat\xF3w, bez \u201Epowinna\u015B\u201D, za to z du\u017C\u0105 dawk\u0105 prawdy i wolno\u015Bci.I jako\u015B tak si\u0119 sk\u0142ada, \u017Ce przyci\u0105gam kobiety, kt\xF3re uwielbiam \u2728 ",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/4e7cdc75-dbe1-4a55-84ae-5ed0afbdd059.jpeg",
        styles: [
          "Bachata",
          "Solo"
        ]
      },
      {
        name: 'Damian "Grzebyk" W\xF3jtowicz',
        bio: "Kr\u0105\u017Cy powszechna opinia, \u017Ce Grzebyk, gdy by\u0142 ma\u0142y, wpad\u0142 do kocio\u0142ka z bia\u0142ym proszkiem, co czyni go kuba\u0144sk\u0105 wersj\u0105 Obeliksa \u2014 co regularnie udowadnia na zaj\u0119ciach.",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/e0bed889-bb66-413a-a22a-907ef1381612.jpg",
        styles: [
          "Salsa"
        ]
      },
      {
        name: "Hania Nazarenko",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/963b1237-bd83-4b9d-aac1-a4e7e94f8cf6.jpg",
        styles: [
          "Bachata",
          "Izolacje"
        ]
      },
      {
        name: "Danusia Pietrzak",
        bio: "Jestem najd\u0142u\u017Cej ucz\u0105ca i czynn\u0105 instruktorka w Krakowie. Ucz\u0119 salsy kuba\u0144skiej kt\xF3ra jest mi najbli\u017Csza, ale okre\u015Blam si\u0119 jako polidancer ;)",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/7c5b4b67-c88d-4330-82d7-a77bbb10e7f2.JPG",
        styles: [
          "Solo",
          "Salsa"
        ]
      },
      {
        name: "Ania Orli\u0144ska",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/b04ceee9-f60f-48d3-868e-b97bdb82b522.jpg",
        styles: [
          "Bachata",
          "Solo",
          "Izolacje"
        ]
      },
      {
        name: 'Kasia "Ruda" Kulesa',
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/dbfa5b0f-6fec-4506-9bf1-dbbc2d0f760c.png",
        styles: [
          "Salsa"
        ]
      },
      {
        name: 'Alessandra "Alex" Iovino',
        bio: "Rama, preparacje i rytm s\u0105 dla mnie podstaw\u0105 dobrego ta\u0144ca. Tak, nawet jak ta\u0144czysz impro. ;) Nie umiem zrobi\u0107 idealnego basica, dlatego robi\u0119 footworki. Po wi\u0119cej rad jak ogra\u0107 system, zapraszam na moje zaj\u0119cia.",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/91db5141-fa71-4a49-b754-008b65e56b09.jpeg",
        styles: [
          "Bachata",
          "Izolacje"
        ]
      },
      {
        name: "Ela St\u0119pie\u0144",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/edc4aeed-153d-423f-8a61-e72a4ae4f637.JPG",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Ewelina Anczewska",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/1dc7a64f-36d7-4ba1-bde1-a48f107665f6.JPG",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Ewelina Husarz",
        bio: "Uwa\u017Cam, \u017Ce taniec to przede wszystkim emocje \u2013 dla mnie najcz\u0119\u015Bciej jest to rado\u015B\u0107 i dlatego na parkiecie niemal zawsze zobaczycie mnie z szerokim u\u015Bmiechem. W\u0142a\u015Bnie to staram si\u0119 przekazywa\u0107 na zaj\u0119ciach, w swobodnej atmosferze: technika, ale tak\u017Ce du\u017Co u\u015Bmiechu i pozytywnej energii.",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/36018579-6e1e-481a-95c6-1186832593c4.jpg",
        styles: [
          "Salsa"
        ]
      },
      {
        name: 'Ilona "Mucha" U\u0142amek',
        bio: "Ta\u0144cz\u0119 od dziecka i do dzi\u015B nie znalaz\u0142am powodu, \u017Ceby przesta\u0107. Dziel\u0119 si\u0119 swoim do\u015Bwiadczeniem jako instruktorka i performerka sceniczna - z pasj\u0105 i \u015Bwiadomo\u015Bci\u0105 \u0142\u0105cz\u0119 r\xF3\u017Cne style, dopasowuj\u0105c je do ludzi, ich energii i cel\xF3w. Specjalizuj\u0119 si\u0119 r\xF3wnie\u017C w tworzeniu wymarzonych pierwszych ta\u0144c\xF3w, kt\xF3re staj\u0105 si\u0119 pi\u0119knym wspomnieniem na ca\u0142e \u017Cycie. Moj\u0105 najwi\u0119ksz\u0105 zalet\u0105 / wad\u0105 (*niepotrzebne skre\u015Bli\u0107 \u{1F609}) jest perfekcjonizm: stawiam na jako\u015B\u0107, ale pomagam te\u017C wydoby\u0107 energi\u0119 i emocje, bo to one robi\u0105 efekt wow. Mam oko do detali, ale przede wszystkim serce do ludzi. \u{1F49C}",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/97695f63-c351-4ff3-9784-ab29b16ebf37.jpg",
        styles: [
          "High Heels",
          "Salsa"
        ]
      },
      {
        name: 'Kamila "Kama" Malawska',
        bio: "\u0141\u0105cz\u0119 nienagann\u0105 technik\u0119 z pot\u0119\u017Cn\u0105 dawk\u0105 pozytywnego szale\u0144stwa, wypracowan\u0105 przez lata jako tancerka i instruktorka Urbankiz. Na parkiecie stawiam na radosny luz i energi\u0119, kt\xF3ra po prostu zara\u017Ca!",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/adb9b120-6453-4fb8-8b88-9c558a73fd89.png",
        styles: [
          "Urban Kiz"
        ]
      },
      {
        name: "Krzysiek Zi\u0119ba",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/16f5f537-9950-4370-ad2a-8ce83bb6e3fe.JPG",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Maciek Dylu\u015B",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/c3fa53fb-82f2-4ecc-9148-927300a38479.jpeg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: 'Maria "Mery" Latocha',
        bio: "Fanka kuba\u0144skiego oldschoolu, timbowego piana i majtania sp\xF3dnic\u0105 do afro. Spektrum taneczne: od klasycznych point po srogie partery. W wolnych chwilach uprawiam parkietowe karaoke. Jakbym dzi\u015B powiedzia\u0142a pani od wf-u, \u017Ce ta\u0144cz\u0119, to by mi nie uwierzy\u0142a (o ile by mnie pozna\u0142a, bo rzadko mnie widywa\u0142a). Wiem, jak to jest uczy\u0107 si\u0119 w b\xF3lach, wi\u0119c t\u0142umacz\u0119 jak krowie na rowie. A jak zapomn\u0119 - pami\u0119tajcie, \u017Ce na moich zaj\u0119ciach nie ma g\u0142upich pyta\u0144! A s\u0105 dygresje i \u015Bmichy-chichy.",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/e234fe77-6307-4448-8c0f-6bd9d0ae0dca.jpg",
        styles: [
          "Salsa"
        ]
      },
      {
        name: "Martyna Sasak",
        bio: "Stawiam autentyczno\u015B\u0107 ponad perfekcj\u0119 ale i tak z zawzi\u0119to\u015Bci\u0105 b\u0119d\u0119 Ci\u0119 cisn\u0105\u0107 z podstaw Urbankiz. Jak si\u0119 uzewn\u0119trznia\u0107 to na solidnych fundamentach :)",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/5d31db48-fbe4-446c-bb55-ee1100247f50.JPG",
        styles: [
          "Urban Kiz"
        ]
      },
      {
        name: "Mateusz Budzicz",
        bio: "Cz\u0142owiek wielu talent\xF3w, filantrop, osoba nieszablonowa, nieosi\u0105galny dla byt\xF3w tego \u015Bwiata, skromny ale zarazem lubi\u0105cy pokaza\u0107 z\u0142oty per\u0142owy pazur, naszpikowany ekspresyjnym wyra\u017Caniem siebie tw\xF3rca. Lubi\u0119 te\u017C pieski, kotki i inne zwierz\u0105tka.",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/42632c48-1653-47ef-9240-abb493546a18.jpeg",
        styles: [
          "Bachata",
          "Izolacje"
        ]
      },
      {
        name: "Mateusz Sasak",
        bio: "Jedyn\u0105 rzecz\u0105 kt\xF3rej \u017Ca\u0142uj\u0119 w swoim \u017Cyciu jest to, \u017Ce przez 13 lat ta\u0144czy\u0142em co\u015B innego, ni\u017C Urbankiz. Nie potwatrzaj tego b\u0142\u0119du - zacznij ta\u0144czy\u0107 Urbankiz ju\u017C dzi\u015B!",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/d6a9946f-b478-49c3-b217-db74c2edfa56.JPG",
        styles: [
          "Urban Kiz"
        ]
      },
      {
        name: "Mateusz Warzecha",
        bio: "Na moich zaj\u0119ciach serwuj\u0119 du\u017C\u0105 dawk\u0119 techniki polan\u0105 g\u0119stym sosem u\u015Bmiechu i energii. Odczarowuj\u0119 taniec i udowadniam \u017Ce jest dla ka\u017Cdego!:) przyjd\u017A, poczuj, przekonaj si\u0119 :)",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/91d5aa1b-2f29-484e-badc-6d254a49f18e.jpg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Micha\u0142 Furdyna",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/299bee11-c54a-4f39-9bc5-a7e1db0c30cd.JPG",
        styles: [
          "Salsa"
        ]
      },
      {
        name: "Micha\u0142 Kostarz",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/7bc258a4-b316-4f03-a2da-f442cb3391bc.jpeg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Monika Cichy",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/e02fbff7-5e52-4d15-9c8f-a5fde9a6bc7f.JPG",
        styles: [
          "Bachata",
          "Izolacje"
        ]
      },
      {
        name: "Natalia Gwo\u017Ad\u017A",
        bio: "Na zaj\u0119ciach \u0142\u0105cz\u0119 technik\u0119, flow i dobr\u0105 energi\u0119. Uczymy bachaty z elementami bachazouka, kt\xF3re pomagaj\u0105 ta\u0144czy\u0107 p\u0142ynniej i bardziej \u015Bwiadomie. Dbam o atmosfer\u0119, rozw\xF3j i komfort w parze \u2014 bo najlepszy progres jest wtedy, gdy taniec naprawd\u0119 sprawia przyjemno\u015B\u0107. A dobry \u201Etap\u201D? Zawsze na miejscu.",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/f5bb0ac2-52e2-471a-b70b-4c0a79d6a469.jpeg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Ola Byra",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/c1f85c42-9d07-4b4b-b8ac-af9976f1c402.jpg",
        styles: [
          "High Heels"
        ]
      },
      {
        name: "Ola Sok\xF3\u0142",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/658aa12f-792e-4d41-a78f-2bcb7c8ef016.JPG",
        styles: [
          "Solo"
        ]
      },
      {
        name: "Otko Bat",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/22a8761c-a172-4974-ada3-18b965f13baa.jpeg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Patryk Jas",
        bio: "Bachata + zouk = m\xF3j klimat \u{1F525} Lubi\u0119 p\u0142ynno\u015B\u0107, zabaw\u0119 ruchem i dobr\u0105 energi\u0119 na parkiecie. Na zaj\u0119ciach stawiam na feeling, kontrol\u0119 cia\u0142a i to, \u017Ceby taniec naprawd\u0119 by\u0142 przyjemny dla obu stron. ",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/dc3ffe28-b7be-440b-ba71-dd5b03786487.jpeg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: 'Paulina "Paula" Laskowska',
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/2d43c4cf-ef55-4176-bb98-6452a75f8c43.jpg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Pawe\u0142 K\xF3zka",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/9af2e404-ae2c-4e99-a446-de8db2134fb9.png",
        styles: [
          "Urban Kiz"
        ]
      },
      {
        name: "Piotr W\u0119grzynek",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/8a3659a9-fe40-4abb-b30e-b006df0e52a6.jpg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Sebastian Legawiec",
        bio: "Kroki to tylko pocz\u0105tek. Najlepsze jest to, co dzieje si\u0119 mi\u0119dzy nimi - energia, emocje i prawdziwe flow. Pasji nie ucz\u0119 - pasj\u0105 zara\u017Cam :)",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/570c862f-d586-4703-994c-4f04e1367487.jpg",
        styles: [
          "Bachata"
        ]
      },
      {
        name: 'Wiktoria "Vika" Lassak',
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/12dd75cd-7958-4360-aca8-9dbc60bed561.png",
        styles: [
          "Bachata"
        ]
      },
      {
        name: "Amelia",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/17b30a63-a907-4baa-b67d-fadecab96eb0.jpeg",
        styles: []
      },
      {
        name: "Gosia",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/e38ea0a6-7ccb-452e-9f61-5318b90aab83.jpeg",
        styles: []
      },
      {
        name: "Natalia",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/cfd3e371-3ca3-4bcd-9850-7058e4f76bf5.jpg",
        styles: []
      },
      {
        name: "Weronika",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/44bd4cba-3631-4ca4-8cad-9b51f12ec857.JPG",
        styles: []
      },
      {
        name: "Zosia",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/c55d6c7d-1585-4a04-9868-95fef23d94e1.jpeg",
        styles: []
      },
      {
        name: "Zuzia",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/62277e91-9bc7-41ba-a3f1-1f5d2b7c9c3b.jpeg",
        styles: []
      },
      {
        name: "Zosia L.",
        bio: "",
        photo: "https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/instructor-photos/46b27913-9fcd-4df5-a581-3b0787c179aa.PNG",
        styles: []
      }
    ]
  };

  // src/instructors.ts
  function normalizedName(name) {
    return name.normalize("NFC").replace(/[„”“]/g, '"').replace(/\s+/g, " ").trim();
  }
  function profileMap(employees = []) {
    const map = new Map(instructors_default.profiles.map((p) => [normalizedName(p.name), { ...p }]));
    if (Array.isArray(employees)) for (const e of employees) {
      if (!e || typeof e.name !== "string") continue;
      const p = map.get(normalizedName(e.name));
      if (p && (typeof e.bio === "string" || e.bio === null)) p.bio = e.bio ?? "";
    }
    return map;
  }
  function startProfiles(employees = []) {
    const profiles = profileMap(employees), signatures = /* @__PURE__ */ new WeakMap();
    const style = document.createElement("style");
    style.textContent = `.ft-person{display:inline;padding:4px 0;min-height:32px;font:inherit;color:inherit;background:none;border:0;border-bottom:1px dotted currentColor;cursor:pointer;text-align:inherit}.ft-person:focus-visible{outline:2px solid #a855f7;outline-offset:3px}[data-ft-profile]{position:fixed;z-index:2147483647;width:340px;max-width:calc(100vw - 24px);max-height:min(480px,75vh);overflow:auto;box-sizing:border-box;padding:18px;border:1px solid #b87df5;border-radius:16px;background:#1c1928;color:#faf7ff;box-shadow:0 12px 40px #0006;font:14px/1.5 system-ui}[data-ft-profile] h2{margin:0 30px 12px 0;font-size:18px;color:inherit}[data-ft-profile] img{width:88px;height:88px;object-fit:cover;border-radius:50%;float:left;margin:0 14px 8px 0}[data-ft-profile] p{margin:8px 0;white-space:pre-line}[data-ft-profile] a{color:#dfbaff;text-decoration:underline}[data-ft-profile] button{position:absolute;right:8px;top:6px;min-width:36px;min-height:36px;color:inherit;background:transparent;border:0;font:24px system-ui;cursor:pointer}[data-ft-profile] footer{clear:both;padding-top:10px;font-size:12px}@media(pointer:coarse){.ft-person{min-height:44px}[data-ft-profile]{width:calc(100vw - 24px);max-height:70vh}}`;
    document.head.append(style);
    let restoring = false;
    let panel, anchor, timer;
    const cancel = () => {
      clearTimeout(timer);
    };
    const close = (focus = false) => {
      cancel();
      panel?.remove();
      panel = void 0;
      anchor?.setAttribute("aria-expanded", "false");
      const previous = anchor;
      anchor = void 0;
      if (focus) {
        restoring = true;
        previous?.focus();
        restoring = false;
      }
    };
    const scheduleClose = () => {
      cancel();
      timer = setTimeout(() => {
        if (!panel?.contains(document.activeElement)) close();
      }, 200);
    };
    function open(button, profile) {
      cancel();
      if (anchor === button && panel) return;
      close();
      anchor = button;
      button.setAttribute("aria-expanded", "true");
      panel = document.createElement("aside");
      panel.dataset.ftProfile = "";
      panel.id = "ft-instructor-profile";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-labelledby", "ft-profile-heading");
      const title = document.createElement("h2");
      title.id = "ft-profile-heading";
      title.textContent = profile.name;
      const image = document.createElement("img");
      image.src = profile.photo;
      image.alt = profile.name;
      image.referrerPolicy = "no-referrer";
      image.onerror = () => image.remove();
      const styles = document.createElement("p");
      styles.textContent = profile.styles.join(" \xB7 ");
      const bio = document.createElement("p");
      bio.textContent = profile.bio || "Opis instruktora nie jest jeszcze dost\u0119pny na stronie szko\u0142y.";
      const footer = document.createElement("footer"), link = document.createElement("a");
      link.href = instructors_default.source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Poznaj nas \u2014 Forum Ta\u0144ca";
      footer.append(link);
      const dismiss = document.createElement("button");
      dismiss.type = "button";
      dismiss.textContent = "\xD7";
      dismiss.setAttribute("aria-label", "Zamknij profil");
      dismiss.onclick = () => close(true);
      panel.append(dismiss, title, image, styles, bio, footer);
      panel.onpointerenter = cancel;
      panel.onpointerleave = scheduleClose;
      panel.addEventListener("focusin", cancel);
      panel.addEventListener("focusout", scheduleClose);
      document.body.append(panel);
      position();
    }
    function position() {
      if (!anchor || !panel) return;
      const box = anchor.getBoundingClientRect(), below = Math.max(0, innerHeight - box.bottom - 20), above = Math.max(0, box.top - 20);
      const maxHeight = Math.min(480, innerHeight * 0.7, Math.max(below, above));
      panel.style.maxHeight = `${maxHeight}px`;
      const bounds = panel.getBoundingClientRect();
      panel.style.left = `${Math.max(12, Math.min(box.left, innerWidth - bounds.width - 12))}px`;
      panel.style.top = `${bounds.height <= below ? box.bottom + 8 : Math.max(12, box.top - bounds.height - 8)}px`;
    }
    function scan() {
      if (anchor && !anchor.isConnected) close();
      const schedule = document.querySelector('main[aria-label^="Grafik zaj\u0119\u0107"]');
      if (!schedule) return;
      for (const h of schedule.querySelectorAll("h3")) {
        const card = h.closest("div.h-full.rounded-xl.overflow-hidden");
        if (!card) continue;
        const span = h.parentElement?.querySelector("svg.lucide-users")?.parentElement?.querySelector("span");
        if (!span) continue;
        const text = span.textContent ?? "";
        if (signatures.get(span) === text) continue;
        signatures.set(span, text);
        const parts = text.split(/(\s+&\s+)/);
        if (!parts.some((part) => profiles.has(normalizedName(part)))) continue;
        const nodes = parts.map((part) => {
          const profile = profiles.get(normalizedName(part));
          if (!profile) return document.createTextNode(part);
          const button = document.createElement("button");
          button.type = "button";
          button.className = "ft-person";
          button.textContent = part;
          button.setAttribute("aria-label", `Poznaj instruktora: ${profile.name}`);
          button.setAttribute("aria-haspopup", "dialog");
          button.setAttribute("aria-expanded", "false");
          button.setAttribute("aria-controls", "ft-instructor-profile");
          button.onpointerenter = (e) => {
            if (e.pointerType === "mouse") open(button, profile);
          };
          button.onpointerleave = scheduleClose;
          button.onfocus = () => {
            if (!restoring) open(button, profile);
          };
          button.onblur = scheduleClose;
          button.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            open(button, profile);
          };
          return button;
        });
        span.replaceChildren(...nodes);
      }
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && panel) {
        e.preventDefault();
        close(true);
      }
    });
    document.addEventListener("pointerdown", (e) => {
      if (panel && e.target instanceof Node && !panel.contains(e.target) && !anchor?.contains(e.target)) close();
    });
    let positionPending = false;
    const queuePosition = () => {
      if (!panel || positionPending) return;
      positionPending = true;
      requestAnimationFrame(() => {
        positionPending = false;
        position();
      });
    };
    window.addEventListener("resize", queuePosition);
    document.addEventListener("scroll", queuePosition, { passive: true, capture: true });
    const disconnect = watchSchedule(scan);
    return { disconnect, update: (next) => {
      for (const [key, profile] of profileMap(next)) {
        const existing = profiles.get(key);
        if (existing) Object.assign(existing, profile);
      }
    } };
  }

  // src/index.ts
  function main() {
    const calendar = start(), profiles = startProfiles();
    startMobile();
    let loading = false;
    watchSchedule(() => {
      if (loading || !document.querySelector('main[aria-label^="Grafik zaj\u0119\u0107"]')) return;
      loading = true;
      void enrich();
    });
    async function enrich() {
      let data = [];
      let employees = [];
      try {
        const response = await fetch("https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/rag-data/rag.json", { signal: AbortSignal.timeout(6e3) });
        if (response.ok) {
          const json = await response.json();
          if (json && typeof json === "object" && "employees" in json) employees = json.employees;
          if (json && typeof json === "object" && "classes" in json && Array.isArray(json.classes)) data = json.classes.filter((c) => !!c && typeof c.name === "string" && typeof c.start_time === "string" && typeof c.day_of_week === "string");
        }
      } catch {
      }
      calendar.update(data);
      profiles.update(employees);
    }
  }
  main();
})();
