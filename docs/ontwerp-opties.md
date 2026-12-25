# Ontwerpopties voor de stamboom

Dit document beschrijft drie mogelijke ontwerpen voor de stamboomweergave van de website "Notre famille". Het is bedoeld om aan een andere AI (of een ontwerper) te geven, zodat die mockups kan maken. Daarna kiest Danick één optie.

Onderaan staat per optie een **kant-en-klare prompt** om te kopiëren.

> **Gekozen (25 december 2026): optie 1, de gecentreerde weergave.** De mockups staan in `style1.png` t/m `style4.png` in deze map. Het is gebouwd in `components/tree/FocusView.tsx` (posities in `lib/focus.ts`). De oude boom blijft bereikbaar via de knop "Arbre complet".

---

## Wat de site is (context voor elk ontwerp)

- Een privé-website waarop elke gebruiker zijn eigen stamboom maakt. Vrienden kunnen elkaars boom bekijken.
- De boom is altijd gezien **vanuit één persoon** (de eigenaar, bijv. Danick). Bij elke persoon staat de relatie tot hem: "Aline est la cousine de Danick".
- Per persoon: naam (of "Nom inconnu" als die nog niet bekend is), een ronde **foto** (of initialen als er geen foto is), een korte **beschrijving** (max. 500 tekens), soms een bijnaam ("Le Général"), een echte naam ("Daniel") en een woonplaats.
- Er zijn twee kanten: **mama's kant** en **papa's kant**. Ouders kunnen meerdere partners hebben (Danick's vader William heeft drie partners en kinderen met elk van hen).
- Een echte familie hier: ongeveer 70 personen over 4 generaties (grootouders → ouders, ooms en tantes → Danick, broers, zussen, neven en nichten → kinderen van neven en nichten). In de breedte is dat het probleem: in één rij staan meer dan 30 personen.
- Hoofdtaal Frans, wisselen naar Nederlands, Engels of Italiaans.
- Moet even goed werken op een **telefoon** (staand, ongeveer 390 px breed) als op een **computer**.
- Wie zijn eigen boom bekijkt, kan ook bewerken: "+ Familielid" toevoegen, iemand bewerken (naam, foto, beschrijving) en snel "+ ouder / partner / kind / broer-zus" toevoegen bij een persoon.

### Huisstijl

| Rol | Kleur |
|---|---|
| Achtergrond (warm papier) | `#f6f0e6` |
| Kaartjes | `#fffcf7` |
| Tekst (donkerbruin) | `#2b2118` |
| Gedempte tekst | `#7a6a5b` |
| Lijnen | `#d9cbb7` |
| Mama's kant (terracotta) | `#b4532a`, licht `#f6e1d5` |
| Papa's kant (diepgroen) | `#2c6e68`, licht `#d8ebe7` |
| Danick zelf, broers en zussen (goud) | `#b8860b`, licht `#f6ebc8` |
| Accent / geselecteerd pad (amber) | `#e0a526` |

Lettertypes: koppen in **Fraunces** (serif, warm), tekst in **Inter**. Sfeer: een warm familiealbum, niet zakelijk of technisch.

### Voorbeeldpersonen voor de mockups

- **Danick**: de eigenaar, in het midden.
- **Lydie**: de moeder (mama's kant). **William**: de vader (papa's kant). **Blandine**: de vrouw van William, Danick's stiefmoeder.
- **Lydiane, Gaëlle**: zussen. **Dorise, Hillary, William jr.**: broers en zussen via William.
- **Mbombo Sita en Amos-rene**: grootouders langs mama's kant. **Mbombo**: grootmoeder langs papa's kant.
- **Tata Berthe "Le Général"**: tante (mama's kant, woont in Nederland). **Famie**: tante; haar dochters **Gracie, Aline, Noemi** zijn nichten van Danick.
- **Papa Docta** (echte naam Daniel): oom en peetvader (papa's kant). **Mama Marie Rose**: zijn vrouw. **Enzo**: kleinzoon van Marie Rose; "Enzo est le fils d'une cousine de Danick".
- Een paar personen hebben **"Nom inconnu"** (naam nog niet bekend) en worden gestippeld getoond.

---

## Optie 1: Focusweergave (persoon in het midden)

**Idee:** je ziet nooit de hele familie tegelijk, maar altijd **één persoon groot in het midden** met de mensen die direct met hem verbonden zijn. Tik je op iemand, dan schuift die naar het midden en verschijnt zijn eigen familie eromheen. Zo blijft het scherm rustig, ook bij 300 personen.

**Indeling (computer):**
- Midden: grote ronde foto (ongeveer 140 px) met de naam in Fraunces en eronder de relatie in een gekleurd label ("COUSINE · CÔTÉ MAMAN").
- **Boven:** de twee ouders naast elkaar (foto 80 px), daarboven klein en half doorzichtig de grootouders.
- **Links en rechts op dezelfde hoogte:** broers en zussen (foto 64 px) in een rij die je opzij kunt scrollen. Direct naast de persoon staat zijn partner, verbonden met een dubbele lijn.
- **Onder:** de kinderen, en daaronder klein de kleinkinderen.
- Zachte gebogen lijnen tussen alle foto's.
- Rechts een paneel met de foto, beschrijving, bijnaam, echte naam, woonplaats en de knoppen "Bewerken" en "+ ouder / partner / kind / broer-zus".
- Bovenaan een **kruimelspoor** van de persoon naar Danick: "Danick → Lydie → Famie → **Aline**". Elk stukje is aanklikbaar.

**Indeling (telefoon):**
- Bovenaan het kruimelspoor en een zoekbalk.
- Ouders boven als kleine ronde foto's, de persoon groot in het midden, kinderen onder.
- Broers en zussen als een horizontale rij die je swipet.
- Het detailpaneel schuift van onderen op (bottom sheet).

**Interactie:**
- Tik op een foto: die persoon gaat naar het midden met een vloeiende animatie (ongeveer 400 ms).
- De knop "Retour à Danick" brengt je terug naar het begin.
- Zoeken springt direct naar een persoon.
- Elke persoon heeft een dunne rand in de kleur van zijn kant (terracotta, groen of goud).

**Sterk:** altijd leesbaar, perfect op een telefoon, foto's komen groot in beeld. **Zwakker:** je ziet niet in één oogopslag hoe groot de familie is.

---

## Optie 2: Klassieke boom, vernieuwd

**Idee:** de volledige boom zoals een echte stamboomplaat, maar mooier en compacter dan nu. Je kunt in- en uitzoomen en slepen (zoals Google Maps).

**Indeling:**
- Generaties als horizontale rijen: grootouders bovenaan, Danick's generatie in het midden, de kinderen onderaan.
- **Mama's kant links** op een zacht terracotta achtergrondvlak, **papa's kant rechts** op een zacht groen vlak. Danick met zijn broers en zussen staat in het midden op een goudkleurig vlak.
- Elk persoon is een **compact verticaal kaartje** (ongeveer 96 × 120 px): ronde foto bovenaan, naam eronder, kleine relatie-tekst ("Tante"). Zo passen er veel meer naast elkaar dan nu.
- Koppels hangen samen met een korte horizontale lijn, kinderen hangen aan een gedeelde balk eronder (klassieke stamboomhaken).
- Grote gezinnen (bijv. 6 kinderen) kunnen ingeklapt worden tot "+4" en openklappen bij een tik.
- Bij uitzoomen worden kaartjes stipjes met alleen initialen (semantische zoom), en verschijnen grote labels "Côté maman" en "Côté papa".
- Klik op iemand: het pad naar Danick licht op in amber en de rest vervaagt; het detailpaneel opent rechts.

**Telefoon:** dezelfde boom, met knijpen om te zoomen. Bij het openen staat de weergave ingezoomd rond Danick. Het detailpaneel schuift van onderen op.

**Sterk:** je ziet de hele familie en de structuur, vertrouwd beeld van een stamboom. **Zwakker:** op een telefoon is veel zoomen en slepen nodig; bij heel grote families blijft het breed.

---

## Optie 3: Waaier (cirkel rond Danick)

**Idee:** Danick in het midden van een cirkel. Elke generatie is een ring eromheen. Mama's kant vult de linker helft, papa's kant de rechter helft. Dit is de bekende "fan chart" uit stamboomprogramma's, maar warm en modern vormgegeven.

**Indeling:**
- Midden: een ronde foto van Danick.
- Ring 1: de ouders (Lydie links, William rechts) als twee halve-ringsegmenten in terracotta en groen.
- Ring 2: de grootouders. Ring 3: ooms en tantes met hun partners. Ring 4: neven en nichten. Ring 5: hun kinderen. Elk segment is zo breed als het aantal nakomelingen dat erachter zit.
- In elk segment staat de naam (gebogen tekst) en, als er ruimte is, een kleine ronde foto.
- Een segment is lichter van tint naarmate het verder van Danick af staat.
- Tik op een segment: het licht op, het pad naar het midden wordt amber en het detailpaneel opent.
- Broers, zussen en stiefouders (die niet in een zuivere voorouderwaaier passen) staan als een rij ronde foto's onder de cirkel: "Frères et sœurs".

**Telefoon:** de waaier past in de breedte (halve cirkel). Daarnaast is er een knop **"Liste"** met een lijstweergave: per kant een inklapbare lijst per generatie met foto, naam en relatie.

**Sterk:** heel herkenbaar en mooi, je ziet in één beeld welke kant groter is. **Zwakker:** namen worden klein in de buitenste ringen, en bewerken (iemand toevoegen) is minder vanzelfsprekend dan in optie 1 of 2.

---

## Prompts voor een andere AI

Kopieer het algemene stuk en de prompt van één optie.

**Algemeen (altijd meesturen):**

> Maak een high-fidelity mockup (desktop 1440×900 en telefoon 390×844) van een privé-stamboomwebsite "Notre famille", in het Frans. Sfeer: warm familiealbum. Achtergrond #f6f0e6, kaartjes #fffcf7, tekst #2b2118, lijnen #d9cbb7. Mama's kant terracotta #b4532a (licht #f6e1d5), papa's kant diepgroen #2c6e68 (licht #d8ebe7), de hoofdpersoon en zijn broers en zussen goud #b8860b (licht #f6ebc8), accent amber #e0a526. Koppen in Fraunces, tekst in Inter. Personen hebben een ronde foto (gebruik neutrale silhouetten of initialen), een naam en een relatie-label. Personen zonder bekende naam heten "Nom inconnu" en zijn gestippeld. Bovenaan staat een balk met de titel "Notre famille", een zoekveld "Chercher un nom…", de filters "Toute la famille / Côté maman / Côté papa", een taalkeuze, "Amis" en een knop "+ Membre de la famille". Gebruik deze personen: Danick (hoofdpersoon), Lydie (mère), William (père), Blandine (belle-mère), Lydiane en Gaëlle (sœurs), Mbombo Sita en Amos-rene (grands-parents côté maman), Tata Berthe « Le Général » (tante, Pays-Bas), Famie (tante) met dochters Gracie, Aline en Noemi (cousines), Papa Docta (oncle et parrain) met Mama Marie Rose, en Enzo (fils d'une cousine).

**Optie 1, Focusweergave:**

> Ontwerp een persoonsgerichte focusweergave. In het midden staat Aline groot (ronde foto 140 px, label "COUSINE · CÔTÉ MAMAN"). Boven haar staat haar moeder Famie (80 px), daarboven klein de grootouders Mbombo Sita en Amos-rene. Links en rechts staan haar zussen Gracie en Noemi (64 px). Onder haar is ruimte voor kinderen, met een gestippelde knop "+ enfant". Gebogen zachte lijnen verbinden alles. Bovenaan staat een kruimelspoor "Danick → Lydie → Mbombo Sita → Famie → Aline". Rechts een detailpaneel met foto, de zin "Aline est la cousine de Danick.", een beschrijving, de knoppen "Modifier" en "+ parent / partenaire / enfant / frère-sœur". Op de telefoon schuift het paneel als bottom sheet van onderen op.

**Optie 2, Klassieke boom, vernieuwd:**

> Ontwerp een volledige stamboom als zoombare plaat. Generaties als rijen: grootouders, ouders met ooms en tantes, Danick met broers, zussen, neven en nichten, en de kinderen van de neven en nichten. Mama's kant links op een zacht terracotta vlak, papa's kant rechts op een zacht groen vlak, Danick en zijn broers en zussen in het midden op een goudkleurig vlak. Compacte verticale kaartjes (96×120 px: ronde foto, naam, klein label). Koppels zijn verbonden met een horizontale lijn, kinderen hangen aan een gedeelde balk. Een groot gezin is ingeklapt als "+4". Aline is geselecteerd: het pad van Aline naar Danick licht op in amber en de rest is vervaagd. Rechts het detailpaneel. Toon ook de uitgezoomde stand met initialen in plaats van kaartjes.

**Optie 3, Waaier:**

> Ontwerp een waaier (fan chart) rond Danick: Danick in het midden, generaties als ringen eromheen, mama's kant op de linker helft in terracotta-tinten, papa's kant op de rechter helft in groene tinten. De tint wordt lichter naar buiten toe. Gebogen namen in de segmenten, kleine ronde foto's waar er plaats is. Het segment van Aline is geselecteerd, met het pad naar het midden in amber. Onder de cirkel staat een rij "Frères et sœurs" met ronde foto's. Op de telefoon: een halve cirkel, plus een tweede scherm "Liste" met een inklapbare lijst per kant en per generatie.

---

## Wat Danick nog moet laten weten

Welke optie (1, 2 of 3), of een mix. Bijvoorbeeld: "optie 1 als standaard, optie 2 achter een knop 'Toute la famille'". Tot die keuze blijft de huidige weergave staan, maar met foto's, beschrijvingen en bewerken erbij.
