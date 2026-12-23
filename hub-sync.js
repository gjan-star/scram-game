(function () {
  "use strict";

  const SUPABASE_URL = "https://vmirnlfsoeaoxhmwhqra.supabase.co";
  const SUPABASE_KEY = "sb_publishable_6EpJ77lnFxtnn4EyeTVZoQ_Mpdy1w-R";
  const LOBBY_CHANNEL = "hub-lobby-v1";
  const KEY_LAST = "ph_last_active_room";
  const ROOM_TTL_MS = 90 * 1000;
  const RESUME_TTL_MS = 6 * 60 * 60 * 1000;

  let sbClient = null;
  let lobbyCh = null;
  let lobbySubscribed = false;
  let heartbeatTimer = null;
  let currentRoomInfo = null;
  let liveRooms = {};
  let hubCallbacks = null;
  let autoResumeRan = false;
  let currentRole = "none";

  function injectRoleCss() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById("phRoleSplitCss")) return;
    const style = document.createElement("style");
    style.id = "phRoleSplitCss";
    style.textContent = [
      "body.role-guest .host-only,",
      "body.role-guest .ph-host-only { display: none !important; }",
      "body.role-host .ph-guest-only,",
      "body.role-solo .ph-guest-only,",
      "body.role-none .ph-guest-only { display: none !important; }",
      ".ph-guest-wait-banner {",
      "  display: none;",
      "  align-items: center;",
      "  justify-content: center;",
      "  gap: 8px;",
      "  width: 100%;",
      "  box-sizing: border-box;",
      "  padding: 11px 14px;",
      "  margin: 10px 0;",
      "  border-radius: 13px;",
      "  background: linear-gradient(135deg, rgba(14,165,233,0.18), rgba(99,102,241,0.16));",
      "  border: 1.5px solid rgba(56,189,248,0.5);",
      "  color: #e0f2fe;",
      "  font-size: 13px;",
      "  font-weight: 800;",
      "  text-align: center;",
      "  line-height: 1.4;",
      "}",
      "body.role-guest .ph-guest-wait-banner { display: flex !important; }",
      ".ph-role-chip {",
      "  display: none;",
      "  align-items: center;",
      "  gap: 5px;",
      "  padding: 3px 10px;",
      "  border-radius: 999px;",
      "  font-size: 11px;",
      "  font-weight: 900;",
      "}",
      "body.role-host .ph-role-chip-host { display: inline-flex !important; background: rgba(245,158,11,0.2); border: 1px solid rgba(251,191,36,0.55); color: #fde68a; }",
      "body.role-guest .ph-role-chip-guest { display: inline-flex !important; background: rgba(56,189,248,0.2); border: 1px solid rgba(125,211,252,0.55); color: #bae6fd; }",
      "body.role-solo .ph-role-chip-solo { display: inline-flex !important; background: rgba(167,139,250,0.2); border: 1px solid rgba(196,181,253,0.55); color: #ede9fe; }"
    ].join("\n");
    document.head.appendChild(style);
  }

  function normalizeRole(role) {
    const r = String(role || "").trim().toLowerCase();
    if (!r || r === "none") return "none";
    if (r === "solo" || r.includes("싱글") || r.includes("솔로") || r.includes("봇")) return "solo";
    if (r === "host" || r.includes("방장") || r === "tv") return "host";
    if (r === "guest" || r.includes("참가") || r.includes("폰") || r.includes("게스트") || r === "phone") return "guest";
    return "none";
  }

  function setRoleView(role) {
    injectRoleCss();
    const norm = normalizeRole(role);
    currentRole = norm;
    if (typeof document !== "undefined" && document.body && document.body.classList) {
      document.body.classList.remove("role-host", "role-guest", "role-solo", "role-none");
      document.body.classList.add("role-" + norm);
    }
    try { window.__phCurrentRole = norm; } catch (_) {}
    return norm;
  }

  function getRoleView() {
    return currentRole;
  }

  function ensureGuestBanner(containerSel, id, text) {
    if (!containerSel || typeof document === "undefined") return;
    if (document.getElementById(id)) return;
    const target = document.querySelector(containerSel);
    if (!target) return;
    const div = document.createElement("div");
    div.id = id;
    div.className = "ph-guest-wait-banner ph-guest-only";
    div.textContent = text;
    target.appendChild(div);
  }

  function initRoleSplit(cfg) {
    injectRoleCss();
    if (!cfg || typeof document === "undefined") return;
    const apply = () => {
      if (Array.isArray(cfg.hostOnly)) {
        cfg.hostOnly.forEach((sel) => {
          document.querySelectorAll(sel).forEach((el) => {
            if (el && el.classList) el.classList.add("ph-host-only");
          });
        });
      }
      if (Array.isArray(cfg.guestOnly)) {
        cfg.guestOnly.forEach((sel) => {
          document.querySelectorAll(sel).forEach((el) => {
            if (el && el.classList) el.classList.add("ph-guest-only");
          });
        });
      }
      if (cfg.guestWaitTarget) {
        ensureGuestBanner(
          cfg.guestWaitTarget,
          cfg.guestWaitId || "phGuestWaitLobby",
          cfg.guestWaitText || "🙋 참가자 모드 · 방장이 게임을 시작하길 기다리는 중..."
        );
      }
      if (cfg.guestResultTarget) {
        ensureGuestBanner(
          cfg.guestResultTarget,
          cfg.guestResultId || "phGuestWaitResult",
          cfg.guestResultText || "🙋 방장이 재시작 여부를 결정하는 중... (종료 / 다른 게임 버튼으로 이동 가능)"
        );
      }
      if (currentRole === "none") {
        setRoleView(cfg.defaultRole || "none");
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", apply);
    } else {
      apply();
    }
  }

  function getClient() {
    if (sbClient) return sbClient;
    if (window.supabase && typeof window.supabase.createClient === "function") {
      sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      return sbClient;
    }
    return null;
  }

  function safeJsonParse(raw) {
    try { return JSON.parse(raw); } catch (_) { return null; }
  }

  function escHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function getActiveRoom() {
    try {
      const data = safeJsonParse(localStorage.getItem(KEY_LAST));
      if (!data || !data.file || !data.room) return null;
      if (Date.now() - (data.updatedAt || 0) > RESUME_TTL_MS) {
        localStorage.removeItem(KEY_LAST);
        return null;
      }
      return data;
    } catch (_) {
      return null;
    }
  }

  function clearActiveRoom() {
    currentRoomInfo = null;
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    try { localStorage.removeItem(KEY_LAST); } catch (_) {}
    if (lobbyCh && lobbySubscribed) {
      try { lobbyCh.untrack(); } catch (_) {}
    }
    setRoleView("none");
  }

  function ensureLobbyChannel(onSync) {
    if (lobbyCh) return lobbyCh;
    const sb = getClient();
    if (!sb) return null;
    lobbyCh = sb.channel(LOBBY_CHANNEL, {
      config: { broadcast: { self: false }, presence: { key: getPresenceKey() } }
    });

    lobbyCh.on("presence", { event: "sync" }, () => {
      try {
        const state = lobbyCh.presenceState() || {};
        const now = Date.now();
        Object.keys(state).forEach((k) => {
          const arr = state[k];
          if (!Array.isArray(arr) || !arr.length) return;
          const r = arr[0];
          if (r && r.file && r.room) {
            const rk = `${r.file}:${r.room}`;
            liveRooms[rk] = { ...r, updatedAt: r.updatedAt || now };
          }
        });
      } catch (_) {}
      if (onSync) onSync();
    });

    lobbyCh.on("broadcast", { event: "room_pulse" }, ({ payload }) => {
      if (!payload || !payload.file || !payload.room) return;
      const rk = `${payload.file}:${payload.room}`;
      if (payload.remove) {
        delete liveRooms[rk];
      } else {
        liveRooms[rk] = { ...payload, updatedAt: Date.now() };
      }
      if (onSync) onSync();
    });

    lobbyCh.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        lobbySubscribed = true;
        if (currentRoomInfo) publishPresenceNow();
        if (onSync) onSync();
      }
    });
    return lobbyCh;
  }

  function getPresenceKey() {
    try {
      return localStorage.getItem("partyHubPlayerId") || ("ph-" + Math.random().toString(36).slice(2, 9));
    } catch (_) {
      return "ph-" + Math.random().toString(36).slice(2, 9);
    }
  }

  function publishPresenceNow() {
    if (!currentRoomInfo || !lobbyCh || !lobbySubscribed) return;
    const payload = {
      file: currentRoomInfo.file,
      name: currentRoomInfo.name,
      room: String(currentRoomInfo.room),
      status: currentRoomInfo.status || "대기중",
      count: Number(currentRoomInfo.count) || 1,
      hostNick: currentRoomInfo.nick || "",
      updatedAt: Date.now()
    };
    try { lobbyCh.track(payload); } catch (_) {}
    try { lobbyCh.send({ type: "broadcast", event: "room_pulse", payload }); } catch (_) {}
  }

  function saveActiveRoom(info) {
    if (!info || !info.file || !info.room) return;
    if (info.role) {
      const inferred = normalizeRole(info.role);
      if (inferred !== "none") setRoleView(inferred);
    }
    const clean = {
      file: String(info.file),
      name: String(info.name || info.file.replace(".html", "")),
      room: String(info.room).trim(),
      nick: String(info.nick || localStorage.getItem("partyHubNickname") || ""),
      playerId: String(info.playerId || localStorage.getItem("partyHubPlayerId") || ""),
      role: String(info.role || ""),
      status: String(info.status || "대기중"),
      count: Number(info.count) || 1,
      updatedAt: Date.now()
    };
    currentRoomInfo = clean;
    try { localStorage.setItem(KEY_LAST, JSON.stringify(clean)); } catch (_) {}
    ensureLobbyChannel(null);
    publishPresenceNow();
    if (!heartbeatTimer) {
      heartbeatTimer = setInterval(() => {
        if (currentRoomInfo && document.visibilityState === "visible") {
          currentRoomInfo.updatedAt = Date.now();
          try { localStorage.setItem(KEY_LAST, JSON.stringify(currentRoomInfo)); } catch (_) {}
          publishPresenceNow();
        }
      }, 15000);
    }
  }

  function getResumeParams() {
    try {
      const qs = new URLSearchParams(window.location.search);
      const room = (qs.get("room") || "").trim();
      const resume = qs.get("resume") === "1";
      return { room, resume };
    } catch (_) {
      return { room: "", resume: false };
    }
  }

  function autoResumeIfRequested(opts) {
    if (autoResumeRan) return;
    const { room, resume } = getResumeParams();
    if (!room) return;
    autoResumeRan = true;
    const last = getActiveRoom();
    const run = () => {
      if (typeof opts.onBeforeJoin === "function") {
        try { opts.onBeforeJoin(room, last); } catch (_) {}
      }
      if (opts.nickSel) {
        const nickEl = document.querySelector(opts.nickSel);
        const savedNick = (last && last.nick) || localStorage.getItem("partyHubNickname") || "";
        if (nickEl && !nickEl.value.trim() && savedNick) nickEl.value = savedNick;
      }
      if (opts.inputSel) {
        const inp = document.querySelector(opts.inputSel);
        if (inp) {
          inp.value = room;
          inp.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
      if (resume && opts.btnSel) {
        setTimeout(() => {
          const btn = document.querySelector(opts.btnSel);
          if (btn && !btn.disabled) btn.click();
        }, 380);
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => setTimeout(run, 180));
    } else {
      setTimeout(run, 180);
    }
  }

  function statusBadgeColor(status) {
    if (status === "진행중") return { bg: "rgba(34,197,94,0.18)", bd: "rgba(74,222,128,0.45)", tx: "#86efac" };
    if (status === "종료") return { bg: "rgba(148,163,184,0.18)", bd: "rgba(148,163,184,0.4)", tx: "#cbd5e1" };
    return { bg: "rgba(56,189,248,0.18)", bd: "rgba(125,211,252,0.45)", tx: "#7dd3fc" };
  }

  function timeAgo(ts) {
    const sec = Math.max(0, Math.floor((Date.now() - (ts || 0)) / 1000));
    if (sec < 10) return "방금 전";
    if (sec < 60) return `${sec}초 전`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}분 전`;
    return `${Math.floor(min / 60)}시간 전`;
  }

  function renderHubSections() {
    if (!hubCallbacks) return;
    const { resumeEl, liveEl } = hubCallbacks;
    if (resumeEl) {
      const last = getActiveRoom();
      if (!last) {
        resumeEl.style.display = "none";
        resumeEl.innerHTML = "";
      } else {
        const sc = statusBadgeColor(last.status);
        const href = `./${encodeURIComponent(last.file)}?room=${encodeURIComponent(last.room)}&resume=1&v=20261222l`;
        resumeEl.style.display = "block";
        resumeEl.innerHTML = `
          <div style="background:linear-gradient(135deg,rgba(245,158,11,0.18),rgba(234,88,12,0.12));border:1px solid rgba(251,191,36,0.5);border-radius:16px;padding:12px 14px;margin:10px 0;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
              <span style="font-size:12px;font-weight:900;color:#fde68a;">🔄 내 진행 중 방 — 바로 재접속</span>
              <button type="button" id="phClearLastRoomBtn" style="background:transparent;border:none;color:#cbd5e1;font-size:11px;cursor:pointer;padding:2px 6px;">기록 지우기</button>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <div style="display:flex;flex-direction:column;gap:2px;">
                <div style="font-size:15px;font-weight:900;color:#fff;">
                  ${escHtml(last.name)} <span style="color:#fde047;letter-spacing:0.08em;">#${escHtml(last.room)}</span>
                </div>
                <div style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:#cbd5e1;">
                  <span style="padding:1px 7px;border-radius:999px;font-weight:800;background:${sc.bg};border:1px solid ${sc.bd};color:${sc.tx};">${escHtml(last.status || "진행중")}</span>
                  <span>${escHtml(timeAgo(last.updatedAt))}</span>
                </div>
              </div>
              <a href="${href}" style="text-decoration:none;background:linear-gradient(135deg,#f59e0b,#ea580c);color:#fff;font-size:13px;font-weight:900;padding:9px 14px;border-radius:11px;box-shadow:0 4px 14px rgba(234,88,12,0.35);">▶ 바로 재접속</a>
            </div>
          </div>`;
        const clearBtn = document.getElementById("phClearLastRoomBtn");
        if (clearBtn) {
          clearBtn.onclick = () => { clearActiveRoom(); renderHubSections(); };
        }
      }
    }

    if (liveEl) {
      const now = Date.now();
      const activeList = Object.values(liveRooms)
        .filter((r) => r && r.file && r.room && (now - (r.updatedAt || 0) <= ROOM_TTL_MS))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

      if (activeList.length === 0) {
        liveEl.innerHTML = `
          <div style="background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.22);border-radius:14px;padding:12px 14px;margin:10px 0;">
            <div style="font-size:12px;font-weight:900;color:#cbd5e1;margin-bottom:4px;">🟢 현재 열려 있는 / 플레이 중인 방</div>
            <div style="font-size:11.5px;color:#94a3b8;">현재 실시간으로 열려 있는 방이 없습니다. 게임을 열어 방을 만들면 이곳에 자동 표시됩니다.</div>
          </div>`;
      } else {
        const rows = activeList.map((r) => {
          const sc = statusBadgeColor(r.status);
          const href = `./${encodeURIComponent(r.file)}?room=${encodeURIComponent(r.room)}&resume=1&v=20261222l`;
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 10px;background:rgba(30,41,59,0.72);border:1px solid rgba(148,163,184,0.22);border-radius:11px;">
              <div style="min-width:0;">
                <div style="font-size:13.5px;font-weight:900;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${escHtml(r.name)} <span style="color:#7dd3fc;">#${escHtml(r.room)}</span>
                </div>
                <div style="display:flex;align-items:center;gap:6px;margin-top:2px;font-size:11px;color:#cbd5e1;">
                  <span style="padding:1px 6px;border-radius:999px;font-weight:800;background:${sc.bg};border:1px solid ${sc.bd};color:${sc.tx};">${escHtml(r.status || "대기중")}</span>
                  <span>👥 ${Number(r.count) || 1}명</span>
                  <span style="color:#94a3b8;">${escHtml(timeAgo(r.updatedAt))}</span>
                </div>
              </div>
              <a href="${href}" style="text-decoration:none;flex-shrink:0;background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;font-size:12px;font-weight:900;padding:7px 12px;border-radius:9px;">입장/재접속</a>
            </div>`;
        }).join("");
        liveEl.innerHTML = `
          <div style="background:rgba(15,23,42,0.68);border:1px solid rgba(56,189,248,0.3);border-radius:14px;padding:12px 14px;margin:10px 0;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <span style="font-size:12.5px;font-weight:900;color:#7dd3fc;">🟢 현재 열려 있는 / 플레이 중인 방 (${activeList.length})</span>
              <span style="font-size:10.5px;color:#94a3b8;">실시간 자동 갱신</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:7px;">${rows}</div>
          </div>`;
      }
    }
  }

  function renderHubLobby(opts) {
    const resumeEl = document.getElementById(opts.resumeContainerId);
    const liveEl = document.getElementById(opts.liveContainerId);
    hubCallbacks = { resumeEl, liveEl };
    renderHubSections();
    ensureLobbyChannel(renderHubSections);
    setInterval(renderHubSections, 10000);
    window.addEventListener("pageshow", () => {
      renderHubSections();
      ensureLobbyChannel(renderHubSections);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") renderHubSections();
    });
    window.addEventListener("focus", renderHubSections);
  }

  // Only clear active room record when the user EXPLICITLY clicks exit/hub link
  document.addEventListener("click", (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href*="index.html"]') : null;
    if (!a) return;
    const txt = (a.textContent || "").trim();
    if (/종료|다른 게임|허브/.test(txt)) {
      clearActiveRoom();
    }
  }, true);

  injectRoleCss();

  window.PartyHubSync = {
    saveActiveRoom,
    clearActiveRoom,
    getActiveRoom,
    getResumeParams,
    autoResumeIfRequested,
    renderHubLobby,
    renderHubSections,
    setRoleView,
    getRoleView,
    initRoleSplit
  };
})();
