// Meals the user logged from the photo snap, kept on this device only.
const KEY = "fitbuddy:meals";
const MAX = 200;

export function loadMeals() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** @param {{at?:number, items:object[], total_kcal:number, protein_g:number, photoThumb?:string, kind?:string, verdict?:string}} meal */
export function addMeal(meal) {
  const entry = { at: Date.now(), ...meal };
  const list = [...loadMeals(), entry].slice(-MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage full: keep the newest ten, thumbnails dropped from older ones.
    const slim = list.slice(-10).map((m, i, a) => (i < a.length - 1 ? { ...m, photoThumb: "" } : m));
    localStorage.setItem(KEY, JSON.stringify(slim));
  }
  return entry;
}

export function mealsOn(date = new Date(), list = loadMeals()) {
  const d = new Date(date);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return list.filter((m) => m.at >= start && m.at < start + 86400000);
}

export const todayMeals = () => mealsOn(new Date());

export const totalKcal = (meals) => meals.reduce((s, m) => s + (m.total_kcal ?? 0), 0);
