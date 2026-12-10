# Audyt BallWise V2: stan repozytorium względem 50 wymagań

Specyfikacja: `docs/BALLWISE-V2-SPEC.md` (nadrzędna). Statusy: **OK** = wdrożone i przetestowane, **CZĘŚCIOWO** = jest część wymagania, **BRAK** = nie wdrożono, **KONFLIKT** = istniejąca reguła jest sprzeczna ze specyfikacją i została zmieniona lub oznaczona. Dawki w kodzie to parametry produktu (P), do przeglądu trenera. Silnik nie jest „zwalidowany naukowo”. Nic nie wdrożono produkcyjnie, migracje nie były uruchamiane na prawdziwej bazie.

## Nowe, centralne elementy

`src/engine/policy/`: jedno miejsce dla reguł, bezpieczeństwa, okien meczowych i obciążenia.
- `rules.ts`: **rejestr reguł** (`EvidenceRule`: status E/K/P/L, źródła S01–S53, populacja, parametry, review) oraz kody uzasadnień PL/EN. Parametry silnika (zakresy powtórzeń, RIR, progresja, przerwy, deload, sprint, skoki, zagęszczenie 96 h) są tu, a nie rozsiane w komponentach (dotąd podłączone: RIR, progresja, wzór skoku; reszta zarejestrowana jako dokumentacja parametrów).
- `sources.ts`: rejestr źródeł V2 (58 pozycji, wygenerowany ze specyfikacji).
- `safety.ts`: bramka bezpieczeństwa (`evaluateSafety`): nowy ból/uraz i objawy alarmowe = blokada (z komunikatem, 112 przy alarmowych); brak check-inu = stan `unknown`.
- `stimulus.ts`: `decideDay`: jawna tabela zakazanych ekspozycji wg okna meczowego (MD+1, MD-2, MD-1, MD, zagęszczenie ≤96 h), dnia klubowego i braku danych; zawsze wygrywa bardziej restrykcyjna decyzja.
- `enforce.ts`: `enforceDecision`: usuwa z planu ćwiczenia sprzeczne z decyzją dnia (także po ręcznej zmianie planu), z powodem w `omitted`.
- `calendar.ts`: `deriveMatchWindows`: godziny od/do meczu (szacowane z dat, `precision: date_only`), minuty nieznane ≠ 0, brak podwójnego liczenia meczu, bez problemów DST.
- `load.ts`: `sRpeAu` (null przy braku danych), `dedupeEvents`, `sumLoad` (7/28 dni z kompletnością), `plyoMetrics` (lądowania vs kontakty).

## Mapa 01–50

