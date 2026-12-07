import { SITE_CONFIG } from "../config.js";
import {
  el,
  clear,
  getApiBase,
  fetchJson,
  renderHeader,
  renderFooter,
} from "../assets/app.js";

renderHeader("/status");
renderFooter();

const apiBase = getApiBase();
document.getElementById("status-endpoint-pill").textContent = apiBase;

let autoRefreshEnabled = true;
let refreshTimer = null;

function showNotice(message, type = "warn") {
  const box = document.getElementById("status-notice");
  box.className = `notice ${type}`;
  box.textContent = message;
}

function hideNotice() {
  const box = document.getElementById("status-notice");
  box.className = "notice hidden";
  box.textContent = "";
}

function renderKvList(targetId, pairs) {
  const list = document.getElementById(targetId);
  clear(list);
  for (const [key, val] of pairs) {
    list.appendChild(
      el("div", { class: "kv-row" }, [
        el("dt", { class: "kv-key", text: key }),
        el("dd", { class: "kv-val", style: "margin:0", text: val ?? "—" }),
      ])
    );
  }
}

function renderStatusOverview(data) {
  const pill = document.getElementById("status-health-pill");
  pill.className = "pill ok";
  clear(pill);
  pill.appendChild(el("span", { class: "dot pulse" }));
  pill.appendChild(el("span", { text: `Online · ${data.machine || SITE_CONFIG.vm.name}` }));

  document.getElementById("m-machine").textContent = data.machine || "—";
  document.getElementById("m-os").textContent = data.system?.os || "—";
  document.getElementById("m-uptime").textContent = data.system?.uptime || "—";
  document.getElementById("m-arch").textContent =
    `${data.system?.architecture || "—"} · ${data.system?.kernel || "—"}`;
  document.getElementById("m-rate").textContent =
    data.tuptime?.uptime_rate_formatted || "—";
  document.getElementById("m-shutdowns").textContent = data.tuptime?.available
    ? `${data.tuptime.startups} starts · ${data.tuptime.shutdowns_formatted}`
    : "tuptime unavailable";

  const hasUpdate = Boolean(data.updates?.available);
  document.getElementById("m-update-state").textContent = hasUpdate ? "Available" : "Up to date";
  document.getElementById("m-update-msg").textContent =
    data.updates?.message || `Latest: ${data.updates?.latest_version || "—"}`;

  renderKvList("kv-system", [
    ["Machine ID", data.machine],
    ["Provider", SITE_CONFIG.vm.provider],
    ["Instance", SITE_CONFIG.vm.machineType],
    ["VM IP", SITE_CONFIG.vm.ip],
    ["OS", data.system?.os],
    ["Kernel", data.system?.kernel],
    ["Architecture", data.system?.architecture],
    ["Uptime", data.system?.uptime],
  ]);

  renderKvList("kv-tuptime", [
    ["System Life", data.tuptime?.system_life],
    ["Total Uptime", data.tuptime?.total_uptime],
    ["Total Downtime", data.tuptime?.total_downtime],
    ["Uptime Rate", data.tuptime?.uptime_rate_formatted],
    ["Startups", data.tuptime?.startups],
    ["Shutdowns", data.tuptime?.shutdowns_formatted],
    ["Application Version", data.versions?.application],
    ["Status Version", data.versions?.status],
    ["Updater Version", data.versions?.updater],
  ]);
}

function renderTimeline90(historyData) {
  const barsEl = document.getElementById("timeline-bars");
  const detailEl = document.getElementById("timeline-hover-detail");
  const ratePill = document.getElementById("timeline-rate-pill");
  clear(barsEl);

  const days = historyData?.history || [];
  ratePill.textContent = historyData?.overall_rate_formatted
    ? `90-Day Rate: ${historyData.overall_rate_formatted}`
    : "—";

  const badTotal = historyData?.total_bad_shutdowns ?? 0;
  const incidentsPill = document.getElementById("timeline-incidents-pill");
  if (incidentsPill) {
    incidentsPill.className = `pill${badTotal > 0 ? " warn" : " ok"}`;
    incidentsPill.textContent = `${badTotal} bad ${badTotal === 1 ? "shutdown" : "shutdowns"}`;
  }

  if (days.length > 0) {
    document.getElementById("timeline-range").textContent =
      `${days[0].date} → ${days[days.length - 1].date} (${days.length} days)`;
  }

  for (const day of days) {
    let cls = "timeline-bar";
    if (day.status !== "unrecorded") {
      if (day.bad_shutdowns > 0 && (day.uptime_pct ?? 100) < 95) {
        cls += " bad";
      } else if ((day.uptime_pct ?? 100) >= 99) {
        cls += " ok";
      } else {
        cls += " partial";
      }
    }

    const summary =
      day.status === "unrecorded"
        ? `${day.date}: unrecorded`
        : `${day.date}: ${day.uptime_pct}% uptime · ${day.restarts ?? 0} restarts · ${day.bad_shutdowns ?? 0} bad shutdowns`;

    const bar = el("div", { class: cls, title: summary });
    bar.addEventListener("mouseenter", () => {
      detailEl.textContent = summary;
    });
    barsEl.appendChild(bar);
  }
}

