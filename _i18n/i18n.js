(() => {
  const COUNTRY_TO_LANG = {
    br: "pt", pt: "pt", ao: "pt", mz: "pt", cv: "pt",
    es: "es", cl: "es", mx: "es", ar: "es", co: "es", pe: "es", uy: "es", ec: "es", ve: "es", cr: "es", pa: "es",
    us: "en", uk: "en", gb: "en", au: "en", nz: "en", ca: "en", ie: "en", ae: "en", sv: "en", sg: "en", za: "en"
  };

  function detectLang() {
    const params = new URLSearchParams(window.location.search);
    const rawLang = (params.get("lang") || "").trim().toLowerCase();
    if (rawLang) {
      if (rawLang.startsWith("es")) return "es";
      if (rawLang.startsWith("en")) return "en";
      if (rawLang.startsWith("pt")) return "pt";
    }
    const rawCountry = (params.get("country") || "").trim().toLowerCase();
    if (rawCountry && COUNTRY_TO_LANG[rawCountry]) {
      return COUNTRY_TO_LANG[rawCountry];
    }
    if (window.__DEMO_LANG && ["pt", "es", "en"].includes(window.__DEMO_LANG)) {
      return window.__DEMO_LANG;
    }
    const navLangs = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language || "pt"];
    for (const l of navLangs) {
      const code = String(l).toLowerCase();
      if (code.startsWith("es")) return "es";
      if (code.startsWith("en")) return "en";
      if (code.startsWith("pt")) return "pt";
    }
    return "pt";
  }

  function getSlug() {
    if (window.__DEMO_DICT_SLUG) return String(window.__DEMO_DICT_SLUG);
    const parts = window.location.pathname.split("/").filter(Boolean);
    const found = parts.find(p => p.startsWith("demo-"));
    if (found) return found;
    return parts.length >= 2 ? parts[parts.length - 2] : "";
  }

  const slug = getSlug();
  if (!slug) return;

  const originalTextNodes = new WeakMap();
  const originalAttrs = new WeakMap();
  const originalTitle = document.title;
  let currentLang = detectLang();
  let dict = null;
  let sortedKeys = { es: [], en: [] };
  let isApplying = false;

  const CURRENCY_MAP = {
    pt: null,
    es: "€ ",
    en: "$ "
  };

  const DYNAMIC_REPLACEMENTS = {
    es: [
      ["Duração média:", "Duración media:"],
      ["Equipe de", "Equipo de"],
      ["profissionais", "profesionales"],
      ["quarto(s)", "habitación(es)"],
      ["banheiro(s)", "baño(s)"],
      ["extra(s) selecionado(s)", "extra(s) seleccionado(s)"],
      ["Plano semanal", "Plan semanal"],
      ["Plano quinzenal", "Plan quincenal"],
      ["Plano avulsa", "Plan único"],
      ["Tempo previsto:", "Tiempo estimado:"],
      ["Prazo / rotina:", "Plazo / rutina:"],
      ["Cronograma médio:", "Cronograma medio:"],
      ["Padrão essencial", "Estándar esencial"],
      ["Padrão arquitetural", "Estándar arquitectónico"],
      ["Padrão assinado", "Alta gama"],
      ["pessoas", "personas"],
      ["pessoa", "persona"],
      ["noites", "noches"],
      ["noite", "noche"],
      ["litros", "litros"],
      ["placas", "paneles"],
      ["anos", "años"],
      ["Olá,", "Hola,"],
      ["Gostaria de verificar horários disponíveis.", "Me gustaría consultar horarios disponibles."],
      ["Quero agendar uma visita técnica.", "Quiero agendar una visita técnica."],
      ["Quero agendar uma avaliação técnica.", "Quiero agendar una evaluación técnica."],
      ["Qual o próximo horário livre?", "¿Cuál es el próximo horario libre?"],
      ["Quero um estudo técnico gratuito.", "Quiero un estudio técnico gratuito."],
      ["Quero orçamento de instalação.", "Quiero presupuesto de instalación."],
      ["Quero agendar medição.", "Quiero agendar medición."],
      ["Quero confirmar disponibilidade.", "Quiero confirmar disponibilidad."],
      ["Quais horários têm livres?", "¿Qué horarios tienen disponibles?"],
      ["Odontologia Digital e Estética", "Odontología Digital y Estética"]
    ],
    en: [
      ["Duração média:", "Average duration:"],
      ["Equipe de", "Team of"],
      ["profissionais", "specialists"],
      ["quarto(s)", "bedroom(s)"],
      ["banheiro(s)", "bathroom(s)"],
      ["extra(s) selecionado(s)", "add-on(s) selected"],
      ["Plano semanal", "Weekly plan"],
      ["Plano quinzenal", "Bi-weekly plan"],
      ["Plano avulsa", "One-time plan"],
      ["Tempo previsto:", "Estimated time:"],
      ["Prazo / rotina:", "Timeline / cadence:"],
      ["Cronograma médio:", "Average timeline:"],
      ["Padrão essencial", "Essential tier"],
      ["Padrão arquitetural", "Architectural tier"],
      ["Padrão assinado", "Bespoke tier"],
      ["pessoas", "people"],
      ["pessoa", "person"],
      ["noites", "nights"],
      ["noite", "night"],
      ["litros", "liters"],
      ["placas", "panels"],
      ["anos", "years"],
      ["Olá,", "Hello,"],
      ["Gostaria de verificar horários disponíveis.", "I would like to check available times."],
      ["Quero agendar uma visita técnica.", "I would like to schedule a site visit."],
      ["Quero agendar uma avaliação técnica.", "I would like to book a technical assessment."],
      ["Qual o próximo horário livre?", "What is your next available slot?"],
      ["Quero um estudo técnico gratuito.", "I would like a free technical study."],
      ["Quero orçamento de instalação.", "I would like an installation quote."],
      ["Quero agendar medição.", "I would like to schedule a measurement."],
      ["Quero confirmar disponibilidade.", "I would like to confirm availability."],
      ["Quais horários têm livres?", "What time slots are available?"],
      ["Odontologia Digital e Estética", "Digital & Aesthetic Dentistry"]
    ]
  };

  function translateString(str, lang) {
    if (!str || lang === "pt" || !dict || !dict[lang]) return str;
    const map = dict[lang];
    const trimmed = str.trim();
    if (!trimmed) return str;

    const lead = str.match(/^\s*/)[0];
    const trail = str.match(/\s*$/)[0];

    if (Object.prototype.hasOwnProperty.call(map, trimmed)) {
      return lead + map[trimmed] + trail;
    }

    let out = trimmed;
    const keys = sortedKeys[lang];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k.length < 3) continue;
      if (out.includes(k)) {
        out = out.split(k).join(map[k]);
      }
    }
    const dyn = DYNAMIC_REPLACEMENTS[lang];
    if (dyn) {
      for (let i = 0; i < dyn.length; i++) {
        if (out.includes(dyn[i][0])) {
          out = out.split(dyn[i][0]).join(dyn[i][1]);
        }
      }
    }
    if (CURRENCY_MAP[lang] && out.includes("R$ ")) {
      out = out.split("R$ ").join(CURRENCY_MAP[lang]);
    }
    if (window.__DEMO_CLIENT_REPLACEMENTS && Array.isArray(window.__DEMO_CLIENT_REPLACEMENTS)) {
      for (let i = 0; i < window.__DEMO_CLIENT_REPLACEMENTS.length; i++) {
        const [find, rep] = window.__DEMO_CLIENT_REPLACEMENTS[i];
        if (find && out.includes(find)) out = out.split(find).join(rep);
      }
    }
    return lead + out + trail;
  }

  function translateWhatsAppHref(href, lang) {
    if (!href || !href.includes("wa.me/") || !href.includes("text=")) return href;
    if (lang === "pt" || !dict || !dict[lang]) return href;
    try {
      const url = new URL(href);
      const txt = url.searchParams.get("text");
      if (!txt) return href;
      const tr = translateString(txt, lang);
      url.searchParams.set("text", tr);
      return url.toString();
    } catch {
      return href;
    }
  }

  function processElement(root, lang) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return NodeFilter.FILTER_REJECT;
        if (p.closest("#demoLangSwitcher")) return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    let node;
    while ((node = walker.nextNode())) {
      let base = originalTextNodes.get(node);
      if (base === undefined) {
        base = node.nodeValue;
        originalTextNodes.set(node, base);
      }
      const next = lang === "pt" ? base : translateString(base, lang);
      if (node.nodeValue !== next) node.nodeValue = next;
    }

    const attrEls = root.querySelectorAll
      ? root.querySelectorAll("[placeholder],[aria-label],[alt],a[href*='wa.me/']")
      : [];
    attrEls.forEach(el => {
      if (el.closest("#demoLangSwitcher")) return;
      let saved = originalAttrs.get(el);
      if (!saved) {
        saved = {};
        if (el.hasAttribute("placeholder")) saved.placeholder = el.getAttribute("placeholder");
        if (el.hasAttribute("aria-label")) saved["aria-label"] = el.getAttribute("aria-label");
        if (el.hasAttribute("alt")) saved.alt = el.getAttribute("alt");
        if (el.tagName === "A" && el.getAttribute("href")?.includes("wa.me/")) saved.href = el.getAttribute("href");
        originalAttrs.set(el, saved);
      }
      Object.keys(saved).forEach(attr => {
        const origVal = saved[attr];
        const nextVal = attr === "href"
          ? translateWhatsAppHref(origVal, lang)
          : (lang === "pt" ? origVal : translateString(origVal, lang));
        if (el.getAttribute(attr) !== nextVal) el.setAttribute(attr, nextVal);
      });
    });
  }

  function applyLang(lang, updateUrl = false) {
    currentLang = lang;
    isApplying = true;
    document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
    document.title = lang === "pt" ? originalTitle : translateString(originalTitle, lang);
    processElement(document.body, lang);

    document.querySelectorAll("#demoLangSwitcher button[data-lang]").forEach(btn => {
      const active = btn.dataset.lang === lang;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.style.background = active ? "#ffffff" : "transparent";
      btn.style.color = active ? "#11161C" : "rgba(255,255,255,0.82)";
      btn.style.fontWeight = active ? "700" : "500";
    });

    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", lang);
      window.history.replaceState({}, "", url.toString());
    }
    setTimeout(() => { isApplying = false; }, 0);
  }

  function mountSwitcher() {
    if (document.getElementById("demoLangSwitcher")) return;
    const wrap = document.createElement("div");
    wrap.id = "demoLangSwitcher";
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", "Language selector");
    wrap.style.cssText = [
      "position:fixed",
      "left:16px",
      "bottom:16px",
      "z-index:9999",
      "display:inline-flex",
      "align-items:center",
      "gap:2px",
      "padding:4px",
      "border-radius:999px",
      "background:rgba(17,22,28,0.86)",
      "backdrop-filter:blur(10px)",
      "-webkit-backdrop-filter:blur(10px)",
      "border:1px solid rgba(255,255,255,0.18)",
      "box-shadow:0 8px 24px rgba(0,0,0,0.28)",
      "font-family:system-ui,-apple-system,sans-serif"
    ].join(";");

    ["pt", "es", "en"].forEach(code => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.lang = code;
      btn.textContent = code.toUpperCase();
      btn.style.cssText = [
        "border:none",
        "border-radius:999px",
        "padding:6px 10px",
        "font-size:11px",
        "letter-spacing:0.06em",
        "cursor:pointer",
        "transition:background-color 0.2s ease,color 0.2s ease",
        "background:transparent",
        "color:rgba(255,255,255,0.82)"
      ].join(";");
      btn.addEventListener("click", () => applyLang(code, true));
      wrap.appendChild(btn);
    });

    document.body.appendChild(wrap);
  }

  function observeDynamicUpdates() {
    const mo = new MutationObserver(mutations => {
      if (isApplying || currentLang === "pt" || !dict) return;
      isApplying = true;
      for (const m of mutations) {
        if (m.type === "characterData" && m.target && !m.target.parentElement?.closest("#demoLangSwitcher")) {
          const val = m.target.nodeValue;
          if (val && val.trim()) {
            const tr = translateString(val, currentLang);
            if (tr !== val) {
              originalTextNodes.set(m.target, val);
              m.target.nodeValue = tr;
            }
          }
        } else if (m.type === "childList" && m.addedNodes.length) {
          m.addedNodes.forEach(n => {
            if (n.nodeType === 1 && !n.closest?.("#demoLangSwitcher")) {
              processElement(n, currentLang);
            } else if (n.nodeType === 3 && n.nodeValue?.trim() && !n.parentElement?.closest("#demoLangSwitcher")) {
              const val = n.nodeValue;
              const tr = translateString(val, currentLang);
              if (tr !== val) {
                originalTextNodes.set(n, val);
                n.nodeValue = tr;
              }
            }
          });
        }
      }
      setTimeout(() => { isApplying = false; }, 0);
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function syncDemoBannerOffset() {
    const bar = document.querySelector(".demo-bar, .demo-banner, .demo-strip");
    const hdr = document.querySelector("header");
    if (!bar || !hdr) return;
    const cs = window.getComputedStyle(hdr);
    if (cs.position !== "fixed") return;
    const update = () => {
      const h = bar.getBoundingClientRect().height;
      const offset = Math.max(0, Math.round(h - window.scrollY));
      hdr.style.top = `${offset}px`;
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  function boot() {
    syncDemoBannerOffset();
    mountSwitcher();
    const s = document.createElement("script");
    s.src = `../_i18n/dict/${slug}.js`;
    s.onload = () => {
      if (window.DEMO_DICT && window.DEMO_DICT[slug]) {
        dict = window.DEMO_DICT[slug];
        sortedKeys.es = Object.keys(dict.es || {}).sort((a, b) => b.length - a.length);
        sortedKeys.en = Object.keys(dict.en || {}).sort((a, b) => b.length - a.length);
        applyLang(currentLang, false);
        syncDemoBannerOffset();
        observeDynamicUpdates();
      }
    };
    document.head.appendChild(s);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