| ID | Status | Co jest / co zrobiono |
|---|---|---|
| 01 Zakresy powtórzeń | OK (P) | Zakresy wg roli ćwiczenia (`rx.ts`), podwójna progresja; nie stosujemy % 1RM bez potwierdzonego 1RM. |
| 02 Serie | CZĘŚCIOWO | 2–4 serie robocze; brak rejestru tygodniowych serii na wzorzec i partię. |
| 03 RIR/RPE | OK (zmiana) | **KONFLIKT usunięty:** hipertrofia „ostatnia seria do upadku” (0 RIR) wycięta. RIR: dorośli 2, początkujący i 16–17 lat 3, hipertrofia doświadczonych 1. `setRIR` i `sessionRPE` nie są jeszcze rozdzielone w danych. |
| 04 Progresja | OK (zmiana) | Zwiększenie dopiero po **dwóch porównywalnych** wykonaniach (ten sam ciężar, potwierdzone powtórzenia), po tej samej konwencji; brak danych = ciężar zostaje. |
| 05 Przerwy | OK | Główne 150 s, pomocnicze 90 s, izolacje 60 s. |
| 06 Deload | ŚWIADOMA ODSTĘPKA | Decyzja właściciela produktu: tydzień 5 cyklu zostaje obowiązkowy (K, parametr produktu, nie wynik badań). Rozbieżność ze specyfikacją udokumentowana. |
| 07 Siła w sezonie | OK | Szablon utrzymania w sezonie (1–2 sesje). |
| 08 Młodzież 16–17 | OK | Gate 16+, opiekun, nadzór nad ćwiczeniami ryzykownymi, mniejsze dawki, sprint do 30 m, 3–4 RIR. |
| 09 Nordic/RDL | CZĘŚCIOWO | Wariant wspomagany jest regresją; brak reguły „bez nowego ekscentryka tuż przed meczem” poza `eccentric_lower` w oknach MD-2/MD+1/MD-1. |
| 10 FIFA 11+ / Copenhagen | CZĘŚCIOWO | Etykieta „prewencja” przy Nordic i Copenhagen (decyzja użytkownika: tylko oznaczenie, bez osobnego bloku); bez deklaracji skuteczności. |
| 11 Objętość sprintu | WDROŻONE | `sprintMetrics`: osobno przyspieszenie, prędkość lotna, łuk i rozbieg; linia w sesji sprintu. Wartości stref jako parametry produktu. |
| 12 Rozbieg narastający | OK | Blok 3 × 20 m 60→80→90%. |
| 13 Przerwy sprintu | WDROŻONE | 2 min po przyspieszeniach, 4 min po sprintach lotnych (`sprint.volume`: accelRestS, flyRestS; do przeglądu trenera). |
| 14 Kontakty plyo | CZĘŚCIOWO | `plyoMetrics` rozróżnia lądowania i kontakty; plany nadal opisują próby. Dawki skoków nie zmieniano (decyzja użytkownika). |
| 15 Hamowanie/ACL | CZĘŚCIOWO | Stopniowanie COD w szablonach; bez diagnozy. |
| 16 Sprint MD-3…MD+2 | OK (zmiana) | MD-3 do 20 m, MD-2 lekki bieg i brak RSA/HIIT/ekscentryków, MD-1 tylko aktywacja, MD+1 bez sprintu/skoków/nóg. |
| 17 Reakcja | OK | Sygnały tylko jako ćwiczenie ze zmianą kierunku, nie jako „czas reakcji meczowej”. |
| 18 HIIT 3 min/15-15/30-30 | OK | Standard, 30/30, małe gry; parametry w rejestrze (P). |
| 19 MAS i alternatywy | CZĘŚCIOWO | MAS 5 min z walidacją (zero/NaN), brak VIFT/Yo-Yo (nie ma pomyłki z MAS, bo nie ma tych typów). |
| 20 Małe gry | CZĘŚCIOWO | Opcja „z piłką”; brak wymogu liczby graczy w UI. |
| 21 Forma w sezonie | CZĘŚCIOWO | Limit dodatków w tygodniu z zagęszczeniem; bez konfiguracji „0–1 HIIT”. |
| 22 RSA | CZĘŚCIOWO | RSA tylko poza sezonem, nie MD-2/MD-3; brak testu RSA z decrementem. |
| 23 Mikrocykl | OK (zmiana) | `decideDay` + `deriveMatchWindows`; brak godzin (tylko daty). |
| 24 Dzień klubowy | OK | Pełna sesja łagodzona do lekkiej, klub o nieznanym obciążeniu = nie lekki. |
| 25 sRPE | CZĘŚCIOWO | `sRpeAu`, dedup, sumy z kompletnością. Dotychczasowe obciążenie tygodnia używa stałych per rodzaj sesji (planowane), nie wykonanych. Brak wskaźnika stosunku obciążeń w kodzie (test pilnuje). |
| 26 Check-in | OK | Dodano pole objawów; brak danych = unknown. Brak pytań o sen/bolesność. |
| 27 Mecze co 3–4 dni | OK | Zagęszczenie ≤96 h blokuje ciężkie dodatki. |
| 28 Powrót po przerwie | WDROŻONE | Pytanie o powód (przerwa / kontuzja / choroba) na ekranie startowym; uraz lub choroba bez zaznaczonej zgody lekarza blokują sprint, skoki, hamowanie, HIIT, RSA i ekscentryki nóg (`RETURN_UNCLEARED`, `requiresReview`). Zgoda jest deklaracją użytkownika, aplikacja jej nie weryfikuje. Klucz `returnBreak`. |
| 29–31 Rozgrzewka/schłodzenie/PAPE | OK/CZĘŚCIOWO | Rozgrzewka dynamiczna z licznikiem, opcjonalne schłodzenie; PAPE nie wdrożono (zgodnie z zaleceniem). |
| 32–37 IQ | CZĘŚCIOWO | Scenariusze z kilkoma poprawnymi opcjami, bez globalnego wyniku; brak okluzji czasowej i pól `phaseOfPlay/numericalBalance/reviewStatus`; brak stroboskopu. |
| 38–40 Młodzież/płeć/wiek | OK | Bez korekt wg płci, cyklu ani wieku 30+; wiek i poziom osobne. |
| 41–43 Żywienie/sen | CZĘŚCIOWO | Karty żywieniowe i alergeny w Fuel; brak dziennika snu. |
| 44 CMJ i sprint | OK (zmiana) | Stała g = 9,80665 (wynik 0,30646 m dla 0,5 s); manualne oznaczenie, ostrzeżenia. |
| 45 Pose | CZĘŚCIOWO | Wynik jako szacunek; brak pola `validationStatus` i `qualityFlags`. |
| 46 Normy | CZĘŚCIOWO | Brak percentyli (zgodne ze specyfikacją); historia własna. |
| 47 Bezpieczeństwo | OK (nowe) | Bramka objawów w check-inie, blokada sesji w interfejsie, komunikat 112. Wymaga przeglądu prawnego (MDR). |
| 48 RODO/nieletni | OK (wcześniej) | Gate 16+, zgoda opiekuna, eksport/usunięcie, lokalna data urodzenia (migracje 0005–0008 nie uruchamiane na produkcji). |
| 49 Modele 3D | CZĘŚCIOWO | Rejestr licencji; brak `assetManifest` i blokady builda. |
| 50 Dźwięki | OK | Sygnały syntezowane (Web Audio), wyciszenie, alternatywa wizualna. |

