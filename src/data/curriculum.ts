import type { BadgeDef, PathNode, ShopItem, SubjectInfo } from '../types';

export const SUBJECTS: SubjectInfo[] = [
  {
    id: 'math',
    name: { tr: 'Matematik', en: 'Mathematics', de: 'Mathematik' },
    description: {
      tr: 'Doğal sayılar, kesirler, dört işlem ve geometri',
      en: 'Whole numbers, fractions, arithmetic & geometry',
      de: 'Natürliche Zahlen, Brüche, Rechnen & Geometrie',
    },
    accentHex: '#059669',
    surfaceBg: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    textClass: 'text-emerald-700',
  },
  {
    id: 'science',
    name: { tr: 'Fen Bilimleri', en: 'Science', de: 'Sachunterricht' },
    description: {
      tr: 'Dünya, madde, kuvvet ve aydınlatma teknolojileri',
      en: 'Earth movements, matter, force & light',
      de: 'Erde, Materie, Kraft & Lichttechnik',
    },
    accentHex: '#2563EB',
    surfaceBg: 'bg-blue-50',
    borderClass: 'border-blue-200',
    textClass: 'text-blue-700',
  },
  {
    id: 'turkish',
    name: { tr: 'Türkçe', en: 'Language Arts', de: 'Sprache & Lesen' },
    description: {
      tr: 'Anlama, deyimler, sözcük türleri ve noktalama',
      en: 'Reading, idioms, word types & punctuation',
      de: 'Leseverständnis, Redewendungen & Zeichensetzung',
    },
    accentHex: '#D97706',
    surfaceBg: 'bg-amber-50',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-700',
  },
  {
    id: 'social',
    name: { tr: 'Sosyal Bilgiler', en: 'Social Studies', de: 'Gesellschaft' },
    description: {
      tr: 'Kültür, yönler, tarih ve bilinçli tüketim',
      en: 'Culture, directions, history & smart budgeting',
      de: 'Kultur, Himmelsrichtungen, Geschichte & Konsum',
    },
    accentHex: '#7C3AED',
    surfaceBg: 'bg-violet-50',
    borderClass: 'border-violet-200',
    textClass: 'text-violet-700',
  },
  {
    id: 'english',
    name: { tr: 'İngilizce', en: 'English', de: 'Englisch' },
    description: {
      tr: 'Sınıf kuralları, ülkeler, hobiler ve günlük rutin',
      en: 'Classroom rules, nationalities, hobbies & daily routine',
      de: 'Klassenregeln, Länder, Hobbys & Tagesablauf',
    },
    accentHex: '#0D9488',
    surfaceBg: 'bg-teal-50',
    borderClass: 'border-teal-200',
    textClass: 'text-teal-700',
  },
];

