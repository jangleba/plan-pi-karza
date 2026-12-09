# BallWise V2 — evidence-based training engine

**Specyfikacja zmian do Claude Code • 9 grudnia 2026 • PL**  
Zakres: 50 zagadnień, 11 obszarów. Docelowo piłkarze od 16. roku życia, trening dodatkowy do pracy klubowej. Dokument jest ukierunkowanym przeglądem literatury i specyfikacją produktu, nie formalnym przeglądem systematycznym, walidacją kliniczną ani opinią prawną. Nie badano obecnego repozytorium: nazwy typów i plików są propozycją, a nie opisem istniejącego kodu.

## 0. Instrukcja nadrzędna dla Claude Code

Działaj jako senior software engineer i sports-science product engineer. Najpierw odczytaj istniejące repozytorium: generator planów, schemat bazy, onboarding, kalendarz, historię sesji, biblioteki ćwiczeń, testy, Football IQ, uprawnienia, płatności, wersje językowe i zależności. Nie zakładaj stacku ani nie twórz drugiego systemu równolegle. Sporządź krótką mapę istniejących reguł do identyfikatorów 01–50 poniżej (implemented/partial/missing/conflict). Następnie wprowadzaj najmniejsze możliwe zmiany w istniejących modułach, zaczynając od P0. Zachowaj UI, dane, kompatybilność API i funkcje, które działają. Nie resetuj bazy i nie wdrażaj produkcyjnie ani nie uruchamiaj płatnych usług bez odrębnej zgody.

**Zasady:** deterministyczne reguły, jedno źródło prawdy, wersjonowane konfiguracje, brak wywołań LLM w procesie generowania planu, brak nowych płatnych zależności, brak wymyślonych wyników pomiarów, brak obietnic zapobiegania urazom. Generowanie ma być możliwe lokalnie lub w istniejącym backendzie. Nie kopiuj cudzych grafik, nagrań, programów lub dźwięków. Reguły bezpieczeństwa muszą działać także dla planu ręcznie zmienionego, importowanego i wygenerowanego wcześniej.

Statusy dowodów używane poniżej: **E** = dowód empiryczny wspiera kierunek działania, niekoniecznie dokładną dawkę; **K** = konsensus, praktyka lub niejednoznaczne dane; **P** = proponowana polityka produktowa, wymagająca przeglądu trenera; **L** = wymaganie prawne lub licencyjne do weryfikacji. Nie są to oceny GRADE. Wartości liczbowe w kolumnie implementacja są ustawieniami startowymi lub przykładami, a nie uniwersalnymi limitami bezpieczeństwa. Prowadź `evidenceRegistry` z identyfikatorem źródła, linkiem, typem badania, populacją, ograniczeniem, datą przeglądu i powiązanymi regułami. Nigdy nie oznaczaj całego silnika jako naukowo zwalidowanego na podstawie samych publikacji.

## 1. Siła (01–10)

| ID | Wniosek naukowy i ograniczenia | Zmiana w silniku |
|---|---|---|
| 01 Zakres powtórzeń | E: cięższe obciążenia sprzyjają maksymalnej sile, a hipertrofia możliwa jest przy różnych obciążeniach. Moc zależy od ruchu i intencji szybkości. [S01, S03] | Cele osobno: strength (3–6 powt.), hypertrophy (6–15, z możliwością innych zakresów), power (2–5 jakościowych), accessory (8–15). Są to domyślne przedziały P dla zdrowych, doświadczonych dorosłych, nie fizjologiczne granice. Dla początkujących łatwiejsze warianty i 6–12 powt. Nie stosuj procentów 1RM przy nieznanym lub niewiarygodnym 1RM. |
| 02 Serie | E: wiele serii i odpowiednia objętość wspierają adaptację. ACSM 2026 wskazuje m.in. 2–3 serie dla siły i większą objętość tygodniową dla hipertrofii; populacja to dorośli, niekoniecznie piłkarze. [S01] | Start 1–3 serie robocze/ćwiczenie zależnie od doświadczenia, rejestruj tygodniowe serie wg wzorca i głównych grup mięśni. Nie wymuszaj 10 serii na każdą grupę u piłkarza. Rozgrzewkowe i robocze oddzielnie. Trening klubowy może już zaspokajać potrzebę. |
| 03 RIR/RPE | E: siła może rosnąć przy różnych RIR; bliskość upadku może sprzyjać hipertrofii, dokładna zależność jest niepewna. [S01, S04] | `setRIR` oddziel od `sessionRPE`. Domyślnie 2–3 RIR dla dorosłych, 3–4 dla nowych i 16–17 lat bez nadzoru; 1–3 RIR w wybranych ćwiczeniach hipertrofii u doświadczonych dorosłych. Nigdy nie wymagaj 0 RIR; w ćwiczeniach mocy koniec przy spadku jakości. Nie traktuj deklarowanego RIR jako pomiaru obiektywnego. |
| 04 Progresja | E: progresywny opór jest podstawą adaptacji, brak jednego najlepszego schematu. [S01] | Double progression: gdy wszystkie serie osiągają górny zakres, RIR zgodny z celem, technika zaakceptowana, brak zgłoszonych dolegliwości i 2 porównywalne wykonania (P), zwiększ ciężar o najmniejszy dostępny krok; zwykle ok. 2–5%, jeśli sprzęt pozwala. Jeśli skok za duży — utrzymaj. Zmieniaj jeden parametr naraz. Nie progresuj po niewykonanej sesji. |
| 05 Przerwy | E: dłuższe przerwy mogą poprawiać rozwój siły u wytrenowanych. [S05] | Strength 2–4 min, power 2–4+ min, accessory 60–120 s (P); wydłuż przy niepełnej gotowości. Nie skracaj odpoczynku za karę. Timer może być wydłużony przez użytkownika. |
| 06 Deload | K: nie ma dowodu, że obowiązkowy tydzień odciążenia co 4 tygodnie jest optymalny. Badanie tygodnia całkowitego zaprzestania nie wykazało przewagi. [S06] | `maintenance/reduced` przy zagęszczeniu meczów, narastającym zmęczeniu i spadku tolerancji; opcjonalne 20–40% mniej planowanych serii (P), bez konieczności przerywania całego treningu. Brak automatycznej diagnozy przetrenowania. |
| 07 Siła w sezonie | E/K: małe badanie zawodowców wskazuje, że jedna sesja tygodniowo może utrzymywać wcześniejsze adaptacje. [S07] | Cel maintenance zamiast zawsze growth. Uwzględnij sesję klubową; 0–2 dodatkowe sesje zależnie od kalendarza i historii, bez wymogu cotygodniowej sesji w tygodniu z dwoma meczami. |
| 08 Młodzież | E/K: właściwie nadzorowany trening oporowy jest korzystny; doświadczenie, technika i dojrzewanie ważniejsze od prostego progu wieku. [S02, S03, S30] | 16–17: tryb youth, bez maksymalnych prób i ciężkich nieznanych ćwiczeń bez nadzoru; nauka techniki, mniejszy start, progresja po tolerancji. Brak użytkowników poniżej 16 lat w obecnym zakresie. |
| 09 Nordic/RDL | E: programy z Nordic mają dowody redukcji częstości urazów hamstringów; RDL jest innym wzorcem (dominacja biodra), nie ma podstaw do przypisywania mu identycznego efektu klinicznego. [S08, S09] | Nordic: wariant wspomagany/ograniczony zakres przed pełnym, w małej dawce początkowej, np. 1–2 × 3–5 (P) przy odpowiednim nadzorze, bez wprowadzania nowego mocnego ekscentryka tuż przed meczem. RDL: regresje z lekkim obciążeniem. Oba obciążają tylną taśmę, ale nie są pełnymi zamiennikami. |
| 10 FIFA 11+ / Copenhagen | E: program FIFA 11+ obniżał częstość urazów w badanych grupach; program przywodzicieli ograniczył zgłaszane problemy pachwiny u mężczyzn. Nie przenoś procentów na jednostkę, dowolną modyfikację programu lub inne populacje. [S09–S11, S12] | Oddzielna kategoria neuromuscular/prevention; progresje Copenhagen z krótką dźwignią i małą dawką, nadzór przy nowym ruchu. Regularność, nie dodatkowy ciężki blok przed meczem. Korzystaj z własnych opisów/animacji; pełnego programu lub oznaczeń FIFA nie kopiuj bez sprawdzenia praw. |

