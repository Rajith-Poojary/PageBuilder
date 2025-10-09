// js/plans/loader.js
// Robust dynamic import that is always relative to THIS file.
export async function loadMonthlyPlan(topic, month) {
  // resolves to /js/plans/<topic>/month<month>.js no matter where we're hosted
  const url = new URL(`./${topic}/month${month}.js`, import.meta.url).href;

  try {
    const mod = await import(/* webpackIgnore: true */ url);
    if (mod && Array.isArray(mod.default)) return mod.default;
    console.warn(`Plan module loaded but no default array: ${url}`);
    return [];
  } catch (err) {
    console.warn(`Plan load failed: ${url}`, err);
    return [];
  }
}
