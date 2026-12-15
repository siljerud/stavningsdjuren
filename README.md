# Stavningsdjuren

Stavnings-PWA för iPhone: 1000 svårstavade ord i 10 svårighetsgrader, omgångar om 10 frågor med tre alternativ, och fantasidjur att samla.

## Nivåer
Spelet har 4 nivåer med 10 djur var. En omgång med alla rätt ger ett nytt djur från den aktiva nivån. När alla tio är samlade är nivån klar och nästa låses upp. Klara nivåer kan spelas igen via samlingen och ger då guld-djur.

| Nivå | Namn | Ordsvårighet |
|---|---|---|
| 1 | Godisängen | 1–3 |
| 2 | Trollskogen | 3–5 |
| 3 | Regnbågsdalen | 5–8 |
| 4 | Stjärnriket | 8–10 |

Inom en nivå anpassas ordsvårigheten automatiskt (ner vid 4+ fel, upp efter två omgångar i rad med 9–10 rätt), men den lämnar aldrig nivåns spann. Nivåerna och djurens indelning finns i `animals.js` (`WORLDS` och ordningen i `LIST`).

## Filer
- `index.html`, `style.css`, `app.js`: gränssnitt och spelflöde
- `engine.js`: nivåanpassning, repetition av felord, statistik, belöningar
- `words/level01.js … level10.js`: orden, en rad per ord: `ord|mening med ___|felstavning|felstavning|regel`
- `animals.js`: de 40 fantasidjuren (SVG)
- `speech.js`: uppläsning med svensk röst
- `sw.js`, `manifest.webmanifest`, `icons/`: PWA/offline
- `tools/`: `validate.js` (kontrollerar orden), `test-engine.js` (simulerar spel), samt `icon.html`, `gallery.html` och `shot.html` för ikoner och förhandsvisning

## Testa lokalt
```
python -m http.server 8000
```
Öppna sedan http://localhost:8000. Kontroller: `node tools/validate.js` och `node tools/test-engine.js`.

## Publicera på GitHub Pages
1. Skapa ett nytt repo på github.com (t.ex. `stavningsdjuren`).
2. I den här mappen:
   ```
   git init
   git add .
   git commit -m "Stavningsdjuren"
   git branch -M main
   git remote add origin https://github.com/<ditt-konto>/stavningsdjuren.git
   git push -u origin main
   ```
3. På GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root)**.
4. Efter någon minut finns appen på `https://<ditt-konto>.github.io/stavningsdjuren/`.
5. På iPhonen: öppna adressen i **Safari** → **Dela** → **Lägg till på hemskärmen**.

## Ändra ord
Redigera filerna i `words/` och kör `node tools/validate.js`. Varje nivå ska ha exakt 100 ord.

## Sparad data
Allt sparas lokalt på telefonen. I föräldravyn (⚙️, svara på ett gångertal) finns en backup-kod att kopiera, så att datan kan återställas.