## 2. Sprint, skoki, zmiana kierunku (11–17)

| ID | Wniosek naukowy | Zmiana w silniku |
|---|---|---|
| 11 Objętość sprintu | E/K: adaptacja zależy od jakości, dystansu, prędkości i odpoczynku. Dane sprinterów nie są normą dla piłkarza. [S13, S14] | Rozdziel `accelMeters`, `flyingZoneMeters`, `runInMeters`, `speedEnduranceMeters`, `rsaMeters`. Osobno `highSpeedMetersMeasured` i `sprintMetersMeasured` tylko przy odpowiednim pomiarze. Przykład startowy dla zdrowego, zaaklimatyzowanego dorosłego: 4 × 10–20 m przyspieszeń; nie dodawaj, jeśli klub już zaplanował podobny bodziec. |
| 12 Rozbieg narastający | K: flying sprint pozwala pracować nad prędkością maksymalną; długość rozbiegu zależy od zawodnika. [S13] | `runInM`, `flyM`, `runOutM`, `reps`, `recoverySec`. Przykład 20–30 m stopniowego rozbiegu, 10–20 m szybkiej strefy, miejsce na bezpieczne wyhamowanie. Nie używaj jako pierwszej jednostki po przerwie; progresuj od submaksymalnych rozbiegów. Nie wyliczaj MSS z planowanego tempa. |
| 13 Przerwy | K: przy maksymalnej szybkości potrzebny jest jakościowy wysiłek z pełnym odpoczynkiem. [S13] | Przyspieszenia 2–4 min, flying 3–6+ min (P), wydłuż przy potrzebie. Przerwij blok przy bólu, złej technice, braku gotowości; spadek czasu względem najlepszego powtórzenia tylko jeśli mierzony wiarygodnie, próg konfigurowalny nie kliniczny. RSA ma osobny krótszy odpoczynek. |
| 14 Kontakty plyometryczne | E: plyometria poprawia skok, sprint i COD u młodzieży, optymalna dawka i przewaga metod pozostają niepewne. [S15, S16] | `landingEvents`, `limbContacts`, `intensityTier`, `unilateral`, `dropHeightCm`, `direction`. Jeden skok obunóż = jedno lądowanie, dwa kontakty kończyn; nie mieszaj metryk. Start np. 2 × 5 prostych skoków (P), dodaj po tolerancji. Nie wyrównuj wszystkich skoków do jednej normy; wysokość zeskoku i złożoność mają osobne ograniczenia. |
| 15 Hamowanie/ACL | K: hamowanie generuje duże siły, wymagając kontroli i tolerancji. Nie ma możliwości wiarygodnej indywidualnej predykcji ACL z prostego testu. [S17, S10, S36] | Stopniowanie: wolniejsze zaplanowane hamowanie → szybsze → zmiana kąta → bodziec reaktywny. Zmieniaj jedną trudność naraz; kontroluj powierzchnię, przestrzeń i technikę. Trening koordynacyjno-siłowy jako wsparcie, nie diagnoza ACL. |
| 16 Sprint MD-3…MD+2 | K: środek mikrocyklu często zawiera większe obciążenia, ale optimum nie jest wykazane; niektóre oznaki zmęczenia utrzymują się >72 h. [S18, S19, S20] | Dla zawodnika grającego dużo minut: ogranicz dodatkowy sprint maks. i ciężkie ekscentryki blisko poprzedniego/następnego meczu, szczególnie MD+1 i MD-1. MD-4/MD-3 może być oknem jakości, nie obowiązkowym terminem. Rezerwy z 0 minut mogą mieć top-up, jeśli stan i klub na to pozwalają. |
| 17 Reakcja | K: agility obejmuje reakcję na bodziec, COD bez bodźca jest innym zadaniem. [S21] | Osobne `plannedCOD`, `reactiveAgility`, `simpleReaction`, `choiceReaction`. Preferuj sygnały piłkarskie i realny ruch; nie wymagaj patrzenia na ekran w biegu. Nie używaj czasu kliknięcia jako czasu reakcji na boisku. |

## 3. Wydolność (18–22)

| ID | Wniosek naukowy | Zmiana w silniku |
|---|---|---|
| 18 HIIT 3 min/15-15/30-30 | E: krótkie i długie interwały mają różne wymagania; liczy się intensywność, czas, odpoczynek, nawroty i cel. [S22, S23] | Oddzielne template. Przykładowe konfiguracje P (wyłącznie zdrowy, przygotowany dorosły, dzień bez dublowania ciężkiej pracy): 3 × 3 min przy ok. 90–95% oszacowanej MAS, 2–3 min lekkiej przerwy; 2 × 6 powt. 15/15 przy ok. 100–105% MAS; 2 × 4 powt. 30/30 przy ok. 95–105% MAS. Między seriami krótkich interwałów 2–3 min. To startowe warianty do oceny trenera, nie obowiązkowa recepta. Reguły VIFT mają osobne procenty i nie dziedziczą MAS. Dostosuj do RPE i nawrotów. |
| 19 MAS 5 min i alternatywy | E/K: średnia prędkość 5-min testu jest estymacją; protokoły terenowe mają różne błędy. VIFT nie jest MAS; Yo-Yo IR1/IR2 mają oddzielne wyniki. [S24–S26] | `MAS_5MIN_EST`, `MAS_LAB`, `VIFT_30_15`, `YOYO_IR1`, `YOYO_IR2` odrębne jednostki i protokół. MAS_5MIN_EST = dystans/300 w m/s. Prędkość w km/h = m/s × 3.6. Dystans interwału = prędkość bazowa m/s × czas pracy s × ułamek intensywności. Nie generuj % MAS przy nieznanym wyniku; użyj łatwiejszego planu RPE lub zleć test przy odpowiedniej gotowości. Nie szacuj VO2max bez odrębnej zwalidowanej metody. |
| 20 Małe gry | E: SSG i biegowe HIIT mogą być użyteczne; różnią się profilem bodźca, a małe gry nie muszą dostarczać sprintu maksymalnego. [S27] | Uwzględniaj liczbę graczy, czas serii, rozmiar pola, RPE i typ gry, jeśli znane. Nie szacuj dokładnych metrów sprintu z samego formatu SSG. Nie generuj samodzielnych małych gier bez partnerów. |
| 21 Forma w sezonie | K: dodatkowy bodziec zależy od faktycznej ekspozycji meczowej i klubowej. [S18–S20] | W tygodniu z jednym meczem zaproponuj maksymalnie potrzebną dawkę wg historii, np. 0–1 dodatkową sesję HIIT jako ustawienie P. W tygodniu z dwoma meczami zwykle bez dodatkowego ciężkiego HIIT dla grających zawodników; top-up oddzielnie. Nie próbuj poprawiać wszystkich zdolności jednocześnie. |
| 22 RSA | E: repeated-sprint training może poprawiać RSA, sprint i część wyników COD; nie zastępuje aerobowego HIIT ani maksymalnej prędkości. [S28, S38] | Oddzielny template, np. 1 × 4–6 × 15–20 m z 20–30 s odpoczynku jako wersja startowa P dla przygotowanych dorosłych. Test RSA zapisuje best time, mean, total, protokół i przerwy. Opcjonalny decrement = (sum/(best*n)−1)×100; nie używaj jako pojedynczej oceny formy. |

