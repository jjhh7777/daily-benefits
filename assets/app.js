/* 생활 혜택 아카이브 — data/events.json 을 읽어 목록을 그립니다. */
(() => {
  "use strict";

  const DATA_URL = "data/events.json";
  const URGENT_DAYS = 3;

  const state = { filter: "all", q: "" };
  let events = [];

  const listEl = document.getElementById("list");
  const emptyEl = document.getElementById("empty");
  const countEl = document.getElementById("count");
  const updatedEl = document.getElementById("updated-line");
  const qEl = document.getElementById("q");
  const filtersEl = document.getElementById("filters");

  const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];
  const KST = "Asia/Seoul";

  function kstParts(date) {
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: KST, year: "numeric", month: "2-digit", day: "2-digit"
    });
    const [y, m, d] = fmt.format(date).split("-").map(Number);
    return { y, m, d };
  }

  function dayIndex(iso) {
    // 날짜만 비교하기 위해 한국 시간 기준 연월일을 UTC 자정 값으로 환산
    const parts = iso.slice(0, 10).split("-").map(Number);
    return Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000;
  }

  function todayIndex() {
    const p = kstParts(new Date());
    return Date.UTC(p.y, p.m - 1, p.d) / 86400000;
  }

  function deadlineInfo(ev) {
    if (!ev.deadline) return { kind: "always", label: "상시" };
    const remains = Date.parse(ev.deadline) - Date.now();
    if (remains <= 0) return { kind: "expired", label: "마감" };
    const diff = dayIndex(ev.deadline) - todayIndex();
    if (diff <= 0) return { kind: "urgent", label: "오늘 마감", diff };
    if (diff <= URGENT_DAYS) return { kind: "urgent", label: `D-${diff}`, diff };
    if (diff <= 7) return { kind: "soon", label: `D-${diff}`, diff };
    return { kind: "open", label: `D-${diff}`, diff };
  }

  function fmtDeadline(ev) {
    if (!ev.deadline) return "상시 진행";
    const s = ev.deadline;
    const y = s.slice(0, 4), m = s.slice(5, 7), d = s.slice(8, 10);
    const time = s.slice(11, 16);
    const dt = new Date(s);
    const wd = WEEKDAY[new Date(dt.getTime() + 9 * 3600 * 1000).getUTCDay()];
    return `${y}.${m}.${d}(${wd}) ${time}`;
  }

  function fmtUpdated(iso) {
    if (!iso) return "";
    const y = iso.slice(0, 4), m = Number(iso.slice(5, 7)), d = Number(iso.slice(8, 10));
    return `${y}년 ${m}월 ${d}일`;
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function matches(ev) {
    if (!state.q) return true;
    const hay = [ev.title, ev.org, ev.prize, ev.region, ev.target, ev.note,
      (ev.conditions || []).join(" ")].join(" ").toLowerCase();
    return state.q.toLowerCase().split(/\s+/).filter(Boolean).every((t) => hay.includes(t));
  }

  function cardHTML(ev) {
    const dl = deadlineInfo(ev);
    const isBenefit = ev.category === "benefit";
    const catLabel = isBenefit ? "공공·지원금" : "설문·퀴즈";
    const ddayClass = dl.kind === "urgent" ? "dday urgent"
      : dl.kind === "soon" ? "dday soon"
      : dl.kind === "always" ? "dday always" : "dday";

    const conds = (ev.conditions || []).map((c) => `<li>${esc(c)}</li>`).join("");
    const applyBtn = ev.applyUrl && ev.applyUrl !== ev.url
      ? `<a class="btn primary" href="${esc(ev.applyUrl)}" target="_blank" rel="noopener nofollow">바로 응모 →</a>`
      : `<a class="btn primary" href="${esc(ev.url)}" target="_blank" rel="noopener nofollow">공식 페이지 →</a>`;
    const noticeBtn = ev.applyUrl && ev.applyUrl !== ev.url
      ? `<a class="btn" href="${esc(ev.url)}" target="_blank" rel="noopener nofollow">공식 공고</a>`
      : "";

    return `
      <article class="card" data-id="${esc(ev.id)}">
        <div class="card-top">
          <span class="tag${isBenefit ? " benefit" : ""}">${catLabel}</span>
          <span class="${ddayClass}">${esc(dl.label)}</span>
        </div>
        <h2><a href="${esc(ev.url)}" target="_blank" rel="noopener nofollow">${esc(ev.title)}</a></h2>
        <p class="org">${esc(ev.org)}${ev.region ? ` · ${esc(ev.region)}` : ""}</p>
        <p class="prize"><span>경품·혜택</span>${esc(ev.prize)}</p>
        <dl class="meta">
          <div><dt>마감</dt><dd>${esc(fmtDeadline(ev))}</dd></div>
          <div><dt>발표</dt><dd>${esc(ev.announce || "공고 참고")}</dd></div>
          ${ev.target ? `<div><dt>대상</dt><dd>${esc(ev.target)}</dd></div>` : ""}
        </dl>
        ${conds ? `<ul class="conds">${conds}</ul>` : ""}
        ${ev.note ? `<p class="note">${esc(ev.note)}</p>` : ""}
        <div class="actions">${applyBtn}${noticeBtn}</div>
      </article>`;
  }

  function activeEvents() {
    return events
      .filter((ev) => {
        const dl = deadlineInfo(ev);
        if (dl.kind === "expired") return false;
        if (state.filter === "urgent") return dl.kind === "urgent" || dl.kind === "soon";
        if (state.filter === "survey" || state.filter === "benefit") return ev.category === state.filter;
        return true;
      })
      .filter(matches)
      .sort((a, b) => {
        const da = a.deadline ? Date.parse(a.deadline) : Infinity;
        const db = b.deadline ? Date.parse(b.deadline) : Infinity;
        if (da !== db) return da - db;
        return (a.title || "").localeCompare(b.title || "", "ko");
      });
  }

  function render() {
    const items = activeEvents();
    listEl.innerHTML = items.map(cardHTML).join("");
    countEl.textContent = String(items.length);
    emptyEl.hidden = items.length > 0;
  }

  function setFilter(f) {
    state.filter = f;
    [...filtersEl.querySelectorAll(".chip")].forEach((chip) => {
      const on = chip.dataset.filter === f;
      chip.classList.toggle("is-active", on);
      chip.setAttribute("aria-selected", on ? "true" : "false");
    });
    render();
  }

  function bind() {
    filtersEl.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (chip) setFilter(chip.dataset.filter);
    });
    let t = null;
    qEl.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => { state.q = qEl.value.trim(); render(); }, 120);
    });
  }

  async function init() {
    bind();
    try {
      const res = await fetch(DATA_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      events = Array.isArray(data.events) ? data.events : [];
      const total = events.filter((ev) => deadlineInfo(ev).kind !== "expired").length;
      const urgent = events.filter((ev) => {
        const k = deadlineInfo(ev).kind;
        return k === "urgent" || k === "soon";
      }).length;
      updatedEl.textContent =
        `기준일 ${fmtUpdated(data.updatedAt)} · 진행 중 ${total}건 · 이번 주 마감 ${urgent}건`;
      render();
    } catch (err) {
      updatedEl.textContent = "목록을 불러오지 못했습니다.";
      listEl.innerHTML = "";
      emptyEl.hidden = false;
      emptyEl.querySelector("p").textContent = "이벤트 목록을 불러오지 못했습니다.";
      emptyEl.querySelector(".muted").textContent =
        "잠시 뒤 새로고침해 주세요. 계속 안 되면 data/events.json 파일을 확인하세요.";
      console.error(err);
    }
  }

  init();
})();
