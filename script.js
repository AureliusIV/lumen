/* ===================================================================
   LUMEN LIBRARY SCRIPT - search for "[n]" to jump between sections
   [1] BOOKS (edit this to add/rename/recolor books)
   [2] Entry file parser   [3] Shelf   [4] Book page   [5] Reader
   [6] Navigation (hash routing)
   =================================================================== */

/* [1] BOOKS ----------------------------------------------------------
   id     : short name, used in the page address
   title  : text on the spine and the book's page heading
   blurb  : one line shown under the heading
   file   : the text file holding this book's entries (folder: entries/)
   shelf  : top | midLeft | midRight | bottom
   color  : spine color      height/width : spine size in pixels
   To add a book: copy a line, change the values, make a new .txt file. */
const BOOKS = [
  { id: "hope",      title: "Letters of Hope",   blurb: "For the days that need a light.",        file: "entries/hope.txt",      shelf: "top",      color: "#2f5d50", height: 150, width: 40 },
  { id: "knowledge", title: "Things I Learned",  blurb: "Little pieces of knowledge, for you.",   file: "entries/knowledge.txt", shelf: "top",      color: "#7a3b3b", height: 165, width: 46 },
  { id: "lament",    title: "Letters of Lament", blurb: "For the heavy nights, held gently.",     file: "entries/lament.txt",    shelf: "top",      color: "#2c3e66", height: 140, width: 38 },
  { id: "morning",   title: "Mornings",          blurb: "Words to wake up to.",                   file: "entries/morning.txt",   shelf: "midLeft",  color: "#8a6a2a", height: 160, width: 36 },
  { id: "literature",     title: "Literature",        blurb: "For things written to be analyzed.",     file: "entries/literature.txt", shelf: "midLeft",  color: "#5b3a63", height: 190, width: 44 },
  { id: "memory",    title: "Remembering",       blurb: "Moments worth keeping.",                 file: "entries/memory.txt",    shelf: "midRight", color: "#7d4a2a", height: 175, width: 42 },
  { id: "passing",   title: "Passing By",        blurb: "Drifting thoughts that linger.",         file: "entries/passing.txt",   shelf: "midRight", color: "#3a4a3a", height: 150, width: 38 },
  { id: "night",     title: "Quiet Nights",      blurb: "For when the world is asleep.",          file: "entries/night.txt",     shelf: "bottom",   color: "#1f3a4d", height: 160, width: 42 },
  { id: "poiesis",    title: "Poiesis",           blurb: "The emergence of words.",                file: "entries/poiesis.txt",    shelf: "bottom",   color: "#6b2f45", height: 145, width: 36 },
  { id: "someday",   title: "Someday",           blurb: "Letters to the future us.",              file: "entries/someday.txt",   shelf: "bottom",   color: "#8a5a2a", height: 175, width: 46 }
];

/* [2] ENTRY FILE PARSER ------------------------------------------------
   Text file format (see entries/hope.txt for an example):
     TITLE: My title
     DATE: 2026-12-17
     ---
     Body text. Blank line = new paragraph.
     ===
     (next entry starts here)
   Lines beginning with // are ignored. */
const cache = {};

async function loadEntries(book) {
  if (cache[book.id]) return cache[book.id];
  const res = await fetch(book.file, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load " + book.file);
  const text = (await res.text()).replace(/\r/g, "")
    .split("\n").filter(l => !l.startsWith("//")).join("\n");
  const entries = text.split(/^===\s*$/m).map(b => b.trim()).filter(Boolean).map(block => {
    const parts = block.split(/^---\s*$/m);
    const hasHead = parts.length > 1;
    const head = hasHead ? parts[0] : "";
    const body = (hasHead ? parts.slice(1).join("---") : block).trim();
    const get = key => ((head.match(new RegExp("^" + key + ":\\s*(.*)$", "mi")) || [])[1] || "").trim();
    return { title: get("TITLE") || "Untitled", date: get("DATE"), body };
  });
  return (cache[book.id] = entries);
}

/* Turns plain text into paragraphs (safe: escapes HTML). */
function formatBody(text) {
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return text.split(/\n\s*\n/).map(p => "<p>" + esc(p.trim()).replace(/\n/g, "<br>") + "</p>").join("");
}

/* [3] SHELF: builds the books on the bookcase */
function buildShelf() {
  BOOKS.forEach(book => {
    const el = document.createElement("button");
    el.className = "book";
    el.textContent = book.title;
    el.title = book.title;
    el.style.setProperty("--c", book.color);
    el.style.height = book.height + "px";
    el.style.width = book.width + "px";
    el.addEventListener("click", () => (location.hash = "#/book/" + book.id));
    document.getElementById("shelf-" + book.shelf).appendChild(el);
  });
}

/* [4] BOOK PAGE: list of entries */
async function showBook(book) {
  document.getElementById("book-title").textContent = book.title;
  document.getElementById("book-blurb").textContent = book.blurb;
  const list = document.getElementById("entry-list");
  list.innerHTML = "";
  try {
    const entries = await loadEntries(book);
    if (!entries.length) list.innerHTML = '<li class="empty-note">Nothing written here yet.</li>';
    entries.forEach((e, i) => {
      const li = document.createElement("li");
      li.innerHTML = '<a href="#/read/' + book.id + "/" + i + '"><span></span><span class="when"></span></a>';
      li.querySelector("span").textContent = e.title;
      li.querySelector(".when").textContent = e.date;
      list.appendChild(li);
    });
  } catch (err) {
    list.innerHTML = '<li class="empty-note">This book could not be opened. If you opened index.html straight from your computer, host the folder on a website (or run a local server) so the text files can load.</li>';
  }
}

/* [5] READER: one entry */
async function showEntry(book, n) {
  const entries = await loadEntries(book);
  const e = entries[n];
  if (!e) return (location.hash = "#/book/" + book.id);
  document.getElementById("read-title").textContent = e.title;
  document.getElementById("read-date").textContent = e.date;
  document.getElementById("read-body").innerHTML = formatBody(e.body);
  document.getElementById("read-back").onclick = () => (location.hash = "#/book/" + book.id);
  const prev = document.getElementById("prev-entry"), next = document.getElementById("next-entry");
  prev.disabled = n === 0;
  next.disabled = n === entries.length - 1;
  prev.onclick = () => (location.hash = "#/read/" + book.id + "/" + (n - 1));
  next.onclick = () => (location.hash = "#/read/" + book.id + "/" + (n + 1));
}

/* [6] NAVIGATION: the address (#/book/hope, #/read/hope/2) picks the view */
function show(id) {
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === id));
  window.scrollTo(0, 0);
}

async function route() {
  const [, kind, id, n] = location.hash.split("/");
  const book = BOOKS.find(b => b.id === id);
  try {
    if (kind === "book" && book) { show("view-book"); await showBook(book); }
    else if (kind === "read" && book) { await showEntry(book, parseInt(n, 10) || 0); show("view-read"); }
    else show("view-shelf");
  } catch (err) {
    location.hash = "#/book/" + (book ? book.id : "");
  }
}

document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => (location.hash = b.dataset.go)));
window.addEventListener("hashchange", route);
buildShelf();
route();
