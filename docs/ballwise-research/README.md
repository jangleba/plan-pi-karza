# Silnik ćwiczeń BallWise – katalog badawczy i raport kompletności

Dane źródłowe (zlecenie v1.0, 23.11.2026): `src/engine/exercise/data/research-catalog.compact.json` (237 kandydatów; suma kontrolna rozwiniętych
rekordów jest sprawdzana testem) i `source-registry.json` (24 źródła, mapa tagów). Rekordy w źródle zostają `research_candidate`, `autoPublish=false`.

## Pula produkcyjna (255 ćwiczeń)
| Część | Liczba | Status |
|---|---|---|
| Notatki trenera (A–E), ID bez zmian | 55 | `published`, animacje z `exercises/info.ts` |
| Kandydaci badawczy dopuszczeni do planu | 184 (gym, balistyka, plyo, sprint, COD, wydolność) | `reviewed` = **treść przygotowana, czeka na przegląd trenera**; karta tekstowa, bez animacji |
| Uzupełnienia BallWise: gumy i hantle do hipertrofii (`ext-*`) | 16 | `reviewed`; źródło: praktyka trenerska, nie badanie wariantu |
| Poza pulą | 20 (mobilność dynamiczna) + 33 scalone duplikaty (pozycje trenera mają je 1:1) | kandydaci |

Kandydaci bez instrukcji nie wchodzą do puli (`incomplete_content`). Zamienniki: ręczne zatwierdzone (`status: approved`) oraz wyprowadzone
(`derived`: ta sama funkcja slotu, rodzina, rodzaj skurczu, typ recepty i jednostka) – wszystkie wyprowadzone do przeglądu trenera.

## Dobór (co steruje wyborem)
Wiek: nie blokuje dostępu, wpływa na dawkę (zapas powtórzeń, brak pracy do upadku poniżej 18 lat). Cel i sezon: `pickStrengthTemplate` –
hipertrofia poza sezonem (dół/góra), utrzymanie w sezonie, powrót po przerwie, drugi cel „masa” jako blok uzupełniający; w sezonie bez nowych ciężkich
ruchów. Mecz: dzień po meczu tylko góra lub lżejsze dolne partie; blisko meczu bez ciężkiego ekscentrycznego dołu. Zmęczenie: check-in oraz obciążenie tygodnia.
Hipertrofia: 7–12 powt., 2–3 serie blisko upadku, ostatnia seria do upadku tylko w ćwiczeniach `failureSafe` i tylko dla dorosłych (decyzja produktu, do przeglądu).

## Czego brakuje
Animacje dla 200 ćwiczeń spoza notatek trenera; przegląd trenera 200 kart i wszystkich zamienników wyprowadzonych; ocena trenera (`coach_assessed`)
nie ma wejścia w aplikacji; 6 kandydatów bez przypisanego źródła (puste `sourceTags`); mobilność dynamiczna (20) czeka na wybór;
stan silnika jest lokalny (bez synchronizacji z chmurą); sesje biegowe (MAS) nie korzystają jeszcze z nowych ćwiczeń wydolnościowych.
