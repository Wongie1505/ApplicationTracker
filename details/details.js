// Details page: one application with its links and steps
await initPage();

const appId = new URLSearchParams(location.search).get("id");
const root = document.getElementById("app");
const app = await getApp(appId);

// ---------- Helpers ----------

function val(id) {
  return document.getElementById(id).value.trim();
}

function options(list, selected) {
  return list
    .map(o => `<option ${o === selected ? "selected" : ""}>${esc(o)}</option>`)
    .join("");
}

function findStep(id) {
  return app.steps.find(s => s.id === id);
}

// Save the application. Returns false (and tells you) if it fails.
async function persist() {
  try {
    await saveApp(app);
    return true;
  } catch (error) {
    alert("Could not save: " + error.message);
    return false;
  }
}

// ---------- Drawing ----------

function stepRow(step) {
  const days = daysUntil(step.due);
  const late = !step.done && days !== null && days < 0;

  return `
    <div class="step ${step.done ? "done" : ""}">
      <input type="checkbox" data-toggle="${step.id}" ${step.done ? "checked" : ""}>
      <div class="step-body">
        <div class="${late ? "overdue" : ""}">${esc(step.text)}</div>
        <div class="muted">${formatDate(step.due)}</div>
      </div>
      <input class="wait" data-wait="${step.id}" placeholder="Waiting on" value="${esc(step.waitingOn)}">
      <button type="button" class="ghost danger" data-delete-step="${step.id}">Remove</button>
    </div>`;
}

function renderSteps() {
  document.getElementById("steps-list").innerHTML = app.steps.length
    ? app.steps.map(stepRow).join("")
    : `<p class="muted">No steps yet.</p>`;
}

function renderLinks() {
  document.getElementById("links-list").innerHTML = app.links.length
    ? app.links.map((link, i) => `
        <div class="row link-line">
          <a href="${esc(link.url)}" target="_blank" rel="noopener">${esc(link.title || link.url)}</a>
          <button type="button" class="ghost danger" data-remove-link="${i}">Remove</button>
        </div>`).join("")
    : `<p class="muted">No links yet.</p>`;
}

// "Applied 12 days ago" under the status, once the application is sent
function showAppliedNote() {
  document.getElementById("applied-note").textContent = appliedAgo(app);
}

// When the last step is ticked, offer to mark the application as applied
async function offerApplied() {
  const allDone = app.steps.length > 0 && app.steps.every(s => s.done);

  if (!allDone || app.status !== "In progress") return;
  if (!confirm("All steps done. Mark as applied?")) return;

  setStatus(app, "Applied");
  document.getElementById("status").value = "Applied";

  await persist();
  showAppliedNote();
}

// ---------- Page ----------

function showPage() {
  document.title = `${app.name} - Application Tracker`;

  // The form and its inputs are drawn once. Only the lists redraw after that,
  // so anything you have typed is never wiped by a tick or a remove.
  root.innerHTML = `
    <h1 id="title">${esc(app.name)}</h1>

    <div class="card">
      <label>Name
        <input id="name" value="${esc(app.name)}">
      </label>

      <div class="row">
        <label class="field">Type
          <select id="type">${options(TYPES, app.type)}</select>
        </label>
        <label class="field">Status
          <select id="status">${options(STATUSES, app.status)}</select>
        </label>
        <label class="field">Deadline
          <input id="deadline" type="date" value="${esc(app.deadline)}">
        </label>
      </div>

      <p id="applied-note" class="muted"></p>
    </div>

    <h2>Links</h2>
    <div class="card">
      <div id="links-list"></div>
      <div class="row add-row">
        <input id="new-link-title" placeholder="Title, e.g. Official page">
        <input id="new-link-url" type="url" placeholder="https://...">
      </div>
    </div>

    <h2>Steps</h2>
    <div class="card">
      <div id="steps-list"></div>
    </div>

    <div class="card">
      <div id="new-steps"></div>
      <button type="button" id="add-step-row" class="ghost">+ Add step</button>
    </div>

    <div class="row bottom-actions">
      <button type="button" id="save-changes">Save changes</button>
      <button type="button" id="delete-app" class="danger">Delete application</button>
    </div>
  `;

  renderLinks();
  renderSteps();
  showAppliedNote();
  bind();
}

function bind() {
  const newSteps = document.getElementById("new-steps");
  const saveButton = document.getElementById("save-changes");

  // Status saves right away and keeps the applied date in step with it
  document.getElementById("status").onchange = async e => {
    setStatus(app, e.target.value);
    await persist();
    showAppliedNote();
  };

  document.getElementById("links-list").onclick = async e => {
    const index = e.target.dataset.removeLink;
    if (index === undefined) return;

    app.links.splice(Number(index), 1);
    await persist();
    renderLinks();
  };

  // Ticking a step and "waiting on" save right away
  document.getElementById("steps-list").onchange = async e => {
    const { toggle, wait } = e.target.dataset;

    if (toggle) {
      const checked = e.target.checked;
      findStep(toggle).done = checked;

      await persist();
      renderSteps();

      if (checked) await offerApplied();
    }

    if (wait) {
      findStep(wait).waitingOn = e.target.value.trim();
      await persist();
    }
  };

  document.getElementById("steps-list").onclick = async e => {
    const id = e.target.dataset.deleteStep;
    if (!id) return;

    app.steps = app.steps.filter(s => s.id !== id);
    await persist();
    renderSteps();
  };

  // New step rows: start with one empty row, + adds more
  newSteps.append(stepInputRow());

  document.getElementById("add-step-row").onclick = () => {
    newSteps.append(stepInputRow());
  };

  // Save changes: name, type, deadline, a new link and any new steps
  saveButton.onclick = async () => {
    if (!val("name")) {
      alert("The name can't be empty.");
      return;
    }

    const backup = structuredClone(app);

    app.name = val("name");
    app.type = val("type");
    app.deadline = val("deadline");

    // A link needs a URL. A title on its own is ignored.
    if (val("new-link-url")) {
      app.links.push({ title: val("new-link-title"), url: val("new-link-url") });
    }

    app.steps.push(...readStepRows(newSteps));

    // If saving fails, undo the changes so a retry doesn't duplicate anything
    if (!(await persist())) {
      Object.assign(app, backup);
      return;
    }

    // Clear the "new" inputs and redraw the saved lists
    document.getElementById("new-link-title").value = "";
    document.getElementById("new-link-url").value = "";
    newSteps.innerHTML = "";
    newSteps.append(stepInputRow());

    document.getElementById("title").textContent = app.name;
    document.title = `${app.name} - Application Tracker`;

    renderLinks();
    renderSteps();

    saveButton.textContent = "Saved";
    setTimeout(() => { saveButton.textContent = "Save changes"; }, 1500);
  };

  document.getElementById("delete-app").onclick = async () => {
    if (!confirm("Delete this application and all its steps?")) return;

    try {
      await deleteApp(appId);
      location.href = "../applications/applications.html";
    } catch (error) {
      alert("Could not delete: " + error.message);
    }
  };
}

// ---------- Start ----------

if (app) {
  showPage();
} else {
  root.innerHTML = `<p class="empty">Application not found. <a href="../applications/applications.html">Back to list</a></p>`;
}