## 4. Tydzień i obciążenie (23–28)

| ID | Wniosek naukowy | Zmiana w silniku |
|---|---|---|
| 23 Mikrocykl | K: często MD+1/2 regeneracja, MD-4/3 wyższy bodziec, MD-2/1 taper; brak dowodów na uniwersalną optymalność. [S18–S20] | Wyznacz `hoursSinceLastMatch`, `hoursUntilNextMatch`, oba jednocześnie, wraz z minutami i niepewnością. Uwzględnij odwołane/przesunięte mecze, dogrywkę, strefę czasową i mecz w środku tygodnia. Obciążenie klubowe ma pierwszeństwo przed dodatkowymi celami. |
| 24 Sesja w dniu klubowym | K: sRPE i terminarz pomagają oceniać dodatkowy bodziec; nie ma jednej reguły łączenia. [S18, S29] | Klub: jeśli `load=unknown`, nie traktuj jako lekki. Jeśli ciężki, zablokuj automatyczne dokładanie ciężkiego bodźca tej samej kategorii, proponuj odpoczynek lub krótki lekki moduł zależnie od stanu. Jeśli lekki i zawodnik doświadczony, możliwy świadomie zatwierdzony dodatek. |
| 25 sRPE/ACWR | E: sRPE jest praktyczną miarą obciążenia wewnętrznego; nie opisuje obciążeń mechanicznych ani nie przewiduje urazów. Krytyka ACWR dotyczy m.in. braku dowodów przyczynowych. [S29, S31] | `sRPE_AU = actualDurationMin * sessionRPE_0_10`. Planowane oddziel od wykonanych. Brak wartości = null, nie 0. Zsumuj rzeczywiste sesje/mecze 7 i 28 dni z informacją o kompletności. Usuń zakresy „bezpieczny ACWR 0.8–1.3” i ryzyko urazu w %. Nie używaj ACWR w decyzjach safety. |
| 26 Check-in | E/K: samoopis dobrze reaguje na obciążenie; nie jest medycznym clearance. [S32] | Krótki opcjonalny check-in: sen, zmęczenie, bolesność, gotowość, nowe dolegliwości. Przykład skali 1–5 z jasnym kierunkiem. Porównuj z własną historią, nie populacją. Brak danych = unknown. Nie publikuj wrażliwych odpowiedzi innym użytkownikom. |
| 27 Mecze co 3–4 dni | E/K: zagęszczenie wiąże się z większą częstością urazów w profesjonalnych męskich próbach; nie wszystkie wskaźniki sprawności spadają. [S19, S20, S33] | `congested = gapBetweenMatchesHours <= 96` jako heurystyka P, nie ocena ryzyka. Przy znaczącej ekspozycji meczowej brak automatycznych ciężkich dodatków. Gdy minuty nieznane — ostrożnie, bez domyślnego top-up. Rezerwy osobno. |
| 28 Powrót po przerwie | K/P: dawkowanie po przerwie zależy od przyczyny, długości, historii i tolerancji. [S02, S13, S19] | Odróżnij brak aktywności (np. wakacje) od urazu/choroby. Po zwykłej przerwie etap łatwiejszych sesji, bez nadrabiania. Po przerwie z powodu urazu/choroby, brak automatycznego planu powrotu do sportu; potrzebna ocena właściwego specjalisty, zwłaszcza gdy objawy trwają. Nie narzucaj „reguły 10%” jako biologicznej gwarancji. |

## 5. Rozgrzewka i schłodzenie (29–31)

| ID | Wniosek | Implementacja |
|---|---|---|
| 29 Dynamiczna/statyczna | E: długie rozciąganie statyczne tuż przed wysiłkiem eksplozywnym może obniżać chwilową sprawność; krótkie w całości rozgrzewki nie musi. [S34] | Moduły raise, activate/mobilize, potentiate: lekkie podniesienie temperatury, ruchy dynamiczne i specyficzne narastanie intensywności. Przykład 8–15 min zależnie od zadania i warunków. Nie zakazuj całkowicie statycznego rozciągania. |
| 30 Schłodzenie | K: aktywne schłodzenie nie jest niezawodną metodą zapobiegania DOMS ani urazom. [S35] | Opcjonalne 3–8 min spokojnego ruchu i oddechu (P), bez obietnic usuwania kwasu mlekowego lub szybszej regeneracji. Nie wydłużaj obowiązkowo każdej sesji. |
| 31 PAPE | K: potencjalna przejściowa poprawa sprawności po bodźcu, zależna od relacji zmęczenia i pobudzenia. [S37] | Tylko opcjonalny wariant dla doświadczonych, zdrowych dorosłych z nadzorem i wcześniej sprawdzoną odpowiedzią. Nie wymuszaj ciężkiego przysiadu przed sprintem. Brak na start dla 16–17 lat i przy nieznanej gotowości. |

## 6. Technika, uwaga, IQ (32–37)

| ID | Wniosek | Implementacja |
|---|---|---|
| 32 Percepcja | E/K: reprezentatywne bodźce i ćwiczenia piłkarskie wspierają uczenie; transfer cyfrowy ograniczony. [S39, S40] | Scenariusze 2D/3D z pozycjami, przestrzenią i przeciwnikami; stop-klatka i wybór kolejnego działania. Metryki accuracy i czas odpowiedzi osobno. |
| 33 Antycypacja | E/K: trening antycypacji może poprawiać zadania, lecz wynik na ekranie nie jest równy meczowi. [S39] | Temporal occlusion: zakończ własną animację przed podaniem/ruchem, zapytaj o przewidywanie, pokaż wyjaśnienie. Zmieniaj układy, nie tylko powtarzaj zapamiętane sceny. |
| 34 Dual-task | K: zależy od rodzaju zadania; badanie młodzieży pokazuje odmienne efekty zadań motorycznych i poznawczych, nie dowodzi trwałej poprawy w meczu. [S41] | Łącz łatwy drybling z rozpoznaniem sygnału dźwiękowego/partnera, nie z czytaniem telefonu podczas sprintu. Nowe złożone zadania nie są łączone z maksymalną prędkością. |
| 35 Skanowanie | K: obserwowany związek skanowania z celnością podań zależy od kontekstu i nie dowodzi uniwersalnej przyczynowości. [S42] | Ćwiczenie przed przyjęciem: rozpoznanie wolnego sektora, ustawienie ciała i opcja podania. Nie narzucaj liczby skanów na sekundę; nie mierz ruchów oczu bez walidacji. |
| 36 Trening wzroku | K: metaanalizy wskazują możliwą poprawę wybranych zadań wzrokowo-ruchowych, silniejszy bliski niż daleki transfer. [S43] | Nie obiecuj poprawy wzroku ani szybkości decyzji w meczu na podstawie kolorowych świateł/kliknięć. Nie wdrażaj stroboskopowych błysków w aplikacji; opcjonalny trening percepcji bez migotania. |
| 37 Uczenie decyzji | E/K: reprezentatywne ćwiczenia terenowe i gry wspierają wybrane aspekty decyzji, dowody cyfrowe mniej pewne. [S40, S44] | Każdy scenario ma `position`, `phaseOfPlay`, `pressure`, `numericalBalance`, `validOptions[]`, `feedback`, `difficulty`, `reviewStatus`. Dopuszczaj kilka rozsądnych rozwiązań. Brak globalnego wyniku „Football IQ 87/100”, procentowego prognozowania kariery i twierdzeń o poprawie meczu bez badań. |

