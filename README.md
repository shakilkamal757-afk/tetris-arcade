# Cyber Tetris Arcade

Ett stilrent, modernt och retro-inspirerat Tetris-spel byggt för webbläsaren. Projektet är optimerat för att vara lätt att förstå för lärare, med ren kod, minimalt antal beroenden och en modulär arkitektur.

Det innehåller även en valfri Python Flask-backend för att spara high-scores lokalt i en SQLite-databas, paketerat med en Dockerfile för enkel driftsättning på t.ex. AWS EC2.

---

## Projektets Mål
Skapa ett modernt Tetris-pusselspel med retro-känsla och starka neon-effekter, som ser fantastiskt ut i webbläsaren, har responsivt mobil-stöd, och är lätt att driftsätta i molnet.

---

## Systemarkitektur & Filer
Källkoden är uppdelad enligt *separation of concerns* för att göra det enkelt att läsa och underhålla:

```text
tetris-arcade/
├── index.html          # HTML-struktur (spelplan, menyer och gränssnitt)
├── styles.css          # CSS3-design (mörkt neontema, animationer och responsiv layout)
├── js/
│   ├── audio.js        # Ljudsyntes via Web Audio API (procedurellt genererade ljud)
│   ├── controls.js     # Tangentbords- och touchkontroller för mobil
│   ├── renderer.js     # HTML5 Canvas-motor för ritning, partikeleffekter och glöd
│   └── game.js         # Spelloop, kollisionsdetektering, radering och poängberäkning
├── app.py              # Python Flask-server (REST API för highscores och statisk filserver)
├── requirements.txt    # Python-bibliotek (Flask, Flask-CORS, gunicorn)
├── Dockerfile          # Inställningar för att bygga en Docker-container av appen
└── aws_deploy.md       # Steg-för-steg-guide för att driftsätta på en AWS EC2-instans
```

---

## Spelfunktioner
1. **Klassiskt Spelupplägg:** Fallande block (slumpmässigt valda via "7-bag"-systemet), flytt i sidled, rotationer (med enkla väggkicks/wall-kicks), mjukt fall (soft drop) och hårt fall (hard drop).
2. **Neon-grafik:** Spelblocken är designade med lysande HSL-gradienter, och spelet visar en semitransparent projektion ("ghost piece") på var blocket kommer hamna.
3. **Ljudeffekter (Audio Synthesis):** Inga tunga ljudfiler laddas ner. Istället skapas ljudeffekter (förflyttning, rotation, linjerensning, game over och nivå-upp) i realtid med webbläsarens inbyggda **Web Audio API**.
4. **Partikeleffekter:** När rader rensas splittras blocken i små lysande cyan-färgade partiklar som faller neråt på grund av simulerad tyngdkraft.
5. **Highscore-lista:** Möjlighet att spara sina rekord under eget namn. Listan sparas i Flask-backend (SQLite) eller faller tillbaka på webbläsarens `localStorage` om backend inte är aktiv.
6. **Mobilanpassat:** Visar touch-knappar på skärmar under 768px för styrning direkt på mobilen eller surfplattan.

---

## Hur man kör spelet lokalt

### Alternativ A: Direkt i webbläsaren (Endast Frontend)
Eftersom spelet är skrivet i ren JavaScript kan du bara dubbelklicka på `index.html` för att spela!
*Highscore-listan kommer då att sparas i webbläsarens lokala minne (`localStorage`) så allt fungerar utan installation.*

### Alternativ B: Med Flask-backend (Rekommenderas för presentation)
Detta startar databasen och API:et för highscores.

1. **Installera Python 3** (om du inte redan har det).
2. **Installera paket:**
   ```bash
   pip install -r requirements.txt
   ```
3. **Kör servern:**
   ```bash
   python app.py
   ```
4. **Spela:** Öppna [http://localhost:5000](http://localhost:5000) i din webbläsare.

---

## Beskrivning av Gränssnittet (Mockup / Layout)
När spelet laddas möts man av:
*   **Bakgrund:** Ett mörkt, djupt rymd-grått rutmönster med pulserande neon-blåa kantlinjer runt spelplanen.
*   **Startskärm:** En snygg, glas-liknande overlay (`backdrop-filter: blur(10px)`) som ber spelaren klicka på "Starta Spel" (vilket uppfyller webbläsarens säkerhetskrav för att spela upp ljud).
*   **Spelplanen:** Placerad i mitten. Fallande block lyser starkt mot den mörka bakgrunden med en mjuk glöd runt kanterna.
*   **Sidopaneler:**
    *   **Vänster:** En stilren, neon-blå tabell med tangentbordsinstruktioner samt en highscore-lista som visar de 5 bästa spelarna.
    *   **Höger:** Fält för poäng, nivå, rensade rader och en ruta som visar nästa block. Längst ner finns snabbknappar för att stänga av ljudet eller pausa spelet.
*   **Mobilvy:** Sidopanelerna döljs automatiskt och ersätts av responsiva, stora touch-knappar (vänster, höger, rotera, mjukt fall och hårt fall) längst ner på skärmen för ett bekvämt tum-spelande.