function renderHeatmap365(historyData) {
  const gridEl = document.getElementById("heatmap-grid");
  const detailEl = document.getElementById("heatmap-hover-detail");
  const ratePill = document.getElementById("heatmap-rate-pill");
  clear(gridEl);

  const days = historyData?.history || [];
  ratePill.textContent = historyData?.overall_rate_formatted
    ? `Overall: ${historyData.overall_rate_formatted}`
    : "—";

  const yearsPill = document.getElementById("heatmap-years-pill");
  if (yearsPill && Array.isArray(historyData?.years) && historyData.years.length > 0) {
    yearsPill.textContent = `Years: ${historyData.years.join(", ")}`;
  }

  for (const day of days) {
    let cls = "heat-cell";
    if (day.status !== "unrecorded") {
      const pct = day.uptime_pct ?? 0;
      if (day.bad_shutdowns > 0 && pct < 90) cls += " l1";
      else if (pct >= 99.5) cls += " l4";
      else if (pct >= 95) cls += " l3";
      else cls += " l2";
    }

    const summary =
      day.status === "unrecorded"
        ? `${day.date}: unrecorded`
        : `${day.date}: ${day.uptime_pct}% uptime · ${day.bad_shutdowns ?? 0} bad shutdowns`;

    const cell = el("div", { class: cls, title: summary });
    cell.addEventListener("mouseenter", () => {
      detailEl.textContent = summary;
    });
    gridEl.appendChild(cell);
  }
}

function renderTuptimeTable(tuptimeData) {
  const tbody = document.getElementById("tuptime-tbody");
  const countPill = document.getElementById("tuptime-count-pill");
  clear(tbody);

  const entries = tuptimeData?.entries || [];
  countPill.textContent = `${entries.length} ${entries.length === 1 ? "entry" : "entries"}`;

  if (entries.length === 0) {
    tbody.appendChild(
      el("tr", {}, [
        el("td", {
          colspan: "5",
          text: "No boot records returned by tuptime.",
          style: "color: var(--text-dim)",
        }),
      ])
    );
    return;
  }

  for (const entry of entries) {
    const state = entry.shutdown_state || "—";
    const badgeClass = state === "OK" ? "pill ok" : state === "BAD" ? "pill err" : "pill";
    tbody.appendChild(
      el("tr", {}, [
        el("td", { class: "mono", text: entry.rowid ?? "—" }),
        el("td", { class: "mono", text: entry.btime_date ?? "—" }),
        el("td", { class: "mono", text: entry.uptime_formatted ?? "—" }),
        el("td", {}, [el("span", { class: badgeClass, text: state })]),
        el("td", { class: "mono", text: entry.kernel ?? "—" }),
      ])
    );
  }
}

async function loadAll() {
  try {
    hideNotice();
    const [statusData, hist90, hist365, tuptimeData] = await Promise.all([
      fetchJson(`${apiBase}/status`),
      fetchJson(`${apiBase}/history?days=90`),
      fetchJson(`${apiBase}/history?days=365`),
      fetchJson(`${apiBase}/tuptime`),
    ]);

    renderStatusOverview(statusData);
    renderTimeline90(hist90);
    renderHeatmap365(hist365);
    renderTuptimeTable(tuptimeData);
    document.getElementById("last-updated").textContent =
      `Last updated: ${new Date().toLocaleTimeString()}`;
  } catch (err) {
    const pill = document.getElementById("status-health-pill");
    pill.className = "pill err";
    clear(pill);
    pill.appendChild(el("span", { class: "dot" }));
    pill.appendChild(el("span", { text: "API Unreachable" }));

    showNotice(
      `Failed to fetch telemetry from ${apiBase} (${err.message}). Verify the VM is online, IP ${SITE_CONFIG.vm.ip} is current in public/config.js, and Caddy allows CORS for ${window.location.origin}.`,
      "err"
    );
  }
}

// Tabs
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    ["overview", "timeline", "heatmap", "tuptime"].forEach((name) => {
      document
        .getElementById(`tab-${name}`)
        .classList.toggle("hidden", target !== "all" && name !== target);
    });
  });
});

// Action buttons
document.getElementById("btn-refresh").addEventListener("click", () => loadAll());

document.getElementById("btn-check-update").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const res = await fetchJson(`${apiBase}/check`, { method: "POST" });
    showNotice(
      `Update check complete: ${res.message || JSON.stringify(res)}`,
      res.available ? "warn" : "ok"
    );
    await loadAll();
  } catch (err) {
    showNotice(`Update check failed: ${err.message}`, "err");
  } finally {
    btn.disabled = false;
  }
});

document.getElementById("btn-trigger-update").addEventListener("click", async (e) => {
  if (!window.confirm("Trigger container update on the e2-micro VM?")) return;
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const res = await fetchJson(`${apiBase}/update`, { method: "POST" });
    showNotice(`Update triggered: ${res.message || "Request accepted by VM"}`, "ok");
  } catch (err) {
    showNotice(`Update trigger failed: ${err.message}`, "err");
  } finally {
    btn.disabled = false;
  }
});

document.getElementById("btn-auto-refresh").addEventListener("click", (e) => {
  autoRefreshEnabled = !autoRefreshEnabled;
  e.currentTarget.textContent = autoRefreshEnabled
    ? "Auto-refresh: ON (30s)"
    : "Auto-refresh: OFF";
  resetAutoRefresh();
});

function resetAutoRefresh() {
  if (refreshTimer) clearInterval(refreshTimer);
  if (autoRefreshEnabled) {
    refreshTimer = setInterval(loadAll, 30000);
  }
}

loadAll();
resetAutoRefresh();
