// ==UserScript==
// @name         Forum Tańca Calendar
// @namespace    forumtanca-calendar
// @version      0.1.0
// @description  Dodaj zajęcia Forum Tańca do Apple Calendar lub Google Calendar.
// @match        https://forumtanca.pl/*
// @match        https://www.forumtanca.pl/*
// @run-at       document-idle
// @grant        none
// @downloadURL  https://github.com/eugenefacecontrol/ForumTancaCalendar/releases/latest/download/forumtanca.user.js
// @updateURL    https://github.com/eugenefacecontrol/ForumTancaCalendar/releases/latest/download/forumtanca.user.js
// ==/UserScript==
"use strict";
(() => {
  // src/event.ts
  var ZONE = "Europe/Warsaw";
  var address = "ul. Marii Konopnickiej 29, 30-302 Krak\xF3w, Polska";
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
    const weekday = selectedDay(root);
    if (weekday < 0) return [];
    return [...root.querySelectorAll("h3")].flatMap((h) => {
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
      return [{ element, weekday, startDate: extra?.start_date ?? void 0, event: { title, start: time[1], end: time[2], instructor, room: extra?.room_number?.toString(), level: extra?.level, notes: h.parentElement?.querySelector("p")?.textContent ?? void 0, address, source: "https://forumtanca.pl/grafik" } }];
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
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Forum Tanca Calendar//PL", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-TIMEZONE:Europe/Warsaw", "BEGIN:VEVENT", `UID:${(hash >>> 0).toString(16)}-${stamp(start2)}@forumtanca-calendar`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(start2)}`, `DTEND:${stamp(end)}`, `SUMMARY:${escapeText(e.title)}`, `DESCRIPTION:${escapeText(description(e))}`, `LOCATION:${escapeText([e.address, e.room && `Sala ${e.room}`].filter(Boolean).join(", "))}`, `URL:${e.source}`, "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
  }

  // src/google.ts
  function googleUrl(e) {
    const [start2, end] = instants(e);
    return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${stamp(start2)}/${stamp(end)}`, ctz: ZONE, details: description(e), location: [e.address, e.room && `Sala ${e.room}`].filter(Boolean).join(", ") });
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

  // src/ui.ts
  function nextDate(weekday, today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(/* @__PURE__ */ new Date())) {
    const current = ((/* @__PURE__ */ new Date(`${today}T12:00:00Z`)).getUTCDay() + 6) % 7;
    return shiftDate(today, (weekday - current + 7) % 7);
  }
  function show(lesson) {
    document.querySelector("[data-ft-dialog]")?.remove();
    const dialog = document.createElement("dialog");
    dialog.dataset.ftDialog = "";
    const heading = document.createElement("h2");
    heading.textContent = lesson.event.title;
    const label = document.createElement("label");
    label.textContent = "Data zaj\u0119\u0107 (Europe/Warsaw) ";
    const date = document.createElement("input");
    date.type = "date";
    date.required = true;
    date.value = nextDate(lesson.weekday);
    label.append(date);
    const note = document.createElement("p");
    note.textContent = "Grafik tygodniowy nie potwierdza zaj\u0119\u0107 w wybranym terminie. Sprawd\u017A odwo\u0142ania, \u015Bwi\u0119ta i daty cyklu na stronie szko\u0142y.";
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    const buttons = document.createElement("div");
    buttons.className = "ft-actions";
    function action(text, fn) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.onclick = async () => {
        try {
          await fn();
        } catch (e) {
          if (e instanceof Error && e.name === "AbortError") return;
          status.textContent = e instanceof Error ? e.message : "Nie uda\u0142o si\u0119 otworzy\u0107 kalendarza. Pobierz ICS lub wybierz Google Calendar.";
        }
      };
      buttons.append(b);
    }
    function event() {
      if (!date.value || ((/* @__PURE__ */ new Date(`${date.value}T12:00:00Z`)).getUTCDay() + 6) % 7 !== lesson.weekday) throw new Error("Wybierz dat\u0119 zgodn\u0105 z dniem tygodnia zaj\u0119\u0107.");
      if (lesson.startDate && date.value < lesson.startDate) throw new Error(`Zaj\u0119cia zaczynaj\u0105 si\u0119 ${lesson.startDate}.`);
      return { ...lesson.event, date: date.value };
    }
    action("\u2190 Poprzedni tydzie\u0144", () => {
      date.value = shiftDate(date.value, -7);
    });
    action("Nast\u0119pny tydzie\u0144 \u2192", () => {
      date.value = shiftDate(date.value, 7);
    });
    action("Add to Apple Calendar (.ics)", async () => {
      const result = await apple(calendarFile(ics(event())));
      status.textContent = result === "shared" ? "Plik przekazany. Potwierd\u017A import w aplikacji kalendarza." : "Pobrano ICS. Otw\xF3rz plik w Apple Calendar; je\u015Bli Safari go nie otwiera, u\u017Cyj Google Calendar lub przenie\u015B plik na Maca.";
    });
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
    });
    action("Zamknij", () => {
      dialog.close();
      dialog.remove();
    });
    dialog.append(heading, label, note, buttons, status);
    document.body.append(dialog);
    dialog.showModal();
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
  }
  function start(data = []) {
    if (!document.getElementById("ft-calendar-style")) {
      const style = document.createElement("style");
      style.id = "ft-calendar-style";
      style.textContent = `.ft-calendar{display:block;position:relative;z-index:30;margin:6px;max-width:calc(100% - 12px);padding:10px 8px;min-height:44px;border:1px solid currentColor;border-radius:8px;font:inherit;font-size:12px;color:inherit;background:transparent;cursor:pointer}.ft-calendar:focus-visible,[data-ft-dialog] button:focus-visible{outline:3px solid #a855f7}[data-ft-dialog]{border:1px solid #a855f7;border-radius:14px;padding:20px;max-width:min(460px,calc(100vw - 24px));max-height:85vh;overflow:auto;background:#fff;color:#222;font:16px system-ui}[data-ft-dialog]::backdrop{background:#0008}[data-ft-dialog] h2{font-size:20px;margin-bottom:16px}[data-ft-dialog] p{font-size:14px;margin:12px 0}[data-ft-dialog] input{display:block;padding:10px;border:1px solid #888}.ft-actions{display:flex;flex-wrap:wrap;gap:8px}.ft-actions button{min-height:44px;padding:10px;border:1px solid #aaa;border-radius:8px;background:#f4efff;color:#222;cursor:pointer}`;
      document.head.append(style);
    }
    const lessons = /* @__PURE__ */ new WeakMap();
    const scan = () => {
      const found = parse(document, data);
      const active = new Set(found.map((l) => l.element));
      for (const b of document.querySelectorAll(".ft-calendar")) if (!b.parentElement || !active.has(b.parentElement)) b.remove();
      for (const lesson of found) {
        lessons.set(lesson.element, lesson);
        if (lesson.element.querySelector(".ft-calendar")) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "ft-calendar";
        button.textContent = "\u25A6 Dodaj do kalendarza";
        button.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const current = lessons.get(lesson.element);
          if (current) show(current);
        };
        lesson.element.append(button);
      }
    };
    let pending = false;
    const observer = new MutationObserver((records) => {
      if (records.every((r) => r.target instanceof Element && r.target.closest("[data-ft-dialog]"))) return;
      if (!pending) {
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          scan();
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
    scan();
    return observer;
  }

  // src/index.ts
  async function main() {
    let data = [];
    try {
      const response = await fetch("https://dsbxazhqsgufxrmzgwks.supabase.co/storage/v1/object/public/rag-data/rag.json", { signal: AbortSignal.timeout(6e3) });
      if (response.ok) {
        const json = await response.json();
        if (json && typeof json === "object" && "classes" in json && Array.isArray(json.classes)) data = json.classes.filter((c) => !!c && typeof c.name === "string" && typeof c.start_time === "string" && typeof c.day_of_week === "string");
      }
    } catch {
    }
    start(data);
  }
  void main();
})();
