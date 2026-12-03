// Studio's own words: only what Quiet and the shared table don't already say.
// The two home halves carry Chief's approved description ("I design, build software, study how systems
// reason, and make photographs.") as one sentence across the hinge: the day half ends on a comma and the night
// half finishes it (Chief chose this way on 2026-12-02: "I like way 1"; Canvas fork k01b141). Translations beyond English were drafted by Claude
// from Quiet's approved wording, for Chief's review. Odysxi's template names and lines stay in English:
// they are the products' own words.
export const STUDIO_COPY = Object.freeze({
  en: {
    shotHome: 'its home page', shotScroll: 'further down its home page', shotPhone: 'on a phone', shotApp: 'the app at work',
    placeCollections: 'Collections',
    photographyLine: 'Photography is how I learn to see what is actually there.',
    homeDay: 'I design and make photographs,',
    homeNight: 'and build software to study how systems reason.',
    openTemplate: 'Open the template',
    index: 'Index', field: 'Field',
    flagship: 'Flagship', standard: 'Standard',
    next: 'Next', back: 'Back',
    name: 'Rhine Tague',
  },
  de: {
    shotHome: 'die Startseite', shotScroll: 'weiter unten auf der Startseite', shotPhone: 'auf dem Smartphone', shotApp: 'die App bei der Arbeit',
    placeCollections: 'Sammlungen',
    photographyLine: 'Durch die Fotografie lerne ich zu sehen, was wirklich da ist.',
    homeDay: 'Ich gestalte und fotografiere,',
    homeNight: 'und entwickle Software, um zu untersuchen, wie Systeme schlussfolgern.',
    openTemplate: 'Vorlage öffnen',
    index: 'Index', field: 'Feld',
    flagship: 'Flaggschiff', standard: 'Standard',
    next: 'Weiter', back: 'Zurück',
    name: 'Rhine Tague',
  },
  fr: {
    shotHome: 'sa page d’accueil', shotScroll: 'plus bas sur sa page d’accueil', shotPhone: 'sur un téléphone', shotApp: 'l’application au travail',
    placeCollections: 'Collections',
    photographyLine: 'La photographie est ma façon d’apprendre à voir ce qui est vraiment là.',
    homeDay: 'Je fais du design et des photographies,',
    homeNight: 'et je développe des logiciels pour étudier le raisonnement des systèmes.',
    openTemplate: 'Ouvrir le modèle',
    index: 'Index', field: 'Champ',
    flagship: 'Phare', standard: 'Standard',
    next: 'Suivant', back: 'Retour',
    name: 'Rhine Tague',
  },
  it: {
    shotHome: 'la sua home page', shotScroll: 'più in basso nella home page', shotPhone: 'su un telefono', shotApp: 'l’app al lavoro',
    placeCollections: 'Collezioni',
    photographyLine: 'La fotografia è il modo in cui imparo a vedere ciò che c’è davvero.',
    homeDay: 'Mi occupo di design e fotografo,',
    homeNight: 'e sviluppo software per studiare come ragionano i sistemi.',
    openTemplate: 'Apri il template',
    index: 'Indice', field: 'Campo',
    flagship: 'Ammiraglia', standard: 'Standard',
    next: 'Avanti', back: 'Indietro',
    name: 'Rhine Tague',
  },
  zh: {
    shotHome: '首页', shotScroll: '首页靠下的部分', shotPhone: '手机上的样子', shotApp: '应用的工作画面',
    placeCollections: '合集',
    photographyLine: '摄影，是我学习看见真实之物的方式。',
    homeDay: '我做设计，也拍摄照片，',
    homeNight: '并开发软件，来研究系统如何推理。',
    openTemplate: '打开模板',
    index: '索引', field: '空间',
    flagship: '旗舰', standard: '标准',
    next: '下一个', back: '返回',
    name: 'Rhine Tague',
  },
  ja: {
    shotHome: 'ホームページ', shotScroll: 'ホームページの下の方', shotPhone: 'スマートフォンで', shotApp: '作業中のアプリ画面',
    placeCollections: 'コレクション',
    photographyLine: '写真を通して、そこに本当にあるものを見ることを学んでいます。',
    homeDay: 'デザインをし、写真を撮り、',
    homeNight: 'ソフトウェアをつくって、システムがどう推論するかを研究しています。',
    openTemplate: 'テンプレートを開く',
    index: '一覧', field: '空間',
    flagship: 'フラッグシップ', standard: 'スタンダード',
    next: '次へ', back: '戻る',
    name: 'Rhine Tague',
  },
});

export const studioCopy = (locale) => STUDIO_COPY[locale] || STUDIO_COPY.en;
