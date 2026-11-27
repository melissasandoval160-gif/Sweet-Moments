document.addEventListener("DOMContentLoaded", () => {
  /* =========================================================
     1. SEGURIDAD (Sanitización XSS y Token CSRF)
     ========================================================= */
  const escapeHTML = (str = "") =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const csrfKey = "sweetMomentsCsrf";
  let csrfToken = sessionStorage.getItem(csrfKey);
  if (!csrfToken) {
    csrfToken = "sm-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem(csrfKey, csrfToken);
  }
  const csrfInput = document.getElementById("csrf-token");
  if (csrfInput) csrfInput.value = csrfToken;

  /* =========================================================
     2. INYECCIÓN DE MODALES GLOBALES (Auth, Bolsa, Datos y Ticket)
     ========================================================= */
  function injectGlobalDialogs() {
    if (!document.getElementById("auth-dialog")) {
      const authDialog = document.createElement("dialog");
      authDialog.className = "cart-dialog";
      authDialog.id = "auth-dialog";
      authDialog.setAttribute("aria-labelledby", "auth-title");
      authDialog.innerHTML = `
        <header>
          <h2 id="auth-title">Acceso al sistema</h2>
          <button class="icon-button" type="button" data-close-auth aria-label="Cerrar">×</button>
        </header>
        <div class="auth-body">
          <div id="auth-logged-view" hidden>
            <p class="eyebrow">SESIÓN ACTIVA</p>
            <p id="auth-user-info"></p>
            <p class="auth-hint" id="auth-role-desc"></p>
            <button class="button button-gold" type="button" id="logout-btn" style="width:100%;margin-top:12px;">Cerrar sesión segura</button>
          </div>
          <form id="login-form" class="contact-form">
            <label for="login-email">Correo electrónico *</label>
            <input id="login-email" type="email" required placeholder="admin@sweetmoments.example">
            <label for="login-pass">Contraseña *</label>
            <input id="login-pass" type="password" required minlength="6" placeholder="••••••••">
            <button class="button button-gold" type="submit" style="margin-top:8px;">Iniciar sesión</button>
            <button class="text-button" type="button" id="show-recover-btn" style="margin-top:6px;">¿Olvidaste tu contraseña?</button>
            <p class="form-feedback" id="login-feedback" role="status"></p>
            <small>Cuentas demo: <strong>admin@sweetmoments.example</strong> (Admin123!) · <strong>editor@sweetmoments.example</strong> (Editor123!) · <strong>cliente@sweetmoments.example</strong> (Cliente123!)</small>
          </form>
          <form id="recover-form" class="contact-form" hidden>
            <p class="eyebrow">RECUPERACIÓN DE CONTRASEÑA</p>
            <label for="recover-email">Correo registrado *</label>
            <input id="recover-email" type="email" required placeholder="tu@correo.com">
            <label for="recover-new-pass">Nueva contraseña (mín. 8 caracteres) *</label>
            <input id="recover-new-pass" type="password" required minlength="8" placeholder="NuevaClave123!">
            <button class="button button-gold" type="submit" style="margin-top:8px;">Restablecer contraseña</button>
            <button class="text-button" type="button" id="back-login-btn" style="margin-top:6px;">← Volver a iniciar sesión</button>
            <p class="form-feedback" id="recover-feedback" role="status"></p>
          </form>
        </div>
      `;
      document.body.appendChild(authDialog);
    }

    if (!document.getElementById("cart-dialog")) {
      const cartDialog = document.createElement("dialog");
      cartDialog.className = "cart-dialog";
      cartDialog.id = "cart-dialog";
      cartDialog.setAttribute("aria-labelledby", "cart-title");
      cartDialog.innerHTML = `
        <header>
          <h2 id="cart-title">Tu bolsa dulce</h2>
          <button class="icon-button" type="button" data-close-cart aria-label="Cerrar">×</button>
        </header>
        <section id="cart-items" class="cart-items"><p>Tu bolsa está vacía por ahora.</p></section>
        <footer class="cart-total">
          <p>Subtotal <strong id="cart-total">$0.00 MXN</strong></p>
          <button class="button button-gold" type="button" id="checkout-button">Continuar con el pedido</button>
          <button class="text-button" type="button" id="cancel-cart-button" style="width:100%;margin-top:10px;">Cancelar y vaciar bolsa</button>
        </footer>
      `;
      document.body.appendChild(cartDialog);
    }

    if (!document.getElementById("checkout-dialog")) {
      const checkoutDialog = document.createElement("dialog");
      checkoutDialog.className = "cart-dialog";
      checkoutDialog.id = "checkout-dialog";
      checkoutDialog.setAttribute("aria-labelledby", "checkout-title");
      checkoutDialog.innerHTML = `
        <header>
          <h2 id="checkout-title">Datos de entrega y pago</h2>
          <button class="icon-button" type="button" data-close-checkout aria-label="Cerrar">×</button>
        </header>
        <form id="checkout-form" class="auth-body contact-form" novalidate>
          <label for="order-customer-name">Nombre completo *</label>
          <input id="order-customer-name" name="customerName" type="text" required minlength="3" placeholder="Ej. Sofía Hernández">

          <label for="order-customer-phone">Teléfono / WhatsApp *</label>
          <input id="order-customer-phone" name="customerPhone" type="tel" required minlength="8" placeholder="Ej. 477 123 4567">

          <label for="order-delivery">¿Cómo deseas recibir tu pedido? *</label>
          <select id="order-delivery" name="deliveryType" required>
            <option value="sucursal">Pasar a nuestra sucursal (León, Gto. — Gratis)</option>
            <option value="domicilio">Envío a domicilio (+ $45.00 MXN)</option>
          </select>

          <div id="delivery-address-box" hidden>
            <label for="order-address">Dirección completa de entrega *</label>
            <textarea id="order-address" name="deliveryAddress" rows="2" placeholder="Calle, número, colonia y referencias..."></textarea>
          </div>

          <label for="order-payment">Método de pago *</label>
          <select id="order-payment" name="paymentMethod" required>
            <option value="Efectivo">Efectivo (al recibir o en sucursal)</option>
            <option value="Transferencia">Transferencia bancaria (SPEI)</option>
          </select>

          <div id="transfer-info-box" class="transfer-box" hidden>
            <small><strong>Datos para transferencia:</strong><br>Banco: BBVA · Beneficiario: Sweet Moments<br>CLABE: <code>012 225 01548963214 8</code><br>Envía tu comprobante al WhatsApp de tienda.</small>
          </div>

          <p class="form-feedback" id="checkout-feedback" role="status"></p>
          <button class="button button-gold" type="submit" style="margin-top:6px;">Confirmar compra y generar ticket</button>
          <button class="text-button" type="button" id="back-to-cart-btn" style="margin-top:4px;">← Volver a la bolsa</button>
        </form>
      `;
      document.body.appendChild(checkoutDialog);
    }

    if (!document.getElementById("ticket-dialog")) {
      const ticketDialog = document.createElement("dialog");
      ticketDialog.className = "ticket-dialog";
      ticketDialog.id = "ticket-dialog";
      ticketDialog.setAttribute("aria-labelledby", "ticket-title");
      ticketDialog.innerHTML = `
        <article class="ticket-paper">
          <header>
            <p class="ticket-brand">✿ SWEET MOMENTS</p>
            <h2 id="ticket-title">Ticket de compra</h2>
            <p>Gracias por elegirnos ♡</p>
          </header>
          <p id="ticket-date" class="ticket-date"></p>
          <section id="ticket-customer-meta" class="ticket-meta"></section>
          <hr>
          <section id="ticket-lines"></section>
          <hr>
          <p class="ticket-grand-total">TOTAL <strong id="ticket-total"></strong></p>
          <p class="ticket-thanks">¡Esperamos que disfrutes tu momento dulce!</p>
          <footer>
            <button class="button button-gold" type="button" id="print-ticket">Imprimir ticket</button>
            <button class="text-button" type="button" data-close-ticket>Cerrar</button>
          </footer>
        </article>
      `;
      document.body.appendChild(ticketDialog);
    }
  }

  injectGlobalDialogs();

  /* =========================================================
     3. AUTENTICACIÓN Y ROLES
     ========================================================= */
  const authKey = "sweetMomentsUser";
  const demoUsers = {
    "admin@sweetmoments.example": { pass: "Admin123!", role: "Admin", name: "Administradora" },
    "editor@sweetmoments.example": { pass: "Editor123!", role: "Editor", name: "Editora Repostería" },
    "cliente@sweetmoments.example": { pass: "Cliente123!", role: "Cliente", name: "Cliente Frecuente" }
  };

  function getCurrentUser() {
    try {
      return JSON.parse(sessionStorage.getItem(authKey) || "null");
    } catch {
      return null;
    }
  }

  function updateAuthUI() {
    const user = getCurrentUser();
    const navBtn = document.getElementById("auth-nav-btn");
    const loggedView = document.getElementById("auth-logged-view");
    const loginForm = document.getElementById("login-form");
    const recoverForm = document.getElementById("recover-form");
    const cmsPanel = document.getElementById("cms-panel");
    const draftOption = document.getElementById("draft-filter-option");

    if (user) {
      if (navBtn) navBtn.textContent = `${user.role} ✓`;
      if (loggedView && loginForm && recoverForm) {
        loggedView.hidden = false;
        loginForm.hidden = true;
        recoverForm.hidden = true;
        document.getElementById("auth-user-info").innerHTML =
          `Conectado como <strong>${escapeHTML(user.name)}</strong> (${escapeHTML(user.email)})`;
        const rolePermissions = {
          Admin: "Permisos: Gestión total de catálogo (CMS), borradores, publicación y pedidos.",
          Editor: "Permisos: Creación y edición de productos y borradores en el catálogo (CMS).",
          Cliente: "Permisos: Compra en catálogo, personalización de postres y generación de tickets."
        };
        document.getElementById("auth-role-desc").textContent = rolePermissions[user.role] || "";
      }
      const canManage = user.role === "Admin" || user.role === "Editor";
      if (cmsPanel) cmsPanel.hidden = !canManage;
      if (draftOption) draftOption.hidden = !canManage;
    } else {
      if (navBtn) navBtn.textContent = "Acceso";
      if (loggedView && loginForm) {
        loggedView.hidden = true;
        loginForm.hidden = false;
      }
      if (cmsPanel) cmsPanel.hidden = true;
      if (draftOption) draftOption.hidden = true;
    }
    renderCatalog();
  }

  document.querySelectorAll("[data-open-auth]").forEach((btn) =>
    btn.addEventListener("click", () => {
      updateAuthUI();
      document.getElementById("auth-dialog")?.showModal();
    })
  );
  document.querySelectorAll("[data-close-auth]").forEach((btn) =>
    btn.addEventListener("click", () => document.getElementById("auth-dialog")?.close())
  );

  document.getElementById("show-recover-btn")?.addEventListener("click", () => {
    document.getElementById("login-form").hidden = true;
    document.getElementById("recover-form").hidden = false;
  });
  document.getElementById("back-login-btn")?.addEventListener("click", () => {
    document.getElementById("recover-form").hidden = true;
    document.getElementById("login-form").hidden = false;
  });

  document.getElementById("login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim().toLowerCase();
    const pass = document.getElementById("login-pass").value;
    const feedback = document.getElementById("login-feedback");
    const storedOverrides = JSON.parse(localStorage.getItem("sweetMomentsPassOverrides") || "{}");
    const account = demoUsers[email];

    if (!account) {
      feedback.style.color = "#b84a5a";
      feedback.textContent = "Error: Correo no registrado en el sistema.";
      return;
    }
    const validPass = storedOverrides[email] || account.pass;
    if (pass !== validPass) {
      feedback.style.color = "#b84a5a";
      feedback.textContent = "Error: Contraseña incorrecta. Verifica tus datos o restablécela.";
      return;
    }

    sessionStorage.setItem(authKey, JSON.stringify({ email, role: account.role, name: account.name }));
    feedback.style.color = "#56835f";
    feedback.textContent = `Bienvenido/a, ${account.name}.`;
    e.target.reset();
    updateAuthUI();
    document.getElementById("auth-dialog")?.close();
  });

  document.getElementById("recover-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("recover-email").value.trim().toLowerCase();
    const newPass = document.getElementById("recover-new-pass").value;
    const feedback = document.getElementById("recover-feedback");

    if (!demoUsers[email]) {
      feedback.style.color = "#b84a5a";
      feedback.textContent = "Error: No existe una cuenta asociada a ese correo.";
      return;
    }
    if (newPass.length < 8) {
      feedback.style.color = "#b84a5a";
      feedback.textContent = "Error: La nueva contraseña debe tener al menos 8 caracteres.";
      return;
    }
    const overrides = JSON.parse(localStorage.getItem("sweetMomentsPassOverrides") || "{}");
    overrides[email] = newPass;
    localStorage.setItem("sweetMomentsPassOverrides", JSON.stringify(overrides));
    feedback.style.color = "#56835f";
    feedback.textContent = "Contraseña actualizada correctamente. Ya puedes iniciar sesión.";
    e.target.reset();
  });

  document.getElementById("logout-btn")?.addEventListener("click", () => {
    sessionStorage.removeItem(authKey);
    updateAuthUI();
    document.getElementById("auth-dialog")?.close();
  });

  /* =========================================================
     4. CATÁLOGO CON 12 PRODUCTOS (CUPCAKES, PASTELES Y GALLETAS)
     ========================================================= */
  const productsKey = "sweetMomentsCatalog_12";
  const defaultProducts = [
    // 4 CUPCAKES
    { id: "prod-1", type: "CUPCAKE CLÁSICO", name: "Vainilla & fresa", desc: "Pan suave de vainilla, crema natural de fresa y perlas dulces.", price: 38, badge: "FAVORITO", artClass: "art-pink", emoji: "🧁", image: "", status: "published" },
    { id: "prod-2", type: "CUPCAKE CLÁSICO", name: "Chocolate nube", desc: "Pan húmedo de cacao con betún cremoso de chocolate semiamargo.", price: 42, badge: "INTENSO", artClass: "art-coffee", emoji: "🧁", image: "", status: "published" },
    { id: "prod-5", type: "CUPCAKE CLÁSICO", name: "Red Velvet royal", desc: "Bizcocho aterciopelado rojo con frosting suave de queso crema.", price: 45, badge: "ESPECIAL", artClass: "art-pink", emoji: "🧁", image: "", status: "published" },
    { id: "prod-6", type: "CUPCAKE CLÁSICO", name: "Limón & merengue", desc: "Pan cítrico de limón amarillo coronado con merengue flameado.", price: 40, badge: "FRESCO", artClass: "art-cream", emoji: "🧁", image: "", status: "published" },
    // 4 PASTELES Y REBANADAS
    { id: "prod-3", type: "REBANADA", name: "Pastel de zanahoria", desc: "Especias suaves, nuez tostada y cubierta artesanal de queso crema.", price: 55, badge: "SUAVE", artClass: "art-cream", emoji: "🍰", image: "", status: "published" },
    { id: "prod-7", type: "REBANADA", name: "Pastel tres leches", desc: "Bizcocho esponjoso bañado en tres leches con crema batida y canela.", price: 58, badge: "CLÁSICO", artClass: "art-pink", emoji: "🎂", image: "", status: "published" },
    { id: "prod-8", type: "REBANADA", name: "Cheesecake frutos rojos", desc: "Base crujiente de galleta, queso crema horneado y compota de berries.", price: 65, badge: "PREMIUM", artClass: "art-lilac", emoji: "🍰", image: "", status: "published" },
    { id: "prod-9", type: "REBANADA", name: "Pastel trufa de café", desc: "Capas de pan moka con ganache de café espresso y cacao en polvo.", price: 62, badge: "GOURMET", artClass: "art-coffee", emoji: "🎂", image: "", status: "published" },
    // 4 GALLETAS
    { id: "prod-4", type: "GALLETAS", name: "Choco chispas", desc: "Galleta doradita estilo Nueva York con trozos de chocolate belga.", price: 25, badge: "CRUNCHY", artClass: "art-lilac", emoji: "🍪", image: "", status: "published" },
    { id: "prod-10", type: "GALLETAS", name: "Avena, miel & nuez", desc: "Horneada con hojuelas de avena integral, miel pura y nuez pecana.", price: 24, badge: "CASERA", artClass: "art-cream", emoji: "🍪", image: "", status: "published" },
    { id: "prod-11", type: "GALLETAS", name: "Red Velvet & chip blanco", desc: "Galleta suave de cacao rojo rellena de chispas de chocolate blanco.", price: 28, badge: "DULCE", artClass: "art-pink", emoji: "🍪", image: "", status: "published" },
    { id: "prod-12", type: "GALLETAS", name: "Doble chocolate fudge", desc: "Masa oscura de cacao puro con centro fundido y pizca de sal de mar.", price: 30, badge: "CACAO", artClass: "art-coffee", emoji: "🍪", image: "", status: "published" }
  ];

  function getProducts() {
    try {
      const saved = JSON.parse(localStorage.getItem(productsKey) || "null");
      return Array.isArray(saved) && saved.length ? saved : defaultProducts;
    } catch {
      return defaultProducts;
    }
  }

  function saveProducts(list) {
    localStorage.setItem(productsKey, JSON.stringify(list));
  }

  let pendingImageBase64 = "";

  document.getElementById("cms-image")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    const hint = document.getElementById("cms-image-hint");
    if (!file) {
      pendingImageBase64 = "";
      return;
    }
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const maxBytes = 2 * 1024 * 1024;
    if (!allowedTypes.includes(file.type)) {
      hint.style.color = "#b84a5a";
      hint.textContent = "Error: Formato no soportado. Usa JPG, PNG o WebP.";
      e.target.value = "";
      pendingImageBase64 = "";
      return;
    }
    if (file.size > maxBytes) {
      hint.style.color = "#b84a5a";
      hint.textContent = "Error: El archivo supera el peso máximo de 2 MB.";
      e.target.value = "";
      pendingImageBase64 = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      pendingImageBase64 = reader.result;
      hint.style.color = "#56835f";
      hint.textContent = `Imagen válida (${(file.size / 1024).toFixed(0)} KB) lista para guardar.`;
    };
    reader.readAsDataURL(file);
  });

  function renderCatalog() {
    const grid = document.getElementById("catalog-grid");
    if (!grid) return;

    const user = getCurrentUser();
    const canManage = user && (user.role === "Admin" || user.role === "Editor");
    const searchTerm = (document.getElementById("catalog-search")?.value || "").trim().toLowerCase();
    const category = document.getElementById("catalog-category")?.value || "ALL";

    const filtered = getProducts().filter((p) => {
      if (p.status === "draft" && !canManage) return false;
      if (category === "BORRADOR" && p.status !== "draft") return false;
      if (category !== "ALL" && category !== "BORRADOR" && p.type !== category) return false;
      if (searchTerm && !`${p.name} ${p.desc} ${p.type}`.toLowerCase().includes(searchTerm)) return false;
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--muted);">No se encontraron postres con ese filtro.</p>`;
      return;
    }

    grid.innerHTML = filtered
      .map((p) => {
        const visual = p.image
          ? `<img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" style="width:100%;height:180px;object-fit:cover;">`
          : `<span>${escapeHTML(p.emoji || "🧁")}</span>`;
        const badgeLabel = p.status === "draft" ? "BORRADOR" : escapeHTML(p.badge || "ARTESANAL");
        const adminControls = canManage
          ? `<div style="margin-top:10px;display:flex;gap:8px;">
               <button class="text-button" type="button" data-edit-prod="${escapeHTML(p.id)}">Editar</button>
               ${user.role === "Admin" ? `<button class="text-button" type="button" data-del-prod="${escapeHTML(p.id)}">Eliminar</button>` : ""}
             </div>`
          : "";

        return `
          <article class="product-card">
            <figure class="product-art ${escapeHTML(p.artClass || "art-pink")}">
              ${visual}
              <figcaption>${badgeLabel}</figcaption>
            </figure>
            <section class="product-info">
              <p class="product-type">${escapeHTML(p.type)}</p>
              <h2>${escapeHTML(p.name)}</h2>
              <p>${escapeHTML(p.desc)}</p>
              <footer>
                <strong>$${Number(p.price).toFixed(2)}</strong>
                <button class="button button-small" type="button" data-add-product data-name="${escapeHTML(p.name)}" data-price="${Number(p.price)}">Agregar</button>
              </footer>
              ${adminControls}
            </section>
          </article>`;
      })
      .join("");
  }

  function handleCmsSave(status) {
    const user = getCurrentUser();
    if (!user || (user.role !== "Admin" && user.role !== "Editor")) return;

    const id = document.getElementById("cms-id").value;
    const name = document.getElementById("cms-name").value.trim();
    const type = document.getElementById("cms-type").value;
    const price = Number(document.getElementById("cms-price").value);
    const badge = document.getElementById("cms-badge").value.trim().toUpperCase() || "ARTESANAL";
    const desc = document.getElementById("cms-desc").value.trim();
    const feedback = document.getElementById("cms-feedback");

    if (name.length < 3 || desc.length < 8 || !(price > 0)) {
      feedback.textContent = "Error: Completa nombre (mín. 3 letras), precio válido y descripción.";
      return;
    }

    const products = [...getProducts()];
    const artByType = {
      "CUPCAKE CLÁSICO": { artClass: "art-pink", emoji: "🧁" },
      REBANADA: { artClass: "art-cream", emoji: "🍰" },
      GALLETAS: { artClass: "art-lilac", emoji: "🍪" }
    };
    const visualMeta = artByType[type] || { artClass: "art-pink", emoji: "🧁" };

    if (id) {
      const idx = products.findIndex((item) => item.id === id);
      if (idx !== -1) {
        products[idx] = { ...products[idx], name, type, price, badge, desc, status, image: pendingImageBase64 || products[idx].image };
      }
    } else {
      products.push({ id: "prod-" + Date.now(), type, name, desc, price, badge, artClass: visualMeta.artClass, emoji: visualMeta.emoji, image: pendingImageBase64, status });
    }

    saveProducts(products);
    pendingImageBase64 = "";
    document.getElementById("cms-form").reset();
    document.getElementById("cms-id").value = "";
    feedback.textContent = status === "draft" ? "Borrador guardado." : "Producto publicado correctamente.";
    renderCatalog();
  }

  document.getElementById("cms-form")?.addEventListener("submit", (e) => { e.preventDefault(); handleCmsSave("published"); });
  document.getElementById("cms-save-draft")?.addEventListener("click", () => handleCmsSave("draft"));
  document.getElementById("catalog-search")?.addEventListener("input", renderCatalog);
  document.getElementById("catalog-category")?.addEventListener("change", renderCatalog);

  /* =========================================================
     5. BOLSA PERSISTENTE (localStorage) HASTA CONFIRMAR O CANCELAR
     ========================================================= */
  const cartKey = "sweetMomentsCart";
  let cart = JSON.parse(localStorage.getItem(cartKey) || "[]");

  const money = (amount) => `$${amount.toFixed(2)} MXN`;
  const saveCart = () => {
    localStorage.setItem(cartKey, JSON.stringify(cart));
    updateCart();
  };

  function updateCart() {
    document.querySelectorAll("[data-cart-count]").forEach((counter) => {
      counter.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
    });
    const list = document.getElementById("cart-items");
    const totalLabel = document.getElementById("cart-total");
    if (!list || !totalLabel) return;

    if (cart.length === 0) {
      list.innerHTML = "<p>Tu bolsa está vacía por ahora.</p>";
    } else {
      list.innerHTML = cart
        .map(
          (item, index) => `
        <article class="cart-line">
          <section><strong>${escapeHTML(item.name)}</strong><small>${escapeHTML(item.detail || "Producto del catálogo")} · Cantidad: ${item.quantity}</small></section>
          <section><strong>${money(item.price * item.quantity)}</strong><br><button type="button" data-remove="${index}">Quitar</button></section>
        </article>`
        )
        .join("");
    }
    totalLabel.textContent = money(cart.reduce((sum, item) => sum + item.price * item.quantity, 0));
  }

  function addItem(item) {
    const existing = cart.find(
      (entry) => entry.name === item.name && entry.detail === item.detail && entry.price === item.price
    );
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ ...item, quantity: 1 });
    }
    saveCart();
    const dialog = document.getElementById("cart-dialog");
    if (dialog && !dialog.open) dialog.showModal();
  }

  document.getElementById("catalog-grid")?.addEventListener("click", (event) => {
    const addButton = event.target.closest("[data-add-product]");
    if (addButton) {
      addItem({ name: addButton.dataset.name, price: Number(addButton.dataset.price), detail: "Producto del catálogo" });
      return;
    }
    const editButton = event.target.closest("[data-edit-prod]");
    if (editButton) {
      const prod = getProducts().find((p) => p.id === editButton.dataset.editProd);
      if (prod) {
        document.getElementById("cms-id").value = prod.id;
        document.getElementById("cms-name").value = prod.name;
        document.getElementById("cms-type").value = prod.type;
        document.getElementById("cms-price").value = prod.price;
        document.getElementById("cms-badge").value = prod.badge;
        document.getElementById("cms-desc").value = prod.desc;
        document.getElementById("cms-feedback").textContent = `Editando: ${prod.name}`;
        document.getElementById("cms-panel")?.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }
    const delButton = event.target.closest("[data-del-prod]");
    if (delButton) {
      const updated = getProducts().filter((p) => p.id !== delButton.dataset.delProd);
      saveProducts(updated.length ? updated : defaultProducts);
      renderCatalog();
    }
  });

  document.querySelectorAll("[data-open-cart]").forEach((button) => {
    button.addEventListener("click", () => {
      updateCart();
      document.getElementById("cart-dialog")?.showModal();
    });
  });
  document.querySelectorAll("[data-close-cart]").forEach((button) => {
    button.addEventListener("click", () => document.getElementById("cart-dialog")?.close());
  });

  document.getElementById("cart-items")?.addEventListener("click", (event) => {
    const removeButton = event.target.closest("[data-remove]");
    if (removeButton) {
      const idx = Number(removeButton.dataset.remove);
      if (cart[idx].quantity > 1) {
        cart[idx].quantity -= 1;
      } else {
        cart.splice(idx, 1);
      }
      saveCart();
    }
  });

  document.getElementById("cancel-cart-button")?.addEventListener("click", () => {
    if (cart.length === 0) return;
    if (confirm("¿Deseas cancelar tu pedido y vaciar la bolsa?")) {
      cart = [];
      saveCart();
      document.getElementById("cart-dialog")?.close();
    }
  });

  const customForm = document.getElementById("custom-form");
  const customPrice = document.getElementById("custom-price");

  function calculateCustomPrice() {
    if (!customForm) return 45;
    const filling = customForm.elements.filling;
    const fillingExtra = Number(filling.selectedOptions[0].dataset.extra || 0);
    const extras = (customForm.elements.sprinkles.checked ? 7 : 0) + (customForm.elements.pearls.checked ? 7 : 0);
    const price = 45 + fillingExtra + extras;
    if (customPrice) customPrice.textContent = money(price);
    return price;
  }

  customForm?.addEventListener("change", calculateCustomPrice);
  customForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const bread = customForm.querySelector('input[name="bread"]:checked').value;
    const filling = customForm.elements.filling.value;
    const topping = customForm.elements.topping.value;
    const decorations =
      [customForm.elements.sprinkles.checked ? "chispitas" : "", customForm.elements.pearls.checked ? "perlas doradas" : ""]
        .filter(Boolean)
        .join(", ") || "sin decoración extra";
    addItem({ name: "Cupcake personalizado", price: calculateCustomPrice(), detail: `${bread}, relleno ${filling}, ${topping}, ${decorations}` });
    customForm.reset();
    calculateCustomPrice();
  });
  calculateCustomPrice();

  /* =========================================================
     6. DATOS DEL CLIENTE, ENTREGA (SUCURSAL/DOMICILIO) Y PAGO
     ========================================================= */
  const deliverySelect = document.getElementById("order-delivery");
  const addressBox = document.getElementById("delivery-address-box");
  const addressInput = document.getElementById("order-address");
  const paymentSelect = document.getElementById("order-payment");
  const transferBox = document.getElementById("transfer-info-box");

  deliverySelect?.addEventListener("change", () => {
    const isHome = deliverySelect.value === "domicilio";
    if (addressBox) addressBox.hidden = !isHome;
    if (addressInput) addressInput.required = isHome;
  });

  paymentSelect?.addEventListener("change", () => {
    if (transferBox) transferBox.hidden = paymentSelect.value !== "Transferencia";
  });

  document.getElementById("checkout-button")?.addEventListener("click", () => {
    if (cart.length === 0) {
      alert("Error: Tu bolsa está vacía. Agrega al menos un producto antes de continuar.");
      return;
    }
    const user = getCurrentUser();
    const nameField = document.getElementById("order-customer-name");
    if (user && nameField && !nameField.value) {
      nameField.value = user.name;
    }
    document.getElementById("cart-dialog")?.close();
    document.getElementById("checkout-dialog")?.showModal();
  });

  document.querySelectorAll("[data-close-checkout]").forEach((btn) =>
    btn.addEventListener("click", () => document.getElementById("checkout-dialog")?.close())
  );

  document.getElementById("back-to-cart-btn")?.addEventListener("click", () => {
    document.getElementById("checkout-dialog")?.close();
    document.getElementById("cart-dialog")?.showModal();
  });

  document.getElementById("checkout-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    const feedback = document.getElementById("checkout-feedback");
    const customerName = form.elements.customerName.value.trim();
    const customerPhone = form.elements.customerPhone.value.trim();
    const deliveryType = form.elements.deliveryType.value;
    const deliveryAddress = form.elements.deliveryAddress.value.trim();
    const paymentMethod = form.elements.paymentMethod.value;

    if (customerName.length < 3 || customerPhone.length < 8) {
      feedback.style.color = "#b84a5a";
      feedback.textContent = "Error: Ingresa tu nombre completo y teléfono de contacto.";
      return;
    }
    if (deliveryType === "domicilio" && deliveryAddress.length < 8) {
      feedback.style.color = "#b84a5a";
      feedback.textContent = "Error: Escribe la dirección completa para el envío a domicilio.";
      return;
    }

    const shippingCost = deliveryType === "domicilio" ? 45 : 0;
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const total = subtotal + shippingCost;
    const folio = "SM-" + Math.floor(100000 + Math.random() * 900000);

    document.getElementById("ticket-date").textContent = `Folio: ${folio} · ${new Date().toLocaleString("es-MX")}`;

    const deliveryLabel =
      deliveryType === "domicilio"
        ? `Envío a domicilio (${escapeHTML(deliveryAddress)})`
        : "Recoger en sucursal (León, Gto.)";

    document.getElementById("ticket-customer-meta").innerHTML = `
      <p><strong>Cliente:</strong> ${escapeHTML(customerName)} (${escapeHTML(customerPhone)})</p>
      <p><strong>Entrega:</strong> ${deliveryLabel}</p>
      <p><strong>Método de pago:</strong> ${escapeHTML(paymentMethod)}</p>
    `;

    const linesHTML = cart
      .map(
        (item) => `
      <p class="ticket-item"><span>${item.quantity} × ${escapeHTML(item.name)}<br><small>${escapeHTML(item.detail || "")}</small></span><strong>${money(item.price * item.quantity)}</strong></p>`
      )
      .join("");

    const shippingLine =
      shippingCost > 0
        ? `<p class="ticket-item"><span>Cargo por envío a domicilio</span><strong>${money(shippingCost)}</strong></p>`
        : `<p class="ticket-item"><span>Recolección en sucursal</span><strong>$0.00 MXN</strong></p>`;

    document.getElementById("ticket-lines").innerHTML = linesHTML + shippingLine;
    document.getElementById("ticket-total").textContent = money(total);

    cart = [];
    saveCart();
    feedback.textContent = "";
    form.reset();
    if (addressBox) addressBox.hidden = true;
    if (transferBox) transferBox.hidden = true;

    document.getElementById("checkout-dialog")?.close();
    document.getElementById("ticket-dialog")?.showModal();
  });

  document.getElementById("print-ticket")?.addEventListener("click", () => window.print());
  document.querySelectorAll("[data-close-ticket]").forEach((button) => {
    button.addEventListener("click", () => document.getElementById("ticket-dialog")?.close());
  });

  /* =========================================================
     7. FORMULARIO DE CONTACTO CON CSRF
     ========================================================= */
  document.getElementById("contact-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    const feedback = document.getElementById("form-feedback");
    const token = form.elements.csrf_token?.value;

    if (token !== sessionStorage.getItem(csrfKey)) {
      feedback.style.color = "#b84a5a";
      feedback.textContent = "Error de seguridad (CSRF): Recarga la página e intenta nuevamente.";
      return;
    }
    if (!form.checkValidity()) {
      feedback.style.color = "#b84a5a";
      feedback.textContent = "Error: Revisa los campos obligatorios marcados con * antes de enviar.";
      form.reportValidity();
      return;
    }

    const safeName = escapeHTML(form.elements.name.value.trim());
    feedback.style.color = "#56835f";
    feedback.textContent = `¡Gracias, ${safeName}! Tu mensaje fue validado y sanitizado correctamente.`;
    form.reset();
    if (csrfInput) csrfInput.value = csrfToken;
  });

  updateAuthUI();
  updateCart();
});

window.addEventListener("beforeprint", () => {
  document.body.classList.add("printing-ticket");
});