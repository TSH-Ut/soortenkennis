# Vogelgeluiden leren – versie 3.0

De 51 soorten uit versie 2 zijn behouden (oorspronkelijke 50 plus houtduif).
De quiz gebruikt alleen soorten met een beschikbaar fragment in de gekozen modus.

## Vier geluidstypen
- **Zang én roep per vogel**: één vraag, twee aparte afspeelknoppen. Beide
  opnames worden uit dezelfde soort gekozen. Als een type ontbreekt, is die
  knop inactief; het beschikbare fragment blijft bruikbaar.
- **Zang (roep als zang ontbreekt)**: één fragment, altijd zang als die
  aanwezig is; anders roep.
- **Alleen zang**: uitsluitend soorten met zang.
- **Alleen roep**: uitsluitend soorten met roep.

De modi per categorie, willekeurig, fouten, favorieten, moeilijkheid,
vragen overslaan en bronnen na het antwoord zijn behouden. De oorspronkelijke
vogel-ID's en localStorage-sleutels zijn niet gewijzigd.

## Lokaal testen
Open deze appmap in Verkenner, klik in de adresbalk, typ cmd en druk op Enter.
    py -m http.server 8000
Ga naar http://localhost:8000/ in je browser. Stop met Ctrl+C.
Lokale tests hebben aparte opslag ten opzichte van jouw GitHub Pages-site.

## Publiceren
Upload de INHOUD van de gegenereerde app_v3_...-map naar de bestaande
GitHub-repository, inclusief de gehele audio-map en alle JSON/HTML/JS/CSS-bestanden.
Het is het handigst om via GitHub Desktop in één commit alle bestanden te
publiceren als het er veel zijn. Als je in de browser uploadt, doe dan eerst
de MP3's (in batches als nodig), en pas daarna de nieuwe appbestanden.
Wacht op de Pages-deployment, sluit/heropen de iPhone-app en vernieuw Safari.
Wis de websitegegevens niet, om je oude voortgang/favorieten te behouden.

Iedere gegenereerde build heeft een eigen cacheversie. De service worker
cachet de interface; een grote audiobibliotheek wordt NIET volledig vooraf
gedownload. Internet is nodig voor nog niet gecachte audio en voor foto's.
Opnames worden geladen vanaf je eigen GitHub Pages-hosting; geen API-key
nodig in de quiz. Foto's komen van Wikimedia Commons met bron/licentie
indien beschikbaar; anders een naamkaart.

## Bronnen en dekking
recordings.json koppelt de opnames aan de soort-ID's; audio_credits.csv bevat
volledige beschikbare metadata, maker, bron, type en licentie. De nieuwe en
bewaarde audio is ongewijzigd. Controleer de oorspronkelijke bronpagina's voor
publicatie. De links van de nieuwe 41 soorten naar Vogelbescherming volgen
het gebruikelijke URL-patroon maar zijn niet afzonderlijk online gevalideerd.

Het bestand dekking.json in de gegenereerde appmap toont aantallen en
eventuele soorten zonder beschikbare audio. Geen geschikte zang betekent
niet automatisch dat een soort biologisch geen zang heeft: de licentie,
opnametype of beschikbare resultaten kunnen beperkend zijn.
