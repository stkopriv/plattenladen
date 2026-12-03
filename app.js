"use strict";

const RECORDS = [
  { id: 1,  title: "Nachtüberquerung",      artist: "Die Automaten",     genre: "Elektronik",  year: 2021, price: 24.99, condition: "Neu",        badge: "Neu",        popularity: 92, palette: ["#1f3b73", "#8fb6ff"] },
  { id: 2,  title: "Zement & Rosen",        artist: "Kassandra Vox",     genre: "Rock",        year: 2019, price: 21.5,  condition: "Neu",        badge: "Neu",        popularity: 78, palette: ["#7a1f2b", "#ffb199"] },
  { id: 3,  title: "Blaugold Sessions",     artist: "Milo Ferguson Trio", genre: "Jazz",       year: 1967, price: 34.0,  condition: "Sehr gut",   badge: "Rare",       popularity: 88, palette: ["#3b2f63", "#e8b45a"] },
  { id: 4,  title: "Allee der Zeiten",     artist: "Provinz Route 9",   genre: "Rock",        year: 1984, price: 14.9,  condition: "Gebraucht",  badge: "Gebraucht",  popularity: 64, used: true, palette: ["#5a4a2a", "#ffd98a"] },
  { id: 5,  title: "Kassettengeschichten",  artist: "MC Hallensprecher", genre: "Hip-Hop",     year: 2016, price: 27.99, condition: "Neu",        badge: null,         popularity: 81, palette: ["#2f4858", "#9be3d9"] },
  { id: 6,  title: "Solarmaschine",         artist: "Kosmoswerk",        genre: "Elektronik",  year: 1998, price: 18.99, condition: "Neu",        badge: "−15 %",      popularity: 71, offer: true, palette: ["#7a4a00", "#ffc46b"] },
  { id: 7,  title: "Tanzfabrik",            artist: "Puls & Plexiglas",  genre: "Elektronik",  year: 2003, price: 22.0,  condition: "Neu",        badge: "−15 %",      popularity: 69, offer: true, palette: ["#4a1f5e", "#d7a4ff"] },
  { id: 8,  title: "Winternachtsuite",      artist: "Elis Wandsbek",     genre: "Jazz",        year: 1972, price: 29.5,  condition: "Gut",        badge: null,         popularity: 58, palette: ["#254b45", "#a8e6cf"] },
  { id: 9,  title: "Soulkeller",            artist: "The Copper Tones",  genre: "Soul & Funk", year: 1975, price: 31.0,  condition: "Sehr gut",   badge: "Rare",       popularity: 86, palette: ["#6e2a1f", "#ffb199"] },
  { id: 10, title: "Groovekomplott",        artist: "Funkstrasse Ost",   genre: "Soul & Funk", year: 2013, price: 25.5,  condition: "Neu",        badge: null,         popularity: 74, palette: ["#8a5a00", "#ffe08a"] },
  { id: 11, title: "Schrot und Korn",       artist: "Betonlust",         genre: "Rock",        year: 1994, price: 16.99, condition: "Gebraucht",  badge: "Gebraucht",  popularity: 61, used: true, palette: ["#3d3d3d", "#c9c9c9"] },
  { id: 12, title: "Mikrofonkrieger",       artist: "Zwei mal Zwanzig",  genre: "Hip-Hop",     year: 2020, price: 26.99, condition: "Neu",        badge: "Neu",        popularity: 83, palette: ["#204020", "#b0e57b"] },
];

const SHIPPING_NOTE_MIN = 75;
const SHIPPING_COST = 4.9;

const state = {
  cart: new Map(),
  genre: "alle",
  search: "",
  sort: "beliebt",
};

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const $ = (sel) => document.querySelector(sel);

/* ---------- Catalog rendering ---------- */

