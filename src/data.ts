// Dane startowe przepisane z kartek od psycholog. Wszystko można edytować w Ustawieniach.

export type Symptom = { id: string; label: string; hidden?: boolean };

const s = (id: string, label: string): Symptom => ({ id, label });

export const DEFAULT_SYMPTOMS: Symptom[] = [
  s('silna-potrzeba', 'Silna potrzeba wypicia / wzięcia z tendencją do natychmiastowego zrealizowania'),
  s('ssanie', 'Ssanie w żołądku'),
  s('brak-czegos', 'Uczucie braku czegoś'),
  s('sny', 'Sny alkoholowe / o braniu'),
  s('suchy-kac', 'Suchy kac'),
  s('smak-zapach', 'Smak, zapach alkoholu, gdy go nie ma obok'),
  s('napiecie', 'Uczucie stałego napięcia, rozdrażnienie'),
  s('skupienie', 'Trudność w skupieniu uwagi'),
  s('pamiec', 'Kłopoty z pamięcią'),
  s('abstynenckie-myslenie', 'Trudności w abstynenckim myśleniu'),
  s('natretne', 'Natrętne myślenie o alkoholu / dragach'),
  s('przypominanie', 'Przypominanie sobie przyjemnego stanu po użyciu'),
  s('przyzwalajace', 'Myśli przyzwalające („wzięcie jest ok”)'),
  s('pozytywne-dzialanie', 'Myśli o pozytywnym działaniu'),
  s('wspomnienia', 'Skupianie uwagi na wspomnieniach związanych z piciem / braniem'),
  s('zwatpienie', 'Zwątpienie w wartość trzeźwego dnia'),
  s('rozzalenie', 'Rozpamiętywanie rozżalenia'),
  s('zamiana', 'Zamiana substancji'),
  s('suchosc', 'Suchość w ustach'),
  s('zmeczenie', 'Zmęczenie'),
  s('apatia', 'Apatia, zobojętnienie'),
  s('nadpobudliwosc', 'Nadpobudliwość / zwiększona ilość energii'),
  s('zlosc', 'Złość'),
  s('frustracja', 'Frustracja, irytacja'),
  s('smutek', 'Smutek'),
  s('lek', 'Lęk'),
  s('wstyd', 'Wstyd'),
  s('ekscytacja', 'Ekscytacja'),
  s('konflikty', 'Zwiększona liczba konfliktów'),
  s('serce', 'Szybkie bicie serca'),
  s('oddech', 'Przyspieszony oddech'),
  s('drzenie', 'Drżenie ciała'),
  s('dreszcze', 'Dreszcze'),
  s('potliwosc', 'Potliwość'),
  s('bol', 'Ból (głowy, mięśni – fizyczny i psychiczny)'),
  s('sen', 'Kłopoty ze snem'),
];

export const EMOTIONS = [
  'stres', 'napięcie', 'ekscytacja', 'radość', 'smutek', 'złość', 'strach', 'wstyd', 'zmęczenie', 'nuda',
];

export const DEFAULT_DISTRACTIONS = [
  'Pompki i brzuszki',
  'Wyjdź na 15 min spaceru',
  'Prysznic',
  'Zjedz coś i wypij szklankę wody',
  'Napisz albo zadzwoń do kogoś',
  'Popisz kod przez 20 minut',
  'Zablokuj numer / usuń aplikację, która kusi',
  'Włącz odcinek serialu',
];

// Plusy abstynencji z kwadratu decyzyjnego (kartka 5)
export const DEFAULT_REASONS = [
  'Dotrzymuję słowa i wywiązuję się z tego, co obiecałem',
  'Regularne treningi, jestem zdrowy',
  'Jasność umysłu, lepszy zasób słów',
  'Brak wstydu następnego dnia',
  'Pieniądze zostają u mnie',
];

// Z kartki 6: alkohol ok. 168 zł/tydz., (N) ok. 200–300 zł/tydz.
export const DEFAULT_PER_DAY_A = 24;
export const DEFAULT_PER_DAY_N = 36;

// ——— Plan zapobiegania nawrotom (model Marlatta + plany „jeśli–to”) ———

export type IfThen = { id: string; when: string; then: string };
export type ThoughtCard = { id: string; thought: string; answer: string };
export type Contact = { id: string; name: string; phone: string };
export type Balance = { proAbst: string[]; conAbst: string[]; proUse: string[]; conUse: string[] };
export type Reward = { id: string; days: number; what: string };

// Sytuacje z tabeli myśli automatycznych (kartka 8) i notatki z 13.12.
export const DEFAULT_PLANS: IfThen[] = [
  { id: 'p1', when: 'kolega dzwoni albo pisze, że jest (N)', then: 'od razu blokuję numer, nie odpisuję i robię coś z listy SOS' },
  { id: 'p2', when: 'jest piątek wieczór i nie mam planów', then: 'już w czwartek planuję wieczór: trening, spotkanie z kimś trzeźwym albo konkretny projekt' },
  { id: 'p3', when: 'idę po jedzenie i kojarzy mi się piwo', then: 'kupuję napój bez alkoholu i wracam prosto do domu' },
  { id: 'p4', when: 'po weekendzie nie mogę zasnąć', then: 'odkładam telefon, prysznic, spokojny serial – i przypominam sobie, że bezsenność mija' },
  { id: 'p5', when: 'widzę aplikację albo grę kojarzącą się z braniem', then: 'usuwam ją od razu, zanim zacznę wspominać' },
];

