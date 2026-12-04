"use strict";

const CHARACTER_OPTIONS = [
  "energetisch", "dunkel", "verspielt", "melancholisch", "episch",
  "entspannt", "treibend", "traumig", "warm", "hell", "nostalgisch", "punchy",
];

const state = {
  tracks: [],
  search: "",
  genre: "alle",
  sort: "neueste",
};

const MB = 1024 * 1024;
const MAX_AUDIO_BYTES = 100 * MB;
const MAX_PROJECT_BYTES = 500 * MB;

const player = { audio: new Audio(), id: null, url: null };
const coverUrls = new Map();

let selectedAudio = null;
let selectedProject = null;
let selectedCover = null;
let coverPreviewUrl = null;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

const dateFmt = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });

function switchTab(name) {
  for (const panel of $$(".tab-panel")) panel.hidden = panel.id !== `panel-${name}`;
  for (const tab of $$(".top-tab")) {
    const active = tab.dataset.tab === name;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  }
}

/* ---------- Catalog ---------- */

function visibleTracks() {
  const search = state.search.trim().toLowerCase();
  let list = state.tracks.filter((track) => {
    const genreOk = state.genre === "alle" || track.tags.genre === state.genre;
    if (!genreOk) return false;
    if (!search) return true;
    const haystack = [
      track.title,
      track.artist,
      track.notes || "",
      track.tags.genre,
      track.tags.style || "",
      ...(track.tags.charakter || []),
      track.tags.tonart || "",
      String(track.tags.bpm || ""),
    ]
      .join(" ")
      .toLowerCase();
    return search.split(/\s+/).every((term) => haystack.includes(term));
  });

  switch (state.sort) {
    case "titel": list.sort((a, b) => a.title.localeCompare(b.title, "de")); break;
    case "bpm-auf": list.sort((a, b) => (a.tags.bpm || 9999) - (b.tags.bpm || 9999)); break;
    case "bpm-ab": list.sort((a, b) => (b.tags.bpm || 0) - (a.tags.bpm || 0)); break;
    default: list.sort((a, b) => b.uploadedAt - a.uploadedAt);
  }
  return list;
}

function paletteFor(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  const hue = hash % 360;
  return `linear-gradient(135deg, hsl(${hue} 45% 26%), hsl(${(hue + 40) % 360} 55% 52%))`;
}

function initialsFor(text) {
  return text
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] || "")
    .join("")
    .toUpperCase();
}

function coverUrlFor(track) {
  if (!track.cover) return null;
  if (!coverUrls.has(track.id)) {
    coverUrls.set(track.id, URL.createObjectURL(track.cover.blob));
  }
  return coverUrls.get(track.id);
}

function trackCard(track) {
  const template = $("#card-template");
  const node = template.content.firstElementChild.cloneNode(true);
  node.dataset.id = track.id;

  const cover = node.querySelector(".cover");
  const coverImg = node.querySelector(".cover-img");
  const fallback = node.querySelector(".cover-fallback");
  const url = coverUrlFor(track);
  if (url) {
    coverImg.src = url;
    coverImg.hidden = false;
  } else {
    fallback.style.background = paletteFor(track.title + track.artist);
    fallback.textContent = initialsFor(track.title);
  }

  const playButton = node.querySelector(".play-button");
  playButton.dataset.id = track.id;
  playButton.setAttribute("aria-label", `Vorschau von „${track.title}“ abspielen`);

  node.querySelector(".card-title").textContent = track.title;
  node.querySelector(".card-artist").textContent = track.artist;
  node.querySelector(".card-notes").textContent = track.notes || "";
  node.querySelector(".card-notes").hidden = !track.notes;

  const genreTag = node.querySelector(".tag-genre");
  genreTag.textContent = track.tags.genre;
  const styleTag = node.querySelector(".tag-style");
  styleTag.textContent = track.tags.style || "";
  styleTag.hidden = !track.tags.style;

  const charRow = node.querySelector(".char-row");
  const charakter = track.tags.charakter || [];
  charRow.hidden = charakter.length === 0;
  for (const char of charakter) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "tag tag-char";
    chip.textContent = char;
    chip.setAttribute("aria-label", `Nach Charakter „${char}“ filtern`);
    chip.addEventListener("click", () => {
      state.search = char;
      $("#search").value = char;
      renderGrid();
      $("#katalog").scrollIntoView({ behavior: "smooth" });
    });
    charRow.appendChild(chip);
  }

  node.querySelector(".meta-bpm").textContent = track.tags.bpm ? `${track.tags.bpm} BPM` : "";
  node.querySelector(".meta-key").textContent = track.tags.tonart || "";
  node.querySelector(".meta-size").textContent =
    track.audio.size >= MB ? `${(track.audio.size / MB).toFixed(1)} MB` : `${Math.round(track.audio.size / 1024)} KB`;
  node.querySelector(".meta-date").textContent = dateFmt.format(new Date(track.uploadedAt));

  node.querySelector(".btn-download").addEventListener("click", () => downloadFile(track, "audio"));
  node.querySelector(".btn-delete").addEventListener("click", () => deleteTrack(track.id));

  const projectButton = node.querySelector(".btn-project");
  if (track.project) {
    projectButton.hidden = false;
    projectButton.textContent = `Projekt (.${(track.project.name.split(".").pop() || "zip").toLowerCase()})`;
    projectButton.setAttribute("aria-label", `Projektdatei von „${track.title}“ herunterladen`);
    projectButton.addEventListener("click", () => downloadFile(track, "project"));
  }
  return node;
}