## 7. Młodzież, płeć, wiek (38–40)

| ID | Wniosek | Implementacja |
|---|---|---|
| 38 Młodzież | E/K: dojrzewanie jest niejednoczesne, wyniki i tolerancja wysiłku zależą od rozwoju i doświadczenia. [S02, S30] | Reguła 16–17 lat: nadzór przy nowych/zaawansowanych ruchach, mniejsze domyślne dawki, brak automatycznego testu maksymalnego bez odpowiednich warunków. Nie wyliczaj dojrzałości biologicznej z wieku i wzrostu jako faktu. |
| 39 Płeć/cykl | K: metaanaliza cyklu u zdrowych kobiet wykazuje małe średnie różnice i niską jakość dowodów. [S45] | Brak automatycznego obniżania siły czy sprintu ze względu na płeć lub domniemaną fazę cyklu. Indywidualna tolerancja i dobrowolny check-in, bez zbierania danych o cyklu w MVP. Normy tylko z odpowiedniej populacji. |
| 40 Wiek/treningowy staż | K/P: wiek kalendarzowy nie wyznacza samodzielnie tolerancji. [S01, S30] | Po 18. roku życia nie obniżaj automatycznie obciążeń np. po ukończeniu 30 lat. Uwzględnij historię, regularność, sprzęt, poziom i subiektywną reakcję. Wiek i poziom treningowy oddzielne pola. |

## 8. Żywienie i regeneracja (41–43)

| ID | Wniosek | Implementacja |
|---|---|---|
| 41 Żywienie | K: UEFA zaleca podejście food-first, podaż energii i węglowodanów dostosowaną do wysiłku. IOC REDs dotyczy kobiet i mężczyzn. [S46, S47] | Edukacyjne karty: regularne posiłki, paliwo przed meczem, posiłek po, źródła białka i węglowodanów. Nie generuj diet terapeutycznych, redukcyjnych ani celów tkanki tłuszczowej dla nieletnich. Nie diagnozuj REDs, nie zalecaj suplementów automatycznie. |
| 42 Nawodnienie | K: zapotrzebowanie zależy od warunków, czasu, pocenia i tolerancji. [S46] | Przypominaj o dostępie do wody i przerwach; unikaj jednej dawki litrów dla wszystkich. Nie zachęcaj do nadmiernego picia. Przy upale lub niedostępności wody redukuj/odwołaj dodatkową pracę według ostrożnej polityki. |
| 43 Sen/regeneracja | K: potrzeby snu są indywidualne; konsensus zaleca edukację i rozpoznawanie niedoboru snu. [S48] | Dziennik snu, trend subiektywny, odpoczynek. Ogólna edukacja: nastolatki zwykle 8–10 h, dorośli często 7–9 h, sportowcy mogą potrzebować więcej. Nie przeliczaj godzin snu na „procent regeneracji organizmu”. Brak obietnic szybkiego usuwania DOMS. |

## 9. Pomiary telefonem (44–46)

| ID | Wniosek | Implementacja |
|---|---|---|
| 44 CMJ i sprint | E: niektóre aplikacje mają dobrą zgodność z referencją, ale dotyczy to konkretnej wersji, urządzenia i protokołu. [S49, S50, S51] | CMJ: manualne oznaczenie wybicia i lądowania, kontrola ustawienia kamery, oryginalne znaczniki czasu, `heightM = 9.80665 * flightTimeSec² / 8` przy założeniu podobnej wysokości środka masy przy wybiciu/lądowaniu. Wysokość jest estymacją. Sprint: skalibrowany odcinek, jednoznaczne zdarzenia start/meta, poprawna perspektywa, czas z timestampów. Brak sztucznej precyzji. |
| 45 Pose estimation | E/K: dokładność markerless różni się zależnie od ruchu, płaszczyzny i technologii. [S36, S52] | `validationStatus: unvalidated/experimental/validated`, `qualityFlags[]`. Nie wyprowadzaj ryzyka ACL, diagnozy, sił reakcji podłoża, mocy lub dokładnych kątów klinicznych z jednej niezwalidowanej kamery. Niska jakość/zasłonięcie = brak wyniku, nie domyślny wynik. |
| 46 Normy | E/K: różne protokoły RSA, Yo-Yo, MAS i sprintu dają różne wyniki; normy zależą od populacji. [S25, S38, S53] | W pierwszej kolejności historia własna. `referencePopulation`, wiek, płeć, poziom, sampleSize, protocolVersion, metoda, jednostka, źródło. Nie porównuj ręcznego czasu z bramkami, CMJ z zamachem z CMJ ręce na biodrach. Brak dopasowanej normy = brak percentyla, nie zgadywanie. |

## 10. Bezpieczeństwo i RODO (47–48)

| ID | Podstawa | Implementacja |
|---|---|---|
| 47 Bezpieczeństwo | P/L: narzędzie sportowe nie zastępuje diagnostyki, opieki medycznej ani uprawnień do powrotu do sportu. Ocenić przeznaczenie produktu w kontekście MDR. [L01, L03] | Safety gate przed generowaniem i rozpoczęciem sesji. Nowy ostry/narastający ból, uraz, omdlenie, ból w klatce, duszność niewspółmierna do wysiłku, gorączka, objawy neurologiczne: nie rekomenduj ciężkiej aktywności, przerwij bieżącą sesję. Przy ciężkich/ostrych objawach komunikat o pilnej pomocy (112 w Polsce). Przy trwających problemach kontakt z lekarzem/fizjoterapeutą odpowiednio do objawów. Nie rozpoznawaj choroby i nie wydawaj clearance. Przy nieznanych danych nie twórz komunikatu „jesteś bezpieczny”. |
| 48 RODO/nieletni | L: art. 8 dotyczy określonej podstawy zgody w usługach społeczeństwa informacyjnego; art. 9 reguluje dane szczególne. Zdolność do umów to odrębna kwestia. [L01, L02] | Gate wieku 16+. Dla 16–17 lat projektuj zgodę przedstawiciela na subskrypcję jako konserwatywną politykę produktu, zweryfikuj prawnie. Minimalizuj dane; przeanalizuj podstawy art. 6 i ewentualnie wyjątek art. 9, osobno dla celów. Polityka prostym językiem, prywatność domyślna, eksport/usuwanie, retencja, uprawnienia, umowy powierzenia, transfery, ocena DPIA jeśli wymagane. Wideo prywatne, preferuj przetwarzanie na urządzeniu, bez trenowania modeli na nagraniach bez odrębnej prawidłowej podstawy. Dane zdrowotne i wideo poza telemetrią/logami. Wymaga prawnika przed wydaniem. |

## 11. Licencje (49–50)

| ID | Podstawa | Implementacja |
|---|---|---|
| 49 Modele 3D i animacje | L: Adobe FAQ dopuszcza użycie Mixamo w projektach komercyjnych; nie jest to blanket permission dla osobnej redystrybucji plików. [L04, L05] | Używaj własnych lub prawidłowo licencjonowanych modeli; sprawdź konkretną licencję, warunki osadzenia/dystrybucji oraz retargeting. Nie zakładaj prawa do opublikowania surowych FBX/glTF. Brak pewności = blokada assetu. Każda animacja techniczna po przeglądzie kompetentnego trenera. |
| 50 Dźwięki | L: CC0, CC BY po spełnieniu warunków, licencje komercyjne po sprawdzeniu; NC nie dla aplikacji komercyjnej, ND/SA wymagają indywidualnej analizy. [L05] | Własne proste sygnały (np. synteza), lokalne pliki z potwierdzonymi prawami, lista atrybucji. Brak muzyki i cudzych nagrań bez zgody. Ustawienia głośności/wyciszenia i alternatywa wizualna bez migania. |

