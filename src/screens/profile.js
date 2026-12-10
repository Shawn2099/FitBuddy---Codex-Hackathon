// Profile: selfie, level, stat grid, this week's reps chart, badges (Stitch template).
import { $ } from "../ui/html.js";
import { view } from "../ui/tpl.js";
import { buddyPhoto } from "../ui/buddy.js";
import { tabBar } from "../ui/shell.js";
import tpl from "../templates/profile.tpl?raw";
import * as store from "../store.js";
import { BADGES, earnedBadges } from "../state/badges.js";
import { createInvite, getPartner, onPartner, partnerLine, pollInbox, revokeInvite } from "../partner.js";
import { toast } from "../ui/shell.js";

export function render(app) {
  let sig = "";
  const draw = () => {
    const p = getPartner();
    sig = JSON.stringify([p.active, p.openedAt, p.partnerName, p.recent.map((n) => n.id)]);
    drawProfile(app);
  };
  draw();
  pollInbox();
  return onPartner((p) => JSON.stringify([p.active, p.openedAt, p.partnerName, p.recent.map((n) => n.id)]) !== sig && draw());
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

function drawProfile(app) {
  const s = store.get();
  const p = s.profile;
  const level = store.progress.levelFor(s.xp);
  const earned = earnedBadges(s);
  const week = lastSevenDays(s);
  const maxReps = Math.max(10, ...week.map((d) => d.reps));
  const totalReps = Object.values(s.days).reduce((a, d) => a + d.reps, 0);
  const weekReps = week.reduce((a, d) => a + d.reps, 0);
  const weekClean = week.reduce((a, d) => a + d.clean, 0);
  const bars = week.map((d, i) => {
    const h = d.reps ? Math.max(8, Math.round((d.reps / maxReps) * 95)) : 4;
    return { ...d, h, x: 20 + i * 40, y: (114 * (1 - h / 100) + 2).toFixed(0) };
  });
  const joined = p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "today";

  view(app, tpl, {
    tabbar: tabBar("profile"),
    streak: s.streak,
    xp: s.xp.toLocaleString("en-IN"),
    hearts: `${store.progress.hearts(s.hp)}/5`,
    photo: buddyPhoto(),
    name: p.name,
    level,
    joined,
    totalReps,
    form: weekReps ? Math.round((weekClean / weekReps) * 100) : 0,
    line: bars.map((b) => `${b.x},${b.y}`).join(" "),
    dots: bars,
    week: bars,
    earnedCount: earned.size,
    badgeCount: BADGES.length,
    ...partnerData(),
    badges: BADGES.map((b) => ({ ...b, earned: earned.has(b.id), icon: earned.has(b.id) ? b.icon : "lock" })),
  });
  $("[data-settings]", app).onclick = () => (location.hash = "#/settings");
  wirePartner(app, () => drawProfile(app));
}

function lastSevenDays(s) {
  const labels = ["S", "M", "T", "W", "T", "F", "S"];
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const day = s.days[store.progress.dayKey(d)];
    out.push({ label: labels[d.getDay()], reps: day?.reps ?? 0, clean: day?.cleanReps ?? 0, today: i === 0 });
  }
  return out;
}
