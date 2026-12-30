
let currentPage = "dashboard";

const app = document.getElementById("app-content");
const modalContainer = document.getElementById("modal-container");

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(value) || 0);
}

function dateLabel(value) {
  if (!value) return "Not provided";

  return new Date(value + "T00:00:00")
    .toLocaleDateString("en-IN");
}

async function navigate(page) {
  currentPage = page;

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  await render();
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    navigate(button.dataset.page);
  });
});

async function render() {
  app.innerHTML = '<div class="loading">Loading...</div>';

  try {
    if (currentPage === "dashboard") await renderDashboard();
    if (currentPage === "companies") await renderCompanies();
    if (currentPage === "customers") await renderCustomers();
    if (currentPage === "settings") await renderSettings();
    if (currentPage === "inventory") await renderInventory();
  } catch (error) {
    console.error(error);
    app.innerHTML = `
      <div class="empty">
        <strong>Unable to load this page</strong>
        Please refresh the application and try again.
      </div>`;
  }
}

async function renderDashboard() {
  const companies = await getAllRecords("companies");
  const customers = await getAllRecords("customers");
  const invoices = await getAllRecords("invoices");

  const sales = invoices.reduce(
    (sum, item) => sum + Number(item.total || 0), 0
  );

  const paid = invoices.reduce(
    (sum, item) => sum + Number(item.paid || 0), 0
  );

  const pending = invoices.reduce(
    (sum, item) =>
      sum + Math.max(0, Number(item.total || 0) - Number(item.paid || 0)),
    0
  );

  app.innerHTML = `
    <div class="page-heading">
      <div>
        <h2>Dashboard</h2>
        <div class="subtitle">Your business at a glance</div>
      </div>
    </div>

    <div class="notice">
      Welcome to My Business Manager.
      Your records are stored locally on this device.
    </div>

    <div class="stats-grid">
      ${statCard("Companies", companies.length, "Registered businesses")}
      ${statCard("Customers", customers.length, "Saved profiles")}
      ${statCard("Total sales", money(sales), "Recorded invoices")}
      ${statCard("Collected", money(paid), "Recorded payments")}
      ${statCard("Outstanding", money(pending), "Unpaid invoice balance")}
      ${statCard("Invoices", invoices.length, "Total recorded invoices")}
    </div>

    <div class="section-title">Quick actions</div>

    <div class="panel">
      <div class="record-actions">
        <button class="btn" data-action="add-company">+ Add company</button>
        <button class="btn btn-secondary" data-action="add-customer">
          + Add customer
        </button>
      </div>
    </div>

    <div class="section-title">Recent companies</div>
    ${companies.length
      ? companies.slice(-3).reverse().map(companyCard).join("")
      : emptyState("No companies yet", "Add your first company to get started.")
    }

    <div class="section-title">Recent customers</div>
    ${customers.length
      ? customers.slice(-3).reverse().map(customerCard).join("")
      : emptyState("No customers yet", "Your saved customers will appear here.")
    }
  `;
}

function statCard(label, value, note) {
  return `
    <div class="stat-card">
      <div class="stat-label">${escapeHTML(label)}</div>
      <div class="stat-value">${escapeHTML(value)}</div>
      <div class="stat-note">${escapeHTML(note)}</div>
    </div>
  `;
}

function emptyState(title, description) {
  return `
    <div class="empty">
      <strong>${escapeHTML(title)}</strong>
      ${escapeHTML(description)}
    </div>
  `;
}

function companyCard(company) {
  return `
    <div class="record-card">
      <div class="record-name">${escapeHTML(company.name)}</div>
      <div class="record-detail">
        ${escapeHTML(company.phone || "No phone number")}
        <br>
        ${escapeHTML(company.address || "No address")}
      </div>
      <div class="record-actions">
        <button class="small-btn"
          data-action="edit-company"
          data-id="${escapeHTML(company.id)}">Edit</button>
        <button class="small-btn"
          data-action="delete-company"
          data-id="${escapeHTML(company.id)}">Delete</button>
      </div>
    </div>
  `;
}

