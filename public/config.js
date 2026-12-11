/**
 * Central configuration for status-mk.web.app.
 *
 * Update `vm.ip` / `vm.apiBase` if the Google Cloud e2-micro IP changes,
 * and add or edit entries in `links` to customize the landing page.
 */
export const SITE_CONFIG = {
  site: {
    name: "status-mk",
    domain: "status-mk.web.app",
    tagline: "Experimental Google Cloud e2-micro node & static telemetry portal",
    description:
      "2 vCPUs · 1 GB RAM · Caddy + Docker (kreier/status) fronted by Firebase Hosting",
  },

  vm: {
    name: "e2-micro-mk",
    provider: "Google Cloud Compute Engine",
    machineType: "e2-micro (2 vCPUs, 1 GB memory)",
    ip: "35.212.217.31",
    sslipHost: "https://35.212.217.31.sslip.io",
    apiBase: "https://35.212.217.31.sslip.io/status/api",
    directStatusUrl: "https://35.212.217.31.sslip.io/status/",
  },

  github: {
    owner: "kreier",
    repo: "status-mk",
    branch: "main",
    upstreamStatusRepo: "kreier/status",
  },

  services: {
    status: {
      name: "kreier/status",
      uiPath: "/status",
      apiUrl: "https://35.212.217.31.sslip.io/status/api/status",
    },
    googletrans: {
      name: "kreier/googletrans-test",
      uiPath: "/googletrans-test",
      apiUrl: "/googletrans-test/api/status",
    },
  },

  /**
   * Landing page link cards.
   * Each item supports:
   * - title: Display title
   * - description: Short explanation
   * - href: Internal path ("/status") or external URL ("https://...")
   * - category: "Core" | "Infrastructure" | "Repository"
   * - badge: Optional short pill label
   * - external: Boolean (opens in new tab with rel="noopener noreferrer")
   * - featured: Boolean (highlights primary cards)
   */
  links: [
    {
      title: "Live VM Status",
      description:
        "Standalone kreier/status container dashboard served via us-west1 reverse proxy (separate app layout).",
      href: "/status",
      category: "Core",
      badge: "Container UI",
      container: true,
      external: false,
      featured: true,
    },
    {
      title: "Googletrans Test",
      description:
        "Standalone translation service (ghcr.io/kreier/googletrans-test) served via us-west1 reverse proxy (separate app layout).",
      href: "/googletrans-test",
      category: "Core",
      badge: "Container UI",
      container: true,
      external: false,
      featured: true,
    },
    {
      title: "GitHub Actions Workflows",
      description:
        "CI/CD pipeline architecture, validation checks, Firebase Hosting deploy status, and recent workflow runs.",
      href: "/workflows",
      category: "Core",
      badge: "Portal · CI/CD",
      container: false,
      external: false,
      featured: true,
    },
    {
      title: "Caddy / sslip.io Endpoint",
      description:
        "Direct HTTPS reverse-proxy endpoint on the e2-micro VM serving the containerized status UI.",
      href: "https://35.212.217.31.sslip.io/status/",
      category: "Infrastructure",
      badge: "35.212.217.31",
      external: true,
      featured: false,
    },
    {
      title: "Status JSON API",
      description:
        "Raw JSON telemetry endpoint consumed by this portal over HTTPS + CORS.",
      href: "https://35.212.217.31.sslip.io/status/api/status",
      category: "Infrastructure",
      badge: "JSON",
      external: true,
      featured: false,
    },
    {
      title: "status-mk Repository",
      description:
        "Source code, AGENTS.md conventions, and Architecture Decision Records on GitHub.",
      href: "https://github.com/kreier/status-mk",
      category: "Repository",
      badge: "GitHub",
      external: true,
      featured: false,
    },
    {
      title: "kreier/status Package",
      description:
        "Upstream lightweight multi-architecture Docker status service powering the VM telemetry.",
      href: "https://github.com/kreier/status",
      category: "Repository",
      badge: "Docker",
      external: true,
      featured: false,
    },
    {
      title: "Architecture Decision Records",
      description:
        "Documented trade-offs for Firebase Hosting, sslip.io CORS API access, and agentic structure.",
      href: "https://github.com/kreier/status-mk/tree/main/docs/adr",
      category: "Repository",
      badge: "ADRs",
      external: true,
      featured: false,
    },
  ],
};
