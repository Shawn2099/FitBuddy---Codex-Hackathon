import { describe, expect, it } from "vitest";
import { renderTpl } from "../src/ui/tpl.js";

describe("renderTpl", () => {
  it("escapes values and keeps raw ones", () => {
    expect(renderTpl("<p>{{name}}</p>{{{html}}}", { name: "<b>x</b>", html: "<i>ok</i>" })).toBe(
      "<p>&lt;b&gt;x&lt;/b&gt;</p><i>ok</i>",
    );
  });
  it("repeats each blocks with item scope and parent fallback", () => {
    const t = "<ul><!--each:items--><li>{{label}} {{unit}} {{$index}}</li><!--/each:items--></ul>";
    expect(renderTpl(t, { unit: "x", items: [{ label: "a" }, { label: "b", unit: "y" }] })).toBe(
      "<ul><li>a x 0</li><li>b y 1</li></ul>",
    );
  });
  it("handles if/unless and nesting", () => {
    const t = "<!--if:a--><!--each:xs-->{{v}}<!--unless:v-->none<!--/unless:v--><!--/each:xs--><!--/if:a-->";
    expect(renderTpl(t, { a: true, xs: [{ v: 1 }, { v: 0 }] })).toBe("10none");
    expect(renderTpl(t, { a: false, xs: [{ v: 1 }] })).toBe("");
  });
  it("supports dotted paths and missing values", () => {
    expect(renderTpl("{{a.b}}-{{nope}}", { a: { b: 2 } })).toBe("2-");
  });
});
