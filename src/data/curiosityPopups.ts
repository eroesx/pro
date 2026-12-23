import type { LocalizedText, SubjectId } from '../types';

export interface CuriosityPopupQuestion {
  id: string;
  subjectId: SubjectId;
  gemReward: number;
  intro: LocalizedText;
  question: LocalizedText;
  options: [LocalizedText, LocalizedText, LocalizedText];
  correctIndex: number;
  funFact: LocalizedText;
}

export const CURIOSITY_POPUPS: CuriosityPopupQuestion[] = [
  {
    id: 'pop-venus',
    subjectId: 'science',
    gemReward: 8,
    intro: {
      tr: 'Uzaya bakarken aklıma harika bir soru takıldı! Bilirsen elmaslar senin!',
      en: 'Looking at the stars gave me a fun question! Answer right to earn gems!',
      de: 'Beim Blick in den Himmel fiel mir eine Frage ein! Rate mit für Edelsteine!',
    },
    question: {
      tr: 'Güneş sistemindeki gezegenlerin neredeyse tamamı batıdan doğuya dönerken, saat yönünde (ters yöne) dönen ilginç gezegen hangisidir?',
      en: 'While most planets spin west-to-east, which planet spins backwards (clockwise)?',
      de: 'Welcher Planet dreht sich genau andersherum als fast alle anderen Planeten?',
    },
    options: [
      { tr: 'Venüs', en: 'Venus', de: 'Venus' },
      { tr: 'Mars', en: 'Mars', de: 'Mars' },
      { tr: 'Jüpiter', en: 'Jupiter', de: 'Jupiter' },
    ],
    correctIndex: 0,
    funFact: {
      tr: 'Doğru! Venüs kendi ekseni etrafında ters yönde döner, bu yüzden Venüs’te Güneş batıdan doğar!',
      en: 'Spot on! Venus spins backwards, so the Sun actually rises in the west there!',
      de: 'Richtig! Auf der Venus geht die Sonne im Westen auf!',
    },
  },
  {
    id: 'pop-lightning',
    subjectId: 'science',
    gemReward: 8,
    intro: {
      tr: 'Küçük bir doğa bilmecesi getirdim! Tahmin etmeye hazır mısın?',
      en: 'I brought a quick nature riddle! Ready to guess?',
      de: 'Ich habe ein Naturrätsel für dich! Bist du bereit?',
    },
    question: {
      tr: 'Hangisinin sıcaklığı daha yüksektir: Bir yıldırım şimşeği mi, yoksa Güneş’in yüzeyi mi?',
      en: 'Which one is hotter: a bolt of lightning or the surface of the Sun?',
      de: 'Was ist heißer: ein Blitz oder die Oberfläche der Sonne?',
    },
    options: [
      { tr: 'Güneş’in yüzeyi', en: 'Surface of the Sun', de: 'Sonnenoberfläche' },
      { tr: 'Yıldırım (şimşek)', en: 'A bolt of lightning', de: 'Ein Blitz' },
      { tr: 'İkisi aynı sıcaklıktadır', en: 'Both are the same', de: 'Beide gleich heiß' },
    ],
    correctIndex: 1,
    funFact: {
      tr: 'İnanılmaz ama gerçek! Yıldırım yaklaşık 30.000 °C’ye ulaşır; bu Güneş’in yüzeyinden (~5.500 °C) yaklaşık 5 kat daha sıcaktır!',
      en: 'Amazingly, lightning reaches ~30,000 °C—around 5 times hotter than the Sun’s surface!',
      de: 'Unglaublich! Ein Blitz wird rund 30.000 °C heiß – 5-mal heißer als die Sonnenoberfläche!',
    },
  },
  {
    id: 'pop-clock-angle',
    subjectId: 'math',
    gemReward: 6,
    intro: {
      tr: 'Saatime bakarken aklıma süper bir matematik bilmecesi geldi!',
      en: 'Looking at the clock gave me a super math puzzle!',
      de: 'Beim Blick auf die Uhr fiel mir ein tolles Mathe-Rätsel ein!',
    },
    question: {
      tr: 'Saat tam 12:00 iken yelkovan tam 90 derecelik bir dik açı döndüğünde saat kaçı gösterir?',
      en: 'At 12:00, if the minute hand turns through a 90° right angle, what time is it?',
      de: 'Es ist 12:00 Uhr. Wie spät ist es, wenn der Minutenzeiger genau 90° weiterwandert?',
    },
    options: [
      { tr: '12:15', en: '12:15', de: '12:15' },
      { tr: '12:30', en: '12:30', de: '12:30' },
      { tr: '12:45', en: '12:45', de: '12:45' },
    ],
    correctIndex: 0,
    funFact: {
      tr: 'Harikasın! Tam daire 360° olduğundan 90° çeyrek turdur; 60 dakikanın çeyreği de 15 dakikadır!',
      en: 'Awesome! 90° is one quarter of a 360° circle, and a quarter of an hour is 15 minutes!',
      de: 'Klasse! 90° sind ein Viertel von 360° – also genau 15 Minuten!',
    },
  },
  {
    id: 'pop-honeybee',
    subjectId: 'science',
    gemReward: 7,
    intro: {
      tr: 'Bahçedeki arıları izlerken şaşırtıcı bir şey öğrendim!',
      en: 'Watching bees in the garden taught me an amazing fact!',
      de: 'Beim Beobachten der Bienen habe ich etwas Erstaunliches gelernt!',
    },
    question: {
      tr: 'Bir çay kaşığı bal yapabilmek için arılar yaklaşık kaç çiçeğe konar?',
      en: 'About how many flowers do bees visit to make just one teaspoon of honey?',
      de: 'Wie viele Blüten besuchen Bienen ungefähr für einen einzigen Teelöffel Honig?',
    },
    options: [
      { tr: 'Yaklaşık 20 çiçek', en: 'About 20 flowers', de: 'Etwa 20 Blüten' },
      { tr: 'Yaklaşık 200 çiçek', en: 'About 200 flowers', de: 'Etwa 200 Blüten' },
      { tr: 'Yaklaşık 2.000 çiçek', en: 'About 2,000 flowers', de: 'Etwa 2.000 Blüten' },
    ],
    correctIndex: 2,
    funFact: {
      tr: 'Tam 2.000 çiçek! Tek bir arı ömrü boyunca yalnızca bir çay kaşığının yaklaşık on ikide biri kadar bal üretebilir.',
      en: 'Around 2,000 flowers! Every spoonful takes teamwork from dozens of hard-working bees.',
      de: 'Rund 2.000 Blüten! Honig entsteht durch echte Teamarbeit.',
    },
  },
  {
    id: 'pop-fraction-cake',
    subjectId: 'math',
    gemReward: 6,
    intro: {
      tr: 'Mutfağa uğradım, önüme iki farklı pizza çıktı! Hangisi daha büyük sence?',
      en: 'Two pizzas are on the table! Which slice is bigger?',
      de: 'Zwei Pizzen stehen auf dem Tisch! Welches Stück ist größer?',
    },
    question: {
      tr: 'Aynı büyüklükteki iki pizzadan birinin 1/3’ü mü daha büyüktür, yoksa 1/6’sı mı?',
      en: 'From two identical pizzas, which piece is larger: 1/3 or 1/6?',
      de: 'Was ist mehr von derselben Pizza: 1/3 oder 1/6?',
    },
    options: [
      { tr: '1/3 daha büyüktür', en: '1/3 is larger', de: '1/3 ist größer' },
      { tr: '1/6 daha büyüktür', en: '1/6 is larger', de: '1/6 ist größer' },
      { tr: 'İkisi de eşittir', en: 'They are equal', de: 'Beide sind gleich' },
    ],
    correctIndex: 0,
    funFact: {
      tr: 'Süper! Bir pizzayı ne kadar az parçaya bölersen her bir dilim o kadar büyük olur: 1/3, 1/6’nın iki katıdır!',
      en: 'Great thinking! Fewer slices mean bigger pieces—1/3 is twice as large as 1/6!',
      de: 'Genau! Je weniger Teile, desto größer jedes Stück: 1/3 ist doppelt so groß wie 1/6!',
    },
  },
  {
    id: 'pop-octopus',
    subjectId: 'science',
    gemReward: 8,
    intro: {
      tr: 'Okyanusların derinliklerinden şaşırtıcı bir soru getirdim!',
      en: 'Here is a surprising question from the deep ocean!',
      de: 'Eine überraschende Frage aus den Tiefen des Ozeans!',
    },
    question: {
      tr: 'Deniz canlısı ahtapotların vücudunda kaç tane kalp bulunur?',
      en: 'How many hearts does an octopus have?',
      de: 'Wie viele Herzen hat ein Oktopus?',
    },
    options: [
      { tr: '1 kalp', en: '1 heart', de: '1 Herz' },
      { tr: '3 kalp', en: '3 hearts', de: '3 Herzen' },
      { tr: '8 kalp', en: '8 hearts', de: '8 Herzen' },
    ],
    correctIndex: 1,
    funFact: {
      tr: 'Doğru bildin! Ahtapotların 3 kalbi vardır: ikisi solungaçlara, biri tüm vücuda kan pompalar!',
      en: 'Correct! Octopuses have 3 hearts—two pump blood to the gills and one to the body!',
      de: 'Stimmt! Ein Oktopus hat tatsächlich 3 Herzen!',
    },
  },
  {
    id: 'pop-compass-north',
    subjectId: 'social',
    gemReward: 7,
    intro: {
      tr: 'Kaşif pusulanı çıkar! Doğada yönümüzü nasıl buluruz?',
      en: 'Grab your explorer compass! How do we find North in nature?',
      de: 'Hol deinen Kompass raus! Wie finden wir Norden in der Natur?',
    },
    question: {
      tr: 'Ormanda pusulamız yokken ağaç gövdelerinin ve kayaların yosun tutan tarafı genellikle hangi yönü gösterir?',
      en: 'Without a compass, moss on tree trunks in the northern hemisphere usually grows facing which direction?',
      de: 'In welche Himmelsrichtung wächst Moos an Baumstämmen meist?',
    },
    options: [
      { tr: 'Kuzey', en: 'North', de: 'Norden' },
      { tr: 'Güney', en: 'South', de: 'Süden' },
      { tr: 'Doğu', en: 'East', de: 'Osten' },
    ],
    correctIndex: 0,
    funFact: {
      tr: 'Harika kaşif! Kuzey tarafı daha az güneş aldığı ve nemli kaldığı için yosunlar genelde kuzeyde büyür.',
      en: 'True explorer! The north side stays shadier and damper, helping moss grow there.',
      de: 'Echter Entdecker! Auf der Nordseite bleibt es schattiger und feuchter.',
    },
  },
  {
    id: 'pop-turkish-deyim',
    subjectId: 'turkish',
    gemReward: 6,
    intro: {
      tr: 'Kelimelerin dünyasından eğlenceli bir soru sorayım mı?',
      en: 'Ready for a fun question from the world of words?',
      de: 'Bereit für eine spannende Frage aus der Welt der Wörter?',
    },
    question: {
      tr: 'Çok mutlu olduğunda insanlar "Etekleri zil çalıyor" der. Bu ifade ne tür bir söz grubudur?',
      en: 'When someone says "over the moon" for feeling very happy, what kind of expression is that?',
      de: 'Wenn jemand sagt "vor Freude in die Luft springen", was für ein Ausdruck ist das?',
    },
    options: [
      { tr: 'Deyim', en: 'An idiom', de: 'Eine Redewendung' },
      { tr: 'Terim anlam', en: 'A science term', de: 'Ein Fachbegriff' },
      { tr: 'Zıt anlam', en: 'An antonym', de: 'Ein Gegenteil' },
    ],
    correctIndex: 0,
    funFact: {
      tr: 'Tebrikler! Deyimler bir durumu süslü ve mecazlı biçimde anlatan kalıplaşmış sözlerdir!',
      en: 'Well done! Idioms paint a colorful picture rather than meaning the literal words.',
      de: 'Super! Redewendungen beschreiben Gefühle oder Situationen bildlich.',
    },
  },
  {
    id: 'pop-magnet-cut',
    subjectId: 'science',
    gemReward: 8,
    intro: {
      tr: 'Elimdeki mıknatısı incelerken ilginç bir şey fark ettim!',
      en: 'I noticed something cool while testing my magnet!',
      de: 'Beim Testen meines Magneten ist mir etwas Spannendes aufgefallen!',
    },
    question: {
      tr: 'Bir çubuk mıknatısı tam ortadan ikiye bölersek ne elde ederiz?',
      en: 'What happens if you cut a bar magnet exactly in half?',
      de: 'Was passiert, wenn man einen Stabmagneten genau in der Mitte durchschneidet?',
    },
    options: [
      { tr: 'Artık hiç çekmez', en: 'It stops being magnetic', de: 'Er verliert seine Kraft' },
      { tr: 'Tek kutuplu iki parça olur', en: 'One N piece and one S piece', de: 'Ein N-Teil und ein S-Teil' },
      { tr: 'Her parçanın yine N ve S kutbu olur', en: 'Two new magnets, each with N and S', de: 'Zwei neue Magnete mit je N und S' },
    ],
    correctIndex: 2,
    funFact: {
      tr: 'Bilim insanı gibisin! Mıknatısı kaç parçaya bölersen böl, her küçük parça daima hem Kuzey hem Güney kutbuna sahip yeni bir mıknatıs olur!',
      en: 'Scientist level! No matter how many pieces you cut, every piece gets both North and South poles!',
      de: 'Wie ein echter Forscher! Jedes Stück hat wieder sowohl einen Nord- als auch einen Südpol!',
    },
  },
  {
    id: 'pop-english-color',
    subjectId: 'english',
    gemReward: 6,
    intro: {
      tr: 'İngilizce bir bilmeceye var mısın? Haydi deneyelim!',
      en: 'Want to try a quick English riddle?',
      de: 'Lust auf ein kurzes englisches Rätsel?',
    },
    question: {
      tr: '"I have hands, I have a face, but I cannot clap or smile. What am I?" bilmecesinin cevabı nedir?',
      en: '"I have hands and a face, yet I cannot clap or smile." What am I?',
      de: 'Was ist gemeint: "I have hands and a face, yet I cannot clap or smile."?',
    },
    options: [
      { tr: 'A clock (Saat)', en: 'A clock', de: 'A clock (Uhr)' },
      { tr: 'A book (Kitap)', en: 'A book', de: 'A book (Buch)' },
      { tr: 'A tree (Ağaç)', en: 'A tree', de: 'A tree (Baum)' },
    ],
    correctIndex: 0,
    funFact: {
      tr: 'Harika! İngilizcede saatin ibrelerine "hands" (akrep ve yelkovan), kadranına ise "face" denir!',
      en: 'Clever! A clock has an hour hand, a minute hand, and a clock face!',
      de: 'Clever! Eine Uhr hat Zeiger ("hands") und ein Zifferblatt ("face")!',
    },
  },
];