function renderGrid() {
  const list = visibleTracks();
  $("#grid").replaceChildren(...list.map(trackCard));
  $("#empty-state").hidden = list.length > 0;
  $("#result-info").textContent = `${list.length} ${list.length === 1 ? "Projekt" : "Projekte"}`;
  updatePlayButtons();
}

function renderGenreNav() {
  const container = $("#genre-nav");
  const counts = new Map();
  for (const track of state.tracks) {
    counts.set(track.tags.genre, (counts.get(track.tags.genre) || 0) + 1);
  }
  const genres = [...counts.keys()].sort((a, b) => a.localeCompare(b, "de"));
  const entries = [["alle", "Alle", state.tracks.length]];
  for (const genre of genres) entries.push([genre, genre, counts.get(genre)]);

  container.replaceChildren(
    ...entries.map(([value, label, count]) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = `genre-item${state.genre === value ? " is-active" : ""}`;
      item.dataset.genre = value;
      item.setAttribute("aria-pressed", String(state.genre === value));
      const name = document.createElement("span");
      name.className = "genre-name";
      name.textContent = label;
      const countEl = document.createElement("span");
      countEl.className = "genre-count";
      countEl.textContent = String(count);
      item.append(name, countEl);
      return item;
    })
  );
}

function renderAll() {
  renderGenreNav();
  renderGrid();
}

/* ---------- Player ---------- */

function updatePlayButtons() {
  for (const button of $$(".play-button")) {
    const isCurrent = button.dataset.id === player.id;
    const playing = isCurrent && !player.audio.paused;
    button.textContent = playing ? "⏸" : "▶";
    button.setAttribute(
      "aria-label",
      playing ? "Vorschau pausieren" : button.getAttribute("aria-label")?.replace("pausieren", "abspielen") || "Vorschau abspielen"
    );
  }
}

function updateProgress() {
  const card = document.querySelector(`.card[data-id="${player.id}"]`);
  if (!card) return;
  const bar = card.querySelector(".card-progress");
  const { duration, currentTime } = player.audio;
  if (!duration || Number.isNaN(duration)) return;
  bar.hidden = false;
  bar.style.width = `${Math.min(100, (currentTime / duration) * 100)}%`;
}

function stopPlayback() {
  player.audio.pause();
  player.audio.removeAttribute("src");
  player.audio.load();
  if (player.url) URL.revokeObjectURL(player.url);
  player.url = null;
  player.id = null;
  for (const bar of $$(".card-progress")) bar.hidden = true;
  updatePlayButtons();
}

function togglePlay(id) {
  if (player.id === id && !player.audio.paused) {
    player.audio.pause();
    updatePlayButtons();
    return;
  }
  if (player.id === id) {
    player.audio.play();
    updatePlayButtons();
    return;
  }
  const track = state.tracks.find((t) => t.id === id);
  if (!track) return;
  if (player.url) URL.revokeObjectURL(player.url);
  player.url = URL.createObjectURL(track.audio.blob);
  player.audio.src = player.url;
  player.id = id;
  player.audio.play();
  updatePlayButtons();
}

/* ---------- Actions ---------- */

