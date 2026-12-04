# Silnik ćwiczeń BallWise – katalog badawczy i raport kompletności

Dane źródłowe (zlecenie v1.0, 23.11.2026): `src/engine/exercise/data/research-catalog.compact.json` (237 kandydatów; suma kontrolna rozwiniętych
rekordów jest sprawdzana testem) i `source-registry.json` (24 źródła, mapa tagów). Rekordy w źródle zostają `research_candidate`, `autoPublish=false`.

## Pula produkcyjna (275 ćwiczeń)
| Część | Liczba | Status |
|---|---|---|
| Notatki trenera (A–E), ID bez zmian | 55 | `published`, animacje z `exercises/info.ts` |
| Kandydaci badawczy dopuszczeni do planu | 204 (gym, balistyka, plyo, sprint, COD, wydolność, mobilność dynamiczna) | `reviewed` = **treść przygotowana, czeka na przegląd trenera**; karta tekstowa, bez animacji |
| Uzupełnienia BallWise: gumy i hantle do hipertrofii (`ext-*`) | 16 | `reviewed`; źródło: praktyka trenerska, nie badanie wariantu |
| Poza pulą | 33 scalone duplikaty (pozycje trenera mają je 1:1) | kandydaci |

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

## Animacje i zapis serii (aktualizacja)
- **224 z 275 ćwiczeń ma rysunek** (dodano: bear crawl, klęk z rzutem, uginanie na piłce, wiosłowanie z oparciem klatki, wioślarz): 55 z notatek trenera oraz ok. 164 rysunki robocze (`reviewed = false`) z `exercises/anims2.ts` (widok z boku), `anims4.ts` (widok z boku, część 2) i `anims3.ts` (widok z przodu: `front.ts`). Przypisania są jawne w `exercises/media.ts`; istniejąca animacja jest użyta tylko dla identycznej mechaniki (`shared`).
- **Bez rysunku (56)**, bo widok z boku lub z przodu ich nie pokazuje albo rysunek wyszedł źle: bieg po łuku, zmiany kierunku i ćwiczenia reaktywne (wymagają widoku z góry i partnera), rzuty rotacyjne, Copenhagen i przywodzenie leżąc, krążenia stawów, rotacje klatki piersiowej, kółko do brzucha (nasza sylwetka ma za krótkie ręce), rower stacjonarny (rysunek wyszedł źle), hill sprint, wypady z rotacją, squat-to-stand, reverse fly, prone Y, squat-to-stand, 45° back extension.
- Kąty, tempo i zakresy rysunków wynikają z geometrii i testów (zasięg kończyn, brak wchodzenia pod podłoże, tempo faz), ale nie z pomiarów – wymagają przeglądu trenera.
- **Zapis serii (opcjonalny)**: po sesji można wpisać powtórzenia, kg i RIR (0–3+) dla każdej serii; propozycja ciężaru uwzględnia upadek przed ostatnią serią i niepełne serie; maksimum szacujemy tylko z serii ze znanym zapasem.

## Synchronizacja stanu silnika
Migracja `0010_exercise_state.sql`: tabela `exercise_state` (jeden dokument na użytkownika), zapis tylko za zgodą na synchronizację danych zdrowotnych, wycofanie zgody usuwa dokument, eksport i usunięcie konta go obejmują. Scalanie po zalogowaniu: historia po identyfikatorze, ustawienia od nowszej strony. Migrację trzeba wdrożyć w Supabase razem z wersją aplikacji.

## Decyzja produktu: pełne sesje, nic nie jest pomijane (zmienia zlecenie v1.0 pkt 4)
Domyślnie (`strict: false` w `AthleteContext`) niepotwierdzone umiejętności i brak nadzoru **nie wykluczają** ćwiczenia: jest w planie z dopiskiem „do potwierdzenia” albo „naucz się pod okiem trenera” (ruchy wysokiego ryzyka). Wykluczają nadal: wiek poniżej minimum, brak sprzętu (wtedy wchodzi inne ćwiczenie tej funkcji), status „kandydat” oraz dzień po meczu (tylko góra) – a sesja jest wtedy uzupełniana innymi ćwiczeniami do liczby z szablonu. Tryb restrykcyjny z pierwotnego zlecenia (`strict: true`) zostaje w kodzie i w testach jako przełącznik produktu.
