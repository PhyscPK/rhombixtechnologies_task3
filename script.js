let books = JSON.parse(localStorage.getItem("books")) || [];
let history = JSON.parse(localStorage.getItem("history")) || [];
let editIndex = null;

const PLACEHOLDER = "https://via.placeholder.com/220x320?text=No+Cover";

const bookForm = document.getElementById("bookForm");
const searchInput = document.getElementById("searchInput");
const bookGrid = document.getElementById("bookGrid");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const webSearchInput = document.getElementById("webSearchInput");
const webSearchBtn = document.getElementById("webSearchBtn");
const webResults = document.getElementById("webResults");

const editModal = document.getElementById("editModal");
const editForm = document.getElementById("editForm");
const closeModalBtn = document.getElementById("closeModal");

let webResultsCache = [];

function saveData() {
  localStorage.setItem("books", JSON.stringify(books));
  localStorage.setItem("history", JSON.stringify(history));
}

function renderBooks(filter = "") {
  bookGrid.innerHTML = "";

  const matched = books
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => {
      const q = filter.trim().toLowerCase();
      return (
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.category || "").toLowerCase().includes(q)
      );
    });

  if (matched.length === 0) {
    bookGrid.innerHTML = `<p style="opacity:.7">No books yet. Add some above or import from the web 🌐</p>`;
    return;
  }

  matched.forEach(({ b, i }) => {
    const card = document.createElement("div");
    card.className = "book-card";
    card.innerHTML = `
      <img class="cover" src="${b.cover || PLACEHOLDER}" alt="cover"
           onerror="this.src='${PLACEHOLDER}'; this.onerror=null;">
      <div class="meta">
        <h3 title="${escapeHtml(b.title)}">${escapeHtml(b.title)}</h3>
        <div class="sub">${escapeHtml(b.author)}</div>
        <div class="sub"><span class="badge">${escapeHtml(b.category || "Uncategorized")}</span></div>
        <div class="sub">
          <span class="badge ${b.borrowed ? "no" : "ok"}">
            ${b.borrowed ? "Borrowed" : "Available"}
          </span>
        </div>
      </div>
      <div class="card-actions">
        <button class="btn small" onclick="toggleBorrow(${i})">${b.borrowed ? "Return" : "Borrow"}</button>
        <button class="btn small ghost" onclick="openEdit(${i})">Edit</button>
        <button class="btn small danger" onclick="deleteBook(${i})">Delete</button>
      </div>
    `;
    bookGrid.appendChild(card);
  });
}

function renderHistory() {
  historyList.innerHTML = "";
  if (history.length === 0) {
    historyList.innerHTML = `<li style="opacity:.7">No activity yet.</li>`;
    return;
  }
  history
    .slice()
    .reverse()
    .forEach((h) => {
      const li = document.createElement("li");
      li.textContent = `${h.title} — ${h.action} on ${h.date}`;
      historyList.appendChild(li);
    });
}

function renderWebResults() {
  webResults.innerHTML = "";
  if (webResultsCache.length === 0) return;

  webResultsCache.forEach((item, idx) => {
    const div = document.createElement("div");
    div.className = "result-card";
    div.innerHTML = `
      <img class="cover" src="${item.cover || PLACEHOLDER}" alt="cover"
           onerror="this.src='${PLACEHOLDER}'; this.onerror=null;">
      <div class="meta">
        <h3 title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h3>
        <div class="sub">${escapeHtml(item.author)}</div>
        <div class="sub"><span class="badge">${escapeHtml(item.category || "—")}</span></div>
      </div>
      <div class="card-actions">
        <a class="btn small ghost" href="${item.preview}" target="_blank" rel="noopener">Preview</a>
        <button class="btn small" onclick="addFromWeb(${idx})">Add to Library</button>
      </div>
    `;
    webResults.appendChild(div);
  });
}

bookForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = document.getElementById("title").value.trim();
  const author = document.getElementById("author").value.trim();
  const category = document.getElementById("category").value.trim();
  const cover = document.getElementById("cover").value.trim();

  if (!title || !author) return;

  books.push({ title, author, category, cover, borrowed: false });
  history.push({
    title,
    action: "Added",
    date: new Date().toLocaleString(),
  });

  saveData();
  renderBooks(searchInput.value);
  renderHistory();
  bookForm.reset();
});

function toggleBorrow(index) {
  const b = books[index];
  b.borrowed = !b.borrowed;
  history.push({
    title: b.title,
    action: b.borrowed ? "Borrowed" : "Returned",
    date: new Date().toLocaleString(),
  });
  saveData();
  renderBooks(searchInput.value);
  renderHistory();
}

function deleteBook(index) {
  const b = books[index];
  if (!confirm(`Delete "${b.title}"?`)) return;
  books.splice(index, 1);
  history.push({
    title: b.title,
    action: "Deleted",
    date: new Date().toLocaleString(),
  });
  saveData();
  renderBooks(searchInput.value);
  renderHistory();
}

searchInput.addEventListener("input", () => {
  renderBooks(searchInput.value);
});

function openEdit(index) {
  editIndex = index;
  const b = books[index];
  document.getElementById("editTitle").value = b.title;
  document.getElementById("editAuthor").value = b.author;
  document.getElementById("editCategory").value = b.category || "";
  document.getElementById("editCover").value = b.cover || "";
  editModal.style.display = "grid";
}
window.openEdit = openEdit; 

closeModalBtn.addEventListener("click", () => (editModal.style.display = "none"));
editModal.addEventListener("click", (e) => {
  if (e.target === editModal) editModal.style.display = "none";
});

editForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const b = books[editIndex];
  b.title = document.getElementById("editTitle").value.trim();
  b.author = document.getElementById("editAuthor").value.trim();
  b.category = document.getElementById("editCategory").value.trim();
  b.cover = document.getElementById("editCover").value.trim();
  history.push({
    title: b.title,
    action: "Edited",
    date: new Date().toLocaleString(),
  });
  saveData();
  renderBooks(searchInput.value);
  renderHistory();
  editModal.style.display = "none";
});

clearHistoryBtn.addEventListener("click", () => {
  if (!confirm("Clear all history?")) return;
  history = [];
  saveData();
  renderHistory();
});

webSearchBtn.addEventListener("click", searchWeb);
webSearchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    searchWeb();
  }
});

async function searchWeb() {
  const q = webSearchInput.value.trim();
  if (!q) return;

  webResults.innerHTML = `<p style="opacity:.7">Searching…</p>`;
  webResultsCache = [];

  try {
    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=12`
    );
    const data = await res.json();

    if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
      webResults.innerHTML = `<p style="opacity:.7">No results found.</p>`;
      return;
    }

    webResultsCache = data.items.map((it) => {
      const v = it.volumeInfo || {};
      return {
        title: v.title || "Untitled",
        author: (v.authors && v.authors.join(", ")) || "Unknown",
        category: (v.categories && v.categories[0]) || "",
        cover: (v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail)) || "",
        preview: v.previewLink || "#",
      };
    });

    renderWebResults();
  } catch (err) {
    console.error(err);
    webResults.innerHTML = `<p style="opacity:.7;color:#b91c1c">Error fetching results. Check your connection.</p>`;
  }
}

function addFromWeb(idx) {
  const item = webResultsCache[idx];
  if (!item) return;
  books.push({
    title: item.title,
    author: item.author,
    category: item.category || "Web",
    cover: item.cover,
    borrowed: false,
  });
  history.push({
    title: item.title,
    action: "Added (Web)",
    date: new Date().toLocaleString(),
  });
  saveData();
  renderBooks(searchInput.value);
  renderHistory();
}
window.addFromWeb = addFromWeb; 

function escapeHtml(str = "") {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[m]));
}

renderBooks();
renderHistory();
