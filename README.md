# Schallwerk – Musiker-Tauschbörse (Prototyp)

Musiker·innen laden Songs und Projekte hoch – mit Coverbild und Tags für Genre,
Stil, Charakter, BPM und Tonart. Andere hören direkt im Browser rein und laden
herunter, was sie brauchen.

## Funktionen

- Zwei Tabs oben: **Katalog** und **Hochladen**
- **Genre-Sidebar links** (auf Mobil horizontal scrollbar) mit Stückzahlen je Genre
- Audio-Upload per Drag & Drop (MP3, WAV, OGG, FLAC …, max. 100 MB) mit optionalem Coverbild
- **Projektdatei-Upload als ZIP** (Reaper, Cubase, Ableton …, max. 500 MB) – optional, eigener Download-Button auf der Karte
- Tags: Genre (Pflicht), Stil, Charakter (Mehrfachauswahl), BPM, Tonart, Notizen
- Vorschau-Player mit Fortschrittsbalken direkt in der Karte
- Download in Originalqualität, benannt nach `Artist - Titel`
- Katalog mit Suche (Titel, Artist, Tags) und Sortierung
- Beim ersten Start werden vier synthetisch erzeugte Demo-Tracks angelegt,
  damit Vorschau und Download sofort testbar sind

## Lokal ausprobieren

Die Seite ist eine reine statische Website. Am einfachsten mit einem kleinen
lokalen Server:

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

Direktes Öffnen der `index.html` per Doppelklick funktioniert in den meisten
Browsern ebenfalls.

## Wichtig: Prototyp

Alle Uploads werden **lokal im Browser** gespeichert (IndexedDB) – nichts
verlässt dein Gerät, und Daten sind nicht zwischen Browsern oder Geräten
geteilt. Für eine echte Plattform mit geteilten Uploads braucht es ein
Backend (z. B. Node.js/Express oder Supabase/Firebase für Auth, Datenbank
und Datei-Storage).
