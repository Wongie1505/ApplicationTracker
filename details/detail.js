// Details page: one application with its links and steps
await initPage();

const appId = new URLSearchParams(location.search).get("id");
const root = document.getElementById("app");
const app = await getApp(appId);

// Apply a change to this app, save, and redraw
async function update(change) {
  change(app);

  try {
    await saveApp(app);
  } catch (error) {
    alert("Could not save: " + error.message);
  }

  render();
}

function findStep(app, id) {
  return app.steps.find(s => s.id === id);
}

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
      <button class="ghost danger" data-delete-step="${step.id}">Remove</button>
    </div>`;
}

function render() {
  if (!app) {
    root.innerHTML = `<p class="empty">Application not found. <a href="../applications/applications.html">Back to list</a></p>`;
    return;
  }

  document.title = `${app.name} - Application Tracker`;

  root.innerHTML = `
    <h1>${esc(app.name)}</h1>

    <div class="card row">
      <label>Status
        <select id="status">
          ${STATUSES.map(s => `<option ${s === app.status ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </label>
      <label>Deadline
        <input id="deadline" type="date" value="${app.deadline}">
      </label>
      <span class="badge">${esc(app.type)}</span>
    </div>

    <h2>Links</h2>
    <div class="card">
      ${app.links.length
        ? app.links.map((link, i) => `
          <div class="row link-line">
            <a href="${esc(link.url)}" target="_blank" rel="noopener">${esc(link.title || link.url)}</a>
            <button class="ghost danger" data-remove-link="${i}">Remove</button>
          </div>`).join("")
        : `<p class="muted">No links yet.</p>`}

      <div class="row add-row">
        <input id="new-link-title" placeholder="Title, e.g. Official page">
        <input id="new-link-url" type="url" placeholder="https://...">
        <button id="add-link">Add link</button>
      </div>
    </div>

    <h2>Steps</h2>
    <div class="card">
      ${app.steps.length
        ? app.steps.map(stepRow).join("")
        : `<p class="muted">No steps yet.</p>`}
    </div>

    <div class="card">
      <div id="new-steps"></div>
      <div class="row actions">
        <button type="button" id="add-step-row" class="ghost">+ Add step</button>
        <button type="button" id="save-steps">Save steps</button>
      </div>
    </div>

    <button id="delete-app" class="danger">Delete application</button>
  `;

  bind();
}

function bind() {
  document.getElementById("status").onchange = e => {
    update(app => { app.status = e.target.value; });
  };

  document.getElementById("deadline").onchange = e => {
    update(app => { app.deadline = e.target.value; });
  };

  root.querySelectorAll("[data-remove-link]").forEach(btn => {
    btn.onclick = () => {
      update(app => { app.links.splice(Number(btn.dataset.removeLink), 1); });
    };
  });

  document.getElementById("add-link").onclick = () => {
    const title = document.getElementById("new-link-title").value.trim();
    const url = document.getElementById("new-link-url").value.trim();
    if (!url) return;

    update(app => { app.links.push({ title, url }); });
  };

  root.querySelectorAll("[data-toggle]").forEach(box => {
    box.onchange = () => {
      update(app => { findStep(app, box.dataset.toggle).done = box.checked; });
    };
  });

  root.querySelectorAll("[data-wait]").forEach(input => {
    input.onchange = () => {
      update(app => { findStep(app, input.dataset.wait).waitingOn = input.value.trim(); });
    };
  });

  root.querySelectorAll("[data-delete-step]").forEach(btn => {
    btn.onclick = () => {
      update(app => {
        app.steps = app.steps.filter(s => s.id !== btn.dataset.deleteStep);
      });
    };
  });

  // New step rows: start with one empty row, + adds more
  const newSteps = document.getElementById("new-steps");
  newSteps.append(stepInputRow());

  document.getElementById("add-step-row").onclick = () => {
    newSteps.append(stepInputRow());
  };

  document.getElementById("save-steps").onclick = () => {
    const added = readStepRows(newSteps);
    if (added.length === 0) return;

    update(app => { app.steps.push(...added); });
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

render();