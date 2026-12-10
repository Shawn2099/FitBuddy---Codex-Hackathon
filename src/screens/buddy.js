// Buddy tab: every accountability feature in one place (call, promises, partner, notifications, quick log).
import { $, $$ } from "../ui/html.js";
import { view, syncSelected } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import { openQuickLog } from "../ui/quicklog.js";
import { tabBar, topBar, toast } from "../ui/shell.js";
import tpl from "../templates/buddy.tpl?raw";
import * as store from "../store.js";
import { DEFAULT_CALL_TIME, pushSupported, setBuddyNotification, subscribeCall, testCall, unsubscribeCall } from "../notify.js";
import { listPromises, promiseSummary } from "../state/promises.js";
import { clock12, nextCallLabel } from "../state/callLabel.js";
import { createInvite, getPartner, onPartner, partnerLine, pollInbox, revokeInvite } from "../partner.js";

const sigOf = (p) => JSON.stringify([p.active, p.openedAt, p.partnerName, p.recent.map((n) => n.id)]);

export function render(app) {
  let sig = "";
  const draw = () => {
    sig = sigOf(getPartner());
    drawBuddy(app, draw);
  };
  draw();
  pollInbox();
  return onPartner((p) => sigOf(p) !== sig && draw());
}

const ago = (at) => {
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

function partnerData() {
  const p = getPartner();
  const status = p.partnerName ? `${p.partnerName} is watching your progress` : p.openedAt ? "Your friend opened the link" : "Link ready. Waiting for your friend to open it.";
  return {
    partnerOn: p.active,
    partnerStatus: status,
    notes: p.recent.slice(0, 5).map((n) => ({ emoji: n.kind === "cheer" ? "🎉" : n.kind === "nudge" ? "👊" : "💬", line: partnerLine(n), ago: ago(n.at) })),
  };
}

const STATUS = {
  open: { icon: "schedule", tone: "text-primary", label: (p) => `Due ${new Date(p.due).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}` },
  kept: { icon: "check_circle", tone: "text-teal", label: () => "Kept" },
  broken: { icon: "cancel", tone: "text-error", label: () => "Missed" },
};

function promiseRows(list) {
  const order = { open: 0, broken: 1, kept: 2 };
  return [...list]
    .sort((a, b) => order[a.status] - order[b.status] || new Date(b.madeAt) - new Date(a.madeAt))
    .slice(0, 8)
    .map((p) => {
      const s = STATUS[p.status] ?? STATUS.open;
      return { text: p.text, status: p.status, icon: s.icon, tone: s.tone, label: s.label(p) };
    });
}

function drawBuddy(app, redraw) {
  const st = store.get().settings ?? {};
  const callTime = st.callTime || DEFAULT_CALL_TIME;
  const list = listPromises();
  const rows = promiseRows(list);
  view(app, tpl, {
    topbar: topBar(),
    tabbar: tabBar("buddy"),
    photo: buddyPhoto(),
    status: nextCallLabel(!!st.buddyCall, callTime),
    promises: rows,
    hasPromises: rows.length > 0,
    promiseSummary: list.length ? promiseSummary() : `Say it, then do it. Calls at ${clock12(callTime)}.`,
    buddyCall: !!st.buddyCall,
    buddyNotify: !!st.buddyNotify,
    callTime,
    ...partnerData(),
  });
  wireBuddy(app, redraw);
}

function wireBuddy(app, redraw) {
  const setSettings = (patch) => store.update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const refreshStatus = () => {
    const cur = store.get().settings ?? {};
    $("[data-call-status]", app).textContent = nextCallLabel(!!cur.buddyCall, cur.callTime || DEFAULT_CALL_TIME);
  };

  $("[data-call-now]", app).onclick = () => (location.hash = "#/call");
  $("[data-future]", app).onclick = () => (location.hash = "#/future");
  $("[data-coach]", app).onclick = () => (location.hash = "#/coach");
  $("[data-snap]", app).onclick = () => (location.hash = "#/snap");
  $("[data-log-something]", app).onclick = () => openQuickLog(() => {});

  const timeInput = $("[data-call-time]", app);
  $$("[data-toggle]", app).forEach((b) => {
    b.onclick = async () => {
      const on = b.dataset.sel !== "true";
      const set = (v) => {
        b.dataset.sel = String(v);
        b.setAttribute("aria-checked", String(v));
        syncSelected(b.parentElement);
      };
      if (b.dataset.toggle === "buddyNotify") {
        const ok = await setBuddyNotification(on);
        set(on ? ok : false);
        if (on && !ok) toast("Allow notifications (and open the https link) to use this", { iconName: "notifications_off" });
        return;
      }
      const time = timeInput.value || DEFAULT_CALL_TIME;
      const ok = on ? await subscribeCall(time) : (await unsubscribeCall(), false);
      set(ok);
      setSettings({ buddyCall: ok, callTime: time });
      refreshStatus();
      if (on && !ok) toast(pushSupported() ? "Allow notifications (and use the https link) for buddy calls" : "This browser can't take buddy calls. Try the installed app.", { iconName: "notifications_off" });
    };
  });
  timeInput.onchange = async () => {
    const time = timeInput.value || DEFAULT_CALL_TIME;
    setSettings({ callTime: time });
    if (store.get().settings?.buddyCall) await subscribeCall(time);
    refreshStatus();
  };
  $("[data-call-test]", app).onclick = async () => {
    if (!store.get().settings?.buddyCall) return toast("Turn on the daily call first", { iconName: "call" });
    const ok = await testCall();
    toast(ok ? "Ringing in 5 seconds..." : "Could not reach the server", { iconName: "call" });
  };

  wirePartner(app, redraw);
}

function wirePartner(app, redraw) {
  const fail = () => toast("Couldn't reach the server. Try again?", { iconName: "info" });
  const invite = $("[data-partner-invite]", app);
  if (invite) {
    invite.onclick = async () => {
      invite.disabled = true;
      try {
        await shareLink(await createInvite());
      } catch {
        fail();
      }
      redraw();
    };
  }
  const link = () => getPartner().url;
  const share = $("[data-partner-share]", app);
  if (share) share.onclick = () => shareLink(link());
  const copy = $("[data-partner-copy]", app);
  if (copy) copy.onclick = () => copyLink(link());
  const stop = $("[data-partner-stop]", app);
  if (stop) {
    stop.onclick = async () => {
      try {
        await revokeInvite();
        toast("Sharing stopped. The old link no longer works.", { iconName: "lock" });
      } catch {
        fail();
      }
      redraw();
    };
  }
}

async function copyLink(url) {
  try {
    await navigator.clipboard.writeText(url);
    toast("Link copied", { iconName: "content_copy" });
  } catch {
    window.prompt("Copy this link", url);
  }
}

async function shareLink(url) {
  if (!url) return;
  if (navigator.share) {
    try {
      await navigator.share({ title: "Be my FitBuddy partner", text: "Keep me honest on FitBuddy. No app needed:", url });
      return;
    } catch (e) {
      if (e?.name === "AbortError") return;
    }
  }
  copyLink(url);
}
