# Vogelgeluiden leren – versie 2.0

De bestaande iPhone-webapp is uitgebreid met de eerste 18 lokale MP3-opnames
voor 10 vogelsoorten. De oorspronkelijke 50 vogel-ID's zijn behouden.
Houtduif is toegevoegd als ID 51 in de categorie Tuinvogels.

## Installatie over je huidige GitHub Pages-app
1. Download en pak het ZIP-bestand uit op je computer. Bewaar eventueel je
   huidige GitHub-repository als aparte back-up (Code → Download ZIP).
2. Open de bestaande openbare GitHub-repository op GitHub en klik op
   Add file → Upload files.
3. Sleep ALLE bestanden én de volledige map audio uit de uitgepakte ZIP naar
   het uploadvenster (niet de overkoepelende uitgepakte map). De bestaande
   bestanden worden vervangen door versie 2.0. Bevestig met Commit changes.
   Controleer dat index.html en de audio-map direct in de root staan.
4. Wacht tot de Pages-deployment in het Actions-tabblad groen is.
5. Open de bestaande Pages-link in Safari. Vernieuw de pagina. Bij een oude
   PWA-cache: sluit de app helemaal en open opnieuw; geef Safari even tijd om
   de nieuwe service worker en de audiobestanden op te halen. Zo nodig
   een tweede keer sluiten en openen. Wis GEEN websitegegevens of localStorage
   als je de bestaande scores en favorieten wilt behouden.
   Versie 2.0 staat onderaan het beginscherm.
6. Start een quiz en tik op afspelen. Op iOS is deze tik nodig om audio te starten.
   Een Xeno-canto API-key is niet meer nodig voor spelen.

## Lokaal testen voordat je uploadt
Open de uitgepakte map in Verkenner, typ cmd in de adresbalk en voer uit:
    py -m http.server 8000
Open vervolgens http://localhost:8000/ in je browser. Stop met Ctrl+C.
Direct dubbelklikken op index.html werkt mogelijk niet wegens de browserregels
voor het ophalen van lokale JSON-bestanden. Lokale tests hebben aparte opslag,
dus je bestaande scores op GitHub Pages zijn daar niet zichtbaar.

## Functies
- Gemengde quiz, alleen zang of alleen roep; 10/9/9 beschikbare vraagsoorten.
- Willekeurig, per categorie, fouten en favorieten. Alleen soorten met audio
  verschijnen in de gekozen quizmodus. Categorieën zonder audio zijn inactief.
- Makkelijk 3 keuzen, normaal 4, moeilijk 4 met voorrang voor dezelfde categorie.
  Bij te weinig soorten in die categorie worden andere beschikbare soorten gebruikt.
- Een vraag overslaan zonder dat deze als fout meetelt.
- Voortgang en favorieten met dezelfde localStorage-sleutels als voorheen.
- Directe Vogelbescherming-soortlinks; de 10 soorten met audio zijn gecontroleerd.
- Vogelbibliotheek met 51 soorten; zonder audio blijven de overige soorten
  raadpleegbaar. Hier kun je ook favorieten instellen.
- De opnames zijn ongewijzigd overgenomen en elk MP3-bestand is volledig
  gedecodeerd als technische controle. Ze kunnen lang zijn; pauzeren en vanaf
  het begin opnieuw afspelen kan altijd.
- Geluiden uit de eigen repository; audio-bronvermelding na het antwoord en
  volledige metadata in audio_credits.csv. Geen API-key in de app.
- Foto's worden online geladen uit vrije Wikimedia Commons-bestanden,
  met bron en licentie per afbeelding. Als een foto of toegestane metadata
  niet beschikbaar is, verschijnt een neutrale naamkaart. De audioquiz blijft
  dan bruikbaar. Foto's zijn niet offline opgeslagen.
- De service worker probeert alle 18 MP3's en de app-interface lokaal te cachen.
  Offline audio hangt af van geslaagde caching en browseropslag; de eerste keer
  is internet vereist. Bij iOS kan opslag worden verwijderd door het systeem.

## Geselecteerde roepen
- Merel: XC974916 (nieuw)
- Pimpelmees: XC1195456 (behouden)
- Roodborst: XC918604 (nieuw)
- Winterkoning: XC483802 (behouden)
- Ekster: XC537413 (nieuw)
- Zanglijster: XC732177 (nieuw)
De drie overige bestaande roepen (koolmees, huismus en vink) en alle negen
bestaande zangopnames zijn behouden. Ongekozen alternatieven zijn niet toegevoegd.

## Bronvermeldingen en licenties
De 18 originele bestanden blijven ongewijzigd, met bron-URL, maker,
licentie-URL en waar beschikbaar opnameopmerkingen zoals ontvangen.
De app toont deze gegevens bij het juiste antwoord. Bronmetadata is gecontroleerd
tegen de aangeleverde CSV/JSON; de volledige licentie/credit-informatie op iedere
Xeno-canto-bronpagina is niet opnieuw onafhankelijk gecontroleerd. Controleer die
pagina's (incl. eventuele aanvullende vermeldingen) voor verdere verspreiding.

## Later uitbreiden
Voeg bestanden toe onder audio/<vogel>/ en voeg een regel toe aan recordings.json
met hetzelfde schema. Gebruik bestaande bird_id's uit birds.json en geef een
nieuwe vogel een nieuw, uniek ID. Voeg dezelfde metadata toe aan audio_credits.csv.
Meerdere bestanden per vogel/type worden willekeurig afgewisseld. Verhoog bij
een volgende release VERSION in app.js, sw.js en de versies van CSS/JS in index.html
zodat de PWA de nieuwe gegevens opnieuw cachet.
