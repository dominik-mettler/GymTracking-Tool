# Gym Tracker

Eine kostenlose, offline-fähige Web-App (PWA) zum Tracken von Krafttraining – auf Deutsch und Englisch.

## Features

- **Training live loggen**: Sätze mit Gewicht/Wdh. (bzw. Zeit/Distanz), Satztypen (Aufwärmen, Dropsatz, bis Versagen), Werte vom letzten Mal als Vorlage, Notizen
- **Pausentimer** mit Ton/Vibration, ±15 s, pro Übung einstellbar
- **Übungsbibliothek** mit ~90 Übungen (DE/EN), Filter nach Muskelgruppe, eigene Übungen
- **Trainingsplan-Generator**: Ziel (Muskelaufbau/Kraft/Fitness), 2–6 Tage, Zeit pro Training, Erfahrung, Equipment (Freihanteln/Maschinen/Kombination/Zuhause) und Schwerpunkte pro Muskel (z. B. Beine & Po) → kompletter Wochenplan mit Split, Sätzen, Wdh.-Bereichen, RIR und Aufwärmsätzen; basiert auf allgemein anerkannten Trainingsprinzipien (10–20 Sätze/Muskel/Woche, ~2× Frequenz, progressive Steigerung)
- **Supersets**, Satztypen (Aufwärmen, Drop, Versagen) und **Satz-Rekorde** pro Satznummer
- **Routinen** (Trainingspläne) erstellen, bearbeiten, duplizieren, aus einem Training speichern
- **Verlauf**: alle Trainings, bearbeiten, wiederholen, löschen
- **Persönliche Rekorde**: schwerstes Gewicht, geschätztes 1RM, bestes Satzvolumen, meiste Wdh. …
- **Fortschritt**: Trainings/Volumen/Zeit pro Woche, Sätze pro Muskelgruppe, Charts pro Übung
- **Körpermasse**: Gewicht, Körperfett, Umfänge mit Verlauf
- **Einstellungen**: Sprache, kg/lbs, Dark/Light, Standard-Pause, Backup Export/Import (JSON)

Alle Daten bleiben lokal im Browser (IndexedDB) – kein Login, kein Server. Jede Person, die die App öffnet, hat ihre eigenen Daten.

## Mit Freunden teilen

Die App wird automatisch via GitHub Actions auf **GitHub Pages** veröffentlicht. Einmalig einrichten:

1. Im Repo auf GitHub: **Settings → Pages → Build and deployment → Source: „GitHub Actions“**
2. Nach dem nächsten Push ist die App erreichbar unter
   `https://<github-user>.github.io/GymTracking-Tool/`
3. Link verschicken. Auf dem Handy: Safari → Teilen → „Zum Home-Bildschirm“ bzw. Chrome → „App installieren“.

## Entwicklung

```bash
npm install
npm run dev       # Dev-Server
npm run build     # Produktions-Build nach dist/
npm run preview   # Build lokal testen
```

Stack: React 18, TypeScript, Vite, Dexie (IndexedDB), vite-plugin-pwa. Charts sind eigene SVG-Komponenten.

## Roadmap-Ideen

- Cloud-Sync & Login (z. B. Supabase), damit Daten geräteübergreifend verfügbar sind
- Supersets, Plate-Calculator, Übungsanleitungen/Bilder
- Soziale Features (Freunde, Feed)
