import { SITE_CONFIG } from "../config.js";

/**
 * Create a DOM element safely without innerHTML.
 */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) continue;
    if (key === "class") {
      node.className = value;
    } else if (key === "text") {
      node.textContent = String(value);
    } else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else {
      node.setAttribute(key, String(value));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined) continue;
    node.appendChild(
      typeof child === "string" || typeof child === "number"
        ? document.createTextNode(String(child))
        : child
    );
  }
  return node;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

/**
 * Resolve API base URL (allows ?api=https://... override for testing).
 */
export function getApiBase() {
  const params = new URLSearchParams(window.location.search);
  const override = params.get("api");
  if (override && /^https?:\/\//i.test(override)) {
    return override.replace(/\/+$/, "");
  }
  return SITE_CONFIG.vm.apiBase.replace(/\/+$/, "");
}

export async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 8000);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

export function initTheme() {
  const saved = localStorage.getItem("status-mk-theme") || "dark";
  document.documentElement.setAttribute("data-theme", saved);
  return saved;
}

export function renderHeader(activePath) {
  const header = document.getElementById("site-header");
  if (!header) return;

  const currentTheme = initTheme();

  const portalNavItems = [
    { label: "Overview", href: "/" },
    { label: "Workflows", href: "/workflows" },
  ];

  const containerNavItems = [
    { label: "Status UI ↗", href: "/status" },
    { label: "Googletrans ↗", href: "/googletrans-test" },
  ];

  const themeBtn = el(
    "button",
    {
      class: "theme-btn",
      type: "button",
      title: "Toggle light/dark theme",
      text: currentTheme === "dark" ? "Light" : "Dark",
    },
    []
  );

  themeBtn.addEventListener("click", () => {
    const next =
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "light"
        : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("status-mk-theme", next);
    themeBtn.textContent = next === "dark" ? "Light" : "Dark";
  });

  const nav = el(
    "div",
    { class: "container nav-bar" },
    [
      el("a", { class: "brand", href: "/" }, [
        el("span", { class: "brand-mark", text: "mk" }),
        el("span", { text: SITE_CONFIG.site.name }),
      ]),
      el(
        "nav",
        { class: "nav-links", "aria-label": "Primary" },
        [
          ...portalNavItems.map((item) =>
            el("a", {
              class: `nav-link${activePath === item.href ? " active" : ""}`,
              href: item.href,
              text: item.label,
            })
          ),
          el("span", { class: "nav-divider", "aria-hidden": "true" }),
          ...containerNavItems.map((item) =>
            el("a", {
              class: `nav-link nav-container${activePath === item.href ? " active" : ""}`,
              href: item.href,
              title: "Opens standalone container UI (separate app layout)",
              text: item.label,
            })
          ),
        ]
      ),
      el("div", { class: "nav-actions" }, [
        el(
          "a",
          {
            id: "nav-vm-pill",
            class: "pill",
            href: "/status",
            title: "View live VM status",
          },
          [
            el("span", { class: "dot" }),
            el("span", { text: "Checking VM…" }),
          ]
        ),
        themeBtn,
      ]),
    ]
  );

  clear(header);
  header.appendChild(nav);
  updateNavVmPill();
}

async function updateNavVmPill() {
  const pill = document.getElementById("nav-vm-pill");
  if (!pill) return;
  try {
    const data = await fetchJson(`${getApiBase()}/status`, { timeoutMs: 5000 });
    pill.className = "pill ok";
    clear(pill);
    pill.appendChild(el("span", { class: "dot pulse" }));
    pill.appendChild(
      el("span", {
        text: `${data.machine || SITE_CONFIG.vm.name} · ${data.system?.uptime || "online"}`,
      })
    );
  } catch {
    pill.className = "pill warn";
    clear(pill);
    pill.appendChild(el("span", { class: "dot" }));
    pill.appendChild(el("span", { text: "VM unreachable" }));
  }
}

export function renderFooter() {
  const footer = document.getElementById("site-footer");
  if (!footer) return;
  const repoUrl = `https://github.com/${SITE_CONFIG.github.owner}/${SITE_CONFIG.github.repo}`;
  clear(footer);
  footer.appendChild(
    el("div", { class: "container footer-inner" }, [
      el("span", {
        text: `${SITE_CONFIG.site.domain} · ${SITE_CONFIG.vm.machineType} (${SITE_CONFIG.vm.ip})`,
      }),
      el("div", { class: "footer-links" }, [
        el("a", { href: "/workflows", text: "/workflows" }),
        el("a", { href: "/status", text: "/status ↗" }),
        el("a", { href: "/googletrans-test", text: "/googletrans-test ↗" }),
        el("a", {
          href: repoUrl,
          target: "_blank",
          rel: "noopener noreferrer",
          text: "GitHub",
        }),
        el("a", {
          href: `${repoUrl}/tree/${SITE_CONFIG.github.branch}/docs/adr`,
          target: "_blank",
          rel: "noopener noreferrer",
          text: "ADRs",
        }),
        el("a", {
          href: `${repoUrl}/blob/${SITE_CONFIG.github.branch}/AGENTS.md`,
          target: "_blank",
          rel: "noopener noreferrer",
          text: "AGENTS.md",
        }),
      ]),
    ])
  );
}
