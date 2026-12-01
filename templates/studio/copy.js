// Studio's own words: only what Quiet and the shared table don't already say.
// The two home halves split Chief's approved description ("I design, build software, study how systems
// reason, and make photographs.") along the hinge. Translations beyond English were drafted by Claude
// from Quiet's approved wording, for Chief's review. Odysxi's template names and lines stay in English:
// they are the products' own words.
export const STUDIO_COPY = Object.freeze({
  en: {
    shotHome: 'its home page', shotScroll: 'further down its home page', shotPhone: 'on a phone', shotApp: 'the app at work',
    placeCollections: 'Collections',
    homeDay: 'I design and make photographs.',
    homeNight: 'I build software and study how systems reason.',
    openTemplate: 'Open the template',
    index: 'Index', field: 'Field',
    flagship: 'Flagship', standard: 'Standard',
    next: 'Next', back: 'Back',
    name: 'Rhine Tague',
  },
  de: {
    shotHome: 'die Startseite', shotScroll: 'weiter unten auf der Startseite', shotPhone: 'auf dem Smartphone', shotApp: 'die App bei der Arbeit',
    placeCollections: 'Sammlungen',
    homeDay: 'Ich gestalte und fotografiere.',
    homeNight: 'Ich entwickle Software und untersuche, wie Systeme schlussfolgern.',
    openTemplate: 'Vorlage öffnen',
    index: 'Index', field: 'Feld',
    flagship: 'Flaggschiff', standard: 'Standard',
    next: 'Weiter', back: 'Zurück',
    name: 'Rhine Tague',
  },
  fr: {
    shotHome: 'sa page d’accueil', shotScroll: 'plus bas sur sa page d’accueil', shotPhone: 'sur un téléphone', shotApp: 'l’application au travail',
    placeCollections: 'Collections',
    homeDay: 'Je fais du design et des photographies.',
    homeNight: 'Je développe des logiciels et j’étudie le raisonnement des systèmes.',
    openTemplate: 'Ouvrir le modèle',
    index: 'Index', field: 'Champ',
    flagship: 'Phare', standard: 'Standard',
    next: 'Suivant', back: 'Retour',
    name: 'Rhine Tague',
  },
  it: {
    shotHome: 'la sua home page', shotScroll: 'più in basso nella home page', shotPhone: 'su un telefono', shotApp: 'l’app al lavoro',
    placeCollections: 'Collezioni',
    homeDay: 'Mi occupo di design e fotografo.',
    homeNight: 'Sviluppo software e studio come ragionano i sistemi.',
    openTemplate: 'Apri il template',
    index: 'Indice', field: 'Campo',
    flagship: 'Ammiraglia', standard: 'Standard',
    next: 'Avanti', back: 'Indietro',
    name: 'Rhine Tague',
  },
  zh: {
    shotHome: '首页', shotScroll: '首页靠下的部分', shotPhone: '手机上的样子', shotApp: '应用的工作画面',
    placeCollections: '合集',
    homeDay: '我做设计，也拍摄照片。',
    homeNight: '我开发软件，研究系统如何推理。',
    openTemplate: '打开模板',
    index: '索引', field: '空间',
    flagship: '旗舰', standard: '标准',
    next: '下一个', back: '返回',
    name: 'Rhine Tague',
  },
  ja: {
    shotHome: 'ホームページ', shotScroll: 'ホームページの下の方', shotPhone: 'スマートフォンで', shotApp: '作業中のアプリ画面',
    placeCollections: 'コレクション',
    homeDay: 'デザインをし、写真を撮っています。',
    homeNight: 'ソフトウェアをつくり、システムがどう推論するかを研究しています。',
    openTemplate: 'テンプレートを開く',
    index: '一覧', field: '空間',
    flagship: 'フラッグシップ', standard: 'スタンダード',
    next: '次へ', back: '戻る',
    name: 'Rhine Tague',
  },
});

export const studioCopy = (locale) => STUDIO_COPY[locale] || STUDIO_COPY.en;
