const API_BASE = "http://127.0.0.1:8000";

const statusBadge = document.getElementById("status-badge");
const alertBanner = document.getElementById("alert-banner");
const formTitle = document.getElementById("form-title");
const postForm = document.getElementById("post-form");
const postIdInput = document.getElementById("post-id");
const titleInput = document.getElementById("title");
const contentInput = document.getElementById("content");
const ratingInput = document.getElementById("rating");
const publishedInput = document.getElementById("published");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");
const refreshBtn = document.getElementById("refresh-btn");
const postsList = document.getElementById("posts-list");
const productsList = document.getElementById("products-list");

function showAlert(message, type = "error") {
  alertBanner.textContent = message;
  alertBanner.className = `alert ${type === "success" ? "success" : ""}`;
  setTimeout(() => {
    alertBanner.classList.add("hidden");
  }, 4000);
}

function setStatus(state, text) {
  statusBadge.className = `status-badge ${state}`;
  statusBadge.textContent = text;
}

function resetForm() {
  postIdInput.value = "";
  postForm.reset();
  publishedInput.checked = true;
  formTitle.textContent = "Create Post";
  submitBtn.textContent = "Add Post";
  cancelBtn.classList.add("hidden");
}

function startEdit(post) {
  postIdInput.value = String(post.id);
  titleInput.value = post.title ?? "";
  contentInput.value = post.content ?? "";
  ratingInput.value = post.rating ?? "";
  publishedInput.checked = post.published !== false;
  formTitle.textContent = `Edit Post #${post.id}`;
  submitBtn.textContent = "Save Changes";
  cancelBtn.classList.remove("hidden");
  titleInput.focus();
}

function renderPosts(posts) {
  postsList.textContent = "";
  if (!posts.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No posts yet. Create your first post!";
    postsList.appendChild(empty);
    return;
  }

  for (const post of posts) {
    const card = document.createElement("article");
    card.className = "post-item";

    const header = document.createElement("div");
    header.className = "post-header";

    const title = document.createElement("h3");
    title.className = "post-title";
    title.textContent = `#${post.id} — ${post.title}`;

    const meta = document.createElement("div");
    meta.className = "post-meta";

    const statusPill = document.createElement("span");
    const isPublished = post.published !== false;
    statusPill.className = `pill ${isPublished ? "published" : "draft"}`;
    statusPill.textContent = isPublished ? "Published" : "Draft";
    meta.appendChild(statusPill);

    if (post.rating !== null && post.rating !== undefined) {
      const ratingPill = document.createElement("span");
      ratingPill.className = "pill rating";
      ratingPill.textContent = `Rating: ${post.rating}`;
      meta.appendChild(ratingPill);
    }

    header.appendChild(title);
    header.appendChild(meta);

    const content = document.createElement("p");
    content.className = "post-content";
    content.textContent = post.content;

    const actions = document.createElement("div");
    actions.className = "post-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn secondary small";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEdit(post));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn danger small";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deletePost(post.id));

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    card.appendChild(header);
    card.appendChild(content);
    card.appendChild(actions);
    postsList.appendChild(card);
  }
}

function renderProducts(products) {
  productsList.textContent = "";
  if (!products.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No products available.";
    productsList.appendChild(empty);
    return;
  }

  for (const item of products) {
    const card = document.createElement("div");
    card.className = "product-item";

    const title = document.createElement("h3");
    title.className = "product-title";
    title.textContent = item.title;

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = `$${Number(item.price).toFixed(2)}`;

    const stock = document.createElement("p");
    stock.className = "product-stock";
    stock.textContent = `In stock: ${item.count}`;

    card.appendChild(title);
    card.appendChild(price);
    card.appendChild(stock);
    productsList.appendChild(card);
  }
}

async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    setStatus("online", "API Online");
    return true;
  } catch {
    setStatus("offline", "API Offline");
    return false;
  }
}

async function loadPosts() {
  try {
    const res = await fetch(`${API_BASE}/posts`);
    if (!res.ok) throw new Error(`Failed to fetch posts (${res.status})`);
    const body = await res.json();
    renderPosts(body.data || []);
  } catch (err) {
    postsList.textContent = "";
    const msg = document.createElement("p");
    msg.className = "empty-state";
    msg.textContent = "Could not load posts. Make sure the backend is running on port 8000.";
    postsList.appendChild(msg);
    showAlert(err.message);
  }
}

async function loadProducts() {
  try {
    const res = await fetch(`${API_BASE}/products`);
    if (!res.ok) throw new Error(`Failed to fetch products (${res.status})`);
    const body = await res.json();
    renderProducts(body.data || []);
  } catch {
    productsList.textContent = "";
    const msg = document.createElement("p");
    msg.className = "empty-state";
    msg.textContent = "Could not load products.";
    productsList.appendChild(msg);
  }
}

async function deletePost(id) {
  try {
    const res = await fetch(`${API_BASE}/posts/${id}`, { method: "DELETE" });
    if (!res.ok && res.status !== 204) {
      throw new Error(`Delete failed (${res.status})`);
    }
    if (postIdInput.value === String(id)) {
      resetForm();
    }
    showAlert(`Deleted post #${id}.`, "success");
    await loadPosts();
  } catch (err) {
    showAlert(err.message);
  }
}

postForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const content = contentInput.value.trim();
  if (!title || !content) {
    showAlert("Title and content are required.");
    return;
  }

  const payload = {
    title,
    content,
    published: publishedInput.checked,
    rating: ratingInput.value === "" ? null : Number(ratingInput.value),
  };

  const editingId = postIdInput.value;
  const url = editingId ? `${API_BASE}/posts/${editingId}` : `${API_BASE}/posts`;
  const method = editingId ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`);
    }
    resetForm();
    showAlert(editingId ? `Updated post #${editingId}.` : "Created new post.", "success");
    await loadPosts();
  } catch (err) {
    showAlert(err.message);
  }
});

cancelBtn.addEventListener("click", resetForm);
refreshBtn.addEventListener("click", async () => {
  await checkHealth();
  await Promise.all([loadPosts(), loadProducts()]);
});

async function init() {
  await checkHealth();
  await Promise.all([loadPosts(), loadProducts()]);
}

init();