function customerCard(customer) {
  return `
    <div class="record-card">
      <div class="record-name">${escapeHTML(customer.name)}</div>
      <div class="record-detail">
        Phone: ${escapeHTML(customer.phone || "Not provided")}
        <br>
        Email: ${escapeHTML(customer.email || "Not provided")}
        <br>
        Company: ${escapeHTML(customer.companyName || "Not assigned")}
      </div>
      <div class="record-actions">
        <button class="small-btn"
          data-action="edit-customer"
          data-id="${escapeHTML(customer.id)}">Edit</button>
        <button class="small-btn"
          data-action="delete-customer"
          data-id="${escapeHTML(customer.id)}">Delete</button>
      </div>
    </div>
  `;
}

async function renderCompanies() {
  const companies = await getAllRecords("companies");

  app.innerHTML = `
    <div class="page-heading">
      <div>
        <h2>Companies</h2>
        <div class="subtitle">Manage your business identities</div>
      </div>
      <button class="btn" data-action="add-company">+ Add</button>
    </div>

    ${companies.length
      ? companies.map(companyCard).join("")
      : emptyState("No companies added", "Create your first company.")
    }
  `;
}

async function renderCustomers() {
  const customers = await getAllRecords("customers");

  app.innerHTML = `
    <div class="page-heading">
      <div>
        <h2>Customers</h2>
        <div class="subtitle">${customers.length} saved profiles</div>
      </div>
      <button class="btn" data-action="add-customer">+ Add</button>
    </div>

    <input class="search" id="customer-search"
      placeholder="Search customer by name or phone">

    <div id="customer-list">
      ${customers.length
        ? customers.map(customerCard).join("")
        : emptyState("No customers yet", "Add your first customer.")
      }
    </div>
  `;

  document.getElementById("customer-search")
    .addEventListener("input", event => {
      const term = event.target.value.toLowerCase();

      const filtered = customers.filter(customer =>
        [customer.name, customer.phone, customer.email]
          .some(value => String(value || "").toLowerCase().includes(term))
      );

      document.getElementById("customer-list").innerHTML =
        filtered.length
          ? filtered.map(customerCard).join("")
          : emptyState("No matching customers", "Try another search.");
    });
}

async function renderSettings() {
  const companies = await getAllRecords("companies");
  const customers = await getAllRecords("customers");

  app.innerHTML = `
    <div class="page-heading">
      <div>
        <h2>Settings</h2>
        <div class="subtitle">Application information</div>
      </div>
    </div>

    <div class="record-card">
      <div class="record-name">My Business Manager</div>
      <div class="record-detail">
        Version 1.0.0<br>
        Offline-first business management application
      </div>
    </div>

    <div class="section-title">Database overview</div>

    <div class="panel">
      Companies: ${companies.length}<br><br>
      Customers: ${customers.length}<br><br>
      Storage: Local IndexedDB
    </div>

    <div class="section-title">About</div>
    <div class="panel">
      This application is currently in its first development phase.
      Invoice, inventory, payment and reporting modules will be
      introduced in later phases.
    </div>
  `;
}

function showModal(title, fields, values = {}) {
  const inputs = fields.map(field => `
    <div class="form-group">
      <label for="field-${field.name}">${escapeHTML(field.label)}</label>
      ${field.type === "textarea"
        ? `<textarea class="form-control" id="field-${field.name}"
            name="${field.name}">${escapeHTML(values[field.name] || "")}</textarea>`
        : `<input class="form-control"
            id="field-${field.name}"
            name="${field.name}"
            type="${field.type || "text"}"
            value="${escapeHTML(values[field.name] || "")}"
            ${field.required ? "required" : ""}>`
      }
    </div>
  `).join("");

  modalContainer.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal">
        <h2>${escapeHTML(title)}</h2>

        <form id="record-form">
          ${inputs}

          <div class="form-actions">
            <button type="button" class="btn btn-secondary"
              data-action="close-modal">Cancel</button>
            <button type="submit" class="btn">Save record</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.getElementById("record-form")
    .addEventListener("submit", async event => {
      event.preventDefault();

      const formData = new FormData(event.target);
      const result = Object.fromEntries(formData.entries());

      await saveCallback(result);
    });

  let saveCallback = async () => {};
  return {
    onSave(callback) {
      saveCallback = callback;
    }
  };
}

