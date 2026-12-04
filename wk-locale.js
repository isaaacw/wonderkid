/* Presentation only. The simulation and its stored identifiers stay in English. */
(() => {
  'use strict';
  const key = 'wk_language_v1';
  const locales = Object.freeze({
    en: {},
    'pt-BR': {global:'WK_PT_BR', path:'wk-pt-br.js', ordinal:'º', results:{W:'V',D:'E',L:'D'}},
    es: {global:'WK_ES', path:'wk-es.js', ordinal:'º', results:{W:'V',D:'E',L:'D'}},
    fr: {global:'WK_FR', path:'wk-fr.js', ordinal:'e', results:{W:'V',D:'N',L:'D'}},
    de: {global:'WK_DE', path:'wk-de.js', ordinal:'.', results:{W:'S',D:'U',L:'N'}}
  });
  const supports = value => Object.hasOwn(locales,value);
  const sourceUrl = document.currentScript?.src || document.baseURI;
  const waiting = new Map();
  const compiled = new Map();
  const copies = new WeakMap();
  const attrs = ['title', 'aria-label', 'placeholder', 'alt'];
  const tidy = s => s.trim().replace(/\s+/g, ' ');
  const escape = s => s.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
  function compile(which) {
    if (compiled.has(which)) return compiled.get(which);
    const exact = new Map(), patterns = [];
    for (const [from, to] of window[locales[which].global] || []) {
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
    const result={exact,patterns}; compiled.set(which,result); return result;
  }
  const suggestion = () => {
    const bare=(navigator.languages?.[0] || navigator.language || 'en').toLowerCase().split('-')[0];
    return bare==='pt'?'pt-BR':supports(bare)?bare:'en';
  };
  function readPreference() { try { return localStorage.getItem(key); } catch { return null; } }
  const initial = supports(readPreference()) ? readPreference() : suggestion();
  let locale = locales[initial].global && !window[locales[initial].global] ? 'en' : initial;
  let requestId = 0;
  let requested = initial;
  function localize(source, depth = 0) {
    const {exact,patterns}=compile(locale);
    const s = tidy(source);
    if (/^\d+(?:st|nd|rd|th)$/.test(s)) {
      const number=s.slice(0,-2);
      return number+(locale==='fr'&&number==='1'?'er':locales[locale].ordinal);
    }
    if (/^[WDL](?: [WDL])+$/u.test(s)) return s.replace(/[WDL]/g, c => locales[locale].results[c]);
    if (exact.has(s)) return exact.get(s);
    if (depth > 2) return source;
    for (const {rx, slots, to} of patterns) {
      const m = rx.exec(s);
      if (!m) continue;
      return to.replace(/\{(\d+)\}/g, (_, k) => {
        const v = m[slots.indexOf(Number(k)) + 1] || '';
        return v === s ? v : localize(v, depth + 1);
      });
    }
    return source;
  }
  function translate(source) {
    if (locale === 'en' || typeof source !== 'string' || !source.trim()) return source;
    const state = localize(source);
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
    window.WKAnalytics?.language();
  }
  function loadPack(next) {
    const spec=locales[next];
    if (!spec.global || window[spec.global]) return null;
    if (!waiting.has(next)) {
      const task=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=new URL(spec.path,sourceUrl).href;
        script.onload=()=>window[spec.global]?resolve():reject();
        script.onerror=()=>reject();
        document.head.appendChild(script);
      }).finally(()=>waiting.delete(next));
      waiting.set(next,task);
    }
    return waiting.get(next);
  }
  function setLocale(next, persist = true) {
    if (!supports(next)) return;
    const id=++requestId;
    requested=next;
    const apply=()=>{
      if(id!==requestId)return;
      locale=next;
      document.querySelectorAll("[data-wk-load-error]").forEach(el=>el.remove());
      if (persist) try { localStorage.setItem(key,next); } catch {}
      refresh();
    };
    const pending=loadPack(next);
    if (!pending) { apply(); return; }
    return pending.then(apply,()=>{
      if(id!==requestId)return;
      requested=locale;
      refresh();
      if(persist) {
        const msg=document.createElement('span');
        msg.setAttribute('role','status');
        msg.setAttribute('data-wk-load-error','');
        msg.textContent='Could not load that language. Please try again.';
        const control=document.querySelector('[data-wk-language]');
        control?.parentElement.querySelector('[data-wk-load-error]')?.remove();
        control?.after(msg);
      }
    });
  }
  window.WKLocale = { get: () => locale, preferred: () => requested, t: translate, set: setLocale };
  function init() {
    displayTitle = document.title;
    refresh();
    if (initial!==locale) setLocale(initial,false);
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
    addEventListener('storage', e => { if (e.key === key) setLocale(supports(e.newValue) ? e.newValue : suggestion(), false); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
