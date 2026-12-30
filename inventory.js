
// MY BUSINESS MANAGER
// PHASE 2: BRAND AND INVENTORY MODULE

async function renderInventory() {
  const brands = await getAllRecords("brands");
  const products = await getAllRecords("products");

  const lowStock = products.filter(
    p => Number(p.stock) <= Number(p.minStock)
  );

  const totalValue = products.reduce(
    (sum, p) => sum + Number(p.stock) * Number(p.purchasePrice),
    0
  );

  app.innerHTML = `
    <div class="page-heading">
      <div>
        <h2>Inventory</h2>
        <div class="subtitle">Manage brands, products and stock</div>
      </div>
    </div>

    <div class="stats-grid">
      ${statCard("Total brands", brands.length, "Registered brands")}
      ${statCard("Total products", products.length, "Product catalogue")}
      ${statCard("Low stock", lowStock.length, "Products needing attention")}
      ${statCard("Stock value", money(totalValue), "At purchase price")}
    </div>

    <div class="record-actions">
      <button class="btn" data-inventory-action="add-brand">
        + Add brand
      </button>
      <button class="btn btn-secondary"
        data-inventory-action="add-product">
        + Add product
      </button>
    </div>

    <div class="section-title">Brand management</div>

    ${brands.length
      ? brands.map(brand => `
        <div class="record-card">
          <div class="record-top">
            <div>
              <div class="record-name">${escapeHTML(brand.name)}</div>
              <div class="record-detail">
                ${products.filter(p => p.brandId === brand.id).length}
                products
              </div>
            </div>
            <button class="small-btn"
              data-inventory-action="edit-brand"
              data-id="${escapeHTML(brand.id)}">Edit</button>
          </div>

          <div class="record-actions">
            <button class="small-btn"
              data-inventory-action="delete-brand"
              data-id="${escapeHTML(brand.id)}">Delete brand</button>
          </div>
        </div>
      `).join("")
      : emptyState("No brands yet", "Add your first brand.")
    }

    <div class="section-title">Product catalogue</div>

    <input id="inventory-search" class="search"
      placeholder="Search product, SKU or brand">

    <select id="brand-filter" class="form-control"
      style="margin-bottom:14px">
      <option value="">All brands</option>
      ${brands.map(brand => `
        <option value="${escapeHTML(brand.id)}">
          ${escapeHTML(brand.name)}
        </option>
      `).join("")}
    </select>

    <div id="inventory-product-list">
      ${products.length
        ? products.map(inventoryProductCard).join("")
        : emptyState("No products yet", "Add products to your catalogue.")
      }
    </div>
  `;

  const search = document.getElementById("inventory-search");
  const filter = document.getElementById("brand-filter");

  const updateList = () => {
    const term = search.value.trim().toLowerCase();
    const brandId = filter.value;

    const filtered = products.filter(product => {
      const matchesSearch = [
        product.name,
        product.sku,
        product.brandName
      ].some(value =>
        String(value || "").toLowerCase().includes(term)
      );

      return matchesSearch &&
        (!brandId || product.brandId === brandId);
    });

    document.getElementById("inventory-product-list").innerHTML =
      filtered.length
        ? filtered.map(inventoryProductCard).join("")
        : emptyState("No products found", "Try another search.");
  };

  search.addEventListener("input", updateList);
  filter.addEventListener("change", updateList);
}

function inventoryProductCard(product) {
  const stock = Number(product.stock);
  const minimum = Number(product.minStock);
  const isLow = stock <= minimum;

  return `
    <div class="record-card">
      <div class="record-top">
        <div>
          <div class="record-name">${escapeHTML(product.name)}</div>
          <div class="record-detail">
            Brand: ${escapeHTML(product.brandName)}
            <br>
            SKU: ${escapeHTML(product.sku || "Not assigned")}
          </div>
        </div>
        <span class="small-btn"
          style="color:${isLow ? "#d94b55" : "#15966a"}">
          ${isLow ? "Low stock" : "In stock"}
        </span>
      </div>

      <div class="record-detail">
        Purchase price: <b>${money(product.purchasePrice)}</b>
        <br>
        Retail price: <b>${money(product.retailPrice)}</b>
        <br>
        Wholesale price: <b>${money(product.wholesalePrice)}</b>
        <br>
        Available stock: <b>${stock} pieces</b>
        <br>
        Minimum stock: ${minimum} pieces
      </div>

      <div class="record-actions">
        <button class="small-btn"
          data-inventory-action="edit-product"
          data-id="${escapeHTML(product.id)}">Edit</button>

        <button class="small-btn"
          data-inventory-action="adjust-stock"
          data-id="${escapeHTML(product.id)}">Adjust stock</button>

        <button class="small-btn"
          data-inventory-action="delete-product"
          data-id="${escapeHTML(product.id)}">Delete</button>
      </div>
    </div>
  `;
}