async function addCompany(existing = null) {
  const form = showModal(
    existing ? "Edit company" : "Add company",
    [
      {name: "name", label: "Company name", required: true},
      {name: "phone", label: "Phone number", type: "tel"},
      {name: "email", label: "Email", type: "email"},
      {name: "gstin", label: "GSTIN"},
      {name: "address", label: "Business address", type: "textarea"}
    ],
    existing || {}
  );

  form.onSave(async data => {
    if (!data.name.trim()) {
      alert("Please enter a company name.");
      return;
    }

    await saveRecord("companies", {
      ...data,
      id: existing ? existing.id : createId(),
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    modalContainer.innerHTML = "";
    await render();
  });
}

async function addCustomer(existing = null) {
  const companies = await getAllRecords("companies");

  const form = showModal(
    existing ? "Edit customer" : "Add customer",
    [
      {name: "name", label: "Customer name", required: true},
      {name: "phone", label: "Phone number", type: "tel"},
      {name: "email", label: "Email", type: "email"},
      {name: "gstin", label: "GSTIN"},
      {name: "address", label: "Address", type: "textarea"}
    ],
    existing || {}
  );

  const companyOptions = `
    <div class="form-group">
      <label for="field-companyId">Associated company</label>
      <select class="form-control" id="field-companyId" name="companyId">
        <option value="">No company selected</option>
        ${companies.map(company => `
          <option value="${escapeHTML(company.id)}"
            ${existing?.companyId === company.id ? "selected" : ""}>
            ${escapeHTML(company.name)}
          </option>
        `).join("")}
      </select>
    </div>
  `;

  document.getElementById("field-name")
    .closest(".form-group").insertAdjacentHTML("beforebegin", companyOptions);

  form.onSave(async data => {
    if (!data.name.trim()) {
      alert("Please enter a customer name.");
      return;
    }

    const company = companies.find(item => item.id === data.companyId);

    await saveRecord("customers", {
      ...data,
      companyName: company?.name || "",
      id: existing ? existing.id : createId(),
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    modalContainer.innerHTML = "";
    await render();
  });
}

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === "add-company") await addCompany();

  if (action === "add-customer") await addCustomer();

  if (action === "close-modal") {
    modalContainer.innerHTML = "";
  }

  if (action === "edit-company") {
    const record = await getRecord("companies", id);
    if (record) await addCompany(record);
  }

  if (action === "edit-customer") {
    const record = await getRecord("customers", id);
    if (record) await addCustomer(record);
  }

  if (action === "delete-company") {
    const customers = await getAllRecords("customers");
    const linked = customers.some(customer => customer.companyId === id);

    if (linked) {
      alert("This company has linked customers. Remove or reassign those customers before deleting it.");
      return;
    }

    if (confirm("Delete this company?")) {
      await deleteRecord("companies", id);
      await render();
    }
  }

  if (action === "delete-customer") {
    if (confirm("Delete this customer profile?")) {
      await deleteRecord("customers", id);
      await render();
    }
  }
});

async function startApp() {
  await openDatabase();

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => console.error("Offline setup failed:", error));
  }

  await render();
}

startApp().catch(error => {
  console.error(error);
  app.innerHTML = `
    <div class="empty">
      <strong>Database could not be opened</strong>
      Please reload the application.
    </div>`;
});
