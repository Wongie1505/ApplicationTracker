// Dashboard: three clickable stats and the upcoming steps
await initPage();

const apps = await getApps();

const isOpen = app => app.status !== "Accepted" && app.status !== "Rejected";

// Applied means the status is Applied or further along
const appliedApps = apps.filter(a => STATUSES.indexOf(a.status) >= 1);

// Open steps across open applications, earliest due first, undated last
const openSteps = apps
  .filter(isOpen)
  .flatMap(app => app.steps.filter(s => !s.done).map(step => ({ app, step })))
  .sort((a, b) => (a.step.due || "9999").localeCompare(b.step.due || "9999"));

// Open steps waiting on someone else
const pendingSteps = openSteps.filter(({ step }) => step.waitingOn);

// Open applications with a deadline in the next 7 days (overdue included)
const nearingApps = apps
  .filter(a => {
    const days = daysUntil(a.deadline);
    return isOpen(a) && days !== null && days <= 7;
  })
  .sort((a, b) => a.deadline.localeCompare(b.deadline));

document.getElementById("applied").textContent = appliedApps.length;
document.getElementById("pending").textContent = pendingSteps.length;
document.getElementById("nearing").textContent = nearingApps.length;

// ---------- Cards ----------

function urgencyClass(days) {
  if (days === null) return "";
  if (days < 0) return "overdue";
  return days <= 3 ? "soon" : "";
}

function appCard(app) {
  const days = daysUntil(app.deadline);
  const label = days === null ? "" : ` (${esc(dueLabel(days))})`;

  return `
    <a class="card" href="details/details.html?id=${app.id}">
      <strong>${esc(app.name)}</strong>
      <div class="muted">${esc(app.type)} · ${esc(app.status)}</div>
      <div class="${urgencyClass(days)}">Deadline: ${formatDate(app.deadline)}${label}</div>
    </a>`;
}

function stepCard({ app, step }) {
  const days = daysUntil(step.due);
  const when = days === null ? "No date" : `${dueLabel(days)} · ${formatDate(step.due)}`;
  const waiting = step.waitingOn ? ` · waiting on ${esc(step.waitingOn)}` : "";

  return `
    <a class="card" href="details/details.html?id=${app.id}">
      <div class="${urgencyClass(days)}">${esc(when)}</div>
      <strong>${esc(step.text)}</strong>
      <div class="muted">${esc(app.name)}${waiting}</div>
    </a>`;
}

function list(items, emptyText) {
  return items.length ? items.join("") : `<p class="empty">${emptyText}</p>`;
}

// ---------- Stat details panel ----------

const views = {
  applied: {
    title: "Applied",
    html: list(appliedApps.map(appCard), "Nothing applied yet.")
  },
  pending: {
    title: "Pending: waiting on someone",
    html: list(pendingSteps.map(stepCard), "Nothing is waiting on anyone.")
  },
  nearing: {
    title: "Nearing deadline (next 7 days)",
    html: list(nearingApps.map(appCard), "No deadlines this week.")
  }
};

const panel = document.getElementById("panel");
const stats = document.querySelectorAll(".stat");
let current = "";

function showPanel() {
  stats.forEach(btn => btn.classList.toggle("active", btn.dataset.view === current));

  panel.innerHTML = current
    ? `<h2>${views[current].title}</h2>${views[current].html}`
    : "";
}

// Click a stat to open its details, click again to close
stats.forEach(btn => {
  btn.onclick = () => {
    current = current === btn.dataset.view ? "" : btn.dataset.view;
    showPanel();
  };
});

// ---------- Coming up ----------

const coming = document.getElementById("coming");

coming.innerHTML = list(
  openSteps.slice(0, 10).map(stepCard),
  "Nothing due. Add an application to get started."
);