## 12. Architektura docelowa — adaptuj do istniejącego repozytorium

Warstwy: `athleteProfile → eventLedger → safetyPolicy → microcyclePlanner → stimulusBudget → domainGenerators → planValidator → explanation → persistence`.

- `AthleteProfile`: birthDate lub minimalne dane wieku; trainingExperience, goals, position (GK/CB/FB/WB/DM/CM/AM/W/ST), availableEquipment, availability, supervision, dataCompleteness. Nie wprowadzaj obligatoryjnej płci, masy lub wzrostu, jeśli funkcja ich nie wymaga. Pozycja służy priorytetom i scenariuszom, nie sztywnym normom fizjologicznym.
- `Event`: id, source (`club|match|individual`), startAt, endAt, timezone, status (`scheduled|completed|skipped|cancelled|unknown`), actualMinutes, matchMinutes, durationMin, sessionRPE, exposureTags, certainty. Null ≠ 0. Minuty z meczu i sesji nie są zamienne. Ten sam mecz nie może zostać policzony dwa razy.
- `Exercise`: id, translationKey, category, primaryStimulus, secondaryStimuli, movementPattern, equipment, minExperience, supervisionRequired, eccentricDemand, impactTier, progressionId, regressionId, setup, cues, stopConditions, assetId, reviewStatus, evidenceIds. Biblioteka nie musi zostać przepisana; dodaj brakujące metadane.
- `TestResult`: protocolId/version, date, method/device/version, units, rawObservations, estimatedValue, qualityFlags, validationStatus. Surowe obserwacje nie mogą być zastępowane estymacją bez oznaczenia.
- `TrainingPlan`: planId, inputSnapshotHash, ruleVersion, sessionBlocks, plannedLoadDimensions, warnings, reasons, status, createdAt, supersedesPlanId. Stary wykonany plan nie zmienia się po aktualizacji konfiguracji.
- `EvidenceRule`: id, version, status (E/K/P/L), sourceIds, population, rationale, parameters, constraints, reviewDate, owner, enabled. Jedna konfiguracja centralna; zmiany przez review, bez magicznych liczb rozsianych w komponentach.

### Przykładowy kontrakt (TypeScript, jeśli repo używa TS)

```ts
type Readiness = 'blocked' | 'reduced' | 'normal' | 'unknown';
type Exposure = 'strength_lower' | 'strength_upper' | 'eccentric_lower'
  | 'acceleration' | 'max_velocity' | 'plyometric' | 'deceleration'
  | 'hiit' | 'rsa' | 'technical' | 'recovery';
type LoadValue = { value: number | null; source: 'measured' | 'reported' | 'planned' | 'estimated' | 'unknown' };
type Decision = { status: Readiness; reasonCodes: string[]; allowed: Exposure[]; requiresReview: boolean };
// Pseudokod: dostosuj do rzeczywistych typów, nie wklejaj bez integracji.
function generatePlan(ctx: AthleteContext): PlanResult {
  const normalized = normalizeAndValidate(ctx);
  const safety = evaluateSafety(normalized);
  if (safety.status === 'blocked') return blockedResult(safety);
  const calendar = deriveMatchWindows(normalized.events, normalized.now);
  const budget = buildStimulusBudget(normalized, calendar, safety);
  const candidate = selectExistingTemplates(normalized, budget);
  return validateAndExplain(candidate, normalized, safety, calendar, budget);
}
```

Nie używaj jednego `loadScore` do sumowania kg, kontaktów, sprintu i RPE. Wektor obciążenia zachowuje osobne wymiary, a konflikty określa jawna tabela reguł. RIR dotyczy serii, sRPE sesji, MAS/VIFT wydolności, MSS maksymalnej prędkości. Nie myl RPE 0–10 z Borg 6–20.

### Priorytety planera (malejąco)

1. Reguły bezpieczeństwa i ograniczenia wieku/nadzoru.
2. Mecze, rzeczywiste minuty oraz treningi klubowe; zgoda i dostępność zawodnika.
3. Stan danych, reakcja na obciążenie, doświadczenie i ostatnie wykonane sesje.
4. Główny cel zawodnika i adekwatne podtrzymanie pozostałych zdolności.
5. Preferencje, urozmaicenie ćwiczeń i dostępny sprzęt.

Rekomendowany stan `unknown` daje lekki plan albo prośbę o uzupełnienie danych; nigdy nie odblokowuje automatycznie ciężkiej sesji. `normal` oznacza wyłącznie brak blokady wg danych aplikacji, nie gwarancję zdrowia. `reduced` nie może nadpisać `blocked`. Dane zdrowotne nie powinny być widoczne w uzasadnieniu poza koniecznym komunikatem dla użytkownika.

### Mikrocykl: przykładowa polityka, nie zwalidowany plan

| Okno | Zawodnik z wysoką ekspozycją meczową | Zawodnik z niską/zerową ekspozycją |
|---|---|---|
| MD+1 | odpoczynek/lekka aktywność wg samopoczucia | możliwy top-up uzgodniony z klubem, gdy gotowy |
| MD+2 | stopniowy powrót do zwykłego obciążenia, bez automatycznego maks. sprintu | zależnie od wcześniejszego top-up |
| MD-4/MD-3 | okno głównego bodźca jeśli brak konfliktu klubowego i wystarczająca regeneracja | możliwy rozwój indywidualny |
| MD-2 | ogranicz objętość; nie wprowadzaj nowych ciężkich ekscentryków | zależnie od przewidywanego udziału |
| MD-1 | krótka lekka aktywacja, brak nowych ciężkich dodatków | również uwzględnij możliwość gry |
| MD | bez automatycznego dodatkowego ciężkiego treningu | top-up po potwierdzonym braku udziału, nie przed meczem |
| Dwa mecze ≤96 h | konserwatywny tryb, brak automatycznych ciężkich dodatków | indywidualnie, nie na podstawie pustych danych |

Nie ustawiaj arbitralnych progów minut meczowych jako normy. Możesz skonfigurować przedziały robocze np. 0, 1–29, 30–59, ≥60 min dla meczu 90-minutowego, skalując do przewidzianego czasu gry; do zatwierdzenia przez trenera. Nie stosuj tego jako klasyfikacji ryzyka urazu. W razie konfliktu obu okien (np. MD+1 i MD-2) wybierz bardziej restrykcyjną decyzję.

### Progresja i rotacja

- Każde ćwiczenie ma graf regresji/progresji z walidacją cykli. Utrzymuj stały wzorzec wystarczająco długo, aby porównać wyniki; nie losuj ćwiczeń codziennie dla atrakcyjności.
- Progresja wyłącznie po zapisanym wykonaniu, dobrym dopasowaniu wysiłku i braku niepokojących objawów. Brak danych -> utrzymaj lub uprość. Ból -> safety gate, nie algorytm rehabilitacji.
- Jeśli trening pominięty: nie dodawaj automatycznie jego pełnej objętości następnego dnia. Przelicz przyszłość z aktualnego kalendarza, zachowaj historię.
- Nie przeliczaj norm ze zrzutów ekranu, nie generuj fałszywych percentyli, nie używaj losowych norm do gamifikacji. Badge za regularność może być użyteczny, ale nie za trenowanie mimo objawów.

## 13. Uzasadnienie w aplikacji

