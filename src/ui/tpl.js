// Minimal templating for the Stitch HTML templates in src/templates.
//   {{path}}    escaped value (dotted paths allowed)
//   {{{path}}}  raw HTML
//   <!--each:list--> ... <!--/each:list-->     repeat for each item; item fields shadow outer ones
//   <!--if:path--> ... <!--/if:path-->          keep when truthy
//   <!--unless:path--> ... <!--/unless:path-->  keep when falsy
import { esc, str } from "./html.js";

function lookup(scope, path) {
  return path.split(".").reduce((v, k) => (v == null ? undefined : v[k]), scope);
}

const BLOCK = /<!--(each|if|unless):([\w.]+)-->([\s\S]*?)<!--\/\1:\2-->/;

export function renderTpl(tpl, data) {
  let out = tpl;
  // Resolve blocks outermost-first, one at a time, so nesting works.
  for (let m = out.match(BLOCK); m; m = out.match(BLOCK)) {
    const [whole, kind, path, inner] = m;
    const value = lookup(data, path);
    const keep = kind === "if" ? Boolean(value) : !value;
    const rendered =
      kind === "each"
        ? (value ?? []).map((item, index) => renderTpl(inner, { ...data, ...item, $index: index })).join("")
        : keep
          ? renderTpl(inner, data)
          : "";
    out = out.slice(0, m.index) + rendered + out.slice(m.index + whole.length);
  }
  return out
    .replace(/\{\{\{\s*([\w.$]+)\s*\}\}\}/g, (_, p) => str(lookup(data, p)))
    .replace(/\{\{\s*([\w.$]+)\s*\}\}/g, (_, p) => esc(lookup(data, p) ?? ""));
}

/** Apply Stitch's selected/unselected classes from data-sel="true|false" (set by templates or code). */
export function syncSelected(root) {
  for (const el of root.querySelectorAll("[data-on]")) {
    const owner = el.closest("[data-sel]");
    if (!owner) continue;
    const on = owner.dataset.sel === "true";
    el.className = on ? el.dataset.on : el.dataset.off;
  }
  for (const el of root.querySelectorAll("button[data-sel]")) el.setAttribute("aria-pressed", el.dataset.sel);
  for (const el of root.querySelectorAll("a[data-sel]")) {
    if (el.dataset.sel === "true") el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  }
}

/** Mark one element of a group as selected and restyle the group. */
export function select(group, chosen) {
  for (const el of group) el.dataset.sel = String(el === chosen);
  syncSelected(chosen.parentElement ?? chosen);
}

/** Render a template into el and apply selection classes. */
export function view(el, tpl, data) {
  el.innerHTML = renderTpl(tpl, data);
  syncSelected(el);
  return el;
}
