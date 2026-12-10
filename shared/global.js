// Shared data layer and helpers used by every page.
// When we move to Supabase, only getApps and setApps change.

const STORAGE_KEY = "application-tracker";
const STATUSES = ["Draft", "Applied", "Interview", "Accepted", "Rejected"];
const TYPES = ["Scholarship", "Internship", "Job", "Grant", "Other"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86400000;

// ---------- Storage ----------

function getApps() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) return JSON.parse(raw);

  // First visit: load demo data so every page has something to show
  const demo = seedData();
  setApps(demo);
  return demo;
}

function setApps(apps) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
}

function seedData() {
  return [
    {
      id: uid(),
      name: "Chevening 2027",
      type: "Scholarship",
      status: "Draft",
      deadline: addDays(40),
      links: [
        { title: "Official scholarship page", url: "https://www.chevening.org" },
        { title: "Application portal", url: "https://www.chevening.org/apply" }
      ],
      steps: [
        { id: uid(), text: "Sign up for portal", due: addDays(1), done: false, waitingOn: "" },
        { id: uid(), text: "Create CV", due: addDays(2), done: false, waitingOn: "" },
        { id: uid(), text: "Request reference letter", due: addDays(3), done: false, waitingOn: "Lecturer" }
      ]
    },
    {
      id: uid(),
      name: "GIS internship, Blantyre firm",
      type: "Internship",
      status: "Applied",
      deadline: addDays(5),
      links: [{ title: "Job post", url: "https://example.com/job" }],
      steps: [
        { id: uid(), text: "Upload transcript", due: addDays(-6), done: true, waitingOn: "" },
        { id: uid(), text: "Confirm interview slot", due: addDays(-2), done: false, waitingOn: "HR office" }
      ]
    },
    {
      id: uid(),
      name: "NGO mapping fellowship",
      type: "Grant",
      status: "Draft",
      deadline: addDays(90),
      links: [{ title: "Fellowship page", url: "https://example.org/fellowship" }],
      steps: [
        { id: uid(), text: "Read eligibility", due: addDays(-1), done: true, waitingOn: "" },
        { id: uid(), text: "Draft motivation letter", due: addDays(6), done: false, waitingOn: "" },
        { id: uid(), text: "Get transcript certified", due: addDays(4), done: false, waitingOn: "Registrar" }
      ]
    }
  ];
}

// ---------- IDs and dates ----------

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function todayISO() {
  return toISO(new Date());
}

function addDays(n) {
  const date = new Date();
  date.setDate(date.getDate() + n);
  return toISO(date);
}

// Days from today to an ISO date. Negative means overdue.
function daysUntil(iso) {
  if (!iso) return null;
  const today = new Date(todayISO() + "T00:00:00");
  const target = new Date(iso + "T00:00:00");
  return Math.round((target - today) / DAY_MS);
}

// "2026-12-12" -> "12 Dec 2026"
function formatDate(iso) {
  if (!iso) return "No date";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// "Overdue", "Due today", "Due in 3 days"
function dueLabel(days) {
  if (days === null) return "No date";
  if (days < 0) return `${-days} days overdue`;
  if (days === 0) return "Due today";
  return `Due in ${days} days`;
}

// ---------- Step rows ----------

// One step row: text + date + remove button
function stepInputRow() {
  const row = document.createElement("div");
  row.className = "step-input row";
  row.innerHTML = `
    <input class="step-text" placeholder="Step, e.g. Create CV">
    <input class="step-date" type="date">
    <button type="button" class="ghost danger">Remove</button>`;

  row.querySelector("button").onclick = () => row.remove();
  return row;
}

// Read every row in a container into step objects, skipping empty ones
function readStepRows(container) {
  return [...container.querySelectorAll(".step-input")]
    .map(row => ({
      id: uid(),
      text: row.querySelector(".step-text").value.trim(),
      due: row.querySelector(".step-date").value,
      done: false,
      waitingOn: ""
    }))
    .filter(step => step.text);
}

// ---------- Helpers ----------

// Escapes text before it goes into innerHTML
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}