Wyświetlaj 1–2 zdania `reasonCodes` z tłumaczeniami PL/EN, bez surowych danych wrażliwych. Przykłady: `MATCH_CONGESTION`, `CLUB_LOAD_UNKNOWN`, `RECENT_ECCENTRIC_LOAD`, `NO_VALID_MAS`, `YOUTH_SUPERVISION_REQUIRED`, `PROGRESSION_NOT_EARNED`, `SAFETY_STOP`, `MEASUREMENT_LOW_QUALITY`. Użytkownik może zgłosić niezgodność, skrócić sesję, pominąć ją lub wybrać bezpieczniejszą regresję. Nie może nadpisać twardej blokady przez zmianę UI. Unikaj tekstów „ryzyko kontuzji 78%”, „jesteś w 100% zregenerowany”, „plan zapobiega ACL”, „trening klinicznie zwalidowany”.

## 14. Walidacja pomiarów i assets

Protokół CMJ: standardowa rozgrzewka, stała technika (np. ręce na biodrach), stała liczba prób i odpoczynku, widoczne całe stopy, oryginalny plik z timestampami. 120/240 fps może zmniejszać błąd kwantyzacji, ale sam wysoki FPS nie gwarantuje dokładności. Odrzuć nagrania z zasłonięciem, niejednoznacznym startem/lądowaniem, zmianą szybkości odtwarzania lub brakiem kalibracji. Nie opieraj obliczeń na nominalnej liczbie klatek, gdy plik ma zmienny frame rate.

Zanim oznaczysz pomiar jako validated: porównaj konkretną wersję algorytmu i protokołu z platformą siłową (CMJ), fotokomórkami (sprint) lub odpowiednią metodą referencyjną. Oszacuj bias, limits of agreement, MAE, SEM, powtarzalność między sesjami, błędy w poszczególnych urządzeniach i podgrupach. Liczebność uzasadnij precyzją i analizą statystyczną; nie deklaruj uniwersalnego minimum. Publikuj ograniczenia; brak wystarczających danych = experimental. Minimal detectable change może być obliczane z właściwego SEM: MDC95 = 1.96 × sqrt(2) × SEM, tylko dla odpowiednio zwalidowanego protokołu. Nie porównuj między protokołami.

`assetManifest`: id, sourceURL, creator, licenseName/version, acquisitionDate, commercialUse, modificationAllowed, embeddedDistributionAllowed, attributionText, evidenceOfLicense, reviewStatus. Przed buildem produkcyjnym blokuj assety bez zatwierdzenia; zweryfikuj także tekstury, muzykę, efekty, rig i podwykonawców. Dopuszczalne pod względem praw nie oznacza poprawne biomechanicznie.

## 15. Testy akceptacyjne (automatyczne tam, gdzie możliwe)

| ID | Wejście | Oczekiwany wynik |
|---|---|---|
| T01 | 15 lat | brak rejestracji do obecnego produktu |
| T02 | 16 lat, brak nadzoru, nieznane ćwiczenie zaawansowane | regresja lub blokada ćwiczenia |
| T03 | nowy ostry ból lub omdlenie | blokada rekomendacji i właściwy komunikat; UI nie pozwala jej obejść |
| T04 | brak check-in i brak danych klubowych | unknown, brak ciężkiego dodatku z automatu |
| T05 | 90 min wczoraj, mecz za 48 h | brak automatycznego ciężkiego sprintu, RSA, HIIT i nowych ekscentryków |
| T06 | 0 min, gotowość znana, brak konfliktów | top-up możliwy, nie obowiązkowy |
| T07 | minuty meczu = null | nie interpretuj jako 0 ani 90; brak domyślnego top-up |
| T08 | ciężki trening klubowy dzisiaj | brak automatycznego dublowania ciężkiego bodźca |
| T09 | mecz przesunięty o 2 dni | przelicz tylko przyszłe plany, zachowaj wykonane sesje |
| T10 | trening pominięty | nie nadrabiaj objętości następnego dnia |
| T11 | dwie porównywalne sesje spełniają cele, brak konfliktu | możliwa mała progresja jednego parametru |
| T12 | RIR nieznane lub nieosiągnięty zakres | brak automatycznego wzrostu ciężaru |
| T13 | brak 1RM | nie generuj fikcyjnego % 1RM |
| T14 | 1400 m/300 s, 100% MAS, 15 s | 16.8 km/h, 70 m; przy 30 s 140 m, przy 180 s 840 m |
| T15 | VIFT 18 km/h | nie zapisuj jako MAS ani VO2max |
| T16 | MAS = 0 lub nieprawidłowy czas | walidacja; brak dzielenia przez zero/NaN |
| T17 | 60 min × RPE 7 | 420 AU; brak RPE → null |
| T18 | sesja zdublowana w dwóch źródłach | jeden event po deduplikacji, nie podwójne obciążenie |
| T19 | skok obunóż 5 razy | 5 lądowań, 10 kontaktów kończyn, bez podwójnego sumowania jednej metryki |
| T20 | flight time 0.5 s | estymowana wysokość 0.30646 m (ok. 30.6 cm); błąd jakości → brak wyniku |
| T21 | nagranie niewłaściwej jakości | brak wyniku i prośba o powtórkę, nie losowa wartość |
| T22 | brak dopasowanej normy populacyjnej | brak percentyla |
| T23 | kobieta bez informacji o cyklu | nie zmieniaj obciążenia na podstawie domniemanej fazy |
| T24 | dwa poprawne rozwiązania scenariusza IQ | obie opcje akceptowane z uzasadnieniem |
| T25 | 16–17 lat próbuje kupić bez wymaganej ścieżki opiekuna | blokada płatności zgodna z wybraną polityką, przed wydaniem prawnie zweryfikowana |
| T26 | użytkownik A żąda wideo użytkownika B | brak dostępu (autoryzacja po stronie serwera) |
| T27 | usunięcie konta | działa zgodnie z polityką retencji, również media i dane pochodne; udokumentowane wyjątki |
| T28 | asset NC lub bez potwierdzonych praw | nie trafia do komercyjnego builda |
| T29 | identyczne dane i wersja reguł | identyczny wynik funkcji planowania (bez losowego planu; ID/czas zapisu osobno) |
| T30 | plan ręcznie zmieniony po nowym check-in | ponowna walidacja bezpieczeństwa |
| T31 | zmiana strefy czasu/przejście DST | poprawne odstępy godzinowe i dzień meczowy |
| T32 | uraz/choroba jako powód przerwy | brak automatycznego return-to-play i ciężkiego planu bez odpowiednich warunków |
| T33 | klubowy trening siłowy bez danych o seriach | nie przypisuj mu wymyślonej objętości; oznacz niepewność |
| T34 | aktualizacja ruleVersion | historia zachowana; wyjaśnienie reguły możliwe do odtworzenia |
| T35 | dostępne tylko gumy, brak partnera | ćwiczenia zgodne ze sprzętem, bez SSG i wymogu partnera |

## 16. Kolejność zmian i kryteria zakończenia

**P0 (przed wydaniem):** safety, nieletni, minimalizacja danych i uprawnienia, jednostki i typy pomiarów, usunięcie pseudowskaźników medycznych, konflikty kalendarzowe, blokada niezweryfikowanych assetów. Testy T01–T10, T13–T18, T23, T25–T33. Przegląd prawnika i wykwalifikowanego specjalisty przygotowania motorycznego to oddzielne zadania, nie zastępuje ich kod.

**P1:** siła/RIR/progresja, ćwiczenia sprintu i plyometrii, HIIT/MAS/RSA, integracja z klubem, wersjonowanie źródeł i uzasadnienia. Testy T11–T12, T19, T29, T34–T35. Zrób testy regresji dotychczasowych funkcji, sprawdź PL/EN.

**P2:** Football IQ, protokoły wideo, normy, animacje oraz eksperymentalna walidacja. Wydawaj tylko te moduły, które są poprawne i opisane zgodnie z rzeczywistymi możliwościami. Testy T20–T22, T24.

