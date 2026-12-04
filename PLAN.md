# Redesign-Plan: buyvegan

Branch: `redesign`. Ziel: Handy im Laden, eine Hand, so wenig Denkarbeit wie möglich.

## Design-Regeln

1. **Zwei Screens, eine Aufgabe pro Screen.** `Suchen` = Liste füllen. `Liste` = im Laden abarbeiten.
2. **Alles Wichtige in der Daumenzone.** Suchfeld, Filter und Tabs liegen unten, Ergebnisse darüber.
3. **Zustand immer sichtbar.** Der Tab `Liste` zeigt ein Badge mit der Zahl offener Artikel. Die Anzahl steht direkt an der Zeile.
4. **Wenig Reize.** Eine Akzentfarbe (Grün), sonst Grautöne, System-Font, kein Header. Dark Mode folgt dem System.
5. **Touch-Ziele mindestens 44px.** Keine Aktion versteckt sich hinter Hover oder Long-Press.
6. **Fehler kommen beim Nutzer an.** Import-Fehler stehen als kurzer Text in der UI statt nur in `console`.

## Screens

### Suchen

```
┌──────────────────────────────┐
│ 🌱🌾 Bitburger Helles   2×   │  ← Tap = +1
│ 🌱🌾 Lammsbräu Bio           │
│ …                            │
├──────────────────────────────┤
│ [🌱 vegan] [🌾 glutenfrei]   │  ← Kobalte ToggleButton
│ [ Suchen…               ]    │
├──────────────────────────────┤
│   Suchen    │   Liste (3)    │  ← Kobalte Tabs
└──────────────────────────────┘
```

- Treffer werden **nach Namen dedupliziert**. Heute stehen 67 von 363 Produkten mehrfach in der Liste, weil sie in mehreren Regalen liegen.
- Bei leerer Suche erscheint ein kurzer Hinweis statt aller 363 Produkte.
- Die Normalisierung (ä→ae, Leerzeichen raus …) bleibt, als eine Funktion `normalize()` statt zweimal kopiert.

### Liste

```
┌──────────────────────────────┐
│  ▢ ▢ ■ ▢ ▣ ▢   (Marktplan)   │  ← sticky, kompakt
├──────────────────────────────┤
│ ☐ Bitburger Helles   − 2 +   │  ← Tap Zeile = abhaken
│ ☐ Hafermilch         − 1 +   │
│ ☑ Lammsbräu          (grau)  │  ← erledigt, wandert nach unten
│ [Erledigte entfernen]        │
│ Teilen · Einfügen            │  ← Export/Import, klein, am Ende
├──────────────────────────────┤
│   Suchen    │   Liste (2)    │
└──────────────────────────────┘
```

- Die Sortierung folgt dem Laufweg (Regal-Index), wie heute.
- **Marktplan mit 3 Stufen:** Regale ohne offene Artikel hellgrau, Regale mit offenen Artikeln mittelgrau, das **nächste Ziel** (erstes offenes Regal) grün. Beim Abhaken springt der Plan zum nächsten Ziel.
- `−` bei Anzahl 1 entfernt den Artikel. Heute löscht schon ein einzelner Tap.

## Technik

| Schicht    | Wahl                 | Hinweis                                                                                                                            |
| ---------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Tooling    | Bun + Vite + Biome   | `bun create vite . --template solid-ts`                                                                                            |
| UI         | SolidJS (SPA)        | `createStore` für die Liste                                                                                                        |
| Primitives | Kobalte              | Nur `Tabs`, `ToggleButton`, `Checkbox`                                                                                             |
| Styling    | Tailwind v4          | `@tailwindcss/vite`, Farben in `@theme`                                                                                            |
| Marktplan  | **SVG statt Canvas** | `viewBox` skaliert selbst, scharf auf Retina, reaktiv ohne `render()`-Aufrufe. Die Scale- und `canvasToContent`-Rechnung entfällt. |
| Persistenz | `localStorage`       | Ein `createEffect` schreibt, Lesen mit try/catch                                                                                   |

Nicht dabei: Tauri, Rust, SQLite, tauri-specta. Die Daten sind statisch und werden nicht in der App bearbeitet, dafür braucht es kein Backend.

### Dateien

```
index.html
src/
  main.tsx          render(<App/>)
  App.tsx           Tabs + Badge
  data.ts           areas.js → plain objects {x,y,w,h,description,products:[{name,vegan,glutenfree}]}
  store.ts          Liste: {name, amount, done}[] + localStorage
  Finder.tsx
  ShoppingList.tsx
  FloorMap.tsx      SVG
  app.css           @import "tailwindcss"; @theme {…}
```
Entfernen: `rectangles.txt` und der Debug-Button `#inc`, beides Entwicklungsreste. `floorplan.png` bleibt nach deiner Wahl ungenutzt und kann ebenfalls raus.

### Datenmodell

- Ein Listeneintrag wird über den **Produktnamen** identifiziert statt über die Objekt-Instanz. Ein Index `name → areaIndex[]` wird einmal beim Start gebaut. Die Liste sortiert nach dem kleinsten Index, der Plan markiert alle Regale.
- Export: `[{name, amount}]`. Import nimmt das alte und das neue Format an (`x.product?.name ?? x.name`), damit alte Zwischenablage-Exporte weiter funktionieren.

## Schritte

1. Vite/Solid/Tailwind/Biome aufsetzen, alte Dateien entfernen → check: `bun run dev` zeigt eine leere App, `bunx biome check` ist grün.
2. `areas.js` per Skript nach `src/data.ts` konvertieren → check: 154 Areas und 363 Produkte gezählt.
3. `normalize()` + Suche + Dedupe, mit einem kleinen `bun test` → check: „Bitburger“ ergibt genau 1 Treffer, „lammsbraeu“ findet „Lammsbräu“.
4. Store + localStorage → check: Liste übersteht einen Reload.
5. Finder-Screen mit Filtern.
6. Liste mit Abhaken, Stepper und „Erledigte entfernen“.
7. SVG-Marktplan mit 3 Stufen → check: Abhaken verschiebt die grüne Markierung.
8. Export/Import mit beiden Formaten → check: alter Export lässt sich einfügen.
9. Deploy: Vite baut nach `dist/`. Falls GitHub Pages heute direkt aus dem Repo-Root ausliefert, ist eine kleine GitHub Action nötig (oder `base` + `dist` als Pages-Quelle).

## Bewusst weggelassen

- **PWA/Offline:** nachrüsten mit `vite-plugin-pwa`, falls der Empfang im Laden schlecht ist.
- **Bild als Plan-Hintergrund:** nicht gewünscht.
- ~~Regal antippen → Produkte zeigen~~: umgesetzt, dazu Gruppierung nach Regal, Fortschritt, Wake Lock und „Zuletzt hinzugefügt“.
