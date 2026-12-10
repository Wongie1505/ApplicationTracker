// Dashboard: three clickable stats and the upcoming steps
await initPage();

let apps = await getApps();
let current = "";
let views = {};

// Outcomes you can set straight from an Applied card
const RESULTS = ["Interview", "Accepted", "Rejected", "No response"];

const panel = document.getElementById("panel");
const stats = document.querySelectorAll(".stat");
const coming = document.getElementById("coming");

// ---------- Cards ----------

function urgencyClass(days) {
  if (days === null) return "";
  if (days < 0) return "overdue";
  return days <= 3 ? "soon" : "";
}

function deadlineLine(app) {
  const days = daysUntil(app.deadline);
  const label = days === null ? "" : ` (${esc(dueLabel(days))})`;

  return `<div class="${urgencyClass(days)}">Deadline: ${formatDate(app.deadline)}${label}</div>`;
}

// An application still being prepared
function progressCard(app) {
  const open = app.steps.filter(s => !s.done);
  const waiting = [...new Set(open.map(s => s.waitingOn).filter(Boolean))];

  return `
    <a class="card" href="details/details.html?id=${app.id}">
      <strong>${esc(app.name)}</strong>
      <div class="muted">${esc(app.type)} · ${open.length} open step${open.length === 1 ? "" : "s"}</div>
      ${waiting.length ? `<div class="muted">Waiting on: ${esc(waiting.join(", "))}</div>` : ""}
      ${deadlineLine(app)}
    </a>`;
}

// A sent application, with buttons to record the result
function awaitingCard(app) {
  const ago = appliedAgo(app);

  const buttons = RESULTS
    .filter(result => result !== app.status)
    .map(result => `<button class="ghost" data-id="${app.id}" data-status="${result}">${result}</button>`)
    .join("");

  return `
    <div class="card">
      <a class="title" href="details/details.html?id=${app.id}">${esc(app.name)}</a>
      <div class="muted">${esc(app.status)}${ago ? " · " + esc(ago) : ""}</div>
      <div class="row result-row">${buttons}</div>
    </div>`;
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

// ---------- Draw everything from the current data ----------

function render() {
  // Still being prepared, earliest deadline first, undated last
  const inProgress = apps
    .filter(a => a.status === "In progress")
    .sort((a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"));

  // Sent and waiting for a result, longest wait first
  const awaiting = apps
    .filter(a => WAITING.includes(a.status))
    .sort((a, b) => (a.applied_at || "9999").localeCompare(b.applied_at || "9999"));

  // Unsent applications with a deadline in the next 7 days (overdue included)
  const nearing = inProgress.filter(a => {
    const days = daysUntil(a.deadline);
    return days !== null && days <= 7;
  });

  const openSteps = inProgress
    .flatMap(app => app.steps.filter(s => !s.done).map(step => ({ app, step })))
    .sort((a, b) => (a.step.due || "9999").localeCompare(b.step.due || "9999"));

  document.getElementById("applied").textContent = awaiting.length;
  document.getElementById("pending").textContent = inProgress.length;
  document.getElementById("nearing").textContent = nearing.length;

  views = {
    applied: {
      title: "Applied: waiting for a result",
      html: list(awaiting.map(awaitingCard), "Nothing is waiting on a result.")
    },
    pending: {
      title: "Pending: still in progress",
      html: list(inProgress.map(progressCard), "Nothing in progress.")
    },
    nearing: {
      title: "Nearing deadline (next 7 days)",
      html: list(nearing.map(progressCard), "No deadlines this week.")
    }
  };

  showPanel();

  coming.innerHTML = list(
    openSteps.slice(0, 10).map(stepCard),
    "Nothing due. Add an application to get started."
  );
}

function showPanel() {
  stats.forEach(btn => btn.classList.toggle("active", btn.dataset.view === current));

  panel.innerHTML = current
    ? `<h2>${views[current].title}</h2>${views[current].html}`
    : "";
}

// ---------- Clicks ----------

// Click a stat to open its details, click again to close
stats.forEach(btn => {
  btn.onclick = () => {
    current = current === btn.dataset.view ? "" : btn.dataset.view;
    showPanel();
  };
});

// Result buttons on Applied cards
panel.onclick = async e => {
  const { id, status } = e.target.dataset;
  if (!id || !status) return;

  const app = apps.find(a => a.id === id);
  setStatus(app, status);

  try {
    await saveApp(app);
  } catch (error) {
    alert("Could not save: " + error.message);
    return;
  }

  render();
};

render();