// ================= PASSWORD STRENGTH ================= 
document.addEventListener("DOMContentLoaded", () => {
  const pwd = document.getElementById("regPass");
  if (pwd) {
    pwd.addEventListener("input", () => {
      const val = pwd.value;
      const out = document.getElementById("password-strength");
      if (!out) return;

      if (val.length < 6) {
        out.innerText = "Weak – must be 6 characters";
        out.style.color = "red";
      } 
      else if (!/[A-Z]/.test(val) || !/[0-9]/.test(val)) {
        out.innerText = "Medium – add uppercase & number";
        out.style.color = "orange";
      } 
      else {
        out.innerText = "Strong ✓";
        out.style.color = "green";
      }
    });
  }
});

// ================= ADD / REMOVE ROW =================
function addItem() {
  const row = document.createElement("div");
  row.className = "row mb-3";

  row.innerHTML = `
    <div class="col-md-6">
      <input class="form-control" type="text" name="itemName" required placeholder="Item name">
    </div>
    <div class="col-md-4">
      <input class="form-control" type="number" min="1" name="itemQty" required placeholder="Quantity">
    </div>
    <div class="col-md-2">
      <span class="remove-btn" style="cursor:pointer;" onclick="removeRow(this)">✖</span>
    </div>
  `;

  document.getElementById("items").appendChild(row);
}

function removeRow(el) {
  el.closest(".row").remove();
}

// ================= AUTH TOKEN HELPERS =================
function saveToken(token) { localStorage.setItem("token", token); }
function getToken() { return localStorage.getItem("token"); }
function removeToken() { localStorage.removeItem("token"); }

// ================= AUTH API CALLS =================
async function registerUser(name, email, password) {
  try {
    const res = await fetch("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    });
    return await res.json();
  } catch { return { error: "Network error" }; }
}

async function loginUser(email, password) {
  try {
    const res = await fetch("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    return await res.json();
  } catch { return { error: "Network error" }; }
}

// ================= PROTECTED API CALLS =================
async function saveToAPIProtected(name, qty) {
  const token = getToken();
  if (!token) return { error: "Not authenticated" };

  try {
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
      },
      body: JSON.stringify({ name, qty })
    });
    return await res.json();
  } catch { return { error: "Network error" }; }
}

async function loadFromAPIProtected() {
  const token = getToken();
  if (!token) return { error: "Not authenticated" };

  try {
    const res = await fetch("/api/items", {
      headers: { "Authorization": "Bearer " + token }
    });
    return await res.json();
  } catch { return { error: "Network error" }; }
}

async function deleteItemProtected(id) {
  const token = getToken();
  if (!token) return { error: "Not authenticated" };

  try {
    const res = await fetch(`/api/items/${id}`, {
      method: "DELETE",
      headers: { "Authorization": "Bearer " + token }
    });
    return await res.json();
  } catch { return { error: "Network error" }; }
}

// ================= UI ACTIONS =================
async function saveToAPI() {
  const nameInput = document.querySelector("input[name='itemName']");
  const qtyInput = document.querySelector("input[name='itemQty']");

  if (!nameInput || !qtyInput) return alert("No item input found");

  const name = nameInput.value.trim();
  const qty = qtyInput.value;

  if (!name || !qty) return alert("Please fill item name and quantity.");

  const res = await saveToAPIProtected(name, qty);
  if (res.error === "Not authenticated") return alert("Please login first.");
  if (res.error) return alert("Error: " + res.error);

  alert("Item saved!");
  loadFromAPI();
}

async function loadFromAPI() {
  const data = await loadFromAPIProtected();
  if (data.error === "Not authenticated") return alert("Please login.");
  if (data.error) return alert("Error: " + data.error);
  renderAPI(data);
}

function renderAPI(items) {
  const container = document.getElementById("apiResults");
  if (!container) return;

  if (!items.length) {
    container.innerHTML = "<p>No items saved.</p>";
    return;
  }

  let html = `<table class="table table-bordered"><thead><tr><th>ID</th><th>Name</th><th>Qty</th><th>Delete</th></tr></thead><tbody>`;
  items.forEach(i => {
    const id = i.id || i._id;
    html += `<tr>
      <td>${id}</td>
      <td>${escapeHtml(i.name)}</td>
      <td>${i.qty}</td>
      <td><button class="btn btn-danger btn-sm" onclick="deleteItem('${id}')">Delete</button></td>
    </tr>`;
  });
  html += "</tbody></table>";
  container.innerHTML = html;
}

async function deleteItem(id) {
  const res = await deleteItemProtected(id);
  if (res.error) return alert("Error: " + res.error);
  loadFromAPI();
}

// ================= AUTH UI FUNCTIONS =================
async function doRegister() {
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPass").value;

  if (!name || !email || !password) return alert("Fill all fields.");

  const res = await registerUser(name, email, password);
  if (res.error) return alert("Register failed: " + res.error);

  if (res.token) {
    saveToken(res.token);
    alert("Registered & logged in!");
    window.location.href = "/"; // redirect to home / items page
  }
}

async function doLogin() {
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPass").value;

  if (!email || !password) return alert("Fill all fields.");

  const res = await loginUser(email, password);
  if (res.error) return alert("Login failed: " + res.error);

  if (res.token) {
    saveToken(res.token);
    alert("Login successful!");
    window.location.href = "/"; // redirect to home / items page
  }
}

function logout() {
  removeToken();
  alert("Logged out.");
  document.getElementById("apiResults")?.remove();
}

// ================= HTML ESCAPE =================
function escapeHtml(unsafe) {
  return String(unsafe)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
