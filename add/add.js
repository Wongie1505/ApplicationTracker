// Add page: builds an application from the form
await initPage();

const form = document.getElementById("add-form");
const linksBox = document.getElementById("links");
const stepsBox = document.getElementById("steps");

fillSelect("f-type", TYPES);
fillSelect("f-status", STATUSES);

function fillSelect(id, options) {
  document.getElementById(id).innerHTML =
    options.map(o => `<option>${esc(o)}</option>`).join("");
}

// One title + URL pair
function linkRow() {
  const row = document.createElement("div");
  row.className = "link-row row";
  row.innerHTML = `
    <input class="link-title" placeholder="Title, e.g. Official page">
    <input class="link-url" type="url" placeholder="https://...">
    <button type="button" class="ghost danger">Remove</button>`;

  row.querySelector("button").onclick = () => row.remove();
  return row;
}

document.getElementById("add-link").onclick = () => {
  linksBox.append(linkRow());
};

linksBox.append(linkRow());

// Steps: start with one empty row, + adds more
stepsBox.append(stepInputRow());

document.getElementById("add-step").onclick = () => {
  const row = stepInputRow();
  stepsBox.append(row);
  row.querySelector(".step-text").focus();
};

form.addEventListener("submit", async e => {
  e.preventDefault();

  const links = [...linksBox.querySelectorAll(".link-row")]
    .map(row => ({
      title: row.querySelector(".link-title").value.trim(),
      url: row.querySelector(".link-url").value.trim()
    }))
    .filter(link => link.url);

  const app = {
    name: document.getElementById("f-name").value.trim(),
    type: document.getElementById("f-type").value,
    status: document.getElementById("f-status").value,
    deadline: document.getElementById("f-deadline").value,
    links,
    steps: readStepRows(stepsBox)
  };

  // Stamps the applied date if you add something that is already sent
  setStatus(app, app.status);

  try {
    const saved = await addApp(app);
    location.href = `../details/details.html?id=${saved.id}`;
  } catch (error) {
    alert("Could not save: " + error.message);
  }
});