// Myśli z kartek 7–9 – odpowiedzi wpisujesz sam (najlepiej razem z psycholog)
export const DEFAULT_THOUGHTS: ThoughtCard[] = [
  { id: 't1', thought: 'Jakbym wziął, mógłbym całą noc programować', answer: '' },
  { id: 't2', thought: 'Napiję się, a szybko poczuję się fajnie', answer: '' },
  { id: 't3', thought: 'Fajnie się w to grało po (N)', answer: '' },
  { id: 't4', thought: 'Wygodna sytuacja, brak planów – można', answer: '' },
  { id: 't5', thought: 'Może bym się napił? (przy jedzeniu)', answer: '' },
];

// Kwadrat decyzyjny (kartka 5)
export const DEFAULT_BALANCE: Balance = {
  proAbst: ['Dotrzymywanie słowa', 'Regularne treningi', 'Wywiązywanie się', 'Zdrowie', 'Zasób słów', 'Jasność umysłu', 'Brak wstydu', 'Pieniądze'],
  conAbst: ['Brak sposobu na radzenie sobie ze stresem', 'Trudno przebywać wśród pijących', 'Trudniej nawiązać relacje'],
  proUse: ['Łatwiej nawiązać relacje', 'Większa pewność siebie', 'Wyższe skupienie', 'Krótkotrwały relaks'],
  conUse: [],
};

export const HALT = [
  { k: 'głodny', tip: 'Zjedz coś konkretnego i wypij wodę. Głód fizyczny łatwo pomylić z głodem substancji.' },
  { k: 'zły', tip: 'Nazwij, na kogo i o co. Zapisz to albo rozładuj w ruchu: pompki, szybki spacer.' },
  { k: 'samotny', tip: 'Napisz albo zadzwoń do kogoś teraz. Nie musisz mówić o głodzie – wystarczy kontakt.' },
  { k: 'zmęczony', tip: 'Zmęczenie osłabia hamulce. Odpocznij albo idź spać wcześniej – decyzje odłóż na jutro.' },
];

export const HELPLINES = [
  { name: 'Telefon Zaufania „Uzależnienia”', phone: '800199990', note: 'bezpłatny, codziennie 16–21' },
  { name: 'Centrum Wsparcia (kryzys psychiczny)', phone: '800702222', note: 'bezpłatny, całą dobę' },
  { name: 'Numer alarmowy', phone: '112', note: 'zagrożenie życia lub zdrowia' },
];

export const DEFAULT_REWARDS: Reward[] = [
  { id: 'r1', days: 3, what: '' },
  { id: 'r2', days: 7, what: '' },
  { id: 'r3', days: 14, what: '' },
  { id: 'r4', days: 30, what: '' },
  { id: 'r5', days: 90, what: '' },
];

// Grupy objawów w dzienniczku (po id; objawy dodane przez Ciebie trafiają do „Inne”)
export const SYMPTOM_GROUPS: { name: string; ids: string[] }[] = [
  { name: 'Myśli', ids: ['silna-potrzeba', 'natretne', 'przyzwalajace', 'pozytywne-dzialanie', 'przypominanie', 'wspomnienia', 'abstynenckie-myslenie', 'zwatpienie', 'rozzalenie', 'zamiana', 'sny', 'smak-zapach'] },
  { name: 'Emocje', ids: ['napiecie', 'zlosc', 'frustracja', 'smutek', 'lek', 'wstyd', 'ekscytacja', 'apatia', 'konflikty', 'brak-czegos'] },
  { name: 'Ciało', ids: ['ssanie', 'suchy-kac', 'suchosc', 'serce', 'oddech', 'drzenie', 'dreszcze', 'potliwosc', 'bol'] },
  { name: 'Głowa, sen i energia', ids: ['skupienie', 'pamiec', 'zmeczenie', 'nadpobudliwosc', 'sen'] },
];

// Krótsze etykiety do kafelków (pełna nazwa zostaje w raporcie)
export const SYMPTOM_SHORT: Record<string, string> = {
  'silna-potrzeba': 'Silna potrzeba, by od razu wypić / wziąć',
  'smak-zapach': 'Smak, zapach alkoholu, gdy go nie ma',
  'napiecie': 'Stałe napięcie, rozdrażnienie',
  'natretne': 'Natrętne myśli o alkoholu / dragach',
  'przypominanie': 'Wspominanie przyjemnego stanu',
  'przyzwalajace': 'Myśli przyzwalające',
  'wspomnienia': 'Skupianie się na wspomnieniach z picia',
  'abstynenckie-myslenie': 'Trudności w myśleniu o abstynencji',
  'nadpobudliwosc': 'Nadpobudliwość, nadmiar energii',
  'bol': 'Ból (głowy, mięśni)',
};