export const PATH_NODES: PathNode[] = [
  // ================= MATHEMATICS =================
  {
    id: 'math-1',
    subjectId: 'math',
    unitNumber: 1,
    type: 'lesson',
    title: {
      tr: '4, 5 ve 6 Basamaklı Doğal Sayılar',
      en: '4, 5 & 6-Digit Place Value',
      de: 'Stellenwerte bis 1.000.000',
    },
    subtitle: {
      tr: 'Bölükler, basamak değeri ve yuvarlama',
      en: 'Periods, place value & rounding',
      de: 'Zahlenräume, Stellenwerte & Runden',
    },
    xpReward: 40,
    gemReward: 10,
    estimatedMinutes: 6,
    lessonCards: [
      {
        id: 'math-1-c1',
        title: {
          tr: 'Bölükler ve Basamak Değerleri',
          en: 'Periods & Place Values',
          de: 'Zahlenklassen & Stellenwerte',
        },
        summary: {
          tr: 'Sayılar sağdan sola üçerli gruplara ayrılır: Birler Bölüğü ve Binler Bölüğü. Her rakamın bulunduğu yere göre basamak değeri değişir.',
          en: 'Digits are grouped in threes from right to left: Ones Period and Thousands Period. Each position multiplies the digit by 1, 10, 100, 1,000, etc.',
          de: 'Ziffern werden von rechts nach links in Dreiergruppen unterteilt: Einer- und Tausenderklasse.',
        },
        example: {
          tr: '42.685 sayısında 2 rakamı binler basamağındadır ve basamak değeri 2.000’dir.',
          en: 'In 42,685, the digit 2 is in the thousands place, so its value is 2,000.',
          de: 'In 42.685 steht die 2 an der Tausenderstelle und hat den Wert 2.000.',
        },
        tip: {
          tr: 'Okurken önce binler bölüğünü oku, sonra "bin" de ve birler bölüğünü ekle!',
          en: 'Read the thousands group first, say "thousand", then read the rest!',
          de: 'Lies zuerst die Tausender, sage "tausend" und dann den Rest!',
        },
      },
      {
        id: 'math-1-c2',
        title: {
          tr: 'En Yakın Onluğa ve Yüzlüğe Yuvarlama',
          en: 'Rounding to Nearest 10 & 100',
          de: 'Runden auf Zehner und Hunderter',
        },
        summary: {
          tr: 'En yakın onluğa yuvarlarken birler basamağına bakarız. 5 ve büyükse yukarı, 4 ve küçükse aşağı yuvarlarız.',
          en: 'When rounding to the nearest 10, check the ones digit: 5 or more rounds up, 4 or less rounds down.',
          de: 'Beim Runden auf Zehner schaut man auf die Einerstelle: ab 5 aufrunden, bis 4 abrunden.',
        },
        example: {
          tr: '3.476 → birler basamağı 6 olduğu için en yakın onluğu 3.480 olur.',
          en: '3,476 → the ones digit is 6, so it rounds up to 3,480.',
          de: '3.476 → die Einerstelle ist 6, also wird auf 3.480 aufgerundet.',
        },
        tip: {
          tr: '5 orta noktadır ve her zaman yukarı adım atar!',
          en: '5 is the halfway hero and always climbs up!',
          de: 'Die 5 geht immer einen Schritt nach oben!',
        },
      },
    ],
    questions: [
      {
        id: 'math-1-q1',
        prompt: {
          tr: '74.519 sayısında binler basamağındaki rakamın basamak değeri kaçtır?',
          en: 'In 74,519, what is the place value of the digit in the thousands place?',
          de: 'Welchen Stellenwert hat die Tausenderziffer in 74.519?',
        },
        options: [
          { tr: '4', en: '4', de: '4' },
          { tr: '400', en: '400', de: '400' },
          { tr: '4.000', en: '4,000', de: '4.000' },
          { tr: '40.000', en: '40,000', de: '40.000' },
        ],
        correctIndex: 2,
        explanation: {
          tr: '74.519 sayısında 4 rakamı binler basamağında olduğu için değeri 4 × 1.000 = 4.000 olur.',
          en: 'The digit 4 sits in the thousands place, so its value is 4 × 1,000 = 4,000.',
          de: 'Die Ziffer 4 steht an der Tausenderstelle: 4 × 1.000 = 4.000.',
        },
      },
      {
        id: 'math-1-q2',
        prompt: {
          tr: '"Seksen beş bin yüz kırk iki" sayısının rakamla yazılışı hangisidir?',
          en: 'How do you write "eighty-five thousand, one hundred forty-two" in digits?',
          de: 'Wie schreibt man "fünfundachtzigtausendeinhundertzweiundvierzig" in Ziffern?',
        },
        options: [
          { tr: '85.412', en: '85,412', de: '85.412' },
          { tr: '85.142', en: '85,142', de: '85.142' },
          { tr: '80.542', en: '80,542', de: '80.542' },
          { tr: '58.142', en: '58,142', de: '58.142' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Binler bölüğü 85, birler bölüğü 142 olduğundan sayı 85.142 şeklinde yazılır.',
          en: '85 goes in the thousands period and 142 in the ones period: 85,142.',
          de: '85 in der Tausenderklasse und 142 in der Einerklasse ergibt 85.142.',
        },
      },
      {
        id: 'math-1-q3',
        prompt: {
          tr: '2.648 sayısı en yakın yüzlüğe yuvarlandığında sonuç kaç olur?',
          en: 'What is 2,648 rounded to the nearest hundred?',
          de: 'Was ist 2.648 auf den nächsten Hunderter gerundet?',
        },
        options: [
          { tr: '2.600', en: '2,600', de: '2.600' },
          { tr: '2.650', en: '2,650', de: '2.650' },
          { tr: '2.700', en: '2,700', de: '2.700' },
          { tr: '3.000', en: '3,000', de: '3.000' },
        ],
        correctIndex: 0,
        explanation: {
          tr: 'Yüzlüğe yuvarlarken onlar basamağına bakarız. 4 rakamı 5’ten küçük olduğu için 2.600’e yuvarlanır.',
          en: 'Check the tens digit (4). Since 4 < 5, round down to 2,600.',
          de: 'Die Zehnerstelle ist 4 (< 5), daher wird auf 2.600 abgerundet.',
        },
      },
      {
        id: 'math-1-q4',
        prompt: {
          tr: '3, 0, 8, 5, 2 rakamlarını birer kez kullanarak oluşturabileceğimiz en büyük 5 basamaklı sayı hangisidir?',
          en: 'What is the largest 5-digit number formed using 3, 0, 8, 5, 2 once each?',
          de: 'Was ist die größte fünfstellige Zahl aus den Ziffern 3, 0, 8, 5, 2?',
        },
        options: [
          { tr: '85.230', en: '85,230', de: '85.230' },
          { tr: '85.320', en: '85,320', de: '85.320' },
          { tr: '83.520', en: '83,520', de: '83.520' },
          { tr: '85.302', en: '85,302', de: '85.302' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'En büyük sayıyı bulmak için rakamları büyükten küçüğe sıralarız: 8, 5, 3, 2, 0 → 85.320.',
          en: 'Order the digits from greatest to least: 8, 5, 3, 2, 0 → 85,320.',
          de: 'Ordne die Ziffern von groß nach klein: 8, 5, 3, 2, 0 → 85.320.',
        },
      },
    ],
  },
  {
    id: 'math-2',
    subjectId: 'math',
    unitNumber: 2,
    type: 'practice',
    title: {
      tr: 'Kesirler ve Kesir Türleri',
      en: 'Fractions & Fraction Types',
      de: 'Brüche & Brucharten',
    },
    subtitle: {
      tr: 'Basit, bileşik ve tam sayılı kesirler',
      en: 'Proper, improper & mixed fractions',
      de: 'Echte, unechte & gemischte Brüche',
    },
    xpReward: 50,
    gemReward: 12,
    estimatedMinutes: 7,
    lessonCards: [
      {
        id: 'math-2-c1',
        title: {
          tr: 'Pay, Payda ve Kesir Çizgisi',
          en: 'Numerator & Denominator',
          de: 'Zähler, Nenner & Bruchstrich',
        },
        summary: {
          tr: 'Payda bir bütünün kaç eş parçaya bölündüğünü, pay ise bu parçalardan kaç tanesinin alındığını gösterir.',
          en: 'The denominator shows how many equal parts make one whole; the numerator shows how many parts are taken.',
          de: 'Der Nenner zeigt die Gesamtzahl gleicher Teile, der Zähler die ausgewählten Teile.',
        },
        example: {
          tr: 'Bir pizzayı 8 dilime bölüp 3 dilimini yersek 3/8 kesrini elde ederiz.',
          en: 'Cutting a pizza into 8 slices and eating 3 gives the fraction 3/8.',
          de: 'Eine Pizza in 8 Stücke teilen und 3 essen ergibt 3/8.',
        },
        tip: {
          tr: 'Pay (üstteki) küçükse Basit Kesir; büyük veya eşitse Bileşik Kesirdir!',
          en: 'Numerator smaller than denominator = Proper; greater or equal = Improper!',
          de: 'Zähler < Nenner = echter Bruch; Zähler ≥ Nenner = unechter Bruch!',
        },
      },
    ],
    questions: [
      {
        id: 'math-2-q1',
        prompt: {
          tr: 'Aşağıdaki kesirlerden hangisi bir "basit kesir"dir?',
          en: 'Which of the following is a proper fraction?',
          de: 'Welcher der folgenden Brüche ist ein echter Bruch?',
        },
        options: [
          { tr: '7/5', en: '7/5', de: '7/5' },
          { tr: '4/4', en: '4/4', de: '4/4' },
          { tr: '3/8', en: '3/8', de: '3/8' },
          { tr: '9/6', en: '9/6', de: '9/6' },
        ],
        correctIndex: 2,
        explanation: {
          tr: 'Basit kesirlerde pay paydadan küçüktür. 3 < 8 olduğu için 3/8 basit kesirdir.',
          en: 'In a proper fraction, the numerator is smaller than the denominator (3 < 8).',
          de: 'Bei echten Brüchen ist der Zähler kleiner als der Nenner (3 < 8).',
        },
      },
      {
        id: 'math-2-q2',
        prompt: {
          tr: '24 sayfalık bir kitabın 3/4’ünü okuyan Elif kaç sayfa okumuştur?',
          en: 'Elif read 3/4 of a 24-page book. How many pages did she read?',
          de: 'Elif hat 3/4 eines 24-seitigen Buches gelesen. Wie viele Seiten sind das?',
        },
        options: [
          { tr: '12 sayfa', en: '12 pages', de: '12 Seiten' },
          { tr: '16 sayfa', en: '16 pages', de: '16 Seiten' },
          { tr: '18 sayfa', en: '18 pages', de: '18 Seiten' },
          { tr: '20 sayfa', en: '20 pages', de: '20 Seiten' },
        ],
        correctIndex: 2,
        explanation: {
          tr: '24 ÷ 4 = 6 (birim kesir). 3 parça olduğu için 6 × 3 = 18 sayfa okumuştur.',
          en: '24 ÷ 4 = 6 pages per quarter. 6 × 3 = 18 pages.',
          de: '24 ÷ 4 = 6 Seiten pro Viertel. 6 × 3 = 18 Seiten.',
        },
      },
      {
        id: 'math-2-q3',
        prompt: {
          tr: 'Paydaları eşit olan 2/9, 7/9 ve 5/9 kesirlerinin küçükten büyüğe sıralanışı hangisidir?',
          en: 'Order 2/9, 7/9, and 5/9 from least to greatest:',
          de: 'Ordne 2/9, 7/9 und 5/9 der Größe nach (kleinste zuerst):',
        },
        options: [
          { tr: '7/9 < 5/9 < 2/9', en: '7/9 < 5/9 < 2/9', de: '7/9 < 5/9 < 2/9' },
          { tr: '2/9 < 5/9 < 7/9', en: '2/9 < 5/9 < 7/9', de: '2/9 < 5/9 < 7/9' },
          { tr: '5/9 < 2/9 < 7/9', en: '5/9 < 2/9 < 7/9', de: '5/9 < 2/9 < 7/9' },
          { tr: '2/9 < 7/9 < 5/9', en: '2/9 < 7/9 < 5/9', de: '2/9 < 7/9 < 5/9' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Paydalar eşitken payı küçük olan kesir daha küçüktür: 2/9 < 5/9 < 7/9.',
          en: 'When denominators match, compare numerators directly: 2 < 5 < 7.',
          de: 'Bei gleichem Nenner vergleicht man die Zähler: 2 < 5 < 7.',
        },
      },
      {
        id: 'math-2-q4',
        prompt: {
          tr: '2 tam 1/3 tam sayılı kesrinin bileşik kesir olarak yazılışı hangisidir?',
          en: 'Write the mixed number 2 1/3 as an improper fraction:',
          de: 'Schreibe die gemischte Zahl 2 1/3 als unechten Bruch:',
        },
        options: [
          { tr: '5/3', en: '5/3', de: '5/3' },
          { tr: '6/3', en: '6/3', de: '6/3' },
          { tr: '7/3', en: '7/3', de: '7/3' },
          { tr: '8/3', en: '8/3', de: '8/3' },
        ],
        correctIndex: 2,
        explanation: {
          tr: '(2 × 3) + 1 = 7 pay olur, payda 3 kalır: 7/3.',
          en: '(2 × 3) + 1 = 7 for the numerator, keeping denominator 3: 7/3.',
          de: '(2 × 3) + 1 = 7 als Zähler, Nenner bleibt 3: 7/3.',
        },
      },
    ],
  },
  {
    id: 'math-3',
    subjectId: 'math',
    unitNumber: 3,
    type: 'review',
    title: {
      tr: 'Dört İşlem ve Problem Çözme',
      en: 'Multi-Digit Operations & Word Problems',
      de: 'Grundrechenarten & Sachaufgaben',
    },
    subtitle: {
      tr: 'Çarpma, bölme ve iki adımlı problemler',
      en: 'Multiplication, division & two-step problems',
      de: 'Multiplikation, Division & Textaufgaben',
    },
    xpReward: 55,
    gemReward: 15,
    estimatedMinutes: 8,
    lessonCards: [
      {
        id: 'math-3-c1',
        title: {
          tr: 'Bölme İşleminde Kalan Kuralı',
          en: 'The Remainder Rule in Division',
          de: 'Die Rest-Regel bei der Division',
        },
        summary: {
          tr: 'Bir bölme işleminde kalan her zaman bölenden küçük olmalıdır. Bölünen = (Bölen × Bölüm) + Kalan.',
          en: 'In division, the remainder must always be smaller than the divisor. Dividend = (Divisor × Quotient) + Remainder.',
          de: 'Der Rest ist immer kleiner als der Divisor. Dividend = (Divisor × Quotient) + Rest.',
        },
        example: {
          tr: 'Bölen 6 ise kalan en fazla 5 olabilir.',
          en: 'If the divisor is 6, the largest possible remainder is 5.',
          de: 'Ist der Divisor 6, kann der Rest höchstens 5 sein.',
        },
        tip: {
          tr: 'Problemlerde verilenleri alt alta yazıp adım adım çözmek hata yapmayı önler.',
          en: 'Write down known facts step by step before calculating!',
          de: 'Schreibe gegebene Zahlen Schritt für Schritt auf!',
        },
      },
    ],
    questions: [
      {
        id: 'math-3-q1',
        prompt: {
          tr: 'Bir bölme işleminde bölen 8, bölüm 14 ve kalan 5 ise bölünen sayı kaçtır?',
          en: 'In a division problem, the divisor is 8, quotient is 14, and remainder is 5. What is the dividend?',
          de: 'Divisor ist 8, Quotient ist 14 und Rest ist 5. Wie groß ist der Dividend?',
        },
        options: [
          { tr: '112', en: '112', de: '112' },
          { tr: '117', en: '117', de: '117' },
          { tr: '122', en: '122', de: '122' },
          { tr: '107', en: '107', de: '107' },
        ],
        correctIndex: 1,
        explanation: {
          tr: '(8 × 14) + 5 = 112 + 5 = 117.',
          en: '(8 × 14) + 5 = 112 + 5 = 117.',
          de: '(8 × 14) + 5 = 112 + 5 = 117.',
        },
      },
      {
        id: 'math-3-q2',
        prompt: {
          tr: 'Her birinde 24 kalem bulunan 15 kutunun içindeki kalemlerden 48 tanesi dağıtılıyor. Geriye kaç kalem kalır?',
          en: '15 boxes have 24 pencils each. If 48 pencils are given away, how many remain?',
          de: '15 Schachteln haben je 24 Stifte. 48 Stifte werden verschenkt. Wie viele bleiben übrig?',
        },
        options: [
          { tr: '312', en: '312', de: '312' },
          { tr: '360', en: '360', de: '360' },
          { tr: '292', en: '292', de: '292' },
          { tr: '322', en: '322', de: '322' },
        ],
        correctIndex: 0,
        explanation: {
          tr: 'Toplam kalem: 24 × 15 = 360. Dağıtılanı çıkaralım: 360 - 48 = 312 kalem.',
          en: 'Total: 24 × 15 = 360 pencils. Remaining: 360 - 48 = 312.',
          de: 'Gesamt: 24 × 15 = 360. Übrig: 360 - 48 = 312.',
        },
      },
      {
        id: 'math-3-q3',
        prompt: {
          tr: '25 × 100 işleminin zihinden pratik sonucu nedir?',
          en: 'What is the mental math result of 25 × 100?',
          de: 'Was ergibt 25 × 100 im Kopf gerechnet?',
        },
        options: [
          { tr: '250', en: '250', de: '250' },
          { tr: '2.500', en: '2,500', de: '2.500' },
          { tr: '25.000', en: '25,000', de: '25.000' },
          { tr: '2.050', en: '2,050', de: '2.050' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Bir sayıyı 100 ile kısa yoldan çarpmak için sağına iki sıfır ekleriz: 2.500.',
          en: 'To multiply a whole number by 100, append two zeros: 2,500.',
          de: 'Beim Multiplizieren mit 100 hängt man zwei Nullen an: 2.500.',
        },
      },
    ],
  },
  {
    id: 'math-4',
    subjectId: 'math',
    unitNumber: 4,
    type: 'boss',
    title: {
      tr: 'Geometri, Açılar ve Çevre',
      en: 'Geometry, Angles & Perimeter',
      de: 'Geometrie, Winkel & Umfang',
    },
    subtitle: {
      tr: 'Ünite Finali · Dik, dar, geniş açılar',
      en: 'Unit Boss · Right, acute & obtuse angles',
      de: 'Einheits-Finale · Winkel & Umfang',
    },
    xpReward: 75,
    gemReward: 25,
    estimatedMinutes: 8,
    lessonCards: [
      {
        id: 'math-4-c1',
        title: {
          tr: 'Açı Çeşitleri',
          en: 'Types of Angles',
          de: 'Winkelarten',
        },
        summary: {
          tr: '90° olan açıya Dik Açı, 90°’den küçük açıya Dar Açı, 90° ile 180° arasına Geniş Açı, 180°’ye Doğru Açı denir.',
          en: '90° is a Right angle, less than 90° is Acute, between 90° and 180° is Obtuse, and 180° is a Straight angle.',
          de: '90° ist ein rechter Winkel, < 90° spitzer Winkel, > 90° stumpfer Winkel, 180° gestreckter Winkel.',
        },
        example: {
          tr: 'Bir karenin dört köşesindeki açıların her biri 90° (dik açı)dır.',
          en: 'Every corner of a square forms a 90° right angle.',
          de: 'Jede Ecke eines Quadrats bildet einen rechten Winkel von 90°.',
        },
        tip: {
          tr: 'Defterinin bir köşesi tam 90° dik açıdır — dar ve geniş açıları onunla karşılaştırabilirsin!',
          en: 'The corner of a sheet of paper is a 90° right angle—use it to compare!',
          de: 'Eine Blattecke ist genau 90° – perfekt zum Vergleichen!',
        },
      },
    ],
    questions: [
      {
        id: 'math-4-q1',
        prompt: {
          tr: 'Ölçüsü 115° olan bir açı hangi açı çeşididir?',
          en: 'An angle measuring 115° is classified as what type?',
          de: 'Wie nennt man einen Winkel mit 115°?',
        },
        options: [
          { tr: 'Dar açı', en: 'Acute angle', de: 'Spitzer Winkel' },
          { tr: 'Dik açı', en: 'Right angle', de: 'Rechter Winkel' },
          { tr: 'Geniş açı', en: 'Obtuse angle', de: 'Stumpfer Winkel' },
          { tr: 'Doğru açı', en: 'Straight angle', de: 'Gestreckter Winkel' },
        ],
        correctIndex: 2,
        explanation: {
          tr: '90° ile 180° arasındaki açılar geniş açıdır (90° < 115° < 180°).',
          en: 'Angles between 90° and 180° are obtuse angles.',
          de: 'Winkel zwischen 90° und 180° heißen stumpfe Winkel.',
        },
      },
      {
        id: 'math-4-q2',
        prompt: {
          tr: 'Bir kenar uzunluğu 14 cm olan karenin çevresi kaç santimetredir?',
          en: 'What is the perimeter of a square with a side length of 14 cm?',
          de: 'Wie groß ist der Umfang eines Quadrats mit 14 cm Seitenlänge?',
        },
        options: [
          { tr: '28 cm', en: '28 cm', de: '28 cm' },
          { tr: '42 cm', en: '42 cm', de: '42 cm' },
          { tr: '56 cm', en: '56 cm', de: '56 cm' },
          { tr: '64 cm', en: '64 cm', de: '64 cm' },
        ],
        correctIndex: 2,
        explanation: {
          tr: 'Karenin 4 eşit kenarı vardır: 14 × 4 = 56 cm.',
          en: 'A square has 4 equal sides: 14 × 4 = 56 cm.',
          de: 'Ein Quadrat hat 4 gleiche Seiten: 14 × 4 = 56 cm.',
        },
      },
      {
        id: 'math-4-q3',
        prompt: {
          tr: 'Kısa kenarı 8 cm, uzun kenarı 15 cm olan bir dikdörtgenin çevresi kaç cm’dir?',
          en: 'A rectangle is 8 cm wide and 15 cm long. What is its perimeter?',
          de: 'Ein Rechteck ist 8 cm breit und 15 cm lang. Wie groß ist der Umfang?',
        },
        options: [
          { tr: '23 cm', en: '23 cm', de: '23 cm' },
          { tr: '46 cm', en: '46 cm', de: '46 cm' },
          { tr: '38 cm', en: '38 cm', de: '38 cm' },
          { tr: '120 cm', en: '120 cm', de: '120 cm' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Çevre = 2 × (8 + 15) = 2 × 23 = 46 cm.',
          en: 'Perimeter = 2 × (8 + 15) = 2 × 23 = 46 cm.',
          de: 'Umfang = 2 × (8 + 15) = 46 cm.',
        },
      },
    ],
  },

  // ================= SCIENCE =================
  {
    id: 'science-1',
    subjectId: 'science',
    unitNumber: 1,
    type: 'lesson',
    title: {
      tr: 'Dünya’mızın Hareketleri ve Yer Kabuğu',
      en: 'Earth’s Movements & Crust',
      de: 'Bewegungen der Erde & Erdkruste',
    },
    subtitle: {
      tr: 'Dönme, dolanma, kayaçlar ve fosiller',
      en: 'Rotation, revolution, rocks & fossils',
      de: 'Rotation, Umlauf, Gesteine & Fossilien',
    },
    xpReward: 40,
    gemReward: 10,
    estimatedMinutes: 6,
    lessonCards: [
      {
        id: 'sci-1-c1',
        title: {
          tr: 'Dönme ve Dolanma Hareketi',
          en: 'Rotation vs. Revolution',
          de: 'Eigenrotation vs. Umlaufbahn',
        },
        summary: {
          tr: 'Dünya kendi ekseni etrafında batıdan doğuya 24 saatte döner (Gece ve Gündüz). Güneş etrafında ise 365 gün 6 saatte dolanır (Mevsimler).',
          en: 'Earth rotates on its axis in 24 hours (causing Day & Night) and revolves around the Sun in 365 days 6 hours (causing Seasons).',
          de: 'Die Erde dreht sich in 24 Stunden um sich selbst (Tag & Nacht) und umkreist die Sonne in 365 Tagen (Jahreszeiten).',
        },
        example: {
          tr: 'Güneş’in sabah doğup akşam batıyormuş gibi görünmesi Dünya’nın dönme hareketi yüzündendir.',
          en: 'The Sun appears to move across the sky because Earth rotates from west to east.',
          de: 'Die Sonne scheint zu wandern, weil sich die Erde von West nach Ost dreht.',
        },
        tip: {
          tr: 'Dönme → Gün (24 saat) · Dolanma → Yıl ve Mevsimler!',
          en: 'Rotation → Day · Revolution → Year & Seasons!',
          de: 'Drehung → Tag · Umlauf → Jahr & Jahreszeiten!',
        },
      },
    ],
    questions: [
      {
        id: 'sci-1-q1',
        prompt: {
          tr: 'Dünya’nın kendi ekseni etrafındaki bir tam dönme hareketinin sonucunda ne oluşur?',
          en: 'What is caused by one complete rotation of Earth on its axis?',
          de: 'Was entsteht durch eine volle Drehung der Erde um ihre eigene Achse?',
        },
        options: [
          { tr: 'Mevsimler oluşur', en: 'Seasons occur', de: 'Jahreszeiten entstehen' },
          { tr: 'Gece ve gündüz oluşur', en: 'Day and night occur', de: 'Tag und Nacht entstehen' },
          { tr: 'Bir yıl tamamlanır', en: 'One year passes', de: 'Ein Jahr vergeht' },
          { tr: 'Ay tutulması olur', en: 'A lunar eclipse happens', de: 'Eine Mondfinsternis passiert' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Dünya kendi ekseni etrafında 24 saatte döner; Güneş’e dönük taraf gündüz, diğer taraf gece olur.',
          en: 'Earth’s 24-hour spin creates day on the sunlit side and night on the dark side.',
          de: 'Die 24-stündige Drehung erzeugt Tag auf der Sonnenseite und Nacht auf der Schattenseite.',
        },
      },
      {
        id: 'sci-1-q2',
        prompt: {
          tr: 'Milyonlarca yıl önce yaşamış canlıların kayaçlar içinde taşlaşmış kalıntılarına ne ad verilir?',
          en: 'What do we call preserved remains of ancient organisms inside rocks?',
          de: 'Wie nennt man versteinerte Überreste alter Lebewesen in Gesteinen?',
        },
        options: [
          { tr: 'Maden', en: 'Mineral ore', de: 'Erz' },
          { tr: 'Fosil', en: 'Fossil', de: 'Fossil' },
          { tr: 'Çakıl', en: 'Pebble', de: 'Kiesel' },
          { tr: 'Kömür', en: 'Charcoal', de: 'Holzkohle' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Fosil bilimciler (paleontologlar) kayaçlardaki fosilleri inceleyerek geçmiş yaşamı öğrenir.',
          en: 'Fossils are preserved traces or remains of ancient plants and animals.',
          de: 'Fossilien sind versteinerte Spuren früherer Pflanzen und Tiere.',
        },
      },
      {
        id: 'sci-1-q3',
        prompt: {
          tr: 'Dünya’nın Güneş etrafındaki dolanma süresi ne kadardır?',
          en: 'How long does Earth take to revolve once around the Sun?',
          de: 'Wie lange braucht die Erde für einen Umlauf um die Sonne?',
        },
        options: [
          { tr: '24 saat', en: '24 hours', de: '24 Stunden' },
          { tr: '30 gün', en: '30 days', de: '30 Tage' },
          { tr: '365 gün 6 saat', en: '365 days 6 hours', de: '365 Tage 6 Stunden' },
          { tr: '7 gün', en: '7 days', de: '7 Tage' },
        ],
        correctIndex: 2,
        explanation: {
          tr: 'Her 4 yılda bir artan 6 saatler birleşerek 24 saat (1 gün) eder ve Şubat ayı 29 çeker.',
          en: 'The extra 6 hours each year add up to an extra day every 4 years (leap year).',
          de: 'Die 6 Extrastunden ergeben alle 4 Jahre einen Schalttag.',
        },
      },
    ],
  },
  {
    id: 'science-2',
    subjectId: 'science',
    unitNumber: 2,
    type: 'practice',
    title: {
      tr: 'Besinlerimiz ve Sağlıklı Yaşam',
      en: 'Nutrients & Healthy Living',
      de: 'Nährstoffe & Gesunde Ernährung',
    },
    subtitle: {
      tr: 'Karbonhidrat, protein, yağ ve vitaminler',
      en: 'Carbohydrates, proteins, fats & vitamins',
      de: 'Kohlenhydrate, Proteine, Fette & Vitamine',
    },
    xpReward: 45,
    gemReward: 12,
    estimatedMinutes: 6,
    lessonCards: [
      {
        id: 'sci-2-c1',
        title: {
          tr: 'Besin Gruplarının Görevleri',
          en: 'Roles of Nutrient Groups',
          de: 'Aufgaben der Nährstoffe',
        },
        summary: {
          tr: 'Karbonhidratlar birincil enerji kaynağıdır. Proteinler yapıcı-onarıcıdır (büyüme). Vitaminler, su ve mineraller düzenleyicidir.',
          en: 'Carbohydrates supply primary energy. Proteins build and repair body tissues. Vitamins, water, and minerals regulate body functions.',
          de: 'Kohlenhydrate liefern Energie, Proteine helfen beim Wachsen, Vitamine und Wasser regulieren den Körper.',
        },
        example: {
          tr: 'Yumurta, süt ve balık protein bakımından zengindir; büyümemize yardımcı olur.',
          en: 'Eggs, milk, and fish are rich in protein for growth.',
          de: 'Eier, Milch und Fisch sind reich an Proteinen.',
        },
        tip: {
          tr: 'Protein = Yapıcı · Karbonhidrat = Enerji · Vitamin = Koruyucu!',
          en: 'Protein = Builder · Carbs = Fuel · Vitamins = Shield!',
          de: 'Protein = Baustein · Kohlenhydrate = Energie · Vitamine = Schutz!',
        },
      },
    ],
    questions: [
      {
        id: 'sci-2-q1',
        prompt: {
          tr: 'Vücudumuzda öncelikli olarak "yapıcı ve onarıcı" görev üstlenen besin grubu hangisidir?',
          en: 'Which nutrient group primarily builds and repairs body tissues?',
          de: 'Welcher Nährstoff dient hauptsächlich als Baustein für den Körper?',
        },
        options: [
          { tr: 'Karbonhidratlar', en: 'Carbohydrates', de: 'Kohlenhydrate' },
          { tr: 'Proteinler', en: 'Proteins', de: 'Proteine' },
          { tr: 'Yağlar', en: 'Fats', de: 'Fette' },
          { tr: 'Şekerler', en: 'Sugars', de: 'Zucker' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Proteinler kasların gelişmesini ve yaraların iyileşmesini sağlar.',
          en: 'Proteins help muscles grow and repair damaged tissues.',
          de: 'Proteine lassen Muskeln wachsen und helfen bei der Heilung.',
        },
      },
      {
        id: 'sci-2-q2',
        prompt: {
          tr: 'Hastalıklara karşı direncimizi artıran ve düzenleyici olarak görev yapan besin grubu hangisidir?',
          en: 'Which nutrient group boosts immunity and regulates body processes?',
          de: 'Welche Gruppe stärkt das Immunsystem und reguliert den Körper?',
        },
        options: [
          { tr: 'Vitaminler', en: 'Vitamins', de: 'Vitamine' },
          { tr: 'Nişasta', en: 'Starch', de: 'Stärke' },
          { tr: 'Katı yağlar', en: 'Solid fats', de: 'Feste Fette' },
          { tr: 'Tuzlar', en: 'Salts', de: 'Salze' },
        ],
        correctIndex: 0,
        explanation: {
          tr: 'Taze sebze ve meyvelerde bolca bulunan vitaminler bizi hastalıklardan korur.',
          en: 'Vitamins found in fresh fruits and vegetables protect us from illness.',
          de: 'Vitamine in frischem Obst und Gemüse schützen vor Krankheiten.',
        },
      },
    ],
  },
  {
    id: 'science-3',
    subjectId: 'science',
    unitNumber: 3,
    type: 'review',
    title: {
      tr: 'Kuvvetin Etkileri ve Mıknatıslar',
      en: 'Forces & Magnetism',
      de: 'Kräfte & Magnetismus',
    },
    subtitle: {
      tr: 'İtme, çekme, şekil değiştirme ve kutuplar',
      en: 'Push, pull, deformation & magnetic poles',
      de: 'Drücken, Ziehen, Verformung & Pole',
    },
    xpReward: 50,
    gemReward: 15,
    estimatedMinutes: 7,
    lessonCards: [
      {
        id: 'sci-3-c1',
        title: {
          tr: 'Mıknatısların Kutupları',
          en: 'Magnetic Poles',
          de: 'Pole eines Magneten',
        },
        summary: {
          tr: 'Mıknatısın Kuzey (N) ve Güney (S) olmak üzere iki kutbu vardır. Aynı kutuplar birbirini iter, zıt kutuplar birbirini çeker.',
          en: 'Magnets have North (N) and South (S) poles. Like poles repel; opposite poles attract.',
          de: 'Magnete haben Nord- (N) und Südpol (S). Gleiche Pole stoßen sich ab, ungleiche ziehen sich an.',
        },
        example: {
          tr: 'Mıknatıs demir, nikel ve kobaltı çeker; tahta, cam ve plastiği çekmez.',
          en: 'Magnets attract iron, nickel, and cobalt, but not wood, glass, or plastic.',
          de: 'Magnete ziehen Eisen, Nickel und Kobalt an, aber kein Holz oder Plastik.',
        },
        tip: {
          tr: 'Bir mıknatısı ikiye bölsen bile her parça yine N ve S kutuplu yeni bir mıknatıs olur!',
          en: 'Cut a magnet in half and each piece still has both N and S poles!',
          de: 'Teilt man einen Magneten, entstehen zwei neue vollständige Magnete!',
        },
      },
    ],
    questions: [
      {
        id: 'sci-3-q1',
        prompt: {
          tr: 'İki mıknatısın N ve N kutupları birbirine yaklaştırıldığında ne olur?',
          en: 'What happens when the N and N poles of two magnets are brought close together?',
          de: 'Was passiert, wenn sich die Nordpole (N und N) zweier Magnete nähern?',
        },
        options: [
          { tr: 'Birbirlerini çekerler', en: 'They attract each other', de: 'Sie ziehen sich an' },
          { tr: 'Birbirlerini iterler', en: 'They repel each other', de: 'Sie stoßen sich ab' },
          { tr: 'Hiçbir şey olmaz', en: 'Nothing happens', de: 'Nichts passiert' },
          { tr: 'Kutupları kaybolur', en: 'Poles disappear', de: 'Die Pole verschwinden' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Aynı kutuplar (N-N veya S-S) birbirini iter.',
          en: 'Like magnetic poles (N-N or S-S) always repel.',
          de: 'Gleiche Magnetpole (N-N oder S-S) stoßen sich immer ab.',
        },
      },
      {
        id: 'sci-3-q2',
        prompt: {
          tr: 'Aşağıdaki maddelerden hangisini mıknatıs çeker?',
          en: 'Which of the following materials is attracted by a magnet?',
          de: 'Welches Material wird von einem Magneten angezogen?',
        },
        options: [
          { tr: 'Tahta kaşık', en: 'Wooden spoon', de: 'Holzlöffel' },
          { tr: 'Cam bardak', en: 'Glass cup', de: 'Trinkglas' },
          { tr: 'Demir ataş', en: 'Iron paperclip', de: 'Büroklammer aus Eisen' },
          { tr: 'Silgi', en: 'Rubber eraser', de: 'Radiergummi' },
        ],
        correctIndex: 2,
        explanation: {
          tr: 'Demir manyetik bir maddedir ve mıknatıs tarafından çekilir.',
          en: 'Iron is ferromagnetic and is strongly attracted by magnets.',
          de: 'Eisen ist magnetisch und wird angezogen.',
        },
      },
    ],
  },
  {
    id: 'science-4',
    subjectId: 'science',
    unitNumber: 4,
    type: 'boss',
    title: {
      tr: 'Maddenin Özellikleri ve Hal Değişimi',
      en: 'States of Matter & Properties',
      de: 'Zustände der Materie',
    },
    subtitle: {
      tr: 'Ünite Finali · Katı, sıvı, gaz ve kütle-hacim',
      en: 'Unit Boss · Solid, liquid, gas, mass & volume',
      de: 'Einheits-Finale · Fest, flüssig, gasförmig',
    },
    xpReward: 70,
    gemReward: 20,
    estimatedMinutes: 7,
    lessonCards: [
      {
        id: 'sci-4-c1',
        title: {
          tr: 'Kütle ve Hacim',
          en: 'Mass & Volume',
          de: 'Masse & Volumen',
        },
        summary: {
          tr: 'Madde miktarına Kütle denir (kg veya g ile eşit kollu terazide ölçülür). Maddenin boşlukta kapladığı yere Hacim denir (L veya mL).',
          en: 'Mass is the amount of matter (measured in kg/g). Volume is the space matter takes up (measured in L/mL).',
          de: 'Masse ist die Stoffmenge (kg/g). Volumen ist der Raum, den ein Stoff einnimmt (L/mL).',
        },
        example: {
          tr: 'Suya atılan bir taş suyu yükseltir; yükselen miktar taşın hacmini verir.',
          en: 'A stone dropped in water raises the water level by the stone’s volume.',
          de: 'Ein Stein im Wasser lässt den Wasserstand um sein Volumen steigen.',
        },
        tip: {
          tr: 'Kütle = Terazi · Hacim = Dereceli Silindir!',
          en: 'Mass = Scale · Volume = Graduated Cylinder!',
          de: 'Masse = Waage · Volumen = Messzylinder!',
        },
      },
    ],
    questions: [
      {
        id: 'sci-4-q1',
        prompt: {
          tr: 'Buzun ısı alarak sıvı su hâline geçmesine ne ad verilir?',
          en: 'What is the process of solid ice absorbing heat to become liquid water?',
          de: 'Wie nennt man es, wenn Eis durch Wärme zu flüssigem Wasser wird?',
        },
        options: [
          { tr: 'Donma', en: 'Freezing', de: 'Gefrieren' },
          { tr: 'Erime', en: 'Melting', de: 'Schmelzen' },
          { tr: 'Buharlaşma', en: 'Evaporation', de: 'Verdampfen' },
          { tr: 'Yoğuşma', en: 'Condensation', de: 'Kondensieren' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Katı maddenin ısı alarak sıvılaşmasına erime denir.',
          en: 'When a solid absorbs heat and turns into a liquid, it is called melting.',
          de: 'Wenn ein fester Stoff durch Wärme flüssig wird, nennt man das Schmelzen.',
        },
      },
      {
        id: 'sci-4-q2',
        prompt: {
          tr: 'Sıvı maddelerin hacmini ölçmek için hangi birim kullanılır?',
          en: 'Which unit is used to measure the volume of liquids?',
          de: 'Welche Einheit verwendet man für das Volumen von Flüssigkeiten?',
        },
        options: [
          { tr: 'Kilogram (kg)', en: 'Kilogram (kg)', de: 'Kilogramm (kg)' },
          { tr: 'Litre (L)', en: 'Liter (L)', de: 'Liter (L)' },
          { tr: 'Metre (m)', en: 'Meter (m)', de: 'Meter (m)' },
          { tr: 'Gram (g)', en: 'Gram (g)', de: 'Gramm (g)' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Sıvıların hacmi Litre (L) veya Mililitre (mL) ile ölçülür.',
          en: 'Liquid volume is measured in liters (L) or milliliters (mL).',
          de: 'Flüssigkeitsvolumen misst man in Liter (L) oder Milliliter (mL).',
        },
      },
    ],
  },

  // ================= TURKISH =================
  {
    id: 'turkish-1',
    subjectId: 'turkish',
    unitNumber: 1,
    type: 'lesson',
    title: {
      tr: 'Gerçek, Mecaz ve Terim Anlam',
      en: 'Literal, Figurative & Technical Meaning',
      de: 'Wörtliche, bildliche & Fachbedeutung',
    },
    subtitle: {
      tr: 'Sözcükte anlam derinliği',
      en: 'Word meaning nuances',
      de: 'Wortbedeutungen verstehen',
    },
    xpReward: 40,
    gemReward: 10,
    estimatedMinutes: 5,
    lessonCards: [
      {
        id: 'tr-1-c1',
        title: {
          tr: 'Gerçek ve Mecaz Anlam Farkı',
          en: 'Literal vs. Figurative Meaning',
          de: 'Wörtliche vs. bildliche Bedeutung',
        },
        summary: {
          tr: 'Sözcüğün akla ilk gelen anlamı Gerçek Anlam, tamamen farklı bir duygu veya benzetme anlatan yeni anlamı Mecaz Anlamdır.',
          en: 'Literal meaning is the dictionary primary meaning; figurative meaning expresses an image or emotion beyond the literal words.',
          de: 'Die wörtliche Bedeutung ist die Grundbedeutung; die bildliche überträgt das Wort auf Gefühle oder Bilder.',
        },
        example: {
          tr: '"Çay çok sıcak" (Gerçek) · "Bize çok sıcak davrandı" (Mecaz = samimi).',
          en: '"The tea is hot" (Literal) · "She gave us a warm welcome" (Figurative).',
          de: '"Der Tee ist warm" (wörtlich) · "Ein herzlicher/warmer Empfang" (bildlich).',
        },
        tip: {
          tr: 'Bilim, sanat veya spor dalına özel sözcüklere Terim Anlam denir (ör. nota, üçgen, kök).',
          en: 'Domain-specific terms like "triangle" or "musical note" are technical meanings.',
          de: 'Fachwörter wie "Dreieck" oder "Note" haben eine Fachbedeutung.',
        },
      },
    ],
    questions: [
      {
        id: 'tr-1-q1',
        prompt: {
          tr: 'Aşağıdaki cümlelerin hangisinde "kırmak" sözcüğü mecaz anlamda kullanılmıştır?',
          en: 'In which sentence is the word "break" used figuratively?',
          de: 'In welchem Satz wird "brechen/verletzen" bildlich verwendet?',
        },
        options: [
          {
            tr: 'Rüzgâr bahçedeki ince dalı kırdı.',
            en: 'The wind broke the thin branch.',
            de: 'Der Wind brach den dünnen Ast.',
          },
          {
            tr: 'Söylediği sert sözlerle arkadaşının kalbini kırdı.',
            en: 'His harsh words broke his friend’s heart.',
            de: 'Seine harten Worte brachen dem Freund das Herz.',
          },
          {
            tr: 'Fındıkları taşla kırıp kâseye koyduk.',
            en: 'We cracked the hazelnuts with a stone.',
            de: 'Wir knackten die Haselnüsse mit einem Stein.',
          },
          {
            tr: 'Buzdolabındaki cam şişe düşüp kırıldı.',
            en: 'The glass bottle fell and broke.',
            de: 'Die Glasflasche fiel herunter und zerbrach.',
          },
        ],
        correctIndex: 1,
        explanation: {
          tr: '"Kalbini kırmak" üzmek, incitmek anlamında mecazlı bir ifadedir.',
          en: '"Breaking a heart" means hurting someone’s feelings, which is figurative.',
          de: '"Das Herz brechen" bedeutet jemanden traurig machen – eine bildliche Bedeutung.',
        },
      },
      {
        id: 'tr-1-q2',
        prompt: {
          tr: '"Türkçe dersinde eş anlamlı sözcükleri ve ekleri öğrendik." cümlesindeki terim anlamlı sözcük hangisidir?',
          en: 'Which word in "We learned about melodies, notes, and rhythm in music class" is a domain term?',
          de: 'Welches Wort ist im Satz "Im Musikunterricht lernten wir Noten und Takt" ein Fachbegriff?',
        },
        options: [
          { tr: 'Dersinde', en: 'Class', de: 'Unterricht' },
          { tr: 'Ekleri', en: 'Notes', de: 'Noten' },
          { tr: 'Öğrendik', en: 'Learned', de: 'Lernten' },
          { tr: 'Sözcükleri', en: 'About', de: 'Wir' },
        ],
        correctIndex: 1,
        explanation: {
          tr: '"Ek" dil bilgisinde (veya "nota" müzikte) o alana özgü bir terim anlamlı sözcüktür.',
          en: '"Notes" (or "suffixes" in grammar) is a specific technical term for that subject.',
          de: '"Noten" ist ein Fachbegriff aus der Musik.',
        },
      },
    ],
  },
  {
    id: 'turkish-2',
    subjectId: 'turkish',
    unitNumber: 2,
    type: 'practice',
    title: {
      tr: 'Deyimler ve Atasözleri',
      en: 'Idioms & Proverbs',
      de: 'Redewendungen & Sprichwörter',
    },
    subtitle: {
      tr: 'Kültürümüzün özlü ifadeleri',
      en: 'Traditional wisdom & expressions',
      de: 'Volksweisheiten & Ausdrücke',
    },
    xpReward: 45,
    gemReward: 12,
    estimatedMinutes: 6,
    lessonCards: [
      {
        id: 'tr-2-c1',
        title: {
          tr: 'Deyim mi Atasözü mü?',
          en: 'Idiom vs. Proverb',
          de: 'Redewendung vs. Sprichwort',
        },
        summary: {
          tr: 'Atasözleri öğüt verir ve cümle biçimindedir ("Damlaya damlaya göl olur"). Deyimler ise bir durumu anlatır ("Etekleri zil çalmak").',
          en: 'Proverbs give life advice as complete sentences; idioms vividly describe a mood or situation.',
          de: 'Sprichwörter geben Ratschläge als ganzer Satz; Redewendungen beschreiben Situationen bildhaft.',
        },
        example: {
          tr: '"Gözüne girmek" = beğenilmek, sevgi kazanmak (Deyim).',
          en: '"Piece of cake" = very easy (Idiom).',
          de: '"Daumen drücken" = viel Glück wünschen (Redewendung).',
        },
        tip: {
          tr: 'Öğüt veya ders varsa Atasözü, durum tarifi varsa Deyim!',
          en: 'Lesson/advice = Proverb; vivid description = Idiom!',
          de: 'Lebensweisheit = Sprichwort; Beschreibung = Redewendung!',
        },
      },
    ],
    questions: [
      {
        id: 'tr-2-q1',
        prompt: {
          tr: 'Çok sevinmek anlamında kullanılan deyim aşağıdakilerden hangisidir?',
          en: 'Which idiom means "to feel very excited or happy"?',
          de: 'Welche Redewendung bedeutet "sich riesig freuen"?',
        },
        options: [
          { tr: 'Etekleri tutuşmak', en: 'Lose one’s cool', de: 'Den Kopf verlieren' },
          { tr: 'Etekleri zil çalmak', en: 'Over the moon', de: 'Vor Freude in die Luft springen' },
          { tr: 'Kulak asmamak', en: 'Turn a deaf ear', de: 'Auf taube Ohren stoßen' },
          { tr: 'Burnu büyümek', en: 'Get a big head', de: 'Hochnäsig werden' },
        ],
        correctIndex: 1,
        explanation: {
          tr: '"Etekleri zil çalmak" çok sevinmek; "etekleri tutuşmak" ise telaşlanmak demektir.',
          en: '"Over the moon" (etekleri zil çalmak) expresses great joy.',
          de: 'Vor Freude in die Luft springen drückt große Freude aus.',
        },
      },
      {
        id: 'tr-2-q2',
        prompt: {
          tr: '"Sakla samanı, gelir zamanı" atasözü bize hangi konuda öğüt verir?',
          en: 'What lesson does the proverb "A penny saved is a penny earned" teach?',
          de: 'Welchen Rat gibt das Sprichwort "Spare in der Zeit, so hast du in der Not"?',
        },
        options: [
          { tr: 'Aceleci olmak', en: 'Being hasty', de: 'Eilig sein' },
          { tr: 'Tutumlu olmak', en: 'Being thrifty & saving', de: 'Sparsam sein' },
          { tr: 'Çok konuşmak', en: 'Talking too much', de: 'Viel reden' },
          { tr: 'Geç uyumak', en: 'Sleeping late', de: 'Spät schlafen' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Gereksiz harcama yapmayıp eşyaları ve kaynakları biriktirmenin faydasını anlatır.',
          en: 'It encourages saving resources carefully for when we need them.',
          de: 'Es lehrt Sparsamkeit und Vorsorge für spätere Zeiten.',
        },
      },
    ],
  },
  {
    id: 'turkish-3',
    subjectId: 'turkish',
    unitNumber: 3,
    type: 'review',
    title: {
      tr: 'Sözcük Türleri: Ad, Sıfat, Zamir',
      en: 'Parts of Speech: Nouns, Adjectives & Pronouns',
      de: 'Wortarten: Nomen, Adjektive & Pronomen',
    },
    subtitle: {
      tr: 'Varlıkları niteleyen ve yerini tutan sözcükler',
      en: 'Describing and replacing nouns',
      de: 'Nomen beschreiben und ersetzen',
    },
    xpReward: 55,
    gemReward: 15,
    estimatedMinutes: 7,
    lessonCards: [
      {
        id: 'tr-3-c1',
        title: {
          tr: 'Ön Ad (Sıfat) ve Adıl (Zamir)',
          en: 'Adjectives & Pronouns',
          de: 'Adjektive & Pronomen',
        },
        summary: {
          tr: 'Sıfatlar isimlerin önüne gelerek onları renk, şekil, sayı yönünden niteler ("kırmızı elma"). Zamirler ise isimlerin yerini tutar ("ben, sen, o, şu").',
          en: 'Adjectives describe nouns ("red apple"). Pronouns replace nouns ("he, she, they, this").',
          de: 'Adjektive beschreiben Nomen ("roter Apfel"). Pronomen ersetzen Nomen ("ich, du, er, sie").',
        },
        example: {
          tr: '"Üç çalışkan öğrenci" → "Üç" ve "çalışkan" sıfattır. "Onlar ödül aldı" → "Onlar" zamirdir.',
          en: '"Three eager students" → adjectives. "They won a prize" → pronoun.',
          de: '"Drei fleißige Schüler" → Adjektive. "Sie gewannen einen Preis" → Pronomen.',
        },
        tip: {
          tr: 'İsme "Nasıl?", "Hangi?", "Kaç?" sorularını sor; cevabı sıfattır!',
          en: 'Ask "What kind?", "Which?", or "How many?" to spot an adjective!',
          de: 'Frage "Wie?", "Welche?" oder "Wie viele?" für Adjektive!',
        },
      },
    ],
    questions: [
      {
        id: 'tr-3-q1',
        prompt: {
          tr: '"Mavi bisiklet hızlıca yokuştan indi." cümlesinde hangi sözcük sıfattır (ön addır)?',
          en: 'In "The blue bicycle zoomed down the hill", which word is the adjective?',
          de: 'Welches Wort in "Das blaue Fahrrad fuhr den Hügel hinab" ist ein Adjektiv?',
        },
        options: [
          { tr: 'Bisiklet', en: 'Bicycle', de: 'Fahrrad' },
          { tr: 'Mavi', en: 'Blue', de: 'Blaue' },
          { tr: 'Yokuştan', en: 'Hill', de: 'Hügel' },
          { tr: 'İndi', en: 'Zoomed', de: 'Fuhr' },
        ],
        correctIndex: 1,
        explanation: {
          tr: '"Nasıl bisiklet?" → "Mavi bisiklet". Mavi sözcüğü rengi belirttiği için sıfattır.',
          en: '"Blue" describes the noun "bicycle", making it an adjective.',
          de: '"Blaue" beschreibt das Nomen "Fahrrad" und ist ein Adjektiv.',
        },
      },
      {
        id: 'tr-3-q2',
        prompt: {
          tr: '"Onlar yarın kütüphaneye gidecekler." cümlesindeki zamir (adıl) hangisidir?',
          en: 'Which word in "They will visit the library tomorrow" is a pronoun?',
          de: 'Welches Wort in "Sie besuchen morgen die Bibliothek" ist ein Pronomen?',
        },
        options: [
          { tr: 'Yarın', en: 'Tomorrow', de: 'Morgen' },
          { tr: 'Kütüphaneye', en: 'Library', de: 'Bibliothek' },
          { tr: 'Onlar', en: 'They', de: 'Sie' },
          { tr: 'Gidecekler', en: 'Visit', de: 'Besuchen' },
        ],
        correctIndex: 2,
        explanation: {
          tr: '"Onlar" kişi isimlerinin yerini tuttuğu için kişi zamiridir.',
          en: '"They" stands in for people’s names, so it is a pronoun.',
          de: '"Sie" ersetzt Namen von Personen und ist ein Personalpronomen.',
        },
      },
    ],
  },
  {
    id: 'turkish-4',
    subjectId: 'turkish',
    unitNumber: 4,
    type: 'boss',
    title: {
      tr: 'Noktalama İşaretleri ve Yazım',
      en: 'Punctuation & Spelling Mastery',
      de: 'Zeichensetzung & Rechtschreibung',
    },
    subtitle: {
      tr: 'Ünite Finali · Virgül, kesme işareti, soru eki',
      en: 'Unit Boss · Commas, apostrophes & capital letters',
      de: 'Einheits-Finale · Komma, Anführungszeichen',
    },
    xpReward: 70,
    gemReward: 20,
    estimatedMinutes: 6,
    lessonCards: [
      {
        id: 'tr-4-c1',
        title: {
          tr: 'Özel Adlar ve Kesme İşareti',
          en: 'Proper Nouns & Punctuation',
          de: 'Eigennamen & Zeichensetzung',
        },
        summary: {
          tr: 'Özel adlara getirilen çekim ekleri kesme işaretiyle (’) ayrılır. Eş görevli sözcüklerin arasına virgül (,) konur.',
          en: 'Proper nouns always start with a capital letter. Commas separate items in a list.',
          de: 'Eigennamen schreibt man groß. Kommas trennen Aufzählungen.',
        },
        example: {
          tr: 'Ankara’ya giderken çantama defter, kalem ve silgi koydum.',
          en: 'On the trip to Ankara, I packed a notebook, pencil, and eraser.',
          de: 'Für die Reise nach Ankara packte ich Heft, Stift und Radiergummi ein.',
        },
        tip: {
          tr: 'Soru anlamı katan "mı / mi" eki her zaman ayrı yazılır!',
          en: 'Always double-check capital letters at the start of sentences and proper names!',
          de: 'Überprüfe am Satzende immer Punkt, Fragezeichen oder Ausrufezeichen!',
        },
      },
    ],
    questions: [
      {
        id: 'tr-4-q1',
        prompt: {
          tr: 'Aşağıdaki cümlelerin hangisinde yazım yanlışı vardır?',
          en: 'Which sentence has a capitalization or punctuation mistake?',
          de: 'Welcher Satz enthält einen Rechtschreibfehler?',
        },
        options: [
          {
            tr: 'Yarın İzmir’e gideceğiz.',
            en: 'We are going to Izmir tomorrow.',
            de: 'Wir fahren morgen nach Izmir.',
          },
          {
            tr: 'Ödevini zamanında bitirdinmi?',
            en: 'did you finish your homework on time?',
            de: 'hast du deine Hausaufgaben gemacht?',
          },
          {
            tr: 'Atatürk, 1881 yılında doğdu.',
            en: 'Ataturk was born in 1881.',
            de: 'Atatürk wurde 1881 geboren.',
          },
          {
            tr: 'Pazardan elma, armut ve muz aldık.',
            en: 'We bought apples, pears, and bananas.',
            de: 'Wir kauften Äpfel, Birnen und Bananen.',
          },
        ],
        correctIndex: 1,
        explanation: {
          tr: '"Bitirdin mi?" soru eki kendinden önceki sözcükten ayrı yazılmalıdır.',
          en: 'Sentences must always begin with a capital letter.',
          de: 'Satzanfänge werden immer großgeschrieben.',
        },
      },
    ],
  },

  // ================= SOCIAL STUDIES =================
  {
    id: 'social-1',
    subjectId: 'social',
    unitNumber: 1,
    type: 'lesson',
    title: {
      tr: 'Birey ve Toplum · Kimlik ve Empati',
      en: 'Individual & Society · Identity & Empathy',
      de: 'Individuum & Gesellschaft · Empathie',
    },
    subtitle: {
      tr: 'İlgi alanlarımız ve başkalarına saygı',
      en: 'Interests, respect & empathy',
      de: 'Interessen, Respekt & Mitgefühl',
    },
    xpReward: 40,
    gemReward: 10,
    estimatedMinutes: 5,
    lessonCards: [
      {
        id: 'soc-1-c1',
        title: {
          tr: 'Empati Nedir?',
          en: 'What Is Empathy?',
          de: 'Was ist Empathie?',
        },
        summary: {
          tr: 'Empati, kendimizi karşımızdaki kişinin yerine koyarak onun duygularını ve düşüncelerini anlamaya çalışmaktır.',
          en: 'Empathy means stepping into someone else’s shoes to understand how they feel and think.',
          de: 'Empathie bedeutet, sich in die Gefühle und Sichtweise eines anderen Menschen hineinzuversetzen.',
        },
        example: {
          tr: 'Sınıfa yeni gelen ve heyecanlanan bir arkadaşımıza gülümseyip yer göstermek empati kurmaktır.',
          en: 'Welcoming a nervous new classmate with a smile shows empathy.',
          de: 'Einem neuen Mitschüler freundlich zu helfen, zeigt Empathie.',
        },
        tip: {
          tr: 'Her birey farklı ilgi ve yeteneklere sahiptir; farklılıklara saygı toplumu güçlendirir.',
          en: 'Respecting everyone’s unique talents makes our classroom stronger!',
          de: 'Respekt vor Unterschieden macht jede Gemeinschaft stark!',
        },
      },
    ],
    questions: [
      {
        id: 'soc-1-q1',
        prompt: {
          tr: 'Bir kişinin kendisini başkasının yerine koyarak onun duygularını anlamasına ne denir?',
          en: 'Understanding how another person feels by imagining yourself in their situation is called:',
          de: 'Wenn man sich in die Lage eines anderen hineinversetzt, nennt man das:',
        },
        options: [
          { tr: 'Kronoloji', en: 'Chronology', de: 'Chronologie' },
          { tr: 'Empati', en: 'Empathy', de: 'Empathie' },
          { tr: 'Tüketim', en: 'Consumption', de: 'Konsum' },
          { tr: 'İklim', en: 'Climate', de: 'Klima' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Empati, sağlıklı iletişimin ve arkadaşlık ilişkilerinin temelidir.',
          en: 'Empathy helps us understand others’ feelings and build kind friendships.',
          de: 'Empathie ist die Grundlage für ein respektvolles Miteinander.',
        },
      },
    ],
  },
  {
    id: 'social-2',
    subjectId: 'social',
    unitNumber: 2,
    type: 'practice',
    title: {
      tr: 'Kültürümüz ve Millî Mücadele',
      en: 'Cultural Heritage & History',
      de: 'Kulturerbe & Geschichte',
    },
    subtitle: {
      tr: 'Geleneksel oyunlar, bayramlar ve tarihimiz',
      en: 'Traditional games, holidays & history',
      de: 'Traditionen, Feiertage & Geschichte',
    },
    xpReward: 50,
    gemReward: 12,
    estimatedMinutes: 6,
    lessonCards: [
      {
        id: 'soc-2-c1',
        title: {
          tr: 'Millî Kültür Ögelerimiz',
          en: 'Elements of Cultural Heritage',
          de: 'Kulturelles Erbe',
        },
        summary: {
          tr: 'Halk oyunları, geleneksel yemekler, el sanatları, bayramlar ve tarihî eserler bir toplumun ortak kültürel mirasını oluşturur.',
          en: 'Folk dances, traditional dishes, crafts, festivals, and historic landmarks form our shared cultural heritage.',
          de: 'Volkstänze, traditionelle Speisen, Handwerk und Feste bilden unser gemeinsames Kulturerbe.',
        },
        example: {
          tr: '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı tüm dünya çocuklarıyla kutlanan özel bir gündür.',
          en: 'Children’s Day celebrations bring communities together through music and dance.',
          de: 'Feste bringen Familien und Kinder aus aller Welt zusammen.',
        },
        tip: {
          tr: 'Kültürümüzü tanımak geçmişle gelecek arasında köprü kurar.',
          en: 'Preserving cultural heritage connects past generations with the future.',
          de: 'Kultur verbindet Vergangenheit und Zukunft.',
        },
      },
    ],
    questions: [
      {
        id: 'soc-2-q1',
        prompt: {
          tr: 'Aşağıdakilerden hangisi millî kültür ögelerimizden biri değildir?',
          en: 'Which of the following is NOT part of traditional cultural heritage?',
          de: 'Was gehört NICHT zum traditionellen Kulturerbe?',
        },
        options: [
          { tr: 'Halk oyunları', en: 'Folk dances', de: 'Volkstänze' },
          { tr: 'Çinicilik ve halıcılık', en: 'Traditional ceramics & weaving', de: 'Traditionelle Keramik & Weberei' },
          { tr: 'Bilgisayar oyunu konsolları', en: 'Modern video game consoles', de: 'Moderne Spielkonsolen' },
          { tr: 'Geleneksel bayramlar', en: 'Traditional festivals', de: 'Traditionelle Feste' },
        ],
        correctIndex: 2,
        explanation: {
          tr: 'Oyun konsolları modern teknoloji ürünüdür; halk oyunları, el sanatları ve bayramlar kültürel mirasımızdır.',
          en: 'Modern electronics are new technology, whereas folk arts and festivals are cultural heritage.',
          de: 'Spielkonsolen sind moderne Technik, keine alten Traditionen.',
        },
      },
    ],
  },
  {
    id: 'social-3',
    subjectId: 'social',
    unitNumber: 3,
    type: 'review',
    title: {
      tr: 'Yönler, Kroki ve Hava Durumu',
      en: 'Directions, Sketch Maps & Weather',
      de: 'Himmelsrichtungen, Skizzen & Wetter',
    },
    subtitle: {
      tr: 'Ana ve ara yönler, pusula kullanımı',
      en: 'Cardinal & intermediate directions',
      de: 'Kompass & Kartenlesen',
    },
    xpReward: 50,
    gemReward: 15,
    estimatedMinutes: 6,
    lessonCards: [
      {
        id: 'soc-3-c1',
        title: {
          tr: 'Ana Yönler ve Güneş ile Yön Bulma',
          en: 'Cardinal Directions & Using the Sun',
          de: 'Himmelsrichtungen mit der Sonne finden',
        },
        summary: {
          tr: '4 ana yön vardır: Doğu, Batı, Kuzey, Güney. Sabah Güneş’in doğduğu yöne sağ kolumuzu uzatırsak önümüz Kuzey, arkamız Güney olur.',
          en: 'There are 4 cardinal directions: North, South, East, West. Face North and East is to your right, West to your left.',
          de: 'Es gibt 4 Hauptrichtungen: Norden, Süden, Osten, Westen. Schaut man nach Norden, ist Osten rechts.',
        },
        example: {
          tr: 'Kuzey ile Doğu arasındaki ara yöne Kuzeydoğu denir.',
          en: 'Between North and East lies the intermediate direction Northeast.',
          de: 'Zwischen Norden und Osten liegt Nordosten.',
        },
        tip: {
          tr: 'Pusulanın renkli ucu her zaman Kuzey’i gösterir!',
          en: 'A compass needle always points toward Magnetic North!',
          de: 'Die farbige Kompassnadel zeigt immer nach Norden!',
        },
      },
    ],
    questions: [
      {
        id: 'soc-3-q1',
        prompt: {
          tr: 'Sabah sağ kolumuzu Güneş’in doğduğu yöne (Doğu) uzatırsak sol kolumuz hangi yönü gösterir?',
          en: 'If your right arm points East toward the rising Sun, which direction does your left arm point?',
          de: 'Wenn dein rechter Arm nach Osten zeigt, wohin zeigt dein linker Arm?',
        },
        options: [
          { tr: 'Kuzey', en: 'North', de: 'Norden' },
          { tr: 'Güney', en: 'South', de: 'Süden' },
          { tr: 'Batı', en: 'West', de: 'Westen' },
          { tr: 'Kuzeybatı', en: 'Northwest', de: 'Nordwesten' },
        ],
        correctIndex: 2,
        explanation: {
          tr: 'Doğu’nun tam karşısı Batı yönüdür.',
          en: 'West is directly opposite East.',
          de: 'Westen liegt genau gegenüber von Osten.',
        },
      },
    ],
  },
  {
    id: 'social-4',
    subjectId: 'social',
    unitNumber: 4,
    type: 'boss',
    title: {
      tr: 'İstek, İhtiyaç ve Bilinçli Tüketim',
      en: 'Needs, Wants & Smart Budgeting',
      de: 'Bedürfnisse, Wünsche & Sparsamkeit',
    },
    subtitle: {
      tr: 'Ünite Finali · Bütçe ve kaynak tasarrufu',
      en: 'Unit Boss · Budgeting & saving resources',
      de: 'Einheits-Finale · Budget & Nachhaltigkeit',
    },
    xpReward: 70,
    gemReward: 20,
    estimatedMinutes: 6,
    lessonCards: [
      {
        id: 'soc-4-c1',
        title: {
          tr: 'İhtiyaç ve İstek Ayrımı',
          en: 'Needs vs. Wants',
          de: 'Bedürfnisse vs. Wünsche',
        },
        summary: {
          tr: 'Yaşamımızı sürdürmek için zorunlu olanlar İhtiyaçtır (su, beslenme, barınma, giyim). Olmasa da yaşayabildiklerimiz İstektir (oyuncak, çikolata).',
          en: 'Needs are essential for life and health (water, food, shelter). Wants are nice extras (toys, candy).',
          de: 'Bedürfnisse sind lebenswichtig (Wasser, Nahrung, Kleidung). Wünsche sind schöne Extras (Spielzeug).',
        },
        example: {
          tr: 'Alışverişte önce ihtiyaçlarımızı almalı, artan bütçeden tasarruf etmeliyiz.',
          en: 'Always prioritize needs first when planning a family budget.',
          de: 'Kaufe zuerst das Notwendige und spare einen Teil des Geldes.',
        },
        tip: {
          tr: 'Bilinçli tüketici fiş alır, son kullanma tarihine bakar ve TSE damgasını kontrol eder!',
          en: 'Smart shoppers check expiration dates, quality seals, and receipts!',
          de: 'Kluge Käufer achten auf das Haltbarkeitsdatum und Qualitätssiegel!',
        },
      },
    ],
    questions: [
      {
        id: 'soc-4-q1',
        prompt: {
          tr: 'Aşağıdakilerden hangisi temel bir "ihtiyaç"tır?',
          en: 'Which of the following is a basic "need"?',
          de: 'Was zählt zu den Grundbedürfnissen?',
        },
        options: [
          { tr: 'Uzaktan kumandalı araba', en: 'Remote-control car', de: 'Ferngesteuertes Auto' },
          { tr: 'Kışlık sıcak bir mont', en: 'A warm winter coat', de: 'Ein warmer Wintermantel' },
          { tr: 'Dondurma', en: 'Ice cream cone', de: 'Eis am Stiel' },
          { tr: 'Çıkartma albümü', en: 'Sticker album', de: 'Stickeralbum' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Soğuktan korunmak için giyim temel bir ihtiyaçtır; diğerleri istektir.',
          en: 'Warm clothing protects health and is a basic need; the others are wants.',
          de: 'Kleidung schützt vor Kälte und ist ein Grundbedürfnis.',
        },
      },
    ],
  },

  // ================= ENGLISH =================
  {
    id: 'english-1',
    subjectId: 'english',
    unitNumber: 1,
    type: 'lesson',
    title: {
      tr: 'Classroom Rules & Polite Requests',
      en: 'Classroom Rules & Polite Requests',
      de: 'Klassenregeln & höfliche Bitten',
    },
    subtitle: {
      tr: 'May I...? ve sınıf içi yönergeler',
      en: 'May I...? & classroom commands',
      de: 'May I...? & Anweisungen',
    },
    xpReward: 40,
    gemReward: 10,
    estimatedMinutes: 5,
    lessonCards: [
      {
        id: 'eng-1-c1',
        title: {
          tr: 'Kibar İzin İsteme Kalıpları',
          en: 'Polite Permission Phrases',
          de: 'Höflich um Erlaubnis fragen',
        },
        summary: {
          tr: 'İngilizcede nazikçe izin isterken "May I ...?" kalıbını kullanırız. Cevap verirken "Yes, you may" veya "Sorry, not right now" deriz.',
          en: 'Use "May I ...?" to ask politely in class. Examples: "May I come in?", "May I open the window?"',
          de: 'Mit "May I ...?" fragt man höflich nach Erlaubnis: "May I come in?"',
        },
        example: {
          tr: '"May I borrow your pencil, please?" → "Sure, here you are!"',
          en: '"May I borrow your pencil, please?" → "Sure, here you are!"',
          de: '"May I borrow your pencil, please?" → "Sure, here you are!"',
        },
        tip: {
          tr: 'Cümlenin sonuna "please" eklemek her zaman puan kazandırır!',
          en: 'Adding "please" makes every classroom request shine!',
          de: 'Ein "please" macht jede Bitte besonders höflich!',
        },
      },
    ],
    questions: [
      {
        id: 'eng-1-q1',
        prompt: {
          tr: 'Arkadaşından kalemini ödünç istemek için hangisini söylersin?',
          en: 'Which sentence asks politely to borrow a friend’s pencil?',
          de: 'Wie fragst du höflich nach dem Bleistift eines Freundes?',
        },
        options: [
          { tr: 'Clean the board!', en: 'Clean the board!', de: 'Clean the board!' },
          { tr: 'May I take your pencil, please?', en: 'May I take your pencil, please?', de: 'May I take your pencil, please?' },
          { tr: 'Turn off the light!', en: 'Turn off the light!', de: 'Turn off the light!' },
          { tr: 'Sit down now!', en: 'Sit down now!', de: 'Sit down now!' },
        ],
        correctIndex: 1,
        explanation: {
          tr: '"May I take your pencil, please?" nazik bir izin/ödünç isteme cümlesidir.',
          en: '"May I take your pencil, please?" is the polite request.',
          de: '"May I take your pencil, please?" ist eine höfliche Bitte.',
        },
      },
    ],
  },
  {
    id: 'english-2',
    subjectId: 'english',
    unitNumber: 2,
    type: 'practice',
    title: {
      tr: 'Countries & Nationalities',
      en: 'Countries & Nationalities',
      de: 'Länder & Nationalitäten',
    },
    subtitle: {
      tr: 'Where are you from? · Ülkeler ve milletler',
      en: 'Where are you from? & world flags',
      de: 'Where are you from? & Herkunft',
    },
    xpReward: 45,
    gemReward: 12,
    estimatedMinutes: 5,
    lessonCards: [
      {
        id: 'eng-2-c1',
        title: {
          tr: 'Ülke ve Millet İfadeleri',
          en: 'Country vs. Nationality',
          de: 'Land vs. Nationalität',
        },
        summary: {
          tr: '"Where are you from?" sorusuna ülke ile "I am from Türkiye" veya millet ile "I am Turkish" şeklinde cevap veririz.',
          en: 'Answer "Where are you from?" with a country ("I am from Germany") or nationality ("I am German").',
          de: 'Antworte mit Land ("I am from Germany") oder Nationalität ("I am German").',
        },
        example: {
          tr: 'Japan → Japanese · France → French · Spain → Spanish',
          en: 'Japan → Japanese · France → French · Spain → Spanish',
          de: 'Japan → Japanese · France → French · Spain → Spanish',
        },
        tip: {
          tr: '"from" varsa Ülke adı, "from" yoksa Millet adı gelir!',
          en: 'With "from", use the Country; without "from", use the Nationality!',
          de: 'Mit "from" steht das Land, ohne "from" die Nationalität!',
        },
      },
    ],
    questions: [
      {
        id: 'eng-2-q1',
        prompt: {
          tr: '"Where is Kenji from?" — "He is from Japan. He is _______."',
          en: '"Where is Kenji from?" — "He is from Japan. He is _______."',
          de: '"Where is Kenji from?" — "He is from Japan. He is _______."',
        },
        options: [
          { tr: 'Japan', en: 'Japan', de: 'Japan' },
          { tr: 'Japanese', en: 'Japanese', de: 'Japanese' },
          { tr: 'German', en: 'German', de: 'German' },
          { tr: 'Italian', en: 'Italian', de: 'Italian' },
        ],
        correctIndex: 1,
        explanation: {
          tr: 'Boşluktan önce "from" olmadığı için millet adı olan "Japanese" kullanılır.',
          en: 'Without "from", we use the nationality "Japanese".',
          de: 'Ohne "from" verwendet man die Nationalität "Japanese".',
        },
      },
    ],
  },
  {
    id: 'english-3',
    subjectId: 'english',
    unitNumber: 3,
    type: 'review',
    title: {
      tr: 'Free Time Activities & Likes',
      en: 'Free Time Activities & Likes',
      de: 'Freizeitaktivitäten & Vorlieben',
    },
    subtitle: {
      tr: 'I like / I don’t like + -ing',
      en: 'Expressing hobbies & preferences',
      de: 'Hobbys ausdrücken',
    },
    xpReward: 50,
    gemReward: 15,
    estimatedMinutes: 6,
    lessonCards: [
      {
        id: 'eng-3-c1',
        title: {
          tr: 'Sevdiğimiz Etkinlikleri Anlatma',
          en: 'Talking About Hobbies',
          de: 'Über Hobbys sprechen',
        },
        summary: {
          tr: 'Sevdiğimiz şeyleri "I like riding a bike", sevmediklerimizi "I dislike swimming" kalıplarıyla ifade ederiz.',
          en: 'Use "I like + verb-ing" for hobbies you enjoy, e.g., "I like reading comics" or "I like playing chess".',
          de: 'Nutze "I like + Verb-ing" für Hobbys, z.B. "I like playing chess".',
        },
        example: {
          tr: '"Do you like drawing pictures?" → "Yes, I do!"',
          en: '"Do you like drawing pictures?" → "Yes, I do!"',
          de: '"Do you like drawing pictures?" → "Yes, I do!"',
        },
        tip: {
          tr: 'like / love / dislike kelimelerinden sonra fiile "-ing" eklemeyi unutma!',
          en: 'Remember to add "-ing" to the action word after "like"!',
          de: 'Vergiss das "-ing" am Verb nach "like" nicht!',
        },
      },
    ],
    questions: [
      {
        id: 'eng-3-q1',
        prompt: {
          tr: 'Boşluğu doğru ifadeyle tamamla: "I like _______ books in my free time."',
          en: 'Complete the sentence: "I like _______ books in my free time."',
          de: 'Ergänze den Satz: "I like _______ books in my free time."',
        },
        options: [
          { tr: 'read', en: 'read', de: 'read' },
          { tr: 'reading', en: 'reading', de: 'reading' },
          { tr: 'reads', en: 'reads', de: 'reads' },
          { tr: 'to reads', en: 'to reads', de: 'to reads' },
        ],
        correctIndex: 1,
        explanation: {
          tr: '"like" fiilinden sonra gelen etkinlik "-ing" eki alır: reading.',
          en: 'After "like", activities take the "-ing" form: reading.',
          de: 'Nach "like" steht die -ing-Form: reading.',
        },
      },
    ],
  },
  {
    id: 'english-4',
    subjectId: 'english',
    unitNumber: 4,
    type: 'boss',
    title: {
      tr: 'My Day · Telling the Time',
      en: 'My Day · Telling the Time',
      de: 'Mein Tag · Uhrzeiten auf Englisch',
    },
    subtitle: {
      tr: 'Ünite Finali · Günlük rutin ve saatler',
      en: 'Unit Boss · Daily routines & clock times',
      de: 'Einheits-Finale · Tagesablauf & Uhrzeit',
    },
    xpReward: 70,
    gemReward: 20,
    estimatedMinutes: 6,
    lessonCards: [
      {
        id: 'eng-4-c1',
        title: {
          tr: 'Saatleri Söyleme ve Günlük Rutin',
          en: 'Daily Routines & Clock Times',
          de: 'Tagesablauf & Uhrzeiten',
        },
        summary: {
          tr: '"What time do you wake up?" sorusuna "I wake up at seven o’clock" (Saat 7’de uyanırım) şeklinde yanıt veririz.',
          en: 'Use "at" before clock times: "I go to school at eight o’clock."',
          de: 'Vor Uhrzeiten steht "at": "I go to school at eight o’clock."',
        },
        example: {
          tr: 'in the morning (sabah) · in the afternoon (öğleden sonra) · at night (gece)',
          en: 'in the morning · in the afternoon · at night',
          de: 'in the morning · in the afternoon · at night',
        },
        tip: {
          tr: 'Tam saatlerde "o’clock", saatlerden önce ise her zaman "at" kullanılır!',
          en: 'Always pair clock times with "at"!',
          de: 'Uhrzeiten stehen immer mit "at"!',
        },
      },
    ],
    questions: [
      {
        id: 'eng-4-q1',
        prompt: {
          tr: '"I brush my teeth and have breakfast _______." cümlesini en uygun hangisi tamamlar?',
          en: 'Complete: "I brush my teeth and have breakfast _______."',
          de: 'Was passt: "I brush my teeth and have breakfast _______."',
        },
        options: [
          { tr: 'in the morning', en: 'in the morning', de: 'in the morning' },
          { tr: 'at night', en: 'at night', de: 'at night' },
          { tr: 'under the desk', en: 'under the desk', de: 'under the desk' },
          { tr: 'in the afternoon', en: 'in the afternoon', de: 'in the afternoon' },
        ],
        correctIndex: 0,
        explanation: {
          tr: 'Kahvaltı (breakfast) sabah yapılır: "in the morning".',
          en: 'Breakfast takes place "in the morning".',
          de: 'Frühstück (breakfast) isst man "in the morning".',
        },
      },
    ],
  },
];

export const BADGES: BadgeDef[] = [
  {
    id: 'first_step',
    title: { tr: 'İlk Adım Kaşifi', en: 'First Step Explorer', de: 'Erster Schritt' },
    description: {
      tr: 'İlk ünite testini başarıyla tamamladın.',
      en: 'Completed your very first unit quiz.',
      de: 'Deinen ersten Einheitstest erfolgreich abgeschlossen.',
    },
    criteria: { tr: '1 ünite tamamla', en: 'Complete 1 unit', de: '1 Einheit abschließen' },
    iconName: 'compass',
    xpBonus: 25,
  },
  {
    id: 'perfect_score',
    title: { tr: 'Kusursuz Nişancı', en: 'Perfect Accuracy', de: 'Perfekte Genauigkeit' },
    description: {
      tr: 'Bir testi %100 doğru yanıtla bitirdin.',
      en: 'Finished a quiz with 100% accuracy.',
      de: 'Einen Test mit 100 % Genauigkeit beendet.',
    },
    criteria: { tr: 'Bir testte %100 al', en: 'Score 100% on any quiz', de: '100 % in einem Test' },
    iconName: 'star',
    xpBonus: 40,
  },
  {
    id: 'streak_master',
    title: { tr: 'Azimli Öğrenci', en: 'Streak Keeper', de: 'Serien-Meister' },
    description: {
      tr: '5 gün üst üste düzenli çalışma serisi yakaladın.',
      en: 'Maintained a 5-day study streak.',
      de: 'Eine 5-Tage-Lernserie gehalten.',
    },
    criteria: { tr: '5 günlük seri', en: '5-day streak', de: '5-Tage-Serie' },
    iconName: 'flame',
    xpBonus: 50,
  },
  {
    id: 'combo_hero',
    title: { tr: 'Kombo Yıldızı', en: 'Combo Champion', de: 'Kombo-Held' },
    description: {
      tr: 'Art arda en az 4 soruyu hatasız yanıtladın.',
      en: 'Answered 4 questions in a row without mistakes.',
      de: '4 Fragen hintereinander richtig beantwortet.',
    },
    criteria: { tr: '4x kombo yap', en: 'Reach 4x combo', de: '4x Kombo erreichen' },
    iconName: 'zap',
    xpBonus: 35,
  },
  {
    id: 'math_ace',
    title: { tr: 'Matematik Ustası', en: 'Math Ace', de: 'Mathe-Ass' },
    description: {
      tr: 'Matematik dersinde en az 2 üniteyi tamamladın.',
      en: 'Completed at least 2 Mathematics units.',
      de: 'Mindestens 2 Mathe-Einheiten abgeschlossen.',
    },
    criteria: { tr: '2 Matematik ünitesi', en: '2 Math units', de: '2 Mathe-Einheiten' },
    iconName: 'trophy',
    xpBonus: 60,
  },
  {
    id: 'multi_subject',
    title: { tr: 'Çok Yönlü Bilgin', en: 'All-Rounder Scholar', de: 'Allround-Talent' },
    description: {
      tr: 'En az 3 farklı dersten ünite tamamladın.',
      en: 'Completed units across 3 different subjects.',
      de: 'Einheiten in 3 verschiedenen Fächern gelöst.',
    },
    criteria: { tr: '3 farklı ders', en: '3 different subjects', de: '3 verschiedene Fächer' },
    iconName: 'book',
    xpBonus: 70,
  },
];

export const SHOP_ITEMS: ShopItem[] = [
  // Bases (15 Animal Companions from PNG turnaround sheets)
  { id: 'base-cat', category: 'base', value: 'cat', name: { tr: 'Kedi', en: 'Tabby Cat', de: 'Kätzchen' }, cost: 0 },
  { id: 'base-dog', category: 'base', value: 'dog', name: { tr: 'Köpek', en: 'Golden Puppy', de: 'Welpe' }, cost: 15 },
  { id: 'base-horse', category: 'base', value: 'horse', name: { tr: 'At', en: 'Pony', de: 'Pony' }, cost: 20 },
  { id: 'base-cow', category: 'base', value: 'cow', name: { tr: 'İnek', en: 'Little Cow', de: 'Kälbchen' }, cost: 20 },
  { id: 'base-sheep', category: 'base', value: 'sheep', name: { tr: 'Koyun', en: 'Fluffy Lamb', de: 'Lämmchen' }, cost: 20 },
  { id: 'base-lion', category: 'base', value: 'lion', name: { tr: 'Aslan', en: 'Lion Cub', de: 'Löwenjunges' }, cost: 25 },
  { id: 'base-elephant', category: 'base', value: 'elephant', name: { tr: 'Fil', en: 'Baby Elephant', de: 'Elefant' }, cost: 25 },
  { id: 'base-giraffe', category: 'base', value: 'giraffe', name: { tr: 'Zürafa', en: 'Baby Giraffe', de: 'Giraffe' }, cost: 25 },
  { id: 'base-bear', category: 'base', value: 'bear', name: { tr: 'Ayı', en: 'Teddy Bear', de: 'Bärchen' }, cost: 25 },
  { id: 'base-wolf', category: 'base', value: 'wolf', name: { tr: 'Kurt', en: 'Wolf Pup', de: 'Wolfswelpe' }, cost: 30 },
  { id: 'base-fox', category: 'base', value: 'fox', name: { tr: 'Tilki', en: 'Red Fox', de: 'Fuchs' }, cost: 30 },
  { id: 'base-rabbit', category: 'base', value: 'rabbit', name: { tr: 'Tavşan', en: 'Bunny', de: 'Häschen' }, cost: 20 },
  { id: 'base-eagle', category: 'base', value: 'eagle', name: { tr: 'Kartal', en: 'Baby Eagle', de: 'Adlerküken' }, cost: 35 },
  { id: 'base-penguin', category: 'base', value: 'penguin', name: { tr: 'Penguen', en: 'Penguin', de: 'Pinguin' }, cost: 30 },
  { id: 'base-turtle', category: 'base', value: 'turtle', name: { tr: 'Kaplumbağa', en: 'Little Turtle', de: 'Schildkröte' }, cost: 35 },

  // Costumes
  { id: 'costume-none', category: 'costume', value: 'none', name: { tr: 'Günlük Kıyafet', en: 'Everyday Look', de: 'Alltagslook' }, cost: 0 },
  { id: 'costume-athlete', category: 'costume', value: 'athlete', name: { tr: 'Şampiyon Forması', en: 'Champion Jersey', de: 'Sporttrikot' }, cost: 20 },
  { id: 'costume-scientist', category: 'costume', value: 'scientist', name: { tr: 'Bilim İnsanı Önlüğü', en: 'Scientist Coat', de: 'Forscherkittel' }, cost: 30 },
  { id: 'costume-superhero', category: 'costume', value: 'superhero', name: { tr: 'Süper Kahraman Zırhı', en: 'Superhero Suit', de: 'Superhelden-Anzug' }, cost: 35 },
  { id: 'costume-astronaut', category: 'costume', value: 'astronaut', name: { tr: 'Uzay Kâşifi Kıyafeti', en: 'Astronaut Suit', de: 'Astronautenanzug' }, cost: 45 },
  { id: 'costume-wizard', category: 'costume', value: 'wizard', name: { tr: 'Yıldızlı Bilgin Cübbesi', en: 'Star Scholar Robe', de: 'Sternen-Robe' }, cost: 50 },

  // Accessories
  { id: 'acc-none', category: 'accessory', value: 'none', name: { tr: 'Aksesuar Yok', en: 'None', de: 'Ohne' }, cost: 0 },
  { id: 'acc-glasses', category: 'accessory', value: 'glasses', name: { tr: 'Kaşif Gözlüğü', en: 'Scholar Glasses', de: 'Forscherbrille' }, cost: 0 },
  { id: 'acc-grad_cap', category: 'accessory', value: 'grad_cap', name: { tr: 'Başarı Kepi', en: 'Scholar Cap', de: 'Doktorhut' }, cost: 20 },
  { id: 'acc-explorer_hat', category: 'accessory', value: 'explorer_hat', name: { tr: 'Macera Şapkası', en: 'Explorer Hat', de: 'Entdeckerhut' }, cost: 25 },
  { id: 'acc-headphones', category: 'accessory', value: 'headphones', name: { tr: 'Odak Kulaklığı', en: 'Focus Headphones', de: 'Fokus-Kopfhörer' }, cost: 30 },
  { id: 'acc-cape', category: 'accessory', value: 'cape', name: { tr: 'Süper Pelerin', en: 'Hero Cape', de: 'Helden-Umhang' }, cost: 40 },

  // Themes
  { id: 'theme-emerald', category: 'theme', value: 'emerald', name: { tr: 'Orman Yeşili', en: 'Emerald Grove', de: 'Smaragdgrün' }, cost: 0 },
  { id: 'theme-cobalt', category: 'theme', value: 'cobalt', name: { tr: 'Gökyüzü Mavisi', en: 'Sky Cobalt', de: 'Himmelblau' }, cost: 15 },
  { id: 'theme-amber', category: 'theme', value: 'amber', name: { tr: 'Güneş Altını', en: 'Solar Amber', de: 'Sonnengold' }, cost: 20 },
  { id: 'theme-rose', category: 'theme', value: 'rose', name: { tr: 'Mercan Enerjisi', en: 'Coral Energy', de: 'Koralle' }, cost: 25 },
];
