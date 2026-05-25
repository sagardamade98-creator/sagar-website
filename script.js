const storageKey = "philosophy-archive-notes";
const draftStorageKey = "philosophy-archive-draft";

const philosophyForm = document.getElementById("philosophyForm");
const editIdField = document.getElementById("editId");
const titleInput = document.getElementById("title");
const philosopherInput = document.getElementById("philosopher");
const studyDateInput = document.getElementById("studyDate");
const summaryInput = document.getElementById("summary");
const ideaInput = document.getElementById("idea");
const notesInput = document.getElementById("notes");
const resetButton = document.getElementById("resetButton");
const cancelEditButton = document.getElementById("cancelEditButton");
const submitButton = document.getElementById("submitButton");
const clearButton = document.getElementById("clearButton");
const sampleButton = document.getElementById("sampleButton");
const searchInput = document.getElementById("searchInput");
const tableBody = document.getElementById("tableBody");
const cardGrid = document.getElementById("cardGrid");
const nameList = document.getElementById("nameList");
const entryCount = document.getElementById("entryCount");
const titleCount = document.getElementById("titleCount");
const schoolCount = document.getElementById("schoolCount");
const pointCount = document.getElementById("pointCount");
const favoriteCount = document.getElementById("favoriteCount");
const visibleCount = document.getElementById("visibleCount");
const entryCountBadge = document.getElementById("entryCountBadge");
const draftBadge = document.getElementById("draftBadge");
const livePointPreview = document.getElementById("livePointPreview");
const sortSelect = document.getElementById("sortSelect");
const filterButtons = document.querySelectorAll(".filter-chip");
const formatPointsButton = document.getElementById("formatPointsButton");
const downloadJsonButton = document.getElementById("downloadJsonButton");
const downloadCsvButton = document.getElementById("downloadCsvButton");
const downloadTxtButton = document.getElementById("downloadTxtButton");

let notes = loadNotes();
let currentEditId = "";
let activeFilter = "all";

function loadNotes() {
  const saved = localStorage.getItem(storageKey);

  if (!saved) {
    return [];
  }

  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map((note) => ({
      id: note.id || createId(),
      title: note.title || "",
      philosopher: note.philosopher || "",
      studyDate: note.studyDate || "",
      summary: note.summary || "",
      idea: note.idea || "",
      notes: note.notes || "",
      favorite: Boolean(note.favorite),
      createdAt: note.createdAt || new Date().toISOString(),
      updatedAt: note.updatedAt || new Date().toISOString()
    }));
  } catch {
    return [];
  }
}

function loadDraft() {
  const saved = localStorage.getItem(draftStorageKey);

  if (!saved) {
    return null;
  }

  try {
    const parsed = JSON.parse(saved);
    return typeof parsed === "object" && parsed ? parsed : null;
  } catch {
    return null;
  }
}

function saveNotes() {
  localStorage.setItem(storageKey, JSON.stringify(notes));
}

function saveDraft() {
  const draft = {
    title: titleInput.value.trim(),
    philosopher: philosopherInput.value.trim(),
    studyDate: studyDateInput.value.trim(),
    summary: summaryInput.value.trim(),
    idea: ideaInput.value.trim(),
    notes: notesInput.value.trim()
  };

  const hasContent = Object.values(draft).some(Boolean);

  if (!hasContent || currentEditId) {
    localStorage.removeItem(draftStorageKey);
    draftBadge.textContent = currentEditId ? "Editing saved note" : "Draft empty";
    return;
  }

  localStorage.setItem(draftStorageKey, JSON.stringify(draft));
  draftBadge.textContent = "Draft autosaved";
}

function restoreDraft() {
  const draft = loadDraft();

  if (!draft || currentEditId) {
    return;
  }

  titleInput.value = draft.title || "";
  philosopherInput.value = draft.philosopher || "";
  studyDateInput.value = draft.studyDate || "";
  summaryInput.value = draft.summary || "";
  ideaInput.value = draft.idea || "";
  notesInput.value = draft.notes || "";
  draftBadge.textContent = "Draft restored";
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return map[char];
  });
}

function formatDate(value) {
  if (!value) {
    return "No date";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function formatDateTime(value) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short"
  });
}

function splitSmartPoints(value) {
  const raw = String(value || "").trim();

  if (!raw) {
    return [];
  }

  const normalized = raw
    .replace(/\r/g, "")
    .replace(/\t/g, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/(?:^|\n)\s*(\d+[\).\]-]\s+)/g, "\n")
    .replace(/(?:^|\n)\s*([A-Za-z][\).\]-]\s+)/g, "\n")
    .replace(/(?:^|\n)\s*[•●▪■◆★]\s*/g, "\n")
    .replace(/(?:^|\n)\s*[-*]\s+/g, "\n")
    .trim();

  const baseItems = normalized
    .split(/\n+/)
    .flatMap((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return [];
      }

      if (/[;,]/.test(trimmed) && !/[.?!]\s+[A-Z]/.test(trimmed)) {
        return trimmed.split(/[;,]+/);
      }

      return [trimmed];
    })
    .map((item) => item.trim())
    .map((item) => item.replace(/^[-*•●▪■◆★]\s*/, ""))
    .filter(Boolean);

  return [...new Set(baseItems)];
}

