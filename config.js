// ============================================================
//  DOSTYQ PREMIA — настройки
//  Здесь меняются номинации, номинанты, фото и видео.
//  Тексты: ru — русский, kz — казахский.
//
//  ФОТО: положи файл в папку photos/ с именем из поля photo
//        (например photos/kosyak-2.jpg). Нет файла — будут инициалы.
//  ВИДЕО: положи файл в папку videos/ с именем из поля video (mp4).
//  fact — строка под именем (необязательно), например { ru: 'ЕНТ: 64 → 112', kz: 'ҰБТ: 64 → 112' }
// ============================================================
window.DOSTYQ_CONFIG = {
  year: 2026,

  // Адрес страницы голосования (для QR-кода). Пусто = определяется сам.
  voteUrl: '',

  // Живое голосование через интернет (Firebase). Заполняется при запуске — см. README.
  firebase: {
    apiKey: 'AIzaSyBv3qzdargbabBaBP7TGhSJFuDHcEoU0TU',
    authDomain: 'dostyq-premia.firebaseapp.com',
    projectId: 'dostyq-premia',
    storageBucket: 'dostyq-premia.firebasestorage.app',
    messagingSenderId: '29166656714',
    appId: '1:29166656714:web:a5a5c4cff16a3f3ce76833'
  },
  adminEmail: 'smailovtannur@gmail.com',

  sounds: { fanfare: 'ny4' },

  // СЦЕНАРИЙ — общий порядок концерта. Кнопка «Дальше» (Пробел) на пульте идёт ровно по нему.
  // Число = номер из программы ниже (1 = первый номер), слово = id номинации, 'finale' = финальная заставка.
  order: [
    1, 'kosyak',
    2, 'punctual', 'design',
    3, 'news', 'wallpaper',
    4, 'crush',
    5, 'travel',
    6, 'fail', 'progress',
    7, 'ubt', 'sport',
    8, 'loss',
    9, 'dance', 'teacher',
    10, 'finale'
  ],

  // Концертная программа по порядку. На пульте — кнопки «Номер на сцене»; на экране покажется класс и жанр.
  // music: 'music/10a.mp3' — музыка номера (плеер на пульте); video: 'videos/act-9.mp4' — видео номера на весь экран
  // kind: show (көрініс + би / сценка + танец), dance (би/танец), video (бейне/видео), scene (көрініс/сценка), quiz (викторина), kvn (КВН), song (ән/песня), game (ойын/игра)
  // Фоновая музыка для пауз и выходов на сцену (панель «Фоновая музыка» на пульте).
  // Ещё треки можно добавить прямо на пульте с ноутбука.
  bgm: [
    { src: 'music/bgm/01.mp3', name: 'Yerbolat Qudaibergenov Men Qazaq', local: 'Yerbolat Qudaibergenov Men Qazaq (mp3cut.net)' },
    { src: 'music/bgm/02.m4a', name: 'Dj Smash — Moscow Never Sleeps', local: 'Dj_Smash_-_Moscow_Never_Sleeps_(Bib (mp3cut.net)' },
    { src: 'music/bgm/03.mp3', name: 'Антонио Бандерас и Los Lobos - Cancion del mariachi', local: 'Антонио Бандерас и Los Lobos - Cancion del mariachi (bazamp3 (mp3cut.net)' },
    { src: 'music/bgm/04.mp3', name: 'ninety-one-men-emes', local: 'ninety-one-men-emes_(hitmuz (mp3cut.net)' },
    { src: 'music/bgm/05.m4a', name: 'John Williams — Christmas At Hogwarts', local: 'John_Williams_-_Christmas_At_Hogwarts_(mp3.pm)' },
    { src: 'music/bgm/06.mp3', name: 'grand theft auto 6 06 - Flower In A Hurricane', local: 'grand_theft_auto_6_06 - Flower In A Hurricane (mp3cut.net)' },
    { src: 'music/bgm/07.mp3', name: 'Ninety One - E.Yeah', local: 'Ninety One - E.Yeah (hitmo.net)' },
  ],
  program: [
    { cls: '11 «Е»', kind: 'dance', music: 'music/11e-1.mp3' },
    { cls: '10 «Г»', kind: 'video', video: 'videos/10g.mp4' },
    { cls: '10 «Г»', kind: 'dance', music: 'music/10g.mp3' },
    { cls: '11 «Ж» + 11 «Д»', kind: 'quiz' },
    { cls: '11 «В»', kind: 'dance', music: 'music/11v.mp3' },
    { cls: '11 «Ә»', kind: 'kvn', pads: [
      { name: 'ВЫХОД', src: 'music/kvn/01.mp3', local: 'ВЫХОД' },
      { name: 'ЧЕС 1', src: 'music/kvn/02.mp3', local: 'ЧЕС 1' },
      { name: 'ЧЕС 2', src: 'music/kvn/03.m4a', local: 'ЧЕС 2' },
      { name: 'АРМИЯ ВЫХОД ЖАНСИК', src: 'music/kvn/04.mp3', local: 'АРМИЯ ВЫХОД ЖАНСИК' },
      { name: 'ГИМН', src: 'music/kvn/05.mp3', local: 'ГИМН' },
      { name: 'АЛДИК ВЫХОД', src: 'music/kvn/06.mp3', local: 'АЛДИК ВЫХОД' },
      { name: 'ЕРКЕ КАЙДАСЫН', src: 'music/kvn/07.mp3', local: 'ЕРКЕ КАЙДАСЫН' },
      { name: 'СТРЕЛКА', src: 'music/kvn/08.mp3', local: 'СТРЕЛКА' },
      { name: 'ЧАНГАН', src: 'music/kvn/09.mp3', local: 'ЧАНГАН' },
      { name: 'ИНДУС', src: 'music/kvn/10.mp3', local: 'ИНДУС' },
      { name: 'КЕТТИК', src: 'music/kvn/11.mp3', local: 'КЕТТИК' },
      { name: 'СОБИРАШКА', src: 'music/kvn/12.mp3', local: 'СОБИРАШКА' },
      { name: 'КОНЕЦ', src: 'music/kvn/13.mp3', local: 'КОНЕЦ' },
    ] },
    { cls: '10 «А»', kind: 'show', music: 'music/10a.mp3' },
    { cls: '10 «В»', kind: 'song', music: 'music/10v.mp3' },
    { cls: '11 «Е»', kind: 'dance', music: 'music/11e-2.mp3' },
    { cls: '11-сыныптар', ru: '11 классы (общий)', kind: 'dance', music: 'music/11k.mp3' }
  ],

  nominations: [
    { id: 'kosyak', title: { ru: 'Косячник года', kz: 'Жылдың косячнигі' },
      nominees: [
        { name: 'Илья и Гилани', photo: 'photos/kosyak-1.jpg', video: 'videos/kosyak-1.mp4' },
        { name: 'Акнур', photo: 'photos/kosyak-2.jpg', video: 'videos/kosyak-2.mp4' },
        { name: 'Ералы', photo: 'photos/kosyak-3.jpg', video: 'videos/kosyak-3.mp4' }
      ] },
    { id: 'punctual', title: { ru: 'Самый пунктуальный ученик года', kz: 'Жылдың ең пунктуальный оқушысы' },
      nominees: [
        { name: 'Алишер', photo: 'photos/punctual-1.jpg' },
        { name: 'Ерлик', photo: 'photos/punctual-2.jpg' },
        { name: 'Тамерлан', photo: 'photos/punctual-3.jpg' }
      ] },
    { id: 'progress', title: { ru: 'Лучший прогресс года', kz: 'Ең үздік прогресс' },
      nominees: [
        { name: 'Темірбай Диас', photo: 'photos/progress-1.jpg' },
        { name: 'Хабдрашитов Айтуар', photo: 'photos/progress-2.jpg' },
        { name: 'Жанибек Алихан', photo: 'photos/progress-3.jpg' }
      ] },
    { id: 'news', title: { ru: 'Новость года', kz: 'Жыл жаңалығы' },
      nominees: [
        { name: 'Жаңа буфет', fact: { ru: 'Новый буфет' }, photo: 'photos/news-1.jpg' },
        { name: 'ҰБТ 1 рет', fact: { ru: 'ЕНТ только один раз' }, photo: 'photos/news-2.jpg' },
        { name: 'Айша проект', fact: { ru: 'Проект Айши' }, photo: 'photos/news-3.jpg' }
      ] },
    { id: 'crush', title: { ru: 'Краш года', kz: 'Жылдың крашы' },
      nominees: [
        { name: 'Нуртас', photo: 'photos/crush-1.jpg' },
        { name: 'Адильжан', photo: 'photos/crush-2.jpg' },
        { name: 'Акназар', photo: 'photos/crush-3.jpg' },
        { name: 'Жастарбек', photo: 'photos/crush-4.jpg' }
      ] },
    { id: 'ubt', title: { ru: 'Чемпион ЕНТ', kz: 'ҰБТ чемпионы' },
      nominees: [
        { name: 'Аружан', photo: 'photos/ubt-1.jpg' },
        { name: 'Ералы', photo: 'photos/ubt-2.jpg' },
        { name: 'Владислав', photo: 'photos/ubt-3.jpg' }
      ] },
    { id: 'travel', title: { ru: 'Путешественник года', kz: 'Жыл саяхатшысы' },
      nominees: [
        { name: 'Ручка от окна', photo: 'photos/travel-1.jpg' },
        { name: 'HDMI', photo: 'photos/travel-2.jpg' },
        { name: 'Еркебұлан ағай', photo: 'photos/travel-3.jpg' },
        { name: 'Анастасия', fact: { ru: 'Египет', kz: 'Египет' }, photo: 'photos/travel-4.jpg' }
      ] },
    { id: 'design', title: { ru: 'Лучшее оформление', kz: 'Үздік безендіру' },
      nominees: [
        { name: '10 «А»', photo: 'photos/design-1.jpg', full: 'full/design-1.jpg', wide: 'phone/design-1.jpg' },
        { name: '11 «Ә»', photo: 'photos/design-2.jpg', full: 'full/design-2.jpg', wide: 'phone/design-2.jpg' },
        { name: '11 «Е»', photo: 'photos/design-3.jpg', full: 'full/design-3.jpg', wide: 'phone/design-3.jpg' },
        { name: '10 «Б»', photo: 'photos/design-4.jpg', full: 'full/design-4.jpg', wide: 'phone/design-4.jpg' },
        { name: '10 «Г»', photo: 'photos/design-5.jpg', full: 'full/design-5.jpg', wide: 'phone/design-5.jpg' },
        { name: '11 «Д»', photo: 'photos/design-6.jpg', full: 'full/design-6.jpg', wide: 'phone/design-6.jpg' },
        { name: '11 «В»', photo: 'photos/design-7.jpg', full: 'full/design-7.jpg', wide: 'phone/design-7.jpg' },
        { name: '11 «А»', photo: 'photos/design-8.jpg', full: 'full/design-8.jpg', wide: 'phone/design-8.jpg' }
      ] },
    { id: 'fail', title: { ru: 'Фиаско года', kz: 'Жыл фиаскосы' },
      nominees: [
        { name: 'Олимпиада', photo: 'photos/fail-1.jpg' },
        { name: 'Оразалин Жан', fact: { ru: 'Телефон', kz: 'Телефон' }, photo: 'photos/fail-2.jpg' },
        { name: 'Биболат', fact: { ru: 'ПКС', kz: 'ПКС' }, photo: 'photos/fail-3.jpg' },
        { name: 'Коворкинг', photo: 'photos/fail-4.jpg' }
      ] },
    { id: 'dance', title: { ru: 'Лучший танец года', kz: 'Жылдың үздік биі' },
      nominees: [
        { name: '11 «Д»', photo: 'photos/dance-1.jpg', video: 'videos/dance-1.mp4' },
        { name: '11 «Е»', photo: 'photos/dance-2.jpg', video: 'videos/dance-2.mp4' },
        { name: '10 «В»', photo: 'photos/dance-3.jpg', video: 'videos/dance-3.mp4' },
        { name: 'Самат ағай', photo: 'photos/dance-4.jpg', video: 'videos/dance-4.mp4' },
        { name: 'Серік ағай', photo: 'photos/dance-5.jpg', video: 'videos/dance-5.mp4' },
        { name: 'Ақан ағай', photo: 'photos/dance-6.jpg', video: 'videos/dance-6.mp4' },
        { name: 'Арсен ағай', photo: 'photos/dance-7.jpg', video: 'videos/dance-7.mp4' }
      ] },
    { id: 'teacher', title: { ru: 'Любимый учитель года', kz: 'Жылдың сүйікті ұстазы' },
      nominees: [
        { name: 'Сергүл апай', photo: 'photos/teacher-1.jpg' },
        { name: 'Гүлсім апай', photo: 'photos/teacher-2.jpg' },
        { name: 'Жұлдыз апай', photo: 'photos/teacher-3.jpg' },
        { name: 'Айгерім апай', photo: 'photos/teacher-4.jpg' },
        { name: 'Амина апай', photo: 'photos/teacher-5.jpg' },
        { name: 'Ғайни апай', photo: 'photos/teacher-6.jpg' },
        { name: 'Айша апай', photo: 'photos/teacher-7.jpg' }
      ] },
    { id: 'wallpaper', title: { ru: 'Заставка года', kz: 'Жылдың заставкасы' },
      nominees: [
        { name: '№ 1', photo: 'photos/wallpaper-1.jpg', full: 'full/wallpaper-1.jpg', wide: 'phone/wallpaper-1.jpg' },
        { name: '№ 2', photo: 'photos/wallpaper-2.jpg', full: 'full/wallpaper-2.jpg', wide: 'phone/wallpaper-2.jpg' },
        { name: '№ 3', photo: 'photos/wallpaper-3.jpg', full: 'full/wallpaper-3.jpg', wide: 'phone/wallpaper-3.jpg' },
        { name: '№ 4', photo: 'photos/wallpaper-4.jpg', full: 'full/wallpaper-4.jpg', wide: 'phone/wallpaper-4.jpg' },
        { name: '№ 5', photo: 'photos/wallpaper-5.jpg', full: 'full/wallpaper-5.jpg', wide: 'phone/wallpaper-5.jpg' },
        { name: '№ 6', photo: 'photos/wallpaper-6.jpg', full: 'full/wallpaper-6.jpg', wide: 'phone/wallpaper-6.jpg' },
        { name: '№ 7', photo: 'photos/wallpaper-7.jpg', full: 'full/wallpaper-7.jpg', wide: 'phone/wallpaper-7.jpg' },
        { name: '№ 8', photo: 'photos/wallpaper-8.jpg', full: 'full/wallpaper-8.jpg', wide: 'phone/wallpaper-8.jpg' }
      ] },
    { id: 'sport', title: { ru: 'Спортсмен года', kz: 'Жылдың спортшысы' },
      nominees: [
        { name: 'Алдияр', photo: 'photos/sport-1.jpg' },
        { name: 'Мерей', photo: 'photos/sport-2.jpg' },
        { name: 'Адильжан', photo: 'photos/sport-3.jpg' },
        { name: 'Жан', photo: 'photos/sport-4.jpg' },
        { name: 'Илья', photo: 'photos/sport-5.jpg' },
        { name: 'Айтуар', photo: 'photos/sport-6.jpg' }
      ] },
    { id: 'loss', title: { ru: 'Потеря года', kz: 'Жылдың потерясы' },
      nominees: [
        { name: 'Мухаммед ағай', photo: 'photos/loss-1.jpg' },
        { name: 'Серік ағай', photo: 'photos/loss-2.jpg' },
        { name: 'Валентин ағай', photo: 'photos/loss-3.jpg' }
      ] }
  ]
};
