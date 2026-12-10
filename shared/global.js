// Shared data layer and helpers used by every page.
// Data lives in Supabase. Every page except login calls initPage() first.

// Absolute URL of the project root, so links work from any folder
const ROOT = document.currentScript.src.replace(/shared\/global\.js.*$/, "");

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const STATUSES = ["In progress", "Applied", "Interview", "Accepted", "Rejected", "No response", "Missed"];

// Sent, and waiting to hear back
const WAITING = ["Applied", "Interview"];
const TYPES = ["Scholarship", "Internship", "Job", "Grant", "Other"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86400000;

// ---------- Auth ----------

// Every page except login calls this first. Logged-out visitors are sent to
// the login page, and logged-in ones get a log out button in the header.
async function initPage() {
  const { data } = await db.auth.getSession();

  if (!data.session) {
    location.href = ROOT + "login/login.html";
    await new Promise(() => {}); // never resolves, so the page script stops here
  }

  const logout = document.createElement("button");
  logout.className = "ghost";
  logout.textContent = "Log out";

  logout.onclick = async () => {
    await db.auth.signOut();
    location.href = ROOT + "login/login.html";
  };

  document.querySelector("header").append(logout);
}

// ---------- Data ----------

// Database row -> app object the pages use
function toApp(row) {
  return {
    ...row,
    deadline: row.deadline || "",
    applied_at: row.applied_at || "",
    status: row.status === "Draft" ? "In progress" : row.status
  };
}

async function getApps() {
  const { data, error } = await db
    .from("applications")
    .select("*")
    .order("created_at");

  if (error) throw error;
  return data.map(toApp);
}

// Returns null if the id doesn't exist or isn't yours
async function getApp(id) {
  const { data, error } = await db
    .from("applications")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  return toApp(data);
}

async function addApp(app) {
  const { data, error } = await db
    .from("applications")
    .insert({ ...app, deadline: app.deadline || null, applied_at: app.applied_at || null })
    .select()
    .single();

  if (error) throw error;
  return toApp(data);
}

// Saves the fields the details page can change
async function saveApp(app) {
  const { error } = await db
    .from("applications")
    .update({
      name: app.name,
      type: app.type,
      status: app.status,
      applied_at: app.applied_at || null,
      deadline: app.deadline || null,
      links: app.links,
      steps: app.steps
    })
    .eq("id", app.id);

  if (error) throw error;
}

async function deleteApp(id) {
  const { error } = await db.from("applications").delete().eq("id", id);
  if (error) throw error;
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

// Change status and keep the applied date in step with it
function setStatus(app, status) {
  app.status = status;

  const sent = status !== "In progress" && status !== "Missed";

  if (!sent) {
    app.applied_at = "";
  } else if (!app.applied_at) {
    app.applied_at = todayISO();
  }
}

// "Applied today", "Applied 12 days ago", or "" when there is no date
function appliedAgo(app) {
  if (!app.applied_at) return "";

  const days = -daysUntil(app.applied_at);
  if (days <= 0) return "Applied today";

  return `Applied ${days} day${days === 1 ? "" : "s"} ago`;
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