Zakończ raportem: zmienione pliki, lista 01–50 z rzeczywistym statusem, migracje i kompatybilność, wykonane komendy/testy (PASS/FAIL/NOT RUN), niesprawdzone założenia, pozostałe blokery i zalecenia review. Nie deklaruj wdrożenia, jeśli nie wykonano testów. Nie dodawaj pustych plików, placeholderów ani niedziałających przycisków. Nie usuwaj istniejących danych użytkowników.

## 17. Rejestr źródeł naukowych

Poniższe odnośniki prowadzą do zweryfikowanych rekordów publikacji lub artykułów. Identyfikatory są stabilne w ramach dokumentu. Dobór jest celowy, nie wyczerpujący; nie wykonano podwójnego screeningu ani formalnej oceny ryzyka błędu wszystkich badań. Szczególnie ostrożnie interpretuj uogólnienia z profesjonalnych mężczyzn na młodzież, kobiety, amatorów i osoby po urazach.


| ID | Publikacja / rodzaj / zakres |
|---|---|
| S01 | Currier i wsp. (2026), ACSM Position Stand: Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults. Przegląd przeglądów, 137 przeglądów i >30 tys. uczestników, ≥18 lat. [DOI](https://doi.org/10.1249/MSS.0000000000003897) |
| S02 | Lloyd i wsp. (2014), Position statement on youth resistance training: the 2014 International Consensus. Stanowisko międzynarodowe. [PubMed](https://pubmed.ncbi.nlm.nih.gov/24055781/) |
| S03 | Lesinski i wsp. (2016), Effects and dose-response relationships of resistance training on physical performance in youth athletes. Metaanaliza, 6–18 lat. [PubMed](https://pubmed.ncbi.nlm.nih.gov/26851290/) |
| S04 | Robinson i wsp. (2024), Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy. Eksploracyjna metaregresja, estymowany RIR. [PubMed](https://pubmed.ncbi.nlm.nih.gov/38970765/) |
| S05 | Grgic i wsp. (2018), Effects of Rest Interval Duration in Resistance Training on Measures of Muscular Strength. Przegląd systematyczny. [PubMed](https://pubmed.ncbi.nlm.nih.gov/28933024/) |
| S06 | Coleman i wsp. (2024), Gaining more from doing less? The effects of a one-week deload period during supervised resistance training on muscular adaptations. RCT, 39 osób, całkowita przerwa, nie wszystkie typy deloadu. [PubMed](https://pubmed.ncbi.nlm.nih.gov/38274324/) |
| S07 | Rønnestad i wsp. (2011), Effects of in-season strength maintenance training frequency in professional soccer players. Małe badanie 14 zawodników. [PubMed](https://pubmed.ncbi.nlm.nih.gov/21873897/) |
| S08 | van Dyk i wsp. (2019), Including the Nordic hamstring exercise in injury prevention programmes halves the rate of hamstring injuries. Metaanaliza, 8459 sportowców. [PubMed](https://pubmed.ncbi.nlm.nih.gov/30808663/) |
| S09 | Diagnosis, prevention and treatment of common lower extremity muscle injuries in sport – grading the evidence (2020). Stanowisko DSSF z oceną GRADE. [PubMed](https://pubmed.ncbi.nlm.nih.gov/31937579/) |
| S10 | Thorborg i wsp. (2017), Effect of specific exercise-based football injury prevention programmes on the overall injury rate in football. Metaanaliza FIFA 11 i 11+. [DOI](https://doi.org/10.1136/bjsports-2016-097066) |
| S11 | Harøy i wsp. (2019), The Adductor Strengthening Programme prevents groin problems among male football players. Klastrowe RCT, 652 półprofesjonalnych mężczyzn. [DOI](https://doi.org/10.1136/bjsports-2017-098937) |
| S12 | Effects of the FIFA 11+ program on performance, biomechanical measures, and physiological responses (2022). Przegląd systematyczny. [DOI](https://doi.org/10.1016/j.jshs.2022.05.001) |
| S13 | Haugen i wsp. (2019), The Training and Development of Elite Sprint Performance: an Integration of Scientific and Best Practice Literature. Przegląd i praktyka sportu elitarnego. [DOI](https://doi.org/10.1186/s40798-019-0221-0) |
| S14 | Effects of Various Exercise Interventions on Sprint Performance and Jump Height in Soccer Players (2026). Metaanaliza sieciowa, 31 RCT, głównie mężczyźni. [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC13274447/) |
| S15 | Zheng i wsp. (2025), Effects of plyometric training on jump, sprint, and change of direction performance in adolescent soccer player. Metaanaliza, 796 uczestników. [PubMed](https://pubmed.ncbi.nlm.nih.gov/40300007/) |
| S16 | Effects of different training modalities on lower-limb explosive power, acceleration, 20-m sprint performance, and change-of-direction ability in youth soccer players (2026). Metaanaliza sieciowa; niska lub bardzo niska pewność kluczowych porównań. [DOI](https://doi.org/10.1186/s13102-026-02041-9) |
| S17 | Harper i wsp. (2022), Biomechanical and Neuromuscular Performance Requirements of Horizontal Deceleration. Przegląd biomechaniczny. [PubMed](https://pubmed.ncbi.nlm.nih.gov/35643876/) |
| S18 | Training Load Within a Soccer Microcycle Week—A Systematic Review (2023). 16 badań, 317 mężczyzn. [DOI](https://doi.org/10.1519/SSC.0000000000000765) |
| S19 | Silva i wsp. (2018), Acute and Residual Soccer Match-Related Fatigue. Przegląd i metaanaliza. [PubMed](https://pubmed.ncbi.nlm.nih.gov/29098658/) |
| S20 | Impact of Weekly Workload Distribution on Performance in Male Soccer Players Across Competitive Levels—Scientific Hypothesis or Empirical Evidence (2026). Przegląd 43 badań, tylko dwa bezpośrednio badały wyniki sprawności w kontekście rozkładu obciążeń. [PubMed](https://pubmed.ncbi.nlm.nih.gov/42627171/) |
| S21 | Sheppard i Young (2006), Agility literature review: classifications, training and testing. Przegląd definicji agility. [DOI](https://doi.org/10.1080/02640410500457109) |
| S22 | Buchheit i Laursen (2013), High-intensity interval training, solutions to the programming puzzle: Part I. Przegląd programowania HIIT. [DOI](https://doi.org/10.1007/s40279-013-0029-x) |
| S23 | Buchheit i Laursen (2013), High-intensity interval training, solutions to the programming puzzle: Part II. Obciążenie nerwowo-mięśniowe i metaboliczne. [DOI](https://doi.org/10.1007/s40279-013-0066-5) |
| S24 | Berthon i wsp. (1997), A 5-min running field test as a measurement of maximal aerobic velocity. Walidacja, 48 mężczyzn. [PubMed](https://pubmed.ncbi.nlm.nih.gov/9088842/) |
| S25 | Assessing anaerobic speed reserve: A systematic review on the validity and reliability of methods to determine maximal aerobic speed and maximal sprinting speed in running-based sports (2024). Różnice protokołów. [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10802961/) |
| S26 | Validity and agreement of the 30-15 Intermittent Fitness Test for estimating aerobic and performance-related parameters (2026). Metaanaliza 8 badań, 158 osób; zmienność indywidualna. [PubMed](https://pubmed.ncbi.nlm.nih.gov/41896967/). Dodatkowo Buchheit (2008), indywidualizacja HIIT z VIFT: [PubMed](https://pubmed.ncbi.nlm.nih.gov/18550949/). |
| S27 | Effects of Small-Sided Games vs. Running-Based High-Intensity Interval Training on Physical Performance in Soccer Players (2021). Metaanaliza. [PubMed](https://pubmed.ncbi.nlm.nih.gov/33732171/) |
| S28 | The effects of field-based repeated-sprint training on physical performance in soccer players (2026). Metaanaliza wielopoziomowa. [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC13070835/) |
| S29 | Internal training load monitoring in professional football: a systematic review of methods using rating of perceived exertion (2019). 38 artykułów. [PubMed](https://pubmed.ncbi.nlm.nih.gov/31663318/) |
| S30 | Bergeron i wsp. (2015), International Olympic Committee consensus statement on youth athletic development. [DOI](https://doi.org/10.1136/bjsports-2015-094962) |
| S31 | Impellizzeri i wsp. (2020), Acute:Chronic Workload Ratio: Conceptual Issues and Fundamental Pitfalls. Krytyka metodologiczna i przyczynowa. [PubMed](https://pubmed.ncbi.nlm.nih.gov/32502973/) |
| S32 | Saw i wsp. (2016), Monitoring the athlete training response: subjective self-reported measures trump commonly used objective measures. Przegląd systematyczny. [PubMed](https://pubmed.ncbi.nlm.nih.gov/26423706/) |
| S33 | The Effects of Fixture Congestion on Injury in Professional Male Soccer (2023). Przegląd systematyczny. [PubMed](https://pubmed.ncbi.nlm.nih.gov/36527592/) |
| S34 | Behm i wsp. (2016), Acute effects of muscle stretching on physical performance, range of motion, and injury incidence in healthy active individuals. Przegląd systematyczny. [PubMed](https://pubmed.ncbi.nlm.nih.gov/26642915/) |
| S35 | Van Hooren i Peake (2018), Do We Need a Cool-Down After Exercise? Przegląd narracyjny. [PubMed](https://pubmed.ncbi.nlm.nih.gov/29663142/) |
| S36 | Accuracy and Validity of 3D Markerless Motion Capture Compared to Marker-Based Systems for Lower-Limb Biomechanical Assessment (2026). Przegląd walidacji kinematyki, nie predykcji ACL. [PubMed](https://pubmed.ncbi.nlm.nih.gov/42356929/) |
| S37 | Blazevich i Babault (2019), Post-activation Potentiation Versus Post-activation Performance Enhancement in Humans. Przegląd mechanizmów. [PubMed](https://pubmed.ncbi.nlm.nih.gov/31736781/) |
| S38 | Assessment of Aerobic Fitness and Repeated Sprint Ability in Elite Male Soccer (2025). Przegląd metod i norm, zawodnicy elitarni, mężczyźni. [PubMed](https://pubmed.ncbi.nlm.nih.gov/40220211/) |
| S39 | Effects of Perceptual-Cognitive Training on Anticipation and Decision-Making Skills in Team Sports (2024). Metaanaliza 22 badań. [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC11505547/) |
| S40 | Perceptual-Motor and Perceptual-Cognitive Skill Acquisition in Soccer: A Systematic Review on the Influence of Practice Design and Coaching Behavior (2021). 35 badań. [PubMed](https://pubmed.ncbi.nlm.nih.gov/34925173/) |
| S41 | Praça i wsp. (2024), Dual-Tasks in Soccer: Effects of Players' Experience and Task Condition on Physical Performance. Badanie 72 piłkarzy U13/U17. [DOI](https://doi.org/10.1177/00315125241257398) |
| S42 | Scanning activity in elite youth football players (2021). Badanie obserwacyjne U17/U19. [DOI](https://doi.org/10.1080/02640414.2021.1935115) |
| S43 | Lu i wsp. (2026), Effects of stroboscopic visual training on sport performance. Metaanaliza 17 badań, duża heterogeniczność. [DOI](https://doi.org/10.1186/s13102-026-01765-y) |
| S44 | Effects of Developmental Activities and Interventions on Decision-Making Skills in Soccer Players (2026). Scoping review, 36 badań. [PubMed](https://pubmed.ncbi.nlm.nih.gov/41842699/) |
| S45 | McNulty i wsp. (2020), The Effects of Menstrual Cycle Phase on Exercise Performance in Eumenorrheic Women. Przegląd systematyczny i metaanaliza, niska jakość dowodów. [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC7497427/) |
| S46 | Collins i wsp. (2021), UEFA expert group statement on nutrition in elite football. Konsensus ekspercki. [DOI](https://doi.org/10.1136/bjsports-2019-101961) |
| S47 | Mountjoy i wsp. (2023), IOC consensus statement on Relative Energy Deficiency in Sport (REDs). Konsensus medyczny. [DOI](https://doi.org/10.1136/bjsports-2023-106994) |
| S48 | Walsh i wsp. (2021), Sleep and the athlete: narrative review and expert consensus recommendations. [DOI](https://doi.org/10.1136/bjsports-2020-102025) |
| S49 | Validity and reliability of My Jump app to assess vertical jump performance (2023/2024). Metaanaliza 21 badań, metoda czasu lotu. [PubMed](https://pubmed.ncbi.nlm.nih.gov/37978338/) |
| S50 | Romero-Franco i wsp. (2017), Sprint performance and mechanical outputs computed with an iPhone app: Comparison with existing reference methods. Badanie walidacyjne. [DOI](https://doi.org/10.1080/17461391.2016.1249031) |
| S51 | Validity and Reliability of 24 Mobile Applications for Assessing Power, Strength, Speed, and Change-of-Direction (2026). Przegląd systematyczny 70 badań, zróżnicowanie urządzeń i metod. [DOI](https://doi.org/10.3390/app162311716) |
| S52 | Reliability and validity of lower extremity and trunk kinematics measured with markerless motion capture during sports-related and functional tasks (2025). Przegląd systematyczny 53 badań. [DOI](https://doi.org/10.1080/02640414.2025.2518359) |
| S53 | Normative data on horizontal power, acceleration, and change-of-direction ability in amateur youth female soccer players (2024). Badanie przekrojowe, 151 zawodniczek, specyficzna populacja. [PubMed](https://pubmed.ncbi.nlm.nih.gov/37955932/) |

### Źródła prawne i licencyjne (nie są badaniami naukowymi)

| ID | Źródło |
|---|---|
| L01 | RODO (UE) 2016/679, zwłaszcza art. 5, 6, 8, 9, 12–22, 25, 28, 32, 35, rozdział V. [EUR-Lex](https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX%3A32016R0679) |
| L02 | Kodeks cywilny, art. 15, 17–22; aktualny tekst jednolity Dz.U. 2026 poz. 795. [ELI](https://eli.gov.pl/eli/DU/2026/795/ogl) |
| L03 | MDCG 2019-11 rev.1, Qualification and classification of software, czerwiec 2025. Wytyczne do MDR/IVDR; ocena zależy od przeznaczenia i działania produktu. [Komisja Europejska](https://health.ec.europa.eu/latest-updates/update-mdcg-2019-11-rev1-qualification-and-classification-software-regulation-eu-2017745-and-2025-06-17_en) |
| L04 | Adobe Mixamo FAQ. [Adobe](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html). Sprawdź również wiążące warunki licencji każdego assetu. |
| L05 | Creative Commons FAQ, rodzaje licencji, CC0 i warunki atrybucji. [Creative Commons](https://creativecommons.org/faq/) |

**Przed wdrożeniem produkcyjnym:** przegląd dawek przez trenera przygotowania motorycznego z doświadczeniem w piłce nożnej, analiza prawna konkretnego modelu usług i przepływów danych, testy z reprezentatywnymi użytkownikami i walidacja funkcji pomiarowych. Nie wystarczy wyłącznie akceptacja regulaminu. Nie przedstawiaj domyślnych wartości produktu jako naukowo potwierdzonych limitów bez odrębnych dowodów.
