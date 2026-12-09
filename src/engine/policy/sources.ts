/** Rejestr źródeł z BallWise V2 (docs/BALLWISE-V2-SPEC.md, sekcja 17). S = badania i stanowiska, L = źródła prawne i licencyjne. Dobór celowy, nie systematyczny przegląd. */
export interface Source { id: string; ref: string; url: string | null }
export const SOURCES_V2: Source[] = [
 {
  "id": "S01",
  "ref": "Currier i wsp. (2026), ACSM Position Stand: Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults. Przegląd przeglądów, 137 przeglądów i >30 tys. uczestników, ≥18 lat.",
  "url": "https://doi.org/10.1249/MSS.0000000000003897"
 },
 {
  "id": "S02",
  "ref": "Lloyd i wsp. (2014), Position statement on youth resistance training: the 2014 International Consensus. Stanowisko międzynarodowe.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/24055781/"
 },
 {
  "id": "S03",
  "ref": "Lesinski i wsp. (2016), Effects and dose-response relationships of resistance training on physical performance in youth athletes. Metaanaliza, 6–18 lat.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/26851290/"
 },
 {
  "id": "S04",
  "ref": "Robinson i wsp. (2024), Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy. Eksploracyjna metaregresja, estymowany RIR.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/38970765/"
 },
 {
  "id": "S05",
  "ref": "Grgic i wsp. (2018), Effects of Rest Interval Duration in Resistance Training on Measures of Muscular Strength. Przegląd systematyczny.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/28933024/"
 },
 {
  "id": "S06",
  "ref": "Coleman i wsp. (2024), Gaining more from doing less? The effects of a one-week deload period during supervised resistance training on muscular adaptations. RCT, 39 osób, całkowita przerwa, nie wszystkie typy deloadu.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/38274324/"
 },
 {
  "id": "S07",
  "ref": "Rønnestad i wsp. (2011), Effects of in-season strength maintenance training frequency in professional soccer players. Małe badanie 14 zawodników.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/21873897/"
 },
 {
  "id": "S08",
  "ref": "van Dyk i wsp. (2019), Including the Nordic hamstring exercise in injury prevention programmes halves the rate of hamstring injuries. Metaanaliza, 8459 sportowców.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/30808663/"
 },
 {
  "id": "S09",
  "ref": "Diagnosis, prevention and treatment of common lower extremity muscle injuries in sport – grading the evidence (2020). Stanowisko DSSF z oceną GRADE.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/31937579/"
 },
 {
  "id": "S10",
  "ref": "Thorborg i wsp. (2017), Effect of specific exercise-based football injury prevention programmes on the overall injury rate in football. Metaanaliza FIFA 11 i 11+.",
  "url": "https://doi.org/10.1136/bjsports-2016-097066"
 },
 {
  "id": "S11",
  "ref": "Harøy i wsp. (2019), The Adductor Strengthening Programme prevents groin problems among male football players. Klastrowe RCT, 652 półprofesjonalnych mężczyzn.",
  "url": "https://doi.org/10.1136/bjsports-2017-098937"
 },
 {
  "id": "S12",
  "ref": "Effects of the FIFA 11+ program on performance, biomechanical measures, and physiological responses (2022). Przegląd systematyczny.",
  "url": "https://doi.org/10.1016/j.jshs.2022.05.001"
 },
 {
  "id": "S13",
  "ref": "Haugen i wsp. (2019), The Training and Development of Elite Sprint Performance: an Integration of Scientific and Best Practice Literature. Przegląd i praktyka sportu elitarnego.",
  "url": "https://doi.org/10.1186/s40798-019-0221-0"
 },
 {
  "id": "S14",
  "ref": "Effects of Various Exercise Interventions on Sprint Performance and Jump Height in Soccer Players (2026). Metaanaliza sieciowa, 31 RCT, głównie mężczyźni.",
  "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13274447/"
 },
 {
  "id": "S15",
  "ref": "Zheng i wsp. (2025), Effects of plyometric training on jump, sprint, and change of direction performance in adolescent soccer player. Metaanaliza, 796 uczestników.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/40300007/"
 },
 {
  "id": "S16",
  "ref": "Effects of different training modalities on lower-limb explosive power, acceleration, 20-m sprint performance, and change-of-direction ability in youth soccer players (2026). Metaanaliza sieciowa; niska lub bardzo niska pewność kluczowych porównań.",
  "url": "https://doi.org/10.1186/s13102-026-02041-9"
 },
 {
  "id": "S17",
  "ref": "Harper i wsp. (2022), Biomechanical and Neuromuscular Performance Requirements of Horizontal Deceleration. Przegląd biomechaniczny.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/35643876/"
 },
 {
  "id": "S18",
  "ref": "Training Load Within a Soccer Microcycle Week—A Systematic Review (2023). 16 badań, 317 mężczyzn.",
  "url": "https://doi.org/10.1519/SSC.0000000000000765"
 },
 {
  "id": "S19",
  "ref": "Silva i wsp. (2018), Acute and Residual Soccer Match-Related Fatigue. Przegląd i metaanaliza.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/29098658/"
 },
 {
  "id": "S20",
  "ref": "Impact of Weekly Workload Distribution on Performance in Male Soccer Players Across Competitive Levels—Scientific Hypothesis or Empirical Evidence (2026). Przegląd 43 badań, tylko dwa bezpośrednio badały wyniki sprawności w kontekście rozkładu obciążeń.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/42627171/"
 },
 {
  "id": "S21",
  "ref": "Sheppard i Young (2006), Agility literature review: classifications, training and testing. Przegląd definicji agility.",
  "url": "https://doi.org/10.1080/02640410500457109"
 },
 {
  "id": "S22",
  "ref": "Buchheit i Laursen (2013), High-intensity interval training, solutions to the programming puzzle: Part I. Przegląd programowania HIIT.",
  "url": "https://doi.org/10.1007/s40279-013-0029-x"
 },
 {
  "id": "S23",
  "ref": "Buchheit i Laursen (2013), High-intensity interval training, solutions to the programming puzzle: Part II. Obciążenie nerwowo-mięśniowe i metaboliczne.",
  "url": "https://doi.org/10.1007/s40279-013-0066-5"
 },
 {
  "id": "S24",
  "ref": "Berthon i wsp. (1997), A 5-min running field test as a measurement of maximal aerobic velocity. Walidacja, 48 mężczyzn.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/9088842/"
 },
 {
  "id": "S25",
  "ref": "Assessing anaerobic speed reserve: A systematic review on the validity and reliability of methods to determine maximal aerobic speed and maximal sprinting speed in running-based sports (2024). Różnice protokołów.",
  "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10802961/"
 },
 {
  "id": "S26",
  "ref": "Validity and agreement of the 30-15 Intermittent Fitness Test for estimating aerobic and performance-related parameters (2026). Metaanaliza 8 badań, 158 osób; zmienność indywidualna. Dodatkowo Buchheit (2008), indywidualizacja HIIT z VIFT:",
  "url": "https://pubmed.ncbi.nlm.nih.gov/41896967/"
 },
 {
  "id": "S27",
  "ref": "Effects of Small-Sided Games vs. Running-Based High-Intensity Interval Training on Physical Performance in Soccer Players (2021). Metaanaliza.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/33732171/"
 },
 {
  "id": "S28",
  "ref": "The effects of field-based repeated-sprint training on physical performance in soccer players (2026). Metaanaliza wielopoziomowa.",
  "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13070835/"
 },
 {
  "id": "S29",
  "ref": "Internal training load monitoring in professional football: a systematic review of methods using rating of perceived exertion (2019). 38 artykułów.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/31663318/"
 },
 {
  "id": "S30",
  "ref": "Bergeron i wsp. (2015), International Olympic Committee consensus statement on youth athletic development.",
  "url": "https://doi.org/10.1136/bjsports-2015-094962"
 },
 {
  "id": "S31",
  "ref": "Impellizzeri i wsp. (2020), Acute:Chronic Workload Ratio: Conceptual Issues and Fundamental Pitfalls. Krytyka metodologiczna i przyczynowa.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/32502973/"
 },
 {
  "id": "S32",
  "ref": "Saw i wsp. (2016), Monitoring the athlete training response: subjective self-reported measures trump commonly used objective measures. Przegląd systematyczny.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/26423706/"
 },
 {
  "id": "S33",
  "ref": "The Effects of Fixture Congestion on Injury in Professional Male Soccer (2023). Przegląd systematyczny.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/36527592/"
 },
 {
  "id": "S34",
  "ref": "Behm i wsp. (2016), Acute effects of muscle stretching on physical performance, range of motion, and injury incidence in healthy active individuals. Przegląd systematyczny.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/26642915/"
 },
 {
  "id": "S35",
  "ref": "Van Hooren i Peake (2018), Do We Need a Cool-Down After Exercise? Przegląd narracyjny.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/29663142/"
 },
 {
  "id": "S36",
  "ref": "Accuracy and Validity of 3D Markerless Motion Capture Compared to Marker-Based Systems for Lower-Limb Biomechanical Assessment (2026). Przegląd walidacji kinematyki, nie predykcji ACL.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/42356929/"
 },
 {
  "id": "S37",
  "ref": "Blazevich i Babault (2019), Post-activation Potentiation Versus Post-activation Performance Enhancement in Humans. Przegląd mechanizmów.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/31736781/"
 },
 {
  "id": "S38",
  "ref": "Assessment of Aerobic Fitness and Repeated Sprint Ability in Elite Male Soccer (2025). Przegląd metod i norm, zawodnicy elitarni, mężczyźni.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/40220211/"
 },
 {
  "id": "S39",
  "ref": "Effects of Perceptual-Cognitive Training on Anticipation and Decision-Making Skills in Team Sports (2024). Metaanaliza 22 badań.",
  "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11505547/"
 },
 {
  "id": "S40",
  "ref": "Perceptual-Motor and Perceptual-Cognitive Skill Acquisition in Soccer: A Systematic Review on the Influence of Practice Design and Coaching Behavior (2021). 35 badań.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/34925173/"
 },
 {
  "id": "S41",
  "ref": "Praça i wsp. (2024), Dual-Tasks in Soccer: Effects of Players' Experience and Task Condition on Physical Performance. Badanie 72 piłkarzy U13/U17.",
  "url": "https://doi.org/10.1177/00315125241257398"
 },
 {
  "id": "S42",
  "ref": "Scanning activity in elite youth football players (2021). Badanie obserwacyjne U17/U19.",
  "url": "https://doi.org/10.1080/02640414.2021.1935115"
 },
 {
  "id": "S43",
  "ref": "Lu i wsp. (2026), Effects of stroboscopic visual training on sport performance. Metaanaliza 17 badań, duża heterogeniczność.",
  "url": "https://doi.org/10.1186/s13102-026-01765-y"
 },
 {
  "id": "S44",
  "ref": "Effects of Developmental Activities and Interventions on Decision-Making Skills in Soccer Players (2026). Scoping review, 36 badań.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/41842699/"
 },
 {
  "id": "S45",
  "ref": "McNulty i wsp. (2020), The Effects of Menstrual Cycle Phase on Exercise Performance in Eumenorrheic Women. Przegląd systematyczny i metaanaliza, niska jakość dowodów.",
  "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7497427/"
 },
 {
  "id": "S46",
  "ref": "Collins i wsp. (2021), UEFA expert group statement on nutrition in elite football. Konsensus ekspercki.",
  "url": "https://doi.org/10.1136/bjsports-2019-101961"
 },
 {
  "id": "S47",
  "ref": "Mountjoy i wsp. (2023), IOC consensus statement on Relative Energy Deficiency in Sport (REDs). Konsensus medyczny.",
  "url": "https://doi.org/10.1136/bjsports-2023-106994"
 },
 {
  "id": "S48",
  "ref": "Walsh i wsp. (2021), Sleep and the athlete: narrative review and expert consensus recommendations.",
  "url": "https://doi.org/10.1136/bjsports-2020-102025"
 },
 {
  "id": "S49",
  "ref": "Validity and reliability of My Jump app to assess vertical jump performance (2023/2024). Metaanaliza 21 badań, metoda czasu lotu.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/37978338/"
 },
 {
  "id": "S50",
  "ref": "Romero-Franco i wsp. (2017), Sprint performance and mechanical outputs computed with an iPhone app: Comparison with existing reference methods. Badanie walidacyjne.",
  "url": "https://doi.org/10.1080/17461391.2016.1249031"
 },
 {
  "id": "S51",
  "ref": "Validity and Reliability of 24 Mobile Applications for Assessing Power, Strength, Speed, and Change-of-Direction (2026). Przegląd systematyczny 70 badań, zróżnicowanie urządzeń i metod.",
  "url": "https://doi.org/10.3390/app162311716"
 },
 {
  "id": "S52",
  "ref": "Reliability and validity of lower extremity and trunk kinematics measured with markerless motion capture during sports-related and functional tasks (2025). Przegląd systematyczny 53 badań.",
  "url": "https://doi.org/10.1080/02640414.2025.2518359"
 },
 {
  "id": "S53",
  "ref": "Normative data on horizontal power, acceleration, and change-of-direction ability in amateur youth female soccer players (2024). Badanie przekrojowe, 151 zawodniczek, specyficzna populacja.",
  "url": "https://pubmed.ncbi.nlm.nih.gov/37955932/"
 },
 {
  "id": "L01",
  "ref": "RODO (UE) 2016/679, zwłaszcza art. 5, 6, 8, 9, 12–22, 25, 28, 32, 35, rozdział V.",
  "url": "https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX%3A32016R0679"
 },
 {
  "id": "L02",
  "ref": "Kodeks cywilny, art. 15, 17–22; aktualny tekst jednolity Dz.U. 2026 poz. 795.",
  "url": "https://eli.gov.pl/eli/DU/2026/795/ogl"
 },
 {
  "id": "L03",
  "ref": "MDCG 2019-11 rev.1, Qualification and classification of software, czerwiec 2025. Wytyczne do MDR/IVDR; ocena zależy od przeznaczenia i działania produktu.",
  "url": "https://health.ec.europa.eu/latest-updates/update-mdcg-2019-11-rev1-qualification-and-classification-software-regulation-eu-2017745-and-2025-06-17_en"
 },
 {
  "id": "L04",
  "ref": "Adobe Mixamo FAQ. Sprawdź również wiążące warunki licencji każdego assetu.",
  "url": "https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html"
 },
 {
  "id": "L05",
  "ref": "Creative Commons FAQ, rodzaje licencji, CC0 i warunki atrybucji.",
  "url": "https://creativecommons.org/faq/"
 }
];
export const SOURCE_IDS = new Set(SOURCES_V2.map((s) => s.id));
