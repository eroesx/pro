import type { LocalizedText } from '../types';

export interface CuriosityWonder {
  id: string;
  subjectTag: LocalizedText;
  question: LocalizedText;
  guesses: [LocalizedText, LocalizedText, LocalizedText];
  correctGuessIndex: number;
  discoveryAnswer: LocalizedText;
}

export const CURIOSITY_WONDERS: CuriosityWonder[] = [
  {
    id: 'wonder-sky',
    subjectTag: { tr: 'Fen Bilimleri', en: 'Science', de: 'Sachunterricht' },
    question: {
      tr: 'Gündüzleri gökyüzü neden mavi görünür?',
      en: 'Why does the daytime sky look blue?',
      de: 'Warum sieht der Himmel tagsüber blau aus?',
    },
    guesses: [
      {
        tr: 'Denizlerin rengi gökyüzüne yansır',
        en: 'Oceans reflect their blue color upward',
        de: 'Die Meere spiegeln sich im Himmel',
      },
      {
        tr: 'Atmosfer mavi ışığı diğer renklerden daha çok dağıtır',
        en: 'Air molecules scatter blue sunlight most strongly',
        de: 'Die Luft streut blaues Sonnenlicht am stärksten',
      },
      {
        tr: 'Güneş sadece mavi ışık gönderir',
        en: 'The Sun only shines blue light',
        de: 'Die Sonne sendet nur blaues Licht',
      },
    ],
    correctGuessIndex: 1,
    discoveryAnswer: {
      tr: 'Güneş ışığı tüm renkleri içerir! Kısa dalga boylu mavi ışık, havadaki gaz moleküllerine çarpıp her yöne dağıldığı için gökyüzünü mavi görürüz.',
      en: 'Sunlight contains all rainbow colors. Blue light waves are short and scatter across the atmosphere in every direction!',
      de: 'Sonnenlicht enthält alle Farben. Kurze blaue Lichtwellen werden in der Luft am stärksten in alle Richtungen gestreut!',
    },
  },
  {
    id: 'wonder-magnet',
    subjectTag: { tr: 'Fen Bilimleri', en: 'Science', de: 'Sachunterricht' },
    question: {
      tr: 'Bir çubuk mıknatısı tam ortasından ikiye kırarsak ne olur?',
      en: 'What happens if you snap a bar magnet cleanly in half?',
      de: 'Was passiert, wenn man einen Stabmagneten in der Mitte durchbricht?',
    },
    guesses: [
      {
        tr: 'Bir parça sadece N, diğer parça sadece S olur',
        en: 'One piece has only North, the other only South',
        de: 'Ein Stück hat nur Nord, das andere nur Süd',
      },
      {
        tr: 'Her iki parça da hem N hem S kutuplu yeni mıknatıs olur',
        en: 'Both pieces become complete N & S magnets',
        de: 'Beide Stücke werden vollständige N- & S-Magnete',
      },
      {
        tr: 'Mıknatıslık özelliği tamamen kaybolur',
        en: 'Magnetism disappears completely',
        de: 'Der Magnetismus verschwindet komplett',
      },
    ],
    correctGuessIndex: 1,
    discoveryAnswer: {
      tr: 'Her parçada minik manyetik alanlar hizalı kalır! Bu yüzden kırsan bile her yeni parça kendi Kuzey (N) ve Güney (S) kutbuna sahip olur.',
      en: 'Every tiny region inside aligns north-to-south, so splitting a magnet always creates two smaller complete magnets!',
      de: 'Die kleinen Elementarmagnete bleiben ausgerichtet – so entstehen immer zwei neue vollständige Magnete!',
    },
  },
  {
    id: 'wonder-fraction',
    subjectTag: { tr: 'Matematik', en: 'Mathematics', de: 'Mathematik' },
    question: {
      tr: '1/2 ile 2/4 pizzaları neden aynı miktardır?',
      en: 'Why are 1/2 of a pizza and 2/4 of a pizza the exact same amount?',
      de: 'Warum sind 1/2 Pizza und 2/4 Pizza genau gleich viel?',
    },
    guesses: [
      {
        tr: 'Bütünün yarısı her zaman aynı kalır, sadece dilimler küçülür',
        en: 'Half the whole stays the same; slices are just cut smaller',
        de: 'Die Hälfte bleibt gleich, nur die Stücke sind kleiner',
      },
      {
        tr: '2/4 her zaman 1/2’den iki kat büyüktür',
        en: '2/4 is always twice as big as 1/2',
        de: '2/4 ist immer doppelt so groß wie 1/2',
      },
      {
        tr: 'Payda büyüdükçe pizza da büyür',
        en: 'A larger denominator makes the pizza larger',
        de: 'Ein größerer Nenner macht die Pizza größer',
      },
    ],
    correctGuessIndex: 0,
    discoveryAnswer: {
      tr: 'Bunlara Denk Kesirler denir! Aynı pizzayı 2 yerine 4 dilime bölüp 2 tanesini alırsan yine tam yarısını yemiş olursun.',
      en: 'They are equivalent fractions! Cutting each half into 2 smaller slices doubles both numerator and denominator without changing the amount.',
      de: 'Das sind gleichwertige Brüche: Teilt man eine Hälfte nochmal, ändert sich die Gesamtmenge nicht.',
    },
  },
];
