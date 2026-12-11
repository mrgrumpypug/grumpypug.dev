const sidebar = document.querySelector(".wiki-sidebar");
if (sidebar) initialiseWiki(sidebar);

function initialiseWiki(sidebar) {
  const notes = JSON.parse(sidebar.dataset.notes);
  const indexUrl = new URL(sidebar.dataset.wikiIndex, location.origin);
  const results = document.querySelector(".wiki-results");
  const query = document.querySelector(".wiki-search input");
  const inputs = [...sidebar.querySelectorAll(".wiki-tags input")];
  const sections = [...sidebar.querySelectorAll(".wiki-group")];
  const compact = matchMedia("(max-width: 1023.98px)");
  const calendar = sidebar.querySelector(".wiki-calendar");
  const monthButton = calendar.querySelector("[data-month]");
  const days = calendar.querySelector("[data-days]");
  const chips = document.querySelector(".wiki-chips");
  const rows = new Map([...document.querySelectorAll("[data-note-id]")].map(el => [el.dataset.noteId, el]));
  const locale = document.documentElement.lang === "en" ? "en-GB" : document.documentElement.lang;
  const tagLabels = new Map(JSON.parse(sidebar.dataset.tagLabels).map((label, index) => [inputs[index].value, label]));
  const monthFormat = new Intl.DateTimeFormat(locale, {month:"short", year:"numeric", timeZone:"UTC"});
  const dayFormat = new Intl.DateTimeFormat(locale, {day:"numeric", month:"short", year:"numeric", timeZone:"UTC"});

  const params = new URLSearchParams(location.search);
  const selected = new Set(params.getAll("tag").filter(tag => inputs.some(input => input.value === tag)));
  let folder = params.get("folder") || "";
  let date = params.get("date") || "";
  const allDates = [...new Set(notes.flatMap(note => note.dates))].sort();
  if (!notes.some(note => inFolder(note.folder, folder))) folder = "";
  if (!allDates.some(value => value === date || value.slice(0,7) === date)) date = "";
  query.value = params.get("q") || "";
  let month = (date || allDates.at(-1) || new Date().toISOString()).slice(0,7);

  function inFolder(path, chosen) {
    return !chosen || path === chosen || path.startsWith(chosen + "/");
  }
  function inDate(note) {
    return !date || note.dates.some(d => d.startsWith(date));
  }
  function selectedTagsMatch(note, except) {
    for (const tag of selected) if (tag !== except && !note.tags.includes(tag)) return false;
    return true;
  }
  function filterUrl() {
    const url = new URL(indexUrl);
    if (query.value.trim()) url.searchParams.set("q", query.value.trim());
    if (folder) url.searchParams.set("folder", folder);
    for (const tag of selected) url.searchParams.append("tag",tag);
    if (date) url.searchParams.set("date",date);
    return url;
  }
  function apply() {
    const url = filterUrl();
    if (!results) { location.assign(url); return; }
    history.replaceState(null,"",url);
    render();
  }

  function renderCalendar(matches) {
    const available = new Set(matches.flatMap(n => n.dates));
    const first = new Date(month + "-01T00:00:00Z");
    const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth()+1, 0)).getUTCDate();
    const activeDay = document.activeElement?.dataset.day;
    monthButton.textContent = monthFormat.format(first);
    monthButton.setAttribute("aria-label", sidebar.dataset.filterMonthLabel.replace("{month}", () => monthButton.textContent));
    monthButton.disabled = ![...available].some(d => d.startsWith(month)) && date !== month;
    monthButton.setAttribute("aria-pressed", String(date === month));
    const cells = document.createDocumentFragment();
    for (let i=0; i<(first.getUTCDay()+6)%7; i++) cells.append(document.createElement("span"));
    for (let i=1; i<=last; i++) {
      const key = month + "-" + String(i).padStart(2,"0");
      const isMatch = available.has(key);
      const cell = document.createElement(isMatch ? "button" : "span");
      cell.textContent = i;
      if (isMatch) {
        cell.type = "button";
        cell.dataset.day = key;
        cell.setAttribute("aria-label", dayFormat.format(new Date(key + "T00:00:00Z")));
        cell.setAttribute("aria-pressed", String(date === key));
      }
      cells.append(cell);
    }
    days.replaceChildren(cells);
    if (activeDay) days.querySelector('[data-day="'+activeDay+'"]')?.focus({preventScroll:true});
  }

  function renderChips() {
    if (!chips) return;
    const previous = chips.contains(document.activeElement);
    chips.replaceChildren();
    function add(text, remove) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text + " ×";
      button.setAttribute("aria-label", sidebar.dataset.removeFilter.replace("{filter}", () => text));
      button.addEventListener("click", () => { remove(); apply(); });
      chips.append(button);
    }
    if (query.value.trim()) add('“' + query.value.trim() + '”', () => {query.value = "";});
    if (folder) add(folder + "/", () => {folder = "";});
    for (const tag of selected) add(tagLabels.get(tag), () => selected.delete(tag));
    if (date) {
      const isMonth = date.length === 7;
      const label = (isMonth ? monthFormat : dayFormat).format(new Date((isMonth ? date+"-01" : date)+"T00:00:00Z"));
      add(label, () => {date = "";});
    }
    if (previous) (chips.firstElementChild || query).focus({preventScroll:true});
  }

  function render() {
    const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const scope = notes.filter(n => inFolder(n.folder,folder) && terms.every(t => n.text.includes(t)));
    const tagged = scope.filter(n => selectedTagsMatch(n));
    const visible = new Set(tagged.filter(inDate).map(n => n.id));
    for (const [id,row] of rows) row.hidden = !visible.has(id);
    for (const input of inputs) {
      input.checked = selected.has(input.value);
      const count = scope.filter(n => inDate(n) && selectedTagsMatch(n,input.value) && n.tags.includes(input.value)).length;
      input.closest("label").querySelector("small").textContent = count;
    }
    sidebar.querySelector("[data-tag-total]").textContent = selected.size;
    sidebar.querySelector(".clear-tags").hidden = !selected.size;
    for (const link of sidebar.querySelectorAll("[data-folder]")) {
      if (results && link.dataset.folder === folder) link.setAttribute("aria-current","true");
      else if (results) link.removeAttribute("aria-current");
    }
    if (results) {
      results.querySelector("[data-filter-count]").textContent = locale === "en-GB" && visible.size === 1 ? "1 note" : sidebar.dataset.noteCount.replace("{count}", String(visible.size));
      results.querySelector("[data-filter-empty]").hidden = visible.size !== 0;
    }
    renderCalendar(tagged);
    renderChips();
  }

  for (const input of inputs) input.addEventListener("change", () => {
    if (input.checked) selected.add(input.value);
    else selected.delete(input.value);
    apply();
  });
  sidebar.querySelector(".clear-tags").addEventListener("click", () => {
    selected.clear();
    inputs[0]?.focus({preventScroll:true});
    apply();
  });
  sidebar.querySelector(".folder-tree").addEventListener("click", event => {
    const link = event.target.closest("[data-folder]");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    folder = folder === link.dataset.folder ? "" : link.dataset.folder;
    apply();
  });
  calendar.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.shift) {
      const start = new Date(month + "-01T00:00:00Z");
      start.setUTCMonth(start.getUTCMonth()+Number(button.dataset.shift));
      month = start.toISOString().slice(0,7);
      render();
    } else {
      const chosen = button.dataset.day || month;
      date = date === chosen ? "" : chosen;
      apply();
    }
  });
  query.form.addEventListener("submit", event => {event.preventDefault(); apply();});
  if (results) query.addEventListener("input",apply);

  function configureSections() {
    for (const section of sections) {
      section.hidden = false;
      section.open = !compact.matches;
      section.name = compact.matches ? "wiki-tools" : "";
    }
  }
  function closeTools(event) {
    if (!compact.matches || (event.type === "pointerdown" && sidebar.contains(event.target))) return;
    const open = sections.find(s => s.open);
    if (!open) return;
    open.open = false;
    if (event.type === "keydown") open.querySelector("summary").focus();
  }
  document.addEventListener("pointerdown",closeTools);
  document.addEventListener("keydown",event => { if (event.key === "Escape") closeTools(event); });
  compact.addEventListener("change",configureSections);
  configureSections();
  render();
}
