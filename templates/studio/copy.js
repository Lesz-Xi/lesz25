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
    photographyLine: 'Photography trains my eye to see what is actually there.',
    homeDay: 'I design and make photographs,',
    homeNight: 'and build software to study how systems reason.',
    openTemplate: 'Open the template',
    slider: 'Slider', field: 'Field',
    flagship: 'Flagship', standard: 'Standard',
    next: 'Next', previous: 'Previous', exit: 'Exit', view: 'View', back: 'Back',
    name: 'Rhine Tague',
  },
  de: {
    shotHome: 'die Startseite', shotScroll: 'weiter unten auf der Startseite', shotPhone: 'auf dem Smartphone', shotApp: 'die App bei der Arbeit',
    placeCollections: 'Sammlungen',
    photographyLine: 'Die Fotografie schult mein Auge, zu sehen, was wirklich da ist.',
    homeDay: 'Ich gestalte und fotografiere,',
    homeNight: 'und entwickle Software, um zu untersuchen, wie Systeme schlussfolgern.',
    openTemplate: 'Vorlage öffnen',
    slider: 'Slider', field: 'Feld',
    flagship: 'Flaggschiff', standard: 'Standard',
    next: 'Weiter', previous: 'Vorheriges', exit: 'Verlassen', view: 'Ansehen', back: 'Zurück',
    name: 'Rhine Tague',
  },
  fr: {
    shotHome: 'sa page d’accueil', shotScroll: 'plus bas sur sa page d’accueil', shotPhone: 'sur un téléphone', shotApp: 'l’application au travail',
    placeCollections: 'Collections',
    photographyLine: 'La photographie exerce mon œil à voir ce qui est vraiment là.',
    homeDay: 'Je fais du design et des photographies,',
    homeNight: 'et je développe des logiciels pour étudier le raisonnement des systèmes.',
    openTemplate: 'Ouvrir le modèle',
    slider: 'Défilé', field: 'Champ',
    flagship: 'Phare', standard: 'Standard',
    next: 'Suivant', previous: 'Précédent', exit: 'Quitter', view: 'Voir', back: 'Retour',
    name: 'Rhine Tague',
  },
  it: {
    shotHome: 'la sua home page', shotScroll: 'più in basso nella home page', shotPhone: 'su un telefono', shotApp: 'l’app al lavoro',
    placeCollections: 'Collezioni',
    photographyLine: 'La fotografia allena il mio occhio a vedere ciò che c’è davvero.',
    homeDay: 'Mi occupo di design e fotografo,',
    homeNight: 'e sviluppo software per studiare come ragionano i sistemi.',
    openTemplate: 'Apri il template',
    slider: 'Carosello', field: 'Campo',
    flagship: 'Ammiraglia', standard: 'Standard',
    next: 'Avanti', previous: 'Precedente', exit: 'Esci', view: 'Vedi', back: 'Indietro',
    name: 'Rhine Tague',
  },
  zh: {
    shotHome: '首页', shotScroll: '首页靠下的部分', shotPhone: '手机上的样子', shotApp: '应用的工作画面',
    placeCollections: '合集',
    photographyLine: '摄影训练我的眼睛，去看见真实存在之物。',
    homeDay: '我做设计，也拍摄照片，',
    homeNight: '并开发软件，来研究系统如何推理。',
    openTemplate: '打开模板',
    slider: '横排', field: '空间',
    flagship: '旗舰', standard: '标准',
    next: '下一个', previous: '上一个', exit: '退出', view: '查看', back: '返回',
    name: 'Rhine Tague',
  },
  ja: {
    shotHome: 'ホームページ', shotScroll: 'ホームページの下の方', shotPhone: 'スマートフォンで', shotApp: '作業中のアプリ画面',
    placeCollections: 'コレクション',
    photographyLine: '写真は、そこに本当にあるものを見る目を鍛えてくれます。',
    homeDay: 'デザインをし、写真を撮り、',
    homeNight: 'ソフトウェアをつくって、システムがどう推論するかを研究しています。',
    openTemplate: 'テンプレートを開く',
    slider: 'スライダー', field: '空間',
    flagship: 'フラッグシップ', standard: 'スタンダード',
    next: '次へ', previous: '前へ', exit: '終了', view: '見る', back: '戻る',
    name: 'Rhine Tague',
  },
});

export const studioCopy = (locale) => STUDIO_COPY[locale] || STUDIO_COPY.en;