## Testy

`npx tsc --noEmit`: bez błędów. `npx vitest run`: 79+ plików, **806 testów PASS, 1 pominięty, 7 `todo`**. `npm run build`: OK. Testy akceptacyjne V2 w `src/engine/policy/acceptance.test.ts` (T01–T05, T07, T08, T10, T13, T14, T16–T20, T23, T24, T29–T31) i `src/exercise-engine.smoke.test.ts` (T03 w interfejsie). Dopisane: T06 (funkcja `topUpOffer`, bez UI i bez wprowadzania minut), T28 (`src/legal/assets.test.ts`, `npm run check:assets` pada przy `BALLWISE_COMMERCIAL=1`, dopóki prawa do plików Mixamo nie są potwierdzone), T32, T34 (migawka `ruleVersions` w wyborze ćwiczenia). Brakujące (`it.todo`): T09, T15, T21, T22, T25–T27, T33, T35 z powodem w kodzie testu.

## Zmienione pliki (skrót)

Nowe: `src/engine/policy/*`, `docs/BALLWISE-V2-SPEC.md`, `docs/AUDYT-V2.md`. Zmienione: `adapt.ts` (pole objawów), `Start.tsx` (pytanie o objawy), `SessionSheet.tsx` (decyzja dnia, blokada, powody, egzekwowanie), `week.ts` (MD-2 lekki bieg, klub), `lab.ts`/`jumpdetect.ts` (g), `exercise/rx.ts` (RIR, brak upadku), `exercise/generate.ts`, `exercise/progression.ts` (dwa porównywalne wykonania), testy.

## Niewdrożone i otwarte

P0: T06 ma tylko logikę, bez wejścia „minuty meczu” i bez przycisku w UI. P1: podział metryk sprintu, tygodniowe serie na wzorzec, przeniesienie reszty magicznych liczb do rejestru. P2: okluzja czasowa w IQ, `validationStatus` pomiarów, normy, `assetManifest`. Wymagane poza kodem: przegląd prawnika (RODO, MDR, płatności 16–17) i trenera przygotowania motorycznego; walidacja pomiarów z platformą siłową i fotokomórkami.


**P1 (runda 3):** tygodniowe serie na wzorzec (Postępy, z zapisu wykonania, miękki próg 20 jako parametr K `strength.weeklySets`, bez przycinania), sRPE tylko jako podgląd 7 dni z aktywności dodatkowych (plan nadal na stałych, decyzja użytkownika), strefy sprintu i przerwy. Nie wdrożone: rozdzielenie RIR serii od RPE sesji, reszta „magicznych liczb”.