function normalizePointText(value) {
  return splitSmartPoints(value).join("\n");
}

function toPointItems(value) {
  return splitSmartPoints(value);
}

function renderBlockContent(value, listClass = "point-list", paragraphClass = "rich-copy") {
  const items = toPointItems(value);

  if (items.length === 0) {
    return `<p class="${paragraphClass}">-</p>`;
  }

  if (items.length === 1) {
    return `<p class="${paragraphClass}">${escapeHtml(items[0])}</p>`;
  }

  return `
    <ul class="${listClass}">
      ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
    </ul>
  `;
}

function getFilteredNotes() {
  const query = searchInput.value.trim().toLowerCase();

  let filtered = notes.filter((note) => {
    if (activeFilter === "favorites" && !note.favorite) {
      return false;
    }

    if (activeFilter === "recent") {
      const updatedAt = new Date(note.updatedAt || note.createdAt || 0).getTime();
      const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
      if (!updatedAt || updatedAt < threeDaysAgo) {
        return false;
      }
    }

    if (!query) {
      return true;
    }

    const joined = [
      note.title,
      note.philosopher,
      note.summary,
      note.idea,
      note.notes
    ]
      .join(" ")
      .toLowerCase();

    return joined.includes(query);
  });

  const sortMode = sortSelect.value;

  filtered = filtered.slice().sort((left, right) => {
    if (sortMode === "title-asc") {
      return left.title.localeCompare(right.title);
    }

    if (sortMode === "author-asc") {
      return left.philosopher.localeCompare(right.philosopher);
    }

    if (sortMode === "date-asc") {
      return (new Date(left.studyDate || 0).getTime() || 0) - (new Date(right.studyDate || 0).getTime() || 0);
    }

    if (sortMode === "date-desc") {
      return (new Date(right.studyDate || 0).getTime() || 0) - (new Date(left.studyDate || 0).getTime() || 0);
    }

    return (new Date(right.updatedAt || 0).getTime() || 0) - (new Date(left.updatedAt || 0).getTime() || 0);
  });

  return filtered;
}

function updateStats() {
  const uniqueTitles = new Set(notes.map((note) => note.title.trim()).filter(Boolean));
  const uniqueAuthors = new Set(notes.map((note) => note.philosopher.trim()).filter(Boolean));
  const totalPoints = notes.reduce((count, note) => count + toPointItems(note.summary).length, 0);
  const favorites = notes.filter((note) => note.favorite).length;
  const filteredNotes = getFilteredNotes();

  entryCount.textContent = String(notes.length);
  titleCount.textContent = String(uniqueTitles.size);
  schoolCount.textContent = String(uniqueAuthors.size);
  pointCount.textContent = String(totalPoints);
  favoriteCount.textContent = String(favorites);
  visibleCount.textContent = String(filteredNotes.length);
  entryCountBadge.textContent = `${notes.length} notes saved`;
}

function renderNameList() {
  if (notes.length === 0) {
    nameList.innerHTML = '<li class="empty-list">No philosophy names saved yet.</li>';
    return;
  }

  nameList.innerHTML = notes
    .slice()
    .sort((left, right) => (right.favorite === left.favorite ? 0 : right.favorite ? 1 : -1))
    .map((note) => `
      <li class="${note.favorite ? "favorite-item" : ""}">
        <strong>${note.favorite ? "★ " : ""}${escapeHtml(note.title)}</strong>
        <small>${escapeHtml(note.philosopher || "Unknown thinker")} | ${escapeHtml(formatDate(note.studyDate))}</small>
      </li>
    `)
    .join("");
}