function downloadFile(track, kind) {
  const file = kind === "project" ? track.project : track.audio;
  if (!file) return;
  const extension = (file.name.match(/\.[a-z0-9]+$/i) || [""])[0];
  const suffix = kind === "project" ? " (Projekt)" : "";
  const safeName = `${track.artist} - ${track.title}${suffix}${extension}`.replace(/[\\/:*?"<>|]/g, "_");
  const url = URL.createObjectURL(file.blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = safeName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  const what = kind === "project" ? "Projektdatei" : "Download";
  showToast(`${what} von „${track.title}“ gestartet`);
}

async function deleteTrack(id) {
  const track = state.tracks.find((t) => t.id === id);
  if (!track) return;
  if (!confirm(`„${track.title}“ wirklich löschen?`)) return;
  if (player.id === id) stopPlayback();
  await dbDelete(id);
  if (coverUrls.has(id)) {
    URL.revokeObjectURL(coverUrls.get(id));
    coverUrls.delete(id);
  }
  state.tracks = state.tracks.filter((t) => t.id !== id);
  renderAll();
  showToast(`„${track.title}“ gelöscht`);
}

/* ---------- Upload ---------- */

function setAudioFile(file) {
  if (!file) return;
  if (!file.type.startsWith("audio/") && !/\.(mp3|wav|ogg|flac|m4a|aac|opus)$/i.test(file.name)) {
    $("#audio-file-info").textContent = "Das ist keine Audiodatei – bitte MP3, WAV, OGG, FLAC oder ähnliches wählen.";
    selectedAudio = null;
    return;
  }
  if (file.size > MAX_AUDIO_BYTES) {
    $("#audio-file-info").textContent = `Datei zu groß (max. 100 MB, aktuell ${(file.size / MB).toFixed(1)} MB).`;
    selectedAudio = null;
    return;
  }
  selectedAudio = file;
  $("#audio-file-info").textContent = `Ausgewählt: ${file.name} (${(file.size / MB).toFixed(1)} MB)`;
  $("#upload-status").textContent = "";
}

function setProjectFile(file) {
  if (!file) return;
  const isZip = /\.(zip|zipx)$/i.test(file.name) || /zip/i.test(file.type);
  if (!isZip) {
    $("#project-file-info").textContent = "Bitte eine ZIP-Datei wählen (Projektordner von Reaper, Cubase & Co. vorher zippen).";
    selectedProject = null;
    return;
  }
  if (file.size > MAX_PROJECT_BYTES) {
    $("#project-file-info").textContent = `ZIP zu groß (max. 500 MB, aktuell ${(file.size / MB).toFixed(1)} MB).`;
    selectedProject = null;
    return;
  }
  selectedProject = file;
  $("#project-file-info").textContent = `Projekt: ${file.name} (${(file.size / MB).toFixed(1)} MB)`;
  $("#upload-status").textContent = "";
}

function setCoverFile(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    $("#upload-status").textContent = "Cover muss eine Bilddatei sein (JPG, PNG, WebP …).";
    return;
  }
  selectedCover = file;
  if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
  coverPreviewUrl = URL.createObjectURL(file);
  const preview = $("#cover-preview");
  preview.src = coverPreviewUrl;
  preview.hidden = false;
  $("#cover-placeholder").hidden = true;
  $("#upload-status").textContent = "";
}

function resetUploadForm() {
  $("#upload-form").reset();
  selectedAudio = null;
  selectedProject = null;
  selectedCover = null;
  $("#audio-file-info").textContent = "";
  $("#project-file-info").textContent = "";
  $("#upload-status").textContent = "";
  const preview = $("#cover-preview");
  if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
  coverPreviewUrl = null;
  preview.hidden = true;
  preview.removeAttribute("src");
  $("#cover-placeholder").hidden = false;
  for (const chip of $$("#charakter-chips .chip")) chip.classList.remove("is-active");
}

async function handleUpload(event) {
  event.preventDefault();
  const status = $("#upload-status");

  if (!selectedAudio) {
    status.textContent = "Bitte zuerst eine Audiodatei auswählen.";
    return;
  }
  const title = $("#track-title").value.trim();
  const artist = $("#track-artist").value.trim();
  const genre = $("#track-genre").value;
  if (!title || !artist || !genre) {
    status.textContent = "Titel, Artist und Genre sind Pflichtfelder.";
    return;
  }
  const bpmValue = $("#track-bpm").value;
  const bpm = bpmValue === "" ? null : Number(bpmValue);
  if (bpm !== null && (!Number.isFinite(bpm) || bpm < 40 || bpm > 300)) {
    status.textContent = "BPM muss zwischen 40 und 300 liegen.";
    return;
  }

  const track = {
    id: crypto.randomUUID(),
    title,
    artist,
    notes: $("#track-notes").value.trim(),
    tags: {
      genre,
      style: $("#track-style").value.trim(),
      charakter: $$("#charakter-chips .chip.is-active").map((chip) => chip.dataset.char),
      bpm,
      tonart: $("#track-key").value,
    },
    audio: {
      blob: selectedAudio,
      name: selectedAudio.name,
      type: selectedAudio.type || "audio/mpeg",
      size: selectedAudio.size,
    },
    cover: selectedCover
      ? { blob: selectedCover, name: selectedCover.name, type: selectedCover.type }
      : null,
    project: selectedProject
      ? {
          blob: selectedProject,
          name: selectedProject.name,
          type: selectedProject.type || "application/zip",
          size: selectedProject.size,
        }
      : null,
    uploadedAt: Date.now(),
    demo: false,
  };

  try {
    await dbAdd(track);
  } catch (err) {
    status.textContent = "Speichern fehlgeschlagen – eventuell ist der Browser-Speicher voll.";
    return;
  }
  state.tracks.push(track);
  renderAll();
  resetUploadForm();
  showToast(`„${track.title}“ ist jetzt im Katalog`);
  $("#katalog").scrollIntoView({ behavior: "smooth" });
}

/* ---------- Toast ---------- */

let toastTimer;
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2600);
}

