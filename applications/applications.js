// Applications list with a status filter
await initPage();

const allApps = await getApps();
const filter = document.getElementById("filter");
const list = document.getElementById("list");

filter.innerHTML =
  `<option value="">All statuses</option>` +
  STATUSES.map(s => `<option value="${s}">${s}</option>`).join("");

filter.onchange = render;

function render() {
  const value = filter.value;

  // Earliest deadline first, undated last
  const shown = allApps
    .filter(app => !value || app.status === value)
    .sort((a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"));

  if (shown.length === 0) {
    list.innerHTML = `<p class="empty">No applications here.</p>`;
    return;
  }

  list.innerHTML = shown.map(app => {
    const open = app.steps.filter(s => !s.done).length;
    const days = daysUntil(app.deadline);
    const live = app.status === "In progress";
    const cls = live && days !== null && days < 0 ? "overdue" : live && days !== null && days <= 7 ? "soon" : "muted";
    const deadline = days === null
      ? "No deadline"
      : live ? `${formatDate(app.deadline)} · ${dueLabel(days)}` : formatDate(app.deadline);

    return `
      <a class="card" href="../details/details.html?id=${app.id}">
        <div class="app-top">
          <strong>${esc(app.name)}</strong>
          <span class="${cls}">${esc(deadline)}</span>
        </div>
        <div class="app-meta">
          <span class="badge">${esc(app.type)}</span>
          <span class="badge">${esc(app.status)}</span>
          <span class="muted">${open} open step${open === 1 ? "" : "s"} · ${app.links.length} link${app.links.length === 1 ? "" : "s"}</span>
        </div>
      </a>`;
  }).join("");
}

render();