import { SITE_CONFIG } from "../config.js";
import {
  el,
  clear,
  fetchJson,
  renderHeader,
  renderFooter,
} from "../assets/app.js";

renderHeader("/workflows");
renderFooter();

const slug = `${SITE_CONFIG.github.owner}/${SITE_CONFIG.github.repo}`;
document.getElementById("wf-repo-pill").textContent = slug;
document.getElementById("btn-wf-github").href = `https://github.com/${slug}/actions`;

function showNotice(msg, type = "warn") {
  const box = document.getElementById("wf-notice");
  box.className = `notice ${type}`;
  box.textContent = msg;
}

function hideNotice() {
  const box = document.getElementById("wf-notice");
  box.className = "notice hidden";
  box.textContent = "";
}

function statusPill(run) {
  const conclusion = run.conclusion || run.status || "unknown";
  let cls = "pill";
  if (conclusion === "success") cls += " ok";
  else if (conclusion === "failure" || conclusion === "cancelled") cls += " err";
  else if (run.status === "in_progress" || run.status === "queued") cls += " accent";
  else cls += " warn";
  return el("span", { class: cls, text: conclusion });
}

async function loadWorkflowRuns() {
  const tbody = document.getElementById("wf-runs-tbody");
  const updatedEl = document.getElementById("wf-last-updated");
  clear(tbody);

  try {
    hideNotice();
    const data = await fetchJson(
      `https://api.github.com/repos/${slug}/actions/runs?per_page=10`,
      { timeoutMs: 8000 }
    );
    const runs = data.workflow_runs || [];

    if (runs.length === 0) {
      tbody.appendChild(
        el("tr", {}, [
          el("td", {
            colspan: "6",
            text: "No workflow runs recorded yet on GitHub. Push a commit to trigger CI.",
            style: "color: var(--text-dim)",
          }),
        ])
      );
    } else {
      for (const run of runs) {
        const shortSha = (run.head_sha || "").slice(0, 7) || "—";
        const started = run.created_at
          ? new Date(run.created_at).toLocaleString()
          : "—";

        tbody.appendChild(
          el("tr", {}, [
            el("td", {}, [
              el("a", {
                href: run.html_url,
                target: "_blank",
                rel: "noopener noreferrer",
                text: run.name || "Workflow",
                style: "text-decoration: underline; text-underline-offset: 3px;",
              }),
            ]),
            el("td", {}, [statusPill(run)]),
            el("td", { class: "mono", text: run.head_branch || "—" }),
            el("td", { class: "mono", text: run.event || "—" }),
            el("td", { class: "mono", text: shortSha }),
            el("td", { class: "mono", text: started }),
          ])
        );
      }
    }

    updatedEl.textContent = `Updated: ${new Date().toLocaleTimeString()}`;
  } catch (err) {
    updatedEl.textContent = "GitHub API unavailable";
    showNotice(
      `Could not load live workflow runs from GitHub API (${err.message}). Public API requests are rate-limited to 60/hour per IP.`,
      "warn"
    );
    tbody.appendChild(
      el("tr", {}, [
        el("td", {
          colspan: "6",
          text: "Unable to fetch live runs. Use 'Open in GitHub Actions' above to view directly.",
          style: "color: var(--text-dim)",
        }),
      ])
    );
  }
}

document.getElementById("btn-wf-refresh").addEventListener("click", loadWorkflowRuns);
loadWorkflowRuns();
