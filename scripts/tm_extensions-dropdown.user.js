// ==UserScript==
// @name         Extensions Dropdown for CDVR WebUI
// @namespace    local
// @version      2026.12.11.0241
// @description  Adds an Extensions menu with container tools (live status detection); opens WebUIs in the page, Alt+click replaces the page, Ctrl+click opens a new tab
// @author       bnhf
// @match        http*://*/admin/*
// @match        http*://*/admin
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @connect      ${PORTAINER_HOST}
// ==/UserScript==
/* eslint-disable no-multi-spaces */

(() => {
  "use strict";

  // ============================================================
  // CONFIGURATION
  // ============================================================

  const NAV_ITEM_ID = "tm-extensions-nav-item";
  const TOGGLE_ID   = "tm-extensions-nav-dropdown";
  const MENU_ID     = "tm-extensions-dropdown-menu";

  // OliveTin base URL for API calls
  const OLIVETIN_BASE = "http://${PORTAINER_HOST}:1337";
  const EXTENSIONS_HOST = "${PORTAINER_HOST}";

  // Extension definitions with id (must match listactivewebuis output) and default port
  const extensions = [
    { id: "adbtuner", label: "ADBTuner", defaultPort: "5592" },
    { id: "ah4c", label: "ah4c", defaultPort: "7654" },
    { id: "channels-collection-manager", label: "Channels-Collection-Manager", defaultPort: "5000" },
    { id: "channels-manager", label: "Channels-Manager", defaultPort: "8090" },
    { id: "eplustv", label: "EPlusTV", defaultPort: "8000" },
    { id: "espn4cc4c", label: "ESPNcc4c", defaultPort: "8094" },
    { id: "fastchannels", label: "FastChannels", defaultPort: "5523" },
    { id: "filebot", label: "FileBot", defaultPort: "5800" },
    { id: "frndlytv-for-channels", label: "FrndlyTV-for-Channels", defaultPort: "80" },
    { id: "fruitdeeplinks", label: "FruitDeepLinks", defaultPort: "6655" },
    { id: "mediainfo", label: "MediaInfo", defaultPort: "5800" },
    { id: "mlbserver", label: "mlbserver", defaultPort: "9999" },
    { id: "olivetin", label: "OliveTin-for-Channels", defaultPort: "1337" },
    { id: "organizr", label: "Organizr", defaultPort: "80" },
    { id: "plex-for-channels", label: "Plex-for-Channels", defaultPort: "7777" },
    { id: "pluto-for-channels", label: "Pluto-for-Channels", defaultPort: "7777" },
    { id: "portainer-ce", label: "Portainer", defaultPort: "9000" },
    { id: "prismcast", label: "PrismCast", defaultPort: "5589" },
    { id: "channels-remote-plus", label: "Remote+", defaultPort: "5000" },
    { id: "roku-ecp-tuner", label: "Roku Tuner Bridge", defaultPort: "5000" },
    { id: "samsung-tvplus-for-channels", label: "Samsung-TVPlus-for-Channels", defaultPort: "80" },
    { id: "stream-link-manager-for-channels", label: "Streamlink-Manager-for-Channels", defaultPort: "5000" },
    { id: "tubi-for-channels", label: "Tubi-for-Channels", defaultPort: "7777" },
    { id: "tv-logo-manager", label: "TV Logo Manager", defaultPort: "8084" },
    { id: "vlc-bridge-fubo", label: "VLC-Bridge-Fubo", defaultPort: "7777" },
    { id: "vlc-bridge-pbs", label: "VLC-Bridge-PBS", defaultPort: "7777" },
    { id: "vlc-bridge-uk", label: "VLC-Bridge-UK", defaultPort: "7777" },
    { id: "ws-scrcpy", label: "ws-scrcpy", defaultPort: "8000" },
  ];

  // ============================================================
  // API FUNCTIONS
  // ============================================================

  // Fetch active WebUIs from OliveTin API
  // Returns a Map of id -> port (e.g., { "portainer": "9000", "olivetin": "1337" })
  async function fetchActiveWebUIs() {
    return new Promise((resolve) => {
      GM_xmlhttpRequest({
        method: "GET",
        url: `${OLIVETIN_BASE}/api/StartActionByGetAndWait/listactivewebuis`,
        timeout: 5000,
        onload: (resp) => {
          if (resp.status >= 200 && resp.status < 300) {
            try {
              const obj = JSON.parse(resp.responseText);
              const output = obj?.logEntry?.output ?? "";
              // Parse space-separated id:port pairs
              const activeMap = new Map();
              const pairs = output.trim().split(/\s+/).filter(s => s.length > 0);
              for (const pair of pairs) {
                const colonIndex = pair.indexOf(":");
                if (colonIndex > 0) {
                  const id = pair.substring(0, colonIndex);
                  const port = pair.substring(colonIndex + 1);
                  activeMap.set(id, port);
                }
              }
              resolve(activeMap);
            } catch {
              resolve(new Map());
            }
          } else {
            resolve(new Map());
          }
        },
        onerror: () => resolve(new Map()),
        ontimeout: () => resolve(new Map()),
      });
    });
  }

  // Update extension menu items with live status and ports
  function updateExtensionIndicators(menu, activeMap) {
    menu.querySelectorAll(".dropdown-item[data-extension-id]").forEach(item => {
      const extId = item.dataset.extensionId;
      const label = item.dataset.extensionLabel;
      const defaultPort = item.dataset.defaultPort;
      const isActive = activeMap.has(extId);
      const port = isActive ? activeMap.get(extId) : defaultPort;
      const href = `http://${EXTENSIONS_HOST}:${port}`;

      // Store the computed href for click handling
      item.dataset.href = href;

      if (isActive) {
        item.innerHTML = `<span style="color: #4CAF50; margin-right: 6px;">●</span><span style="color: #fff;">${label}</span>`;
        item.title = `Running - ${href} (Ctrl+click for new tab)`;
        item.style.opacity = "1";
      } else {
        item.innerHTML = `<span style="color: #999; margin-right: 6px;">○</span><span style="color: rgba(255,255,255,0.6);">${label}</span>`;
        item.title = `Not detected - default port ${defaultPort}`;
        item.style.opacity = "0.6";
      }
    });
  }

  // ============================================================
  // MENU HELPERS
  // ============================================================

  function isOpen(wrapper, menu) {
    return wrapper.classList.contains("show") || menu.classList.contains("show");
  }

  function setOpen(wrapper, toggle, menu, open) {
    wrapper.classList.toggle("show", open);
    menu.classList.toggle("show", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  function closeAllExcept(exceptWrapperId) {
    document.querySelectorAll(".nav-item.dropdown").forEach(w => {
      const menu = w.querySelector(":scope > .dropdown-menu");
      const toggle = w.querySelector(":scope > .nav-link.dropdown-toggle");
      if (!menu || !toggle) return;

      if (w.id === exceptWrapperId) return;

      // Close all dropdowns (both native and custom)
      w.classList.remove("show");
      menu.classList.remove("show");
      toggle.setAttribute("aria-expanded", "false");
    });
  }

  // ============================================================
  // HEADER MENUS (Channels DVR WebUI with sidebar layout)
  // Buttons in the top header, next to the Activity icon, that open menus
  // styled like the WebUI's own dropdown menus. Colors, radius and fonts
  // come from the WebUI's theme variables, so they follow light/dark mode,
  // the named themes and the accent color.
  //
  // Keep this section identical in tm_olivetin-dropdown.user.js and
  // tm_extensions-dropdown.user.js: both scripts add their buttons to the
  // same #tm-hm-bar container and share one stylesheet.
  // ============================================================

  const HM_STYLE_ID = "tm-hm-style";
  const HM_BAR_ID = "tm-hm-bar";

  const HM_SVG_OPEN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;
  const HM_ICON_SEARCH = `${HM_SVG_OPEN}<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;

  // The page has switched to the sidebar layout (as opposed to the older
  // Bootstrap navbar layout).
  function hmIsSidebarLayout() {
    return !!document.querySelector('[data-slot="sidebar-wrapper"], [data-slot="sidebar-inset"]');
  }

  function hmInjectStyles() {
    if (document.getElementById(HM_STYLE_ID)) return;
    const css = `
      #${HM_BAR_ID} { display: flex; align-items: center; gap: 4px; }

      .tm-hm-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 32px;
        margin: 0;
        padding: 0 10px;
        border: 1px solid transparent;
        border-radius: var(--radius, 10px);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        outline: none;
        transition: background-color 0.15s, color 0.15s;
      }
      .tm-hm-btn svg { width: 16px; height: 16px; flex-shrink: 0; pointer-events: none; }
      .tm-hm-btn:hover,
      .tm-hm-btn[aria-expanded="true"] { background: var(--muted); color: var(--foreground); }
      .dark .tm-hm-btn:hover,
      .dark .tm-hm-btn[aria-expanded="true"] { background: color-mix(in oklab, var(--muted) 50%, transparent); }
      .tm-hm-btn:focus-visible {
        border-color: var(--ring);
        box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
      }
      @media (max-width: 767px) {
        .tm-hm-btn { width: 32px; padding: 0; }
        .tm-hm-btn-label { display: none; }
      }

      .tm-hm-menu {
        position: fixed;
        z-index: 50;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        min-width: 240px;
        max-width: min(24rem, calc(100vw - 2rem));
        padding: 4px;
        background: var(--popover);
        color: var(--popover-foreground);
        border-radius: var(--radius, 10px);
        box-shadow: 0 0 0 1px color-mix(in oklab, var(--foreground) 10%, transparent),
                    0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
        font-size: 14px;
        line-height: 20px;
        outline: none;
        transform-origin: top right;
        animation: tm-hm-in 0.1s ease-out;
      }
      .tm-hm-menu[hidden] { display: none; }
      .tm-hm-menu *, .tm-hm-menu *::before, .tm-hm-menu *::after { box-sizing: border-box; }
      @keyframes tm-hm-in { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }

      .tm-hm-label {
        padding: 4px 6px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--muted-foreground);
        flex-shrink: 0;
      }

      .tm-hm-sep { height: 1px; margin: 4px -4px; background: var(--border); flex-shrink: 0; }

      .tm-hm-filter {
        display: flex;
        align-items: center;
        gap: 6px;
        height: 32px;
        margin: 0 0 4px;
        padding: 0 8px;
        border: 1px solid var(--input);
        border-radius: var(--radius, 10px);
        flex-shrink: 0;
        cursor: text;
      }
      .dark .tm-hm-filter { background: color-mix(in oklab, var(--input) 30%, transparent); }
      .tm-hm-filter svg { width: 16px; height: 16px; opacity: 0.5; flex-shrink: 0; }
      .tm-hm-filter input {
        flex: 1;
        min-width: 0;
        height: 100%;
        margin: 0;
        padding: 0;
        border: 0;
        outline: none;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 14px;
      }
      .tm-hm-filter input::placeholder { color: var(--muted-foreground); }
      .tm-hm-filter:focus-within {
        border-color: var(--ring);
        box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
      }

      .tm-hm-list { display: flex; flex-direction: column; min-height: 0; overflow-y: auto; }

      .tm-hm-item {
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 6px;
        border-radius: calc(var(--radius, 10px) - 2px);
        color: inherit;
        text-decoration: none;
        cursor: pointer;
        user-select: none;
        outline: none;
      }
      .tm-hm-item:hover { color: inherit; text-decoration: none; }
      .tm-hm-item[data-highlighted] { background: var(--accent); color: var(--accent-foreground); }
      .tm-hm-item[hidden] { display: none; }
      .tm-hm-item-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

      .tm-hm-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
      .tm-hm-item[data-status="running"] .tm-hm-dot {
        background: #22c55e;
        box-shadow: 0 0 0 3px color-mix(in oklab, #22c55e 20%, transparent);
      }
      .tm-hm-item[data-status="inactive"] { color: var(--muted-foreground); }
      .tm-hm-item[data-status="inactive"][data-highlighted] { color: var(--accent-foreground); }
      .tm-hm-item[data-status="inactive"] .tm-hm-dot { border: 1px solid currentColor; opacity: 0.6; }

      .tm-hm-empty {
        padding: 12px 6px;
        text-align: center;
        font-size: 14px;
        color: var(--muted-foreground);
      }
      .tm-hm-empty[hidden] { display: none; }
    `;
    const style = document.createElement("style");
    style.id = HM_STYLE_ID;
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  // The right-hand cluster of the top header (holds the Activity button)
  function hmFindHeaderSlot() {
    const header = document.querySelector('[data-slot="sidebar-inset"] header');
    if (!header) return null;
    return header.querySelector(":scope > .justify-self-end") || header.lastElementChild;
  }

  // Shared container for every script's header buttons, placed just left of
  // the Activity button
  function hmEnsureBar() {
    const existing = document.getElementById(HM_BAR_ID);
    if (existing) return existing;
    const slot = hmFindHeaderSlot();
    if (!slot) return null;
    const bar = document.createElement("div");
    bar.id = HM_BAR_ID;
    slot.prepend(bar);
    return bar;
  }

  // Only one header menu is open at a time, across both scripts
  function hmCloseAll(except) {
    document.querySelectorAll(".tm-hm-menu:not([hidden])").forEach(m => {
      if (m !== except) m.dispatchEvent(new CustomEvent("tm-hm-close"));
    });
  }

  /**
   * Create a header button + menu.
   * opts: {
   *   id, order, label, icon (svg markup), heading,
   *   items: [{ id, label, href? }],
   *   filterPlaceholder?  (shows a filter box when set),
   *   onOpen?(api)        called each time the menu opens (refresh status),
   *   onSelect?(item, event)
   *   onAltSelect?(item, el, event)  Alt+click / Alt+Enter
   * }
   * Returns api: { button, menu, setStatus(id, status, title), close() }
   */
  function hmCreateMenu(opts) {
    hmInjectStyles();
    const bar = hmEnsureBar();
    if (!bar) return null;

    const btnId = `${opts.id}-btn`;
    const menuId = `${opts.id}-menu`;
    document.getElementById(btnId)?.remove();
    document.getElementById(menuId)?.remove();

    const button = document.createElement("button");
    button.type = "button";
    button.id = btnId;
    button.className = "tm-hm-btn";
    button.dataset.tmOrder = String(opts.order ?? 0);
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", menuId);
    button.setAttribute("aria-label", opts.label);
    button.title = opts.label;
    button.innerHTML = `${opts.icon}<span class="tm-hm-btn-label">${opts.label}</span>`;

    const menu = document.createElement("div");
    menu.id = menuId;
    menu.className = "tm-hm-menu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", opts.label);
    menu.tabIndex = -1;
    menu.hidden = true;

    if (opts.heading) {
      const label = document.createElement("div");
      label.className = "tm-hm-label";
      label.textContent = opts.heading;
      menu.appendChild(label);
    }

    let filterInput = null;
    if (opts.filterPlaceholder) {
      const filter = document.createElement("label");
      filter.className = "tm-hm-filter";
      filter.innerHTML = `${HM_ICON_SEARCH}<input type="text" autocomplete="off" spellcheck="false" placeholder="${opts.filterPlaceholder}" aria-label="${opts.filterPlaceholder}">`;
      filterInput = filter.querySelector("input");
      menu.appendChild(filter);
    } else if (opts.heading) {
      const sep = document.createElement("div");
      sep.className = "tm-hm-sep";
      sep.setAttribute("role", "separator");
      menu.appendChild(sep);
    }

    const list = document.createElement("div");
    list.className = "tm-hm-list";
    menu.appendChild(list);

    const empty = document.createElement("div");
    empty.className = "tm-hm-empty";
    empty.textContent = "No matches";
    empty.hidden = true;
    menu.appendChild(empty);

    const itemEls = new Map();
    for (const item of opts.items) {
      const el = document.createElement(item.href ? "a" : "div");
      el.className = "tm-hm-item";
      el.setAttribute("role", "menuitem");
      el.tabIndex = -1;
      el.dataset.itemId = item.id;
      if (item.href) el.href = item.href;
      el.innerHTML = `<span class="tm-hm-dot" aria-hidden="true"></span><span class="tm-hm-item-label"></span>`;
      el.querySelector(".tm-hm-item-label").textContent = item.label;
      el._tmItem = item;
      list.appendChild(el);
      itemEls.set(item.id, el);
    }

    const visibleItems = () => [...itemEls.values()].filter(el => !el.hidden);
    const highlighted = () => list.querySelector(".tm-hm-item[data-highlighted]");

    function highlight(el, scroll) {
      highlighted()?.removeAttribute("data-highlighted");
      if (!el) return;
      el.setAttribute("data-highlighted", "");
      if (scroll) el.scrollIntoView({ block: "nearest" });
    }

    function applyFilter() {
      const q = (filterInput?.value || "").trim().toLowerCase();
      for (const el of itemEls.values()) {
        el.hidden = q !== "" && !el._tmItem.label.toLowerCase().includes(q);
      }
      const vis = visibleItems();
      empty.hidden = vis.length > 0;
      highlight(q ? vis[0] : null, true);
    }

    function position() {
      const r = button.getBoundingClientRect();
      menu.style.top = `${Math.round(r.bottom + 4)}px`;
      menu.style.right = `${Math.max(8, Math.round(window.innerWidth - r.right))}px`;
      menu.style.left = "auto";
      menu.style.maxHeight = `${Math.max(160, Math.round(window.innerHeight - r.bottom - 16))}px`;
    }

    const isOpen = () => !menu.hidden;

    function open() {
      hmCloseAll(menu);
      if (filterInput) {
        filterInput.value = "";
        applyFilter();
      }
      highlight(null);
      position();
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
      list.scrollTop = 0;
      (filterInput || menu).focus({ preventScroll: true });
      if (opts.onOpen) Promise.resolve().then(() => opts.onOpen(api)).catch(() => {});
    }

    function close(returnFocus) {
      if (!isOpen()) return;
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
      highlight(null);
      if (returnFocus) button.focus({ preventScroll: true });
    }

    function activate(el, event) {
      const item = el._tmItem;
      // Alt+click / Alt+Enter: optional alternate action (e.g. open in a frame)
      if (event && event.altKey && opts.onAltSelect) {
        event.preventDefault();
        close(false);
        opts.onAltSelect(item, el, event);
        return;
      }
      const modified = event && (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1);
      // Links: let the browser handle modified clicks (new tab / window)
      if (item.href && modified && (event.type === "click" || event.type === "auxclick")) {
        close(false);
        return;
      }
      if (event) event.preventDefault();
      close(false);
      // Links: Ctrl/Cmd+Enter always opens a new tab
      if (item.href && (event?.ctrlKey || event?.metaKey)) {
        window.open(el.href, "_blank");
        return;
      }
      if (item.href && !opts.onSelect) {
        window.location.href = el.href;
        return;
      }
      opts.onSelect?.(item, event);
    }

    button.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isOpen()) close(false);
      else open();
    });
    button.addEventListener("keydown", (e) => {
      if ((e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") && !isOpen()) {
        e.preventDefault();
        open();
        if (!filterInput) highlight(visibleItems()[0], true);
      }
    });

    list.addEventListener("mousemove", (e) => {
      const el = e.target.closest(".tm-hm-item");
      if (el && !el.hasAttribute("data-highlighted")) highlight(el, false);
    });
    list.addEventListener("mouseleave", () => highlight(null));
    list.addEventListener("click", (e) => {
      const el = e.target.closest(".tm-hm-item");
      if (el) activate(el, e);
    });
    list.addEventListener("auxclick", (e) => {
      const el = e.target.closest(".tm-hm-item");
      if (el && e.button === 1) activate(el, e);
    });

    filterInput?.addEventListener("input", applyFilter);

    menu.addEventListener("keydown", (e) => {
      const vis = visibleItems();
      const cur = highlighted();
      const idx = cur ? vis.indexOf(cur) : -1;
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          highlight(vis[(idx + 1) % vis.length], true);
          break;
        case "ArrowUp":
          e.preventDefault();
          highlight(vis[idx <= 0 ? vis.length - 1 : idx - 1], true);
          break;
        case "Home":
          if (e.target === filterInput) break;
          e.preventDefault();
          highlight(vis[0], true);
          break;
        case "End":
          if (e.target === filterInput) break;
          e.preventDefault();
          highlight(vis[vis.length - 1], true);
          break;
        case "Enter":
          if (cur) {
            e.preventDefault();
            activate(cur, e);
          }
          break;
        case "Escape":
          e.preventDefault();
          e.stopPropagation();
          close(true);
          break;
        case "Tab":
          close(false);
          break;
      }
    });

    menu.addEventListener("tm-hm-close", () => close(false));

    const onPointerDown = (e) => {
      if (!button.isConnected) {
        document.removeEventListener("pointerdown", onPointerDown, true);
        window.removeEventListener("resize", onResize);
        menu.remove();
        return;
      }
      if (isOpen() && !menu.contains(e.target) && !button.contains(e.target)) close(false);
    };
    const onResize = () => close(false);
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("resize", onResize);

    // Insert in order among the other scripts' buttons
    const order = Number(button.dataset.tmOrder);
    const next = [...bar.children].find(c => Number(c.dataset.tmOrder) > order);
    bar.insertBefore(button, next || null);
    document.body.appendChild(menu);

    const api = {
      button,
      menu,
      close: () => close(false),
      // status: "running" (green dot), "inactive" (dimmed, hollow dot) or "" (none)
      setStatus(id, status, title) {
        const el = itemEls.get(id);
        if (!el) return;
        if (status) el.dataset.status = status;
        else delete el.dataset.status;
        if (title !== undefined) el.title = title;
      },
      setHref(id, href) {
        const el = itemEls.get(id);
        if (el && el.tagName === "A") el.href = href;
      },
    };
    return api;
  }

  // Keep injecting for the life of the page: React re-renders the header
  // when the layout changes, which removes anything added to it.
  function hmKeepInjected(inject) {
    let queued = false;
    const run = () => {
      queued = false;
      try { inject(); } catch (e) { console.error("[tm header menus]", e); }
    };
    run();
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(run);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  // ============================================================
  // LEGACY NAVBAR INJECTION (older DVR builds with the Bootstrap navbar)
  // ============================================================

  function inject() {
    if (document.getElementById(NAV_ITEM_ID)) return true;

    const navRow = document.querySelector("nav.navbar .navbar-collapse .navbar-nav");
    if (!navRow) return false;

    const settingsItem =
      document.querySelector("#settings-nav-dropdown")?.closest(".nav-item");

    const wrapper = document.createElement("div");
    wrapper.id = NAV_ITEM_ID;
    wrapper.className = "nav-item dropdown";
    wrapper.dataset.tmDropdown = "1";

    const toggle = document.createElement("a");
    toggle.id = TOGGLE_ID;
    toggle.href = "#";
    toggle.className = "dropdown-toggle nav-link";
    toggle.setAttribute("role", "button");
    toggle.setAttribute("aria-haspopup", "true");
    toggle.setAttribute("aria-expanded", "false");

    toggle.innerHTML = `<svg aria-hidden="true" focusable="false" data-prefix="fas" data-icon="cube" class="svg-inline--fa fa-cube fa-w-16 mr-1" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="currentColor" d="M234.5 5.7c13.9-5.5 29.1-5.5 43 0l192 76.8C487 89.4 512 106.3 512 128l0 256c0 21.7-25 38.6-42.5 45.5l-192 76.8c-13.9 5.5-29.1 5.5-43 0l-192-76.8C25 422.6 0 405.7 0 384l0-256c0-21.7 25-38.6 42.5-45.5l192-76.8zM256 416l0-166.9L96 192l0 170.4L256 416zm0-233.1l156.6-62.7L256 57.2 99.4 120.2 256 182.9zM416 192l-128 51.2 0 166.9 128-51.3 0-166.8z"/></svg><span>Extensions</span>`;

    const menu = document.createElement("div");
    menu.id = MENU_ID;
    menu.className = "dropdown-menu";
    menu.setAttribute("aria-labelledby", TOGGLE_ID);
    menu.style.margin = "0px";

    // Add header descriptor
    const header = document.createElement("h6");
    header.className = "dropdown-header";
    header.style.fontSize = "inherit";
    header.textContent = "Go to Project WebUI:";
    menu.appendChild(header);

    // Add divider line
    const divider = document.createElement("div");
    divider.className = "dropdown-divider";
    menu.appendChild(divider);

    // Build menu items from extensions config (initially in "loading" state)
    for (const ext of extensions) {
      const item = document.createElement("a");
      item.className = "dropdown-item";
      item.href = "#"; // prevent default navigation
      item.dataset.extensionId = ext.id;
      item.dataset.extensionLabel = ext.label;
      item.dataset.defaultPort = ext.defaultPort;
      item.dataset.href = `http://${EXTENSIONS_HOST}:${ext.defaultPort}`; // initial default

      // Initial state: show as inactive until we fetch live status
      item.innerHTML = `<span style="color: #999; margin-right: 6px;">○</span><span style="color: rgba(255,255,255,0.6);">${ext.label}</span>`;
      item.title = `Checking status...`;
      item.style.opacity = "0.6";

      item.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setOpen(wrapper, toggle, menu, false);
        const targetHref = item.dataset.href;
        if (targetHref) {
          if (e.ctrlKey || e.metaKey) {
            window.open(targetHref, "_blank");
          } else {
            window.location.href = targetHref;
          }
        }
      });

      menu.appendChild(item);
    }

    // Toggle open/close on click - now async to fetch live status
    toggle.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();

      const wasOpen = isOpen(wrapper, menu);
      closeAllExcept(wrapper.id);

      if (!wasOpen) {
        // Fetch active WebUIs and update indicators before opening
        const activeMap = await fetchActiveWebUIs();
        updateExtensionIndicators(menu, activeMap);
      }

      setOpen(wrapper, toggle, menu, !wasOpen);
    });

    // Close when clicking anywhere outside the dropdown
    document.addEventListener("click", (e) => {
      if (!isOpen(wrapper, menu)) return;
      if (wrapper.contains(e.target)) return;
      setOpen(wrapper, toggle, menu, false);
    }, { capture: true });

    wrapper.appendChild(toggle);
    wrapper.appendChild(menu);

    // Insert after One-Click dropdown if present, otherwise after settings
    const oneClickItem = document.getElementById("tm-oneclick-nav-item");
    if (oneClickItem?.parentElement === navRow) {
      oneClickItem.after(wrapper);
    } else if (settingsItem?.parentElement === navRow) {
      settingsItem.after(wrapper);
    } else {
      navRow.appendChild(wrapper);
    }

    return true;
  }

  // ============================================================
  // IN-PAGE FRAME (Alt+click an extension)
  // Shows an extension's WebUI in the content area (right of the sidebar,
  // below the header), with a toolbar to reload, open in a new tab or close.
  // Extensions that forbid framing open in a new tab instead.
  // ============================================================

  const FRAME_ID = "tm-ext-frame";
  const FRAME_STYLE_ID = "tm-ext-frame-style";

  const ICON_RELOAD = `${HM_SVG_OPEN}<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>`;
  const ICON_EXTERNAL = `${HM_SVG_OPEN}<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`;
  const ICON_CLOSE = `${HM_SVG_OPEN}<path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;

  // Latest status from listactivewebuis (id -> port), for the toolbar dot
  let lastActiveMap = new Map();

  function injectFrameStyles() {
    if (document.getElementById(FRAME_STYLE_ID)) return;
    const css = `
      #${FRAME_ID} {
        position: fixed;
        z-index: 40;
        display: flex;
        flex-direction: column;
        background: var(--background);
        color: var(--foreground);
        font-size: 14px;
        line-height: 20px;
      }
      #${FRAME_ID} *, #${FRAME_ID} *::before, #${FRAME_ID} *::after { box-sizing: border-box; }
      #${FRAME_ID} .tm-frame-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 40px;
        padding: 0 8px 0 16px;
        border-bottom: 1px solid var(--border);
        flex-shrink: 0;
      }
      #${FRAME_ID} .tm-frame-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; border: 1px solid var(--muted-foreground); opacity: 0.6; }
      #${FRAME_ID} .tm-frame-dot[data-status="running"] {
        border: 0;
        opacity: 1;
        background: #22c55e;
        box-shadow: 0 0 0 3px color-mix(in oklab, #22c55e 20%, transparent);
      }
      #${FRAME_ID} .tm-frame-title { font-weight: 500; white-space: nowrap; }
      #${FRAME_ID} .tm-frame-url {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 12px;
        color: var(--muted-foreground);
      }
      #${FRAME_ID} .tm-frame-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        padding: 0;
        border: 1px solid transparent;
        border-radius: calc(var(--radius, 10px) - 2px);
        background: transparent;
        color: var(--muted-foreground);
        cursor: pointer;
        transition: background-color 0.15s, color 0.15s;
      }
      #${FRAME_ID} .tm-frame-btn svg { width: 16px; height: 16px; pointer-events: none; }
      #${FRAME_ID} .tm-frame-btn:hover { background: var(--muted); color: var(--foreground); }
      .dark #${FRAME_ID} .tm-frame-btn:hover { background: color-mix(in oklab, var(--muted) 50%, transparent); }
      #${FRAME_ID} .tm-frame-btn:focus-visible {
        outline: none;
        border-color: var(--ring);
        box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
      }
      #${FRAME_ID} iframe { flex: 1; width: 100%; min-height: 0; border: 0; background: #fff; }
    `;
    const style = document.createElement("style");
    style.id = FRAME_STYLE_ID;
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  // Ask the extension whether it allows being framed by this page:
  // X-Frame-Options and CSP frame-ancestors. Resolves true/false.
  function frameAllowed(url) {
    // An https page can't show http content in a frame
    if (location.protocol === "https:" && url.startsWith("http:")) return Promise.resolve(false);

    return new Promise((resolve) => {
      GM_xmlhttpRequest({
        method: "GET",
        url,
        timeout: 5000,
        onload: (resp) => {
          const headers = {};
          for (const line of (resp.responseHeaders || "").split(/\r?\n/)) {
            const i = line.indexOf(":");
            if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
          }

          // X-Frame-Options: DENY, or SAMEORIGIN (the extension is on another port, so another origin)
          const xfo = (headers["x-frame-options"] || "").toLowerCase();
          if (xfo.includes("deny") || xfo.includes("sameorigin")) return resolve(false);

          // CSP frame-ancestors: allowed only by *, or a source naming this page's host
          const csp = headers["content-security-policy"] || "";
          const m = csp.match(/(?:^|;)\s*frame-ancestors\s+([^;]*)/i);
          if (m) {
            const sources = m[1].trim().split(/\s+/);
            const ok = sources.some(s => s === "*" || s.includes(location.host) || s === `${location.protocol}//${location.hostname}:*`);
            return resolve(ok);
          }
          resolve(true);
        },
        // Unreachable: show it in the frame anyway, so the error is visible in place
        onerror: () => resolve(true),
        ontimeout: () => resolve(true),
      });
    });
  }

  function closeFrame() {
    document.getElementById(FRAME_ID)?.remove();
  }

  // Keep the panel over the content area as the sidebar collapses/expands,
  // the window resizes or the header changes; close it when the user
  // navigates to another DVR page.
  function trackFrame(root) {
    const startHref = location.href;
    const tick = () => {
      if (!root.isConnected) return;
      if (location.href !== startHref) return closeFrame();
      const inset = document.querySelector('[data-slot="sidebar-inset"]');
      const header = inset?.querySelector("header");
      if (!inset || !header) return closeFrame();
      const ir = inset.getBoundingClientRect();
      const top = Math.max(0, Math.round(header.getBoundingClientRect().bottom));
      const left = Math.round(ir.left);
      const width = Math.round(ir.width);
      const s = root.style;
      if (s.top !== `${top}px`) s.top = `${top}px`;
      if (s.left !== `${left}px`) s.left = `${left}px`;
      if (s.width !== `${width}px`) s.width = `${width}px`;
      if (s.bottom !== "0px") s.bottom = "0px";
      requestAnimationFrame(tick);
    };
    tick();
  }

  function showInFrame(ext, href) {
    injectFrameStyles();
    let root = document.getElementById(FRAME_ID);
    if (!root) {
      root = document.createElement("div");
      root.id = FRAME_ID;
      root.innerHTML = `
        <div class="tm-frame-bar">
          <span class="tm-frame-dot" aria-hidden="true"></span>
          <span class="tm-frame-title"></span>
          <span class="tm-frame-url"></span>
          <button type="button" class="tm-frame-btn" data-act="reload" title="Reload" aria-label="Reload">${ICON_RELOAD}</button>
          <button type="button" class="tm-frame-btn" data-act="external" title="Open in new tab" aria-label="Open in new tab">${ICON_EXTERNAL}</button>
          <button type="button" class="tm-frame-btn" data-act="close" title="Close" aria-label="Close">${ICON_CLOSE}</button>
        </div>
        <iframe allow="clipboard-read; clipboard-write; fullscreen" referrerpolicy="no-referrer"></iframe>
      `;
      root.querySelector(".tm-frame-bar").addEventListener("click", (e) => {
        const act = e.target.closest("[data-act]")?.dataset.act;
        const frame = root.querySelector("iframe");
        if (act === "reload") frame.src = root.dataset.href;
        else if (act === "external") window.open(root.dataset.href, "_blank");
        else if (act === "close") closeFrame();
      });
      document.body.appendChild(root);
      trackFrame(root);
    }

    root.dataset.href = href;
    root.querySelector(".tm-frame-title").textContent = ext.label;
    root.querySelector(".tm-frame-url").textContent = href;
    const dot = root.querySelector(".tm-frame-dot");
    if (lastActiveMap.has(ext.id)) dot.dataset.status = "running";
    else delete dot.dataset.status;
    root.querySelector("iframe").src = href;
  }

  // Show in the frame when the extension allows it, otherwise replace the page
  async function openExtensionInFrame(ext, href) {
    if (await frameAllowed(href)) showInFrame(ext, href);
    else window.location.href = href;
  }

  // Escape (while focus is on the DVR page, not inside the frame) closes it
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !document.getElementById(FRAME_ID)) return;
    // Leave Escape to any open menu, dialog or popover (ours or the WebUI's)
    const popupOpen = document.querySelector(
      '.tm-hm-menu:not([hidden]), #tm-olivetin-modal-root, [data-slot="dialog-content"], [data-slot="dropdown-menu-content"], [data-slot="popover-content"]'
    );
    if (!popupOpen) {
      closeFrame();
    }
  });

  // ============================================================
  // HEADER MENU FOR THIS SCRIPT (Extensions)
  // ============================================================

  // Lucide "box" icon, matching the WebUI's icon set
  const ICON_EXTENSIONS = `${HM_SVG_OPEN}<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>`;

  function injectHeaderMenu() {
    if (document.getElementById("tm-extensions-btn")) return;

    const api = hmCreateMenu({
      id: "tm-extensions",
      order: 30,
      label: "Extensions",
      icon: ICON_EXTENSIONS,
      heading: "Go to Project WebUI",
      filterPlaceholder: "Filter extensions…",
      // Links, so Ctrl/middle-click open a new tab and hover shows the URL
      items: extensions.map(ext => ({
        id: ext.id,
        label: ext.label,
        href: `http://${EXTENSIONS_HOST}:${ext.defaultPort}`,
      })),
      onOpen: async (menu) => {
        const activeMap = await fetchActiveWebUIs();
        lastActiveMap = activeMap;
        for (const ext of extensions) {
          const active = activeMap.has(ext.id);
          const port = active ? activeMap.get(ext.id) : ext.defaultPort;
          const href = `http://${EXTENSIONS_HOST}:${port}`;
          menu.setHref(ext.id, href);
          menu.setStatus(
            ext.id,
            active ? "running" : "inactive",
            active
              ? `Running - ${href}\nClick: open here · Alt+click: replace this page · Ctrl+click: new tab`
              : `Not detected - default port ${ext.defaultPort}`
          );
        }
      },
      // Click / Enter: show the WebUI in the content area (or replace the
      // page if it can't be framed). Ctrl/middle-click: new tab (handled by
      // the browser for links, and by the kit for Ctrl+Enter).
      onSelect: (item) => {
        const ext = extensions.find(x => x.id === item.id);
        const el = document.querySelector(`#tm-extensions-menu [data-item-id="${item.id}"]`);
        if (ext && el) openExtensionInFrame(ext, el.href);
      },
      // Alt+click / Alt+Enter: always replace the Channels page
      onAltSelect: (item, el) => {
        window.location.href = el.href;
      },
    });

    // Until the first status check, show everything as not yet detected
    if (api) for (const ext of extensions) api.setStatus(ext.id, "inactive", "Checking status...");
  }

  // Header menu on the sidebar-layout WebUI, navbar dropdown on older
  // builds. Keeps watching for the life of the page, since React re-renders
  // the header.
  hmKeepInjected(() => {
    if (hmIsSidebarLayout()) injectHeaderMenu();
    else inject();
  });
})();