/* ---------- Events ---------- */

function renderCharacterChips() {
  const container = $("#charakter-chips");
  container.replaceChildren(
    ...CHARACTER_OPTIONS.map((char) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.dataset.char = char;
      chip.textContent = char;
      return chip;
    })
  );
}

function bindEvents() {
  $(".top-tabs").addEventListener("click", (event) => {
    const tab = event.target.closest(".top-tab");
    if (tab) switchTab(tab.dataset.tab);
  });

  document.querySelectorAll("[data-goto-tab]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      switchTab(link.dataset.gotoTab);
      document.getElementById("hochladen")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  $("#genre-nav").addEventListener("click", (event) => {
    const item = event.target.closest(".genre-item");
    if (!item) return;
    state.genre = item.dataset.genre;
    renderAll();
    switchTab("katalog");
  });

  $("#search").addEventListener("input", (event) => {
    state.search = event.target.value;
    renderGrid();
  });

  $("#sort").addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderGrid();
  });

  $("#grid").addEventListener("click", (event) => {
    const play = event.target.closest(".play-button");
    if (play) togglePlay(play.dataset.id);
  });

  player.audio.addEventListener("ended", () => {
    const finishedId = player.id;
    player.id = null;
    const card = document.querySelector(`.card[data-id="${finishedId}"] .card-progress`);
    if (card) card.hidden = true;
    updatePlayButtons();
  });
  player.audio.addEventListener("timeupdate", updateProgress);

  $("#charakter-chips").addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (chip) chip.classList.toggle("is-active");
  });

  const dropzone = $("#audio-drop");
  const audioInput = $("#audio-input");
  dropzone.addEventListener("click", () => audioInput.click());
  dropzone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      audioInput.click();
    }
  });
  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropzone.classList.add("is-dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("is-dragover");
    setAudioFile(event.dataTransfer.files[0]);
  });
  audioInput.addEventListener("change", () => setAudioFile(audioInput.files[0]));

  const projectDrop = $("#project-drop");
  const projectInput = $("#project-input");
  projectDrop.addEventListener("click", () => projectInput.click());
  projectDrop.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      projectInput.click();
    }
  });
  projectDrop.addEventListener("dragover", (event) => {
    event.preventDefault();
    projectDrop.classList.add("is-dragover");
  });
  projectDrop.addEventListener("dragleave", () => projectDrop.classList.remove("is-dragover"));
  projectDrop.addEventListener("drop", (event) => {
    event.preventDefault();
    projectDrop.classList.remove("is-dragover");
    setProjectFile(event.dataTransfer.files[0]);
  });
  projectInput.addEventListener("change", () => setProjectFile(projectInput.files[0]));

  $("#cover-input").addEventListener("change", (event) =>
    setCoverFile(event.target.files[0])
  );

  $("#upload-form").addEventListener("submit", handleUpload);
}

/* ---------- Init ---------- */

async function seedAndLoad() {
  try {
    state.tracks = await dbAll();
    const seeded = localStorage.getItem("schallwerk-seed-v1");
    if (state.tracks.length === 0 && !seeded) {
      const demos = await createDemoTracks();
      for (const demo of demos) await dbAdd(demo);
      state.tracks = demos;
    }
    localStorage.setItem("schallwerk-seed-v1", "1");
  } catch (err) {
    $("#storage-warning").hidden = false;
  }
  renderAll();
}

document.addEventListener("DOMContentLoaded", () => {
  $("#year").textContent = String(new Date().getFullYear());
  renderCharacterChips();
  bindEvents();
  seedAndLoad();
});
