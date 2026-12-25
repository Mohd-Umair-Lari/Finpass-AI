import { apiFetch } from "./api.js";
import { initOAuthButtons } from "./oauth.js";

console.log("🔥 register.js loaded");

// GitHub + Google sign-up share the same OAuth flow as sign-in (backend upserts).
initOAuthButtons();

const btn = document.getElementById("register-btn");

btn.addEventListener("click", async () => {
  const payload = {
    Name: document.getElementById("name").value.trim(),
    email: document.getElementById("email").value.trim(),
    password: document.getElementById("password").value,
    Age: document.getElementById("age").value,
    "employment-status": document.getElementById("status").value,

    Goal: {},
    financials: {},
    investments: {},
    progress: {}
  };

  if (!payload.Name || !payload.email || !payload.password) {
    alert("Please fill all required fields");
    return;
  }

  try {
    const res = await apiFetch("/api/signup", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    localStorage.setItem("user", JSON.stringify(res.user));
    if (res.access_token) localStorage.setItem("access_token", res.access_token);
    if (res.refresh_token) localStorage.setItem("refresh_token", res.refresh_token);

    window.open("/static/wizard.html", "_self");

  } catch (err) {
    alert(err.message || "Registration failed");
    console.error(err);
  }
});