function renderTable() {
  const filteredNotes = getFilteredNotes();

  if (filteredNotes.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="10" class="empty-table">No matching philosophy notes found.</td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = filteredNotes
    .map((note, index) => `
      <tr>
        <td class="table-number">${index + 1}</td>
        <td>
          <button
            class="icon-action ${note.favorite ? "is-favorite" : ""}"
            type="button"
            data-action="favorite"
            data-id="${note.id}"
            aria-label="Toggle favorite"
          >
            ${note.favorite ? "★" : "☆"}
          </button>
        </td>
        <td>${escapeHtml(note.title)}</td>
        <td>${escapeHtml(note.philosopher)}</td>
        <td>${escapeHtml(formatDate(note.studyDate))}</td>
        <td>
          <div class="table-cell-stack">
            ${renderBlockContent(note.summary)}
            <span class="micro-pill">${toPointItems(note.summary).length} points</span>
          </div>
        </td>
        <td class="meaning-copy">${renderBlockContent(note.idea, "point-list", "meaning-copy")}</td>
        <td>
          <div class="table-cell-stack">${renderBlockContent(note.notes || "No personal experiences added yet.")}</div>
        </td>
        <td>${escapeHtml(formatDateTime(note.updatedAt))}</td>
        <td>
          <button class="table-action" type="button" data-action="edit" data-id="${note.id}">Edit</button>
          <button class="table-action secondary" type="button" data-action="duplicate" data-id="${note.id}">Duplicate</button>
          <button class="table-action danger" type="button" data-action="delete" data-id="${note.id}">Delete</button>
        </td>
      </tr>
    `)
    .join("");
}

function renderCards() {
  const filteredNotes = getFilteredNotes();

  if (filteredNotes.length === 0) {
    cardGrid.innerHTML = `
      <article class="empty-card">
        <h4>No preview available</h4>
        <p>Try adding a note or changing the search text.</p>
      </article>
    `;
    return;
  }

  cardGrid.innerHTML = filteredNotes
    .map((note) => `
      <article class="card-article ${note.favorite ? "favorite-card" : ""}">
        <div class="card-topline">
          <h4>${escapeHtml(note.title)}</h4>
          <span class="tag">${note.favorite ? "Favorite note" : "Saved philosophy note"}</span>
        </div>
        <p class="card-meta">${escapeHtml(note.philosopher)} | ${escapeHtml(formatDate(note.studyDate))}</p>
        <div class="card-copy">
          <strong>Main Points:</strong>
          ${renderBlockContent(note.summary)}
        </div>
        <div class="card-copy">
          <strong>Simple Meaning:</strong>
          ${renderBlockContent(note.idea)}
        </div>
        <div class="card-copy">
          <strong>Personal Experiences:</strong>
          ${renderBlockContent(note.notes || "No personal experiences added yet.")}
        </div>
      </article>
    `)
    .join("");
}

function renderPreview() {
  const items = toPointItems(summaryInput.value);

  if (items.length === 0) {
    livePointPreview.innerHTML = "<p>Type or paste your main points to preview them here.</p>";
    return;
  }

  livePointPreview.innerHTML = `
    <ul class="point-list compact-list">
      ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
    </ul>
  `;
}

function renderAll() {
  updateStats();
  renderNameList();
  renderTable();
  renderCards();
  renderPreview();
}

function clearForm() {
  philosophyForm.reset();
  currentEditId = "";
  editIdField.value = "";
  submitButton.textContent = "Save Note";
  draftBadge.textContent = "Draft empty";
  localStorage.removeItem(draftStorageKey);
  renderPreview();
}

function fillFormForEdit(note) {
  currentEditId = note.id;
  editIdField.value = note.id;
  titleInput.value = note.title;
  philosopherInput.value = note.philosopher;
  studyDateInput.value = note.studyDate;
  summaryInput.value = note.summary;
  ideaInput.value = note.idea;
  notesInput.value = note.notes;
  submitButton.textContent = "Update Note";
  draftBadge.textContent = "Editing saved note";
  renderPreview();
  philosophyForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

function upsertNote(note) {
  const existingIndex = notes.findIndex((item) => item.id === note.id);

  if (existingIndex >= 0) {
    notes[existingIndex] = note;
  } else {
    notes.push(note);
  }

  saveNotes();
  renderAll();
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  URL.revokeObjectURL(url);
}

function buildCsv() {
  const headers = ["Favorite", "Name", "Author", "Date", "Main Points", "Simple Meaning", "Personal Experiences", "Updated"];
  const rows = notes.map((note) => [
    note.favorite ? "Yes" : "No",
    note.title,
    note.philosopher,
    note.studyDate,
    normalizePointText(note.summary),
    note.idea,
    note.notes,
    note.updatedAt
  ]);

  const csvLines = [headers, ...rows].map((row) =>
    row
      .map((cell) => `"${String(cell || "").replace(/"/g, '""')}"`)
      .join(",")
  );

  return csvLines.join("\n");
}

function buildTxt() {
  return notes
    .map((note, index) => `
Note ${index + 1}
Favorite: ${note.favorite ? "Yes" : "No"}
Name: ${note.title}
Philosopher: ${note.philosopher}
Date: ${note.studyDate || "-"}
Main Points: ${normalizePointText(note.summary)}
Simple Meaning: ${note.idea}
Personal Experiences: ${note.notes || "-"}
Updated: ${note.updatedAt || "-"}
----------------------------------------
`.trim())
    .join("\n\n");
}

function handleSmartPaste(event) {
  const pasted = event.clipboardData?.getData("text");

  if (!pasted) {
    return;
  }

  const formatted = normalizePointText(pasted);
  if (!formatted) {
    return;
  }

  event.preventDefault();

  const input = event.target;
  if (!(input instanceof HTMLTextAreaElement)) {
    return;
  }

  const start = input.selectionStart;
  const end = input.selectionEnd;
  const nextValue = `${input.value.slice(0, start)}${formatted}${input.value.slice(end)}`;
  input.value = nextValue.trim();

  renderPreview();
  saveDraft();
}

function updateFilterButtons() {
  filterButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === activeFilter);
  });
}

philosophyForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const now = new Date().toISOString();
  const formData = new FormData(philosophyForm);
  const existing = notes.find((item) => item.id === currentEditId);
  const note = {
    id: currentEditId || createId(),
    title: String(formData.get("title") || "").trim(),
    philosopher: String(formData.get("philosopher") || "").trim(),
    studyDate: String(formData.get("studyDate") || "").trim(),
    summary: normalizePointText(String(formData.get("summary") || "")),
    idea: String(formData.get("idea") || "").trim(),
    notes: String(formData.get("notes") || "").trim(),
    favorite: existing ? existing.favorite : false,
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now
  };

  upsertNote(note);
  clearForm();
});

resetButton.addEventListener("click", () => {
  clearForm();
});

cancelEditButton.addEventListener("click", () => {
  clearForm();
  restoreDraft();
});

formatPointsButton.addEventListener("click", () => {
  summaryInput.value = normalizePointText(summaryInput.value);
  renderPreview();
  saveDraft();
});

sampleButton.addEventListener("click", () => {
  const now = new Date().toISOString();

  upsertNote({
    id: createId(),
    title: "Ahimsa",
    philosopher: "Jain Philosophy",
    studyDate: "2026-05-21",
    summary: normalizePointText("1. Kisi living being ko harm mat karo, 2. Animals and insects bhi important hain, 3. Compassion toward life rakho, 4. Violence karma badhata hai"),
    idea: "Har life valuable hai aur daya important hai.",
    notes: "Maine notice kiya ki jab main gussa kam karta hoon to mind bhi halka feel hota hai.",
    favorite: true,
    createdAt: now,
    updatedAt: now
  });
});

clearButton.addEventListener("click", () => {
  if (notes.length === 0) {
    return;
  }

  const confirmed = window.confirm("Do you want to delete all saved philosophy notes?");
  if (!confirmed) {
    return;
  }

  notes = [];
  saveNotes();
  renderAll();
  clearForm();
});

searchInput.addEventListener("input", renderAll);
sortSelect.addEventListener("change", renderAll);

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter || "all";
    updateFilterButtons();
    renderAll();
  });
});

[titleInput, philosopherInput, studyDateInput, summaryInput, ideaInput, notesInput].forEach((field) => {
  field.addEventListener("input", () => {
    if (field === summaryInput) {
      renderPreview();
    }

    saveDraft();
  });
});

summaryInput.addEventListener("paste", handleSmartPaste);

tableBody.addEventListener("click", (event) => {
  const target = event.target;

  if (!(target instanceof HTMLElement)) {
    return;
  }

  const actionTarget = target.closest("[data-action]");
  if (!(actionTarget instanceof HTMLElement)) {
    return;
  }

  const { id, action } = actionTarget.dataset;
  const note = notes.find((item) => item.id === id);

  if (!note) {
    return;
  }

  if (action === "edit") {
    fillFormForEdit(note);
    return;
  }

  if (action === "favorite") {
    upsertNote({
      ...note,
      favorite: !note.favorite,
      updatedAt: new Date().toISOString()
    });
    return;
  }

  if (action === "duplicate") {
    const now = new Date().toISOString();
    upsertNote({
      ...note,
      id: createId(),
      title: `${note.title} Copy`,
      createdAt: now,
      updatedAt: now
    });
    return;
  }

  if (action === "delete") {
    notes = notes.filter((item) => item.id !== id);
    saveNotes();
    renderAll();
    if (currentEditId === id) {
      clearForm();
    }
  }
});

downloadJsonButton.addEventListener("click", () => {
  downloadFile(JSON.stringify(notes, null, 2), "philosophy-notes.json", "application/json");
});

downloadCsvButton.addEventListener("click", () => {
  downloadFile(buildCsv(), "philosophy-notes.csv", "text/csv;charset=utf-8");
});

downloadTxtButton.addEventListener("click", () => {
  downloadFile(buildTxt(), "philosophy-notes.txt", "text/plain;charset=utf-8");
});

updateFilterButtons();
restoreDraft();
renderAll();
