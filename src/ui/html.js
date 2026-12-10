// Tiny templating: tagged template that escapes interpolations unless wrapped in raw().

const RAW = Symbol("raw");

export function raw(str) {
  return { [RAW]: String(str) };
}

export function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function render(value) {
  if (value == null || value === false) return "";
  if (Array.isArray(value)) return value.map(render).join("");
  if (typeof value === "object" && RAW in value) return value[RAW];
  return esc(value);
}

/** html`<p>${userText}</p>` escapes userText; nested html`` results and raw() pass through. */
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => {
    out += render(v) + strings[i + 1];
  });
  return raw(out);
}

/** Plain string from a raw()/html`` value or anything else. */
export function str(value) {
  return value && typeof value === "object" && RAW in value ? value[RAW] : String(value ?? "");
}

export function mount(el, template) {
  el.innerHTML = template[RAW];
  return el;
}

export const icon = (name, cls = "") => html`<span class="material-symbols-outlined ${cls}" aria-hidden="true">${name}</span>`;

export function $(sel, root = document) {
  return root.querySelector(sel);
}

export function $$(sel, root = document) {
  return [...root.querySelectorAll(sel)];
}
