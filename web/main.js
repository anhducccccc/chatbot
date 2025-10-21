const detailsDir = "../laptop_details/";

async function fetchProductFiles() {
  // Lấy danh sách file JSON trong thư mục laptop_details bằng index.json (cần build file này bằng script Python)
  const res = await fetch(detailsDir + "index.json");
  return await res.json(); // array of filenames
}

async function fetchProductDetail(filename) {
  const res = await fetch(detailsDir + filename);
  return await res.json();
}

async function fetchAllProducts() {
  const files = await fetchProductFiles();
  const promises = files.map(fetchProductDetail);
  return Promise.all(promises);
}

function formatPrice(price) {
  if (!price) return "";
  return Number(price).toLocaleString("vi-VN") + " ₫";
}

// --- Modal State ---
let modalProducts = [];
let modalCurrentPage = 1;
let modalPageSize = 1;
let searchTerm = "";

function renderProducts(products) {
  let filtered = products;
  if (searchTerm) {
    const term = searchTerm.toLowerCase();
    filtered = products.filter(
      (p) =>
        (p.displayName || p.name || "").toLowerCase().includes(term) ||
        (p.brand && p.brand.name && p.brand.name.toLowerCase().includes(term))
    );
  }
  const list = document.getElementById("product-list");
  list.innerHTML = "";
  filtered.forEach((product, idx) => {
    const img =
      product.imageUrl ||
      (product.images && product.images[0] && product.images[0].url) ||
      "";
    const brand = product.brand && product.brand.name ? product.brand.name : "";
    const price =
      product.prices &&
      (product.prices.latestPrice ||
        product.prices.sellPrice ||
        product.prices.terminalPrice);
    const desc = product.shortDescription || "";
    const card = document.createElement("div");
    card.className = "product-card";
    card.innerHTML = `
            <img src="${img}" alt="${product.name}">
            <div class="name">${product.displayName || product.name}</div>
            <div class="brand">${brand}</div>
            <div class="price">${formatPrice(price)}</div>
            <div class="desc">${desc}</div>
        `;
    card.addEventListener("click", () => openProductModal(filtered, idx));
    list.appendChild(card);
  });
}

function openProductModal(products, idx) {
  modalProducts = products;
  modalCurrentPage = idx + 1;
  modalPageSize = 1;
  renderProductModal();
}
function renderProductModal() {
  let modal = document.getElementById("product-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "product-modal";
    modal.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-content"></div>
    `;
    document.body.appendChild(modal);
    modal.querySelector(".modal-backdrop").onclick = () =>
      (modal.style.display = "none");
  }
  const modalContent = modal.querySelector(".modal-content");
  // Pagination
  const total = modalProducts.length;
  const totalPages = Math.max(1, Math.ceil(total / modalPageSize));
  if (modalCurrentPage > totalPages) modalCurrentPage = totalPages;
  if (modalCurrentPage < 1) modalCurrentPage = 1;
  const startIdx = (modalCurrentPage - 1) * modalPageSize;
  const pageProducts = modalProducts.slice(startIdx, startIdx + modalPageSize);
  // Product detail
  let detailHTML = "";
  if (pageProducts.length > 0) {
    const product = pageProducts[0];
    const img =
      product.imageUrl ||
      (product.images && product.images[0] && product.images[0].url) ||
      "";
    const brand = product.brand && product.brand.name ? product.brand.name : "";
    const price =
      product.prices &&
      (product.prices.latestPrice ||
        product.prices.sellPrice ||
        product.prices.terminalPrice);
    const desc = product.shortDescription || "";
    const detail = product.description || "";
    const warranty =
      product.warranty && product.warranty.months
        ? `${product.warranty.months} tháng`
        : "";
    const seller =
      (product.seller && (product.seller.displayName || product.seller.name)) ||
      "";
    detailHTML = `
      <img src="${img}" alt="${
      product.name
    }" style="width:220px;height:160px;object-fit:contain;border-radius:8px;background:#f0f0f0;display:block;margin:auto;">
      <h2 style="text-align:center">${product.displayName || product.name}</h2>
      <div style="text-align:center;color:#6366f1;font-weight:500;margin-bottom:8px;">${brand}</div>
      <div style="text-align:center;color:#e74c3c;font-size:1.2rem;font-weight:bold;">${formatPrice(
        price
      )}</div>
      <div style="margin:10px 0;text-align:center;">${desc}</div>
      <div style="margin:10px 0;">${detail}</div>
      <div style="margin:10px 0;color:#555;">Bảo hành: ${warranty} | Nhà bán: ${seller}</div>
    `;
  } else {
    detailHTML = `<div style=\"text-align:center;color:#888;font-size:1.1rem;\">Không tìm thấy sản phẩm phù hợp.</div>`;
  }
  // Pagination controls
  const pagHTML = `
    <div style="display:flex;justify-content:center;align-items:center;gap:16px;margin-top:18px;">
      <button id="modal-prev" style="padding:7px 18px;border-radius:8px;border:none;background:#e0e7ff;color:#6366f1;font-weight:600;font-size:1rem;cursor:pointer;transition:background 0.18s;">&lt;</button>
      <span style="font-size:1.05rem;font-weight:500;">${modalCurrentPage} / ${totalPages}</span>
      <button id="modal-next" style="padding:7px 18px;border-radius:8px;border:none;background:#e0e7ff;color:#6366f1;font-weight:600;font-size:1rem;cursor:pointer;transition:background 0.18s;">&gt;</button>
    </div>
  `;
  // Modal close
  const closeHTML = `<span class=\"modal-close\" onclick=\"document.getElementById('product-modal').style.display='none'\">&times;</span>`;
  // Compose modal
  modalContent.innerHTML = `
    ${closeHTML}
    <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
      ${detailHTML}
      ${pagHTML}
    </div>
  `;
  // Show modal
  modal.style.display = "block";
  // Event listeners
  document.getElementById("modal-prev").onclick = () => {
    if (modalCurrentPage > 1) {
      modalCurrentPage--;
      renderProductModal();
    }
  };
  document.getElementById("modal-next").onclick = () => {
    if (modalCurrentPage < totalPages) {
      modalCurrentPage++;
      renderProductModal();
    }
  };
}

// renderProductDetail đã được thay bằng openProductModal và renderProductModal

// Thêm thanh tìm kiếm ra ngoài danh sách sản phẩm
function renderSearchBar(products) {
  let searchBar = document.getElementById("search-bar");
  if (!searchBar) {
    searchBar = document.createElement("div");
    searchBar.id = "search-bar";
    searchBar.style.display = "flex";
    searchBar.style.justifyContent = "center";
    searchBar.style.margin = "32px 0 0 0";
    searchBar.innerHTML =
      '<input id="main-search" type="text" placeholder="Tìm kiếm laptop..." style="width: 40vw; min-width: 220px; max-width: 480px; padding: 12px 18px; border-radius: 10px; border: 2px solid #e0e7ff; font-size: 1.08rem; outline: none; box-shadow: 0 2px 8px #e0e7ff; background: #f8fafc; transition: border 0.18s, box-shadow 0.18s;">';
    document.body.insertBefore(
      searchBar,
      document.getElementById("product-list")
    );
  }
  document.getElementById("main-search").value = searchTerm;
  document.getElementById("main-search").oninput = (e) => {
    searchTerm = e.target.value;
    renderProducts(products);
  };
}

fetchAllProducts().then((products) => {
  renderSearchBar(products);
  renderProducts(products);
});
