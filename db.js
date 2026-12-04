"use strict";

const DB_NAME = "schallwerk-exchange";
const DB_VERSION = 1;
const TRACK_STORE = "tracks";

let dbPromise = null;

function openDatabase() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(TRACK_STORE)) {
        db.createObjectStore(TRACK_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

function dbAdd(track) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(TRACK_STORE, "readwrite");
        tx.objectStore(TRACK_STORE).put(track);
        tx.oncomplete = () => resolve(track);
        tx.onerror = () => reject(tx.error);
      })
  );
}

function dbAll() {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const request = db
          .transaction(TRACK_STORE, "readonly")
          .objectStore(TRACK_STORE)
          .getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      })
  );
}

function dbDelete(id) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(TRACK_STORE, "readwrite");
        tx.objectStore(TRACK_STORE).delete(id);
        tx.oncomplete = () => resolve(id);
        tx.onerror = () => reject(tx.error);
      })
  );
}
