// admin.js — fetches users from the API directly, no localStorage required

const API_BASE = "http://127.0.0.1:8000";

fetch(`${API_BASE}/admin/users`)
  .then(res => {
    if (!res.ok) throw new Error("Failed to fetch users");
    return res.json();
  })
  .then(users => {
    const tableBody = document.getElementById("usersTable");
    if (!tableBody) return; // only runs on pages that have this element

    tableBody.innerHTML = "";

    if (users.length === 0) {
      tableBody.innerHTML = "<tr><td colspan='5'>No users found</td></tr>";
      return;
    }

    users.forEach(user => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${user.id}</td>
        <td>${user.fullName || "—"}</td>
        <td>${user.email || "—"}</td>
        <td>
          <span class="badge ${user.diet === 'vegetarian' ? 'veg' : 'nonveg'}">
            ${user.diet || "—"}
          </span>
        </td>
        <td>${user.created_at ? new Date(user.created_at).toLocaleString() : "—"}</td>
      `;
      tableBody.appendChild(row);
    });
  })
  .catch(err => {
    console.error("Error loading users:", err);
    const tableBody = document.getElementById("usersTable");
    if (tableBody) {
      tableBody.innerHTML = `<tr><td colspan='5' style='color:red;'>⚠ Could not load users. Is the API running at ${API_BASE}?</td></tr>`;
    }
  });