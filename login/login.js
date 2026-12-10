// Login page: email + password through Supabase Auth
const form = document.getElementById("login-form");
const message = document.getElementById("message");

// Already logged in? Skip straight to the dashboard
const session = await db.auth.getSession();

if (session.data.session) {
  location.href = ROOT + "index.html";
}

function credentials() {
  return {
    email: document.getElementById("email").value.trim(),
    password: document.getElementById("password").value
  };
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  message.textContent = "Logging in...";

  const { error } = await db.auth.signInWithPassword(credentials());

  if (error) {
    message.textContent = error.message;
    return;
  }

  location.href = ROOT + "index.html";
});

document.getElementById("signup").onclick = async () => {
  if (!form.reportValidity()) return;
  message.textContent = "Creating account...";

  const { data, error } = await db.auth.signUp(credentials());

  if (error) {
    message.textContent = error.message;
    return;
  }

  // No session means Supabase is waiting for email confirmation
  if (!data.session) {
    message.textContent = "Check your email to confirm, then log in.";
    return;
  }

  location.href = ROOT + "index.html";
};