/* Presentation only. The simulation and its stored identifiers stay in English. */
(() => {
  'use strict';
  const key = 'wk_language_v1';
  const choices = new Set(['en', 'pt-BR']);
  const copies = new WeakMap();
  const attrs = ['title', 'aria-label', 'placeholder', 'alt'];
  const tidy = s => s.trim().replace(/\s+/g, ' ');
  const escape = s => s.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
  const exact = new Map();
  const patterns = [];
  for (const [from, to] of window.WK_PT_BR || []) {
    if (!from.includes('{')) { exact.set(tidy(from), to); continue; }
    const slots = [];
    const parts = tidy(from).split(/(\{\d+\})/);
    const shape = parts.map((part, i) => {
      if (i % 2 === 0) return escape(part);
      slots.push(Number(part.slice(1, -1)));
      return '(.+?)';
    }).join('');
    const letters = from.replace(/\{\d+\}/g, '').length;
    patterns.push({rx: new RegExp('^' + shape + '$', 'u'), slots, to, letters});
  }
  patterns.sort((a, b) => b.letters - a.letters);
  const suggestion = () => /^pt(?:-|$)/i.test(navigator.languages?.[0] || navigator.language || '') ? 'pt-BR' : 'en';
  function readPreference() { try { return localStorage.getItem(key); } catch { return null; } }
  let locale = choices.has(readPreference()) ? readPreference() : suggestion();
  function toPortuguese(source, depth = 0) {
    const s = tidy(source);
    if (/^\d+(?:st|nd|rd|th)$/.test(s)) return s.slice(0, -2) + "º";
    if (/^[WDL](?: [WDL])+$/u.test(s)) return s.replace(/[WDL]/g, c => ({W:'V',D:'E',L:'D'})[c]);
    if (exact.has(s)) return exact.get(s);
    if (depth > 2) return source;
    for (const {rx, slots, to} of patterns) {
      const m = rx.exec(s);
      if (!m) continue;
      return to.replace(/\{(\d+)\}/g, (_, k) => {
        const v = m[slots.indexOf(Number(k)) + 1] || '';
        return v === s ? v : toPortuguese(v, depth + 1);
      });
    }
    return source;
  }
  function translate(source) {
    if (locale !== 'pt-BR' || typeof source !== 'string' || !source.trim()) return source;
    const state = toPortuguese(source);
    if (state === source) return source;
    return source.match(/^\s*/)[0] + state + source.match(/\s*$/)[0];
  }
  function remember(node, attribute, value, set) {
    let record = copies.get(node);
    if (!record) { record = new Map(); copies.set(node, record); }
    const before = record.get(attribute);
    const source = before && before.rendered === value ? before.source : value;
    const rendered = translate(source);
    record.set(attribute, {source, rendered});
    if (rendered !== value) set(rendered);
  }
  const skip = 'script,style,code,noscript,[data-wk-no-localize],[lang="pt-BR"]:not(html)';
  function translateNode(node) {
    if (node.nodeType === 3) {
      if (node.parentElement?.closest(skip) || !node.data.trim()) return;
      remember(node, '#text', node.data, s => { node.data = s; });
    } else if (node.nodeType === 1 && !node.closest(skip)) {
      for (const k of attrs) if (node.hasAttribute(k)) remember(node, k, node.getAttribute(k), s => node.setAttribute(k, s));
    }
  }
  function walk(root) {
    translateNode(root);
    if (root.nodeType !== 1 || root.closest(skip)) return;
    const nodes = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.nodeType === 1 && n.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    for (let n; (n = nodes.nextNode());) translateNode(n);
  }
  let displayTitle;
  function refresh() {
    document.documentElement.lang = locale;
    document.querySelectorAll('[data-wk-language]').forEach(n => { n.value = locale; });
    if (displayTitle) document.title = translate(displayTitle);
    if (document.body) walk(document.body);
  }
  function setLocale(next, persist = true) {
    if (!choices.has(next)) return;
    locale = next;
    if (persist) try { localStorage.setItem(key, next); } catch {}
    refresh();
  }
  window.WKLocale = { get: () => locale, t: translate, set: setLocale };
  function init() {
    displayTitle = document.title;
    refresh();
    document.addEventListener('click', e => {
      const choice=e.target.closest('[data-wk-set-language]');
      if (choice) { setLocale(choice.dataset.wkSetLanguage); document.querySelector('[data-wk-language]')?.focus(); }
    });
    document.addEventListener('change', e => {
      if (e.target.matches('[data-wk-language]')) setLocale(e.target.value);
    });
    new MutationObserver(records => {
      for (const r of records) {
        if (r.type === 'childList') r.addedNodes.forEach(walk);
        else translateNode(r.target);
      }
    }).observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:attrs});
    addEventListener('storage', e => { if (e.key === key) setLocale(choices.has(e.newValue) ? e.newValue : suggestion(), false); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