function priceFor(record) {
  return record.offer ? round2(record.price * 0.85) : record.price;
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function visibleRecords() {
  const search = state.search.trim().toLowerCase();
  let list = RECORDS.filter((r) => {
    const genreOk = state.genre === "alle" || r.genre === state.genre;
    const searchOk =
      !search ||
      r.title.toLowerCase().includes(search) ||
      r.artist.toLowerCase().includes(search);
    return genreOk && searchOk;
  });

  switch (state.sort) {
    case "preis-auf": list.sort((a, b) => priceFor(a) - priceFor(b)); break;
    case "preis-ab": list.sort((a, b) => priceFor(b) - priceFor(a)); break;
    case "jahr": list.sort((a, b) => a.year - b.year); break;
    default: list.sort((a, b) => b.popularity - a.popularity);
  }
  return list;
}

function recordCard(record) {
  const template = $("#card-template");
  const node = template.content.firstElementChild.cloneNode(true);
  const cover = node.querySelector(".cover");

  cover.style.background = `linear-gradient(135deg, ${record.palette[0]}, ${record.palette[1]})`;
  node.querySelector(".cover-artist").textContent = record.artist;
  node.querySelector(".cover-title").textContent = record.title;

  const badge = node.querySelector(".badge");
  if (record.badge) {
    badge.textContent = record.badge;
    badge.classList.toggle("used", Boolean(record.used));
    badge.classList.toggle("offer", Boolean(record.offer));
  } else {
    badge.hidden = true;
  }

  node.querySelector(".card-title").textContent = record.title;
  node.querySelector(".card-artist").textContent = record.artist;
  node.querySelector(".card-genre").textContent = record.genre;
  node.querySelector(".card-year").textContent = record.year;
  node.querySelector(".card-condition").textContent = record.condition;

  const finalPrice = priceFor(record);
  node.querySelector(".card-price").innerHTML = record.offer
    ? `<s>${euro.format(record.price)}</s>${euro.format(finalPrice)}`
    : euro.format(finalPrice);

  const button = node.querySelector(".add-to-cart");
  button.dataset.id = String(record.id);
  button.setAttribute("aria-label", `${record.title} von ${record.artist} in den Warenkorb legen`);
  return node;
}

function renderCatalog() {
  const list = visibleRecords();
  const grid = $("#grid");

  grid.replaceChildren(...list.map(recordCard));
  $("#empty-state").hidden = list.length > 0;
  $("#result-info").textContent = `${list.length} ${list.length === 1 ? "Platte" : "Platten"} gefunden`;
}

function renderOffers() {
  const strip = $("#offer-strip");
  strip.replaceChildren(
    ...RECORDS.filter((r) => r.offer).map((record) => {
      const el = document.createElement("div");
      el.className = "offer-card";
      el.innerHTML = `
        <span class="offer-artist"></span>
        <p class="offer-title"></p>
        <p class="offer-price"><s></s><strong></strong></p>
      `;
      el.querySelector(".offer-artist").textContent = record.artist;
      el.querySelector(".offer-title").textContent = record.title;
      el.querySelector(".offer-price s").textContent = euro.format(record.price);
      el.querySelector(".offer-price strong").textContent = euro.format(priceFor(record));
      return el;
    })
  );
}

/* ---------- Cart ---------- */

function loadCart() {
  try {
    const raw = JSON.parse(localStorage.getItem("schallwerk-cart") || "[]");
    for (const [id, qty] of raw) {
      if (RECORDS.some((r) => r.id === id) && Number.isInteger(qty) && qty > 0) {
        state.cart.set(id, qty);
      }
    }
  } catch {
    state.cart.clear();
  }
}

function saveCart() {
  localStorage.setItem("schallwerk-cart", JSON.stringify([...state.cart]));
}

function addToCart(id) {
  state.cart.set(id, (state.cart.get(id) || 0) + 1);
  saveCart();
  renderCart();
  const record = RECORDS.find((r) => r.id === id);
  showToast(`„${record.title}“ liegt im Warenkorb`);
}

function changeQuantity(id, delta) {
  const next = (state.cart.get(id) || 0) + delta;
  if (next <= 0) state.cart.delete(id);
  else state.cart.set(id, next);
  saveCart();
  renderCart();
}

function cartTotals() {
  let items = 0;
  let sum = 0;
  for (const [id, qty] of state.cart) {
    const record = RECORDS.find((r) => r.id === id);
    items += qty;
    sum += priceFor(record) * qty;
  }
  return { items, sum: round2(sum) };
}

function renderCart() {
  const { items, sum } = cartTotals();
  const countEl = $("#cart-count");

  countEl.hidden = items === 0;
  countEl.textContent = String(items);
  $("#cart-total").textContent = euro.format(sum);

  const listEl = $("#cart-items");
  const emptyEl = $("#cart-empty");

  if (state.cart.size === 0) {
    listEl.replaceChildren();
    emptyEl.hidden = false;
    return;
  }

  emptyEl.hidden = true;
  const nodes = [];
  for (const [id, qty] of state.cart) {
    const record = RECORDS.find((r) => r.id === id);
    const node = document.createElement("div");
    node.className = "cart-item";
    node.innerHTML = `
      <div class="cart-item-art" aria-hidden="true"></div>
      <div>
        <p class="cart-item-title" style="margin:0"></p>
        <p class="cart-item-artist" style="margin:0"></p>
        <p class="cart-item-price" style="margin:0"></p>
      </div>
      <div class="qty-controls">
        <button type="button" data-action="dec" aria-label="Menge verringern">−</button>
        <span aria-label="Menge">${qty}</span>
        <button type="button" data-action="inc" aria-label="Menge erhöhen">+</button>
      </div>
    `;
    node.querySelector(".cart-item-art").style.background =
      `linear-gradient(135deg, ${record.palette[0]}, ${record.palette[1]})`;
    node.querySelector(".cart-item-art").textContent = record.artist.slice(0, 2).toUpperCase();
    node.querySelector(".cart-item-title").textContent = record.title;
    node.querySelector(".cart-item-artist").textContent = record.artist;
    node.querySelector(".cart-item-price").textContent = `${euro.format(priceFor(record))} × ${qty}`;
    node.querySelector('[data-action="dec"]').addEventListener("click", () => changeQuantity(id, -1));
    node.querySelector('[data-action="inc"]').addEventListener("click", () => changeQuantity(id, 1));
    nodes.push(node);
  }
  listEl.replaceChildren(...nodes);
}

/* ---------- Cart drawer ---------- */

function openCart() {
  $("#cart-drawer").hidden = false;
  $("#cart-close").focus();
}

function closeCart() {
  $("#cart-drawer").hidden = true;
  $("#cart-button").focus();
}

/* ---------- Toast ---------- */

let toastTimer;
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

/* ---------- Events ---------- */

function bindEvents() {
  $("#genre-filters").addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    state.genre = chip.dataset.genre;
    for (const el of document.querySelectorAll("#genre-filters .chip")) {
      el.classList.toggle("is-active", el === chip);
    }
    renderCatalog();
  });

  $("#search").addEventListener("input", (event) => {
    state.search = event.target.value;
    renderCatalog();
  });

  $("#sort").addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderCatalog();
  });

  $("#grid").addEventListener("click", (event) => {
    const button = event.target.closest(".add-to-cart");
    if (button) addToCart(Number(button.dataset.id));
  });

  $("#cart-button").addEventListener("click", openCart);
  $("#cart-close").addEventListener("click", closeCart);
  $("#cart-backdrop").addEventListener("click", closeCart);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("#cart-drawer").hidden) closeCart();
  });

  $("#checkout").addEventListener("click", () => {
    if (state.cart.size === 0) {
      showToast("Dein Warenkorb ist leer.");
      return;
    }
    const { sum } = cartTotals();
    const shipping = sum >= SHIPPING_NOTE_MIN ? 0 : SHIPPING_COST;
    const total = round2(sum + shipping);
    showToast(`Danke! Demo-Bestellung über ${euro.format(total)} (${shipping === 0 ? "versandkostenfrei" : "inkl. Versand"}).`);
    state.cart.clear();
    saveCart();
    renderCart();
    closeCart();
  });

  $("#contact-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target;
    if (!form.checkValidity()) {
      $("#form-status").textContent = "Bitte fülle alle Felder korrekt aus.";
      return;
    }
    $("#form-status").textContent = "Danke! Wir melden uns innerhalb eines Werktags. (Demo – es wird nichts versendet.)";
    form.reset();
  });
}

/* ---------- Init ---------- */

document.addEventListener("DOMContentLoaded", () => {
  $("#year").textContent = String(new Date().getFullYear());
  loadCart();
  renderOffers();
  renderCatalog();
  renderCart();
  bindEvents();
});