function inventoryModal(title, fields, values, onSave) {
  const modalId = "inventory-form-" + createId();

  modalContainer.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal">
        <h2>${escapeHTML(title)}</h2>

        <form id="${modalId}">
          ${fields.map(field => `
            <div class="form-group">
              <label>${escapeHTML(field.label)}</label>
              ${field.type === "textarea"
                ? `<textarea class="form-control"
                    name="${field.name}">${escapeHTML(values[field.name] || "")}</textarea>`
                : `<input class="form-control"
                    name="${field.name}"
                    type="${field.type || "text"}"
                    value="${escapeHTML(values[field.name] ?? "")}"
                    ${field.required ? "required" : ""}
                    ${field.min !== undefined ? `min="${field.min}"` : ""}
                    ${field.step ? `step="${field.step}"` : ""}
                    ${field.readonly ? "readonly" : ""}>`
              }
            </div>
          `).join("")}

          <div class="form-actions">
            <button type="button" class="btn btn-secondary"
              data-inventory-action="close">Cancel</button>
            <button type="submit" class="btn">Save</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.getElementById(modalId).addEventListener(
    "submit", async event => {
      event.preventDefault();

      const data = Object.fromEntries(
        new FormData(event.target).entries()
      );

      try {
        await onSave(data);
        modalContainer.innerHTML = "";
        await renderInventory();
      } catch (error) {
        console.error(error);
        alert(error.message || "Unable to save.");
      }
    }
  );
}

