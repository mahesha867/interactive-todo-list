const STORAGE_KEY = "tasks";
const SVG_NS = "http://www.w3.org/2000/svg";

let tasks = load();
let currentFilter = "all";

const form = document.getElementById("todo-form");
const input = document.getElementById("task-input");
const inputError = document.getElementById("input-error");
const list = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const countEl = document.getElementById("task-count");
const filtersEl = document.querySelector(".filters");
const clearCompletedBtn = document.getElementById("clear-completed");

/**
 * Load tasks from localStorage safely.
 * Returns an empty array if storage is missing, corrupted, or malformed.
 */
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.id === "number" &&
        Number.isFinite(item.id) &&
        typeof item.text === "string" &&
        item.text.trim().length > 0 &&
        typeof item.done === "boolean"
    );
  } catch {
    return [];
  }
}

/**
 * Persist the current tasks array to localStorage.
 */
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota or privacy-mode errors without breaking the UI.
  }
}

/**
 * Generate a unique numeric ID for a new task.
 */
function generateId() {
  let id = Date.now();
  while (tasks.some((task) => task.id === id)) {
    id += 1;
  }
  return id;
}

function createCheckIcon() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "3");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const polyline = document.createElementNS(SVG_NS, "polyline");
  polyline.setAttribute("points", "20 6 9 17 4 12");
  svg.appendChild(polyline);
  return svg;
}

function createTrashIcon() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const paths = [
    ["polyline", { points: "3 6 5 6 21 6" }],
    ["path", { d: "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" }],
    ["path", { d: "M10 11v6" }],
    ["path", { d: "M14 11v6" }],
    ["path", { d: "M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" }],
  ];

  paths.forEach(([tag, attrs]) => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    svg.appendChild(el);
  });

  return svg;
}

function getFilteredTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.done);
  }
  if (currentFilter === "done") {
    return tasks.filter((task) => task.done);
  }
  return tasks;
}

function showInputError(message) {
  inputError.textContent = message;
  inputError.hidden = false;
  input.setAttribute("aria-invalid", "true");
}

function clearInputError() {
  if (!inputError.hidden) {
    inputError.textContent = "";
    inputError.hidden = true;
    input.removeAttribute("aria-invalid");
  }
}

/**
 * Rebuild the task list, counter, filter states, and footer controls from state.
 */
function render() {
  list.replaceChildren();

  const visibleTasks = getFilteredTasks();
  const fragment = document.createDocumentFragment();

  visibleTasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = task.done ? "task-item done" : "task-item";
    li.dataset.id = String(task.id);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "toggle-btn";
    toggleBtn.dataset.action = "toggle";
    toggleBtn.setAttribute("aria-pressed", String(task.done));
    toggleBtn.setAttribute(
      "aria-label",
      task.done ? `Mark "${task.text}" as active` : `Mark "${task.text}" as completed`
    );

    const checkboxBox = document.createElement("span");
    checkboxBox.className = "checkbox-box";
    checkboxBox.setAttribute("aria-hidden", "true");
    if (task.done) {
      checkboxBox.appendChild(createCheckIcon());
    }
    toggleBtn.appendChild(checkboxBox);

    const label = document.createElement("span");
    label.className = "task-text";
    label.textContent = task.text;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.dataset.action = "delete";
    deleteBtn.setAttribute("aria-label", `Delete "${task.text}"`);
    deleteBtn.appendChild(createTrashIcon());

    li.append(toggleBtn, label, deleteBtn);
    fragment.appendChild(li);
  });

  list.appendChild(fragment);

  if (visibleTasks.length === 0) {
    emptyState.hidden = false;
    if (tasks.length === 0) {
      emptyState.textContent = "No tasks yet. Add one above to get started.";
    } else if (currentFilter === "active") {
      emptyState.textContent = "No active tasks remaining.";
    } else {
      emptyState.textContent = "No completed tasks yet.";
    }
  } else {
    emptyState.hidden = true;
    emptyState.textContent = "";
  }

  const remaining = tasks.filter((task) => !task.done).length;
  countEl.textContent = remaining === 1 ? "1 task left" : `${remaining} tasks left`;

  const hasCompleted = tasks.some((task) => task.done);
  clearCompletedBtn.disabled = !hasCompleted;

  filtersEl.querySelectorAll(".filter-btn").forEach((btn) => {
    const isActive = btn.dataset.filter === currentFilter;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) {
    showInputError("Please enter a task before adding.");
    input.focus();
    return;
  }

  clearInputError();
  tasks.push({ id: generateId(), text, done: false });
  input.value = "";
  save();
  render();
  input.focus();
});

input.addEventListener("input", () => {
  if (input.value.trim().length > 0) {
    clearInputError();
  }
});

list.addEventListener("click", (e) => {
  const actionBtn = e.target.closest("[data-action]");
  if (!actionBtn) return;

  const li = actionBtn.closest("li");
  if (!li) return;

  const id = Number(li.dataset.id);
  const action = actionBtn.dataset.action;

  if (action === "delete") {
    tasks = tasks.filter((task) => task.id !== id);
  } else if (action === "toggle") {
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, done: !task.done } : task
    );
  }

  save();
  render();
});

filtersEl.addEventListener("click", (e) => {
  const filterBtn = e.target.closest("[data-filter]");
  if (!filterBtn) return;

  const nextFilter = filterBtn.dataset.filter;
  if (nextFilter === currentFilter) return;

  currentFilter = nextFilter;
  render();
});

clearCompletedBtn.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.done);
  save();
  render();
});

render();
