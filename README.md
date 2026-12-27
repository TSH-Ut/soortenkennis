# Vogelgeluiden leren – eerste prototype

Dit is een eerste iPhone-vriendelijke PWA (Progressive Web App) met 50 Nederlandse vogelsoorten.

## Inbegrepen
- Willekeurige quiz, quiz per categorie, fouten opnieuw oefenen en favorieten.
- Moeilijkheidsgraad (3 of 4 keuzes; moeilijk beperkt afleiders tot dezelfde categorie).
- Score en voortgang lokaal opgeslagen in de browser.
- Foto's worden opgehaald via de Nederlandstalige Wikipedia API.
- Soortpagina-links naar Vogelbescherming.
- Installatie als webapp via Safari zodra de app op een HTTPS-webserver staat.

## Belangrijke beperking in deze prototypeversie
De automatische audio-ophaalroutine is nog niet productieklaar: Xeno-canto API v3 vereist een persoonlijke API-sleutel. De quiz bevat nog geen ingebouwde geluidsbestanden. Je kunt vanuit elke vraag wel de Vogelbescherming-soortpagina openen om het geluid te beluisteren. Voor geïntegreerde audio moet nog een geluidsbron worden gekoppeld. Xeno-canto API v3 vereist een persoonlijke API-sleutel; die kan lokaal worden ingesteld via `localStorage.setItem('xenoCantoApiKey', 'JOUW_SLEUTEL')` in de browserconsole. Gebruik bij voorkeur een serverproxy zodat de sleutel niet in de browsercode zichtbaar is, en controleer per opname de licentie/bronvermelding. Een API-sleutel die in browsercode staat, is zichtbaar voor bezoekers; voor een privéapp is dat minder risicovol, maar een kleine serverproxy is veiliger.

Ook moeten de 50 soortpagina-URL's bij Vogelbescherming gecontroleerd worden; de links volgen de gecontroleerde URL-structuur van de Vogelbescherming-vogelgids; controleer de soortpagina bij afwijkende soortnamen.

## Installeren op iPhone
1. Zet de inhoud van deze map op een HTTPS-webserver (bijv. GitHub Pages of Netlify).
2. Open de URL in Safari op je iPhone.
3. Tik op Deel → Zet op beginscherm.
4. Open de app vanaf het beginscherm.

De eerste keer dat je de app opent is internet nodig om foto's en geluiden op te halen. Voortgang en favorieten blijven lokaal op dit toestel in deze browser opgeslagen.

## Bestanden
- `index.html`: schermen en structuur
- `style.css`: vormgeving
- `app.js`: quizlogica, voortgang, favorieten, bronnen
- `birds.json`: soortenlijst
- `manifest.webmanifest` en `sw.js`: PWA-installatie en caching