async function inventoryAddBrand(existing = null) {
  inventoryModal(
    existing ? "Edit brand" : "Add new brand",
    [
      {name:"name", label:"Brand name", required:true},
      {name:"description", label:"Description", type:"textarea"}
    ],
    existing || {},
    async data => {
      if (!data.name.trim()) {
        throw new Error("Brand name is required.");
      }

      const brands = await getAllRecords("brands");

      if (brands.some(b =>
        b.name.toLowerCase() === data.name.trim().toLowerCase() &&
        b.id !== existing?.id
      )) {
        throw new Error("This brand already exists.");
      }

      await saveRecord("brands", {
        ...data,
        name: data.name.trim(),
        id: existing ? existing.id : createId(),
        createdAt: existing ? existing.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  );
}

async function inventoryAddProduct(existing = null) {
  const brands = await getAllRecords("brands");

  if (!brands.length) {
    alert("Please create a brand before adding a product.");
    return;
  }

  const fields = [
    {name:"name", label:"Product name", required:true},
    {name:"sku", label:"Product code / SKU"},
    {name:"purchasePrice", label:"Purchase price (₹)", type:"number", min:0, step:"0.01", required:true},
    {name:"retailPrice", label:"Retail selling price (₹)", type:"number", min:0, step:"0.01", required:true},
    {name:"wholesalePrice", label:"Wholesale selling price (₹)", type:"number", min:0, step:"0.01", required:true},
    {name:"gstRate", label:"GST rate (%)", type:"number", min:0, step:"0.01"},
    {name:"stock", label:"Opening stock (pieces)", type:"number", min:0, step:"1", required:true, readonly:!!existing},
    {name:"minStock", label:"Minimum stock alert (pieces)", type:"number", min:0, step:"1", required:true},
    {name:"description", label:"Product description", type:"textarea"}
  ];

  inventoryModal(
    existing ? "Edit product" : "Add new product",
    fields,
    {
      ...existing,
      stock: existing ? existing.stock : 0,
      minStock: existing ? existing.minStock : 5,
      purchasePrice: existing ? existing.purchasePrice : 0,
      retailPrice: existing ? existing.retailPrice : 0,
      wholesalePrice: existing ? existing.wholesalePrice : 0,
      gstRate: existing ? existing.gstRate : 0
    },
    async data => {
      if (!data.name.trim()) throw new Error("Product name is required.");

      const brandId = document.querySelector(
        '#inventory-form-' + document.querySelector(".modal form").id.split("inventory-form-")[1] + ' [name="brandId"]'
      )?.value || data.brandId;

      const selectedBrandId = brandId ||
        document.querySelector('.modal select[name="brandId"]')?.value;

      const brand = brands.find(b => b.id === selectedBrandId);

      if (!brand) throw new Error("Please select a brand.");

      const products = await getAllRecords("products");

      if (data.sku && products.some(p =>
        String(p.sku || "").toLowerCase() === data.sku.trim().toLowerCase() &&
        p.id !== existing?.id
      )) {
        throw new Error("This SKU is already in use.");
      }

      const numericFields = [
        "purchasePrice", "retailPrice", "wholesalePrice",
        "gstRate", "stock", "minStock"
      ];

      numericFields.forEach(key => {
        if (!Number.isFinite(Number(data[key])) || Number(data[key]) < 0) {
          throw new Error("Please enter valid non-negative numbers.");
        }
      });

      if (!Number.isInteger(Number(data.stock)) ||
          !Number.isInteger(Number(data.minStock))) {
        throw new Error("Stock quantities must be whole pieces.");
      }

      await saveRecord("products", {
        ...data,
        name: data.name.trim(),
        sku: data.sku.trim(),
        brandId: selectedBrandId,
        brandName: brand.name,
        unit: "pieces",
        purchasePrice: Number(data.purchasePrice),
        retailPrice: Number(data.retailPrice),
        wholesalePrice: Number(data.wholesalePrice),
        gstRate: Number(data.gstRate || 0),
        stock: existing ? Number(existing.stock) : Number(data.stock),
        minStock: Number(data.minStock),
        id: existing ? existing.id : createId(),
        stockHistory: existing?.stockHistory || [],
        createdAt: existing ? existing.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  );

  const form = modalContainer.querySelector("form");
  const brandSelect = `
    <div class="form-group">
      <label>Brand</label>
      <select class="form-control" name="brandId" required>
        <option value="">Select brand</option>
        ${brands.map(brand => `
          <option value="${escapeHTML(brand.id)}"
            ${existing?.brandId === brand.id ? "selected" : ""}>
            ${escapeHTML(brand.name)}
          </option>
        `).join("")}
      </select>
    </div>
  `;

  form.querySelector('[name="name"]').closest(".form-group")
    .insertAdjacentHTML("beforebegin", brandSelect);
}

async function inventoryAdjustStock(product) {
  inventoryModal(
    "Adjust stock",
    [
      {name:"quantity", label:"Quantity to add or remove", type:"number", required:true, step:"1"},
      {name:"reason", label:"Reason for adjustment", required:true}
    ],
    {},
    async data => {
      const quantity = Number(data.quantity);

      if (!Number.isInteger(quantity) || quantity === 0) {
        throw new Error("Enter a non-zero whole number.");
      }

      const current = await getRecord("products", product.id);
      if (!current) throw new Error("Product not found.");

      const newStock = Number(current.stock) + quantity;

      if (newStock < 0) {
        throw new Error("Stock cannot become negative.");
      }

      const history = current.stockHistory || [];

      history.push({
        date: new Date().toISOString(),
        change: quantity,
        previousStock: Number(current.stock),
        newStock,
        reason: data.reason.trim()
      });

      await saveRecord("products", {
        ...current,
        stock: newStock,
        stockHistory: history,
        updatedAt: new Date().toISOString()
      });
    }
  );
}

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-inventory-action]");
  if (!button) return;

  const action = button.dataset.inventoryAction;
  const id = button.dataset.id;

  try {
    if (action === "close") {
      modalContainer.innerHTML = "";
      return;
    }

    if (action === "add-brand") {
      await inventoryAddBrand();
      return;
    }

    if (action === "add-product") {
      await inventoryAddProduct();
      return;
    }

    if (action === "edit-brand") {
      const brand = await getRecord("brands", id);
      if (brand) await inventoryAddBrand(brand);
      return;
    }

    if (action === "delete-brand") {
      const products = await getAllRecords("products");

      if (products.some(p => p.brandId === id)) {
        alert("This brand has products. Remove or reassign its products first.");
        return;
      }

      if (confirm("Delete this brand?")) {
        await deleteRecord("brands", id);
        await renderInventory();
      }
      return;
    }

    if (action === "edit-product") {
      const product = await getRecord("products", id);
      if (product) await inventoryAddProduct(product);
      return;
    }

    if (action === "adjust-stock") {
      const product = await getRecord("products", id);
      if (product) await inventoryAdjustStock(product);
      return;
    }

    if (action === "delete-product") {
      if (confirm("Delete this product? Historical stock records may be affected.")) {
        await deleteRecord("products", id);
        await renderInventory();
      }
    }
  } catch (error) {
    console.error(error);
    alert(error.message || "Something went wrong.");
  }
});
