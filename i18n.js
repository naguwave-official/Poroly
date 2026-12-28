// 画面の言葉の切り替え（日本語・English・中文・한국어・Русский）
// 日本語の文をそのまま鍵にして、画面に出た文字を置きかえる。人が書いた曲名・名前・感想は訳さない。
(() => {
  const LANGS = { ja: '日本語', en: 'English', zh: '中文', ko: '한국어', ru: 'Русский' };
  let saved = '';
  try { saved = localStorage.getItem('poroly-lang') || ''; } catch { }
  const device = (navigator.language || 'ja').slice(0, 2).toLowerCase();
  const lang = LANGS[saved] ? saved : LANGS[device] ? device : 'en';
  window.LANG = lang;
  const n = ['en', 'zh', 'ko', 'ru'].indexOf(lang);

  // [日本語, English, 中文, 한국어, Русский]
  const ROWS = [
    ['曲と、ぽろりと出会う。', 'Find songs, drop by drop.', '与歌曲不期而遇。', '곡과, 톡 하고 만나다.', 'Встречайте песни, капля за каплей.'],
    ['順位のない、ボカロの居場所。', 'A home for Vocaloid. No rankings.', '没有排名的VOCALOID小天地。', '순위 없는 보컬로이드의 쉼터.', 'Дом для вокалоидов без рейтингов.'],
    ['お知らせ', 'News', '通知', '알림', 'Новости'],
    ['お知らせ●', 'News●', '通知●', '알림●', 'Новости●'],
    ['▶ おまかせ再生', '▶ Shuffle play', '▶ 随机播放', '▶ 랜덤 재생', '▶ Случайно'],
    ['新着の曲', 'New songs', '最新歌曲', '새 곡', 'Новые песни'],
    ['みんなのぽろり', "Everyone's porori", '大家的porori', '모두의 porori', 'Porori всех'],
    ['準備中です。好きな曲を気軽にぽろりできるようになります。', 'Coming soon.', '准备中。', '준비 중입니다.', 'Скоро.'],
    ['さがす', 'Search', '搜索', '검색', 'Поиск'],
    ['曲名で検索', 'Search by title', '按歌名搜索', '곡 이름으로 검색', 'Поиск по названию'],
    ['ライブラリ', 'Library', '音乐库', '보관함', 'Медиатека'],
    ['ホーム', 'Home', '首页', '홈', 'Главная'],
    ['マイページ', 'My Page', '我的', '마이페이지', 'Профиль'],
    ['自分のスマホの曲を選ぶ', 'Pick songs from your phone', '选择手机里的歌曲', '내 폰의 곡 고르기', 'Выбрать песни с телефона'],
    ['選んだ曲は、このスマホの中だけで再生します。どこにも送られません。', 'Selected songs play only on this phone. Nothing is uploaded.', '所选歌曲只在本机播放，不会上传到任何地方。', '선택한 곡은 이 폰에서만 재생됩니다. 어디에도 전송되지 않습니다.', 'Выбранные песни играют только на этом телефоне и никуда не отправляются.'],
    ['再生リスト', 'Playlists', '播放列表', '재생목록', 'Плейлисты'],
    ['いいねした曲', 'Liked songs', '喜欢的歌曲', '좋아요한 곡', 'Понравившиеся песни'],
    ['いいねと再生リストは、ほかの人には見えません。', 'Your likes and playlists are private.', '喜欢和播放列表仅自己可见。', '좋아요와 재생목록은 다른 사람에게 보이지 않습니다.', 'Лайки и плейлисты видны только вам.'],
    ['Porolyについて', 'About Poroly', '关于Poroly', 'Poroly 소개', 'О Poroly'],
    ['お問い合わせ・削除依頼', 'Contact and takedown requests', '联系我们・删除申请', '문의・삭제 요청', 'Связь и запросы на удаление'],
    ['ぽろりのお願い', 'A request about porori', '关于porori的约定', 'porori 부탁', 'Просьба о porori'],
    ['好きな曲を、気軽にぽろりしてください。', 'Post a porori about songs you love.', '请随意为喜欢的歌发porori。', '좋아하는 곡을 편하게 porori 해주세요.', 'Свободно пишите porori о любимых песнях.'],
    ['比べたり、下げたりしないでください。', "Please don't compare or put down.", '请不要比较或贬低。', '비교하거나 깎아내리지 말아주세요.', 'Не сравнивайте и не принижайте.'],
    ['困ったときは、通報してください。', 'If something is wrong, please report it.', '遇到问题请举报。', '문제가 있으면 신고해주세요.', 'Если что-то не так, пожалуйтесь.'],
    ['コメントは曲のページに、ぽろりは曲を引用して140文字まで書きます。コメントに貼るGIFは、自分で使ってよいものだけにしてください。アーティストは、自分の曲のコメントを削除したりオフにしたり、ぽろりを曲のページから見えなくしたりできます。悪口などの禁止は利用規約と同じです。', 'Comments stay on the song page. A porori quotes a song, up to 140 characters. Only attach GIFs you are allowed to use. Artists can delete or turn off comments on their songs and hide porori from the song page. Abuse is banned, as in the Terms.', '评论显示在歌曲页面；porori是引用歌曲的短评（140字以内）。评论中的GIF请仅使用您有权使用的图片。艺术家可以删除或关闭自己歌曲的评论，也可以在歌曲页面隐藏porori。禁止辱骂等行为，同使用条款。', '댓글은 곡 페이지에, porori는 곡을 인용해 140자까지 씁니다. 댓글의 GIF는 사용할 권리가 있는 것만 올려주세요. 아티스트는 자기 곡의 댓글을 삭제하거나 끌 수 있고, porori를 곡 페이지에서 숨길 수 있습니다. 비방 금지는 이용약관과 같습니다.', 'Комментарии остаются на странице песни. Porori — это цитата песни до 140 знаков. Прикрепляйте только те GIF, которые вправе использовать. Артисты могут удалять и отключать комментарии и скрывать porori со страницы песни. Оскорбления запрещены, как и в Условиях.'],
    ['利用規約', 'Terms of use', '使用条款', '이용약관', 'Условия'],
    ['制定日：2026年12月28日', 'Effective: December 28, 2026', '制定日期：2026年12月28日', '제정일: 2026년 12월 28일', 'Действует с 28 декабря 2026 г.'],
    ['NAGUWAVEが運営する、歌声合成曲の投稿・視聴サイトです。利用には登録が必要で、未成年の方は保護者の同意を得てください。', 'A site for posting and listening to singing-synthesis songs, run by NAGUWAVE. Registration is required; minors need a guardian’s consent.', '本站由NAGUWAVE运营，用于投稿和收听歌声合成歌曲。使用需注册，未成年人须征得监护人同意。', 'NAGUWAVE가 운영하는 음성합성 곡 게시・감상 사이트입니다. 이용하려면 가입이 필요하며, 미성년자는 보호자의 동의를 받아주세요.', 'Сайт NAGUWAVE для публикации и прослушивания песен с синтезом голоса. Нужна регистрация; несовершеннолетним — согласие опекуна.'],
    ['投稿できるのは承認されたアーティストのみで、自作のオリジナル曲かつ配信する権利があるものに限ります。', 'Only approved artists can post, and only original songs they made and have the right to distribute.', '仅经认证的艺术家可以投稿，且仅限本人原创并拥有发布权的歌曲。', '승인된 아티스트만 게시할 수 있으며, 직접 만든 오리지널 곡이면서 배포 권리가 있는 곡만 가능합니다.', 'Публиковать могут только одобренные артисты и только свои оригинальные песни с правом распространения.'],
    ['ボカロ曲とは、VOCALOID、UTAU、CeVIO、Synthesizer Vなどの歌声合成ソフトを使った曲です。', '"Vocaloid songs" means songs made with singing synthesizers such as VOCALOID, UTAU, CeVIO or Synthesizer V.', 'VOCALOID歌曲指使用VOCALOID、UTAU、CeVIO、Synthesizer V等歌声合成软件制作的歌曲。', '보컬로이드 곡은 VOCALOID, UTAU, CeVIO, Synthesizer V 등 음성합성 소프트를 사용한 곡입니다.', 'Вокалоид-песни — это песни, созданные в VOCALOID, UTAU, CeVIO, Synthesizer V и подобных программах.'],
    ['著作権は投稿者に残ります。投稿者はPorolyでの配信を無償で許可します。報酬はありません。本人の別途の許可なく、ゲームなどには使いません。', 'Copyright stays with the poster, who allows streaming on Poroly free of charge. There is no payment. Songs are not used in games etc. without separate permission.', '著作权归投稿者所有。投稿者无偿许可在Poroly上播放，没有报酬。未经本人另行许可，不会用于游戏等。', '저작권은 게시자에게 있습니다. 게시자는 Poroly에서의 배포를 무상으로 허락하며, 보수는 없습니다. 별도 허락 없이 게임 등에 사용하지 않습니다.', 'Авторские права остаются у автора; он бесплатно разрешает трансляцию в Poroly. Вознаграждения нет. Без отдельного согласия песни не используются в играх и т. п.'],
    ['禁止：無断転載、カバー曲、人の歌声入り、AIで作曲した曲、違法な内容、誹謗中傷、個人情報の公開、音源の無断保存や再配布、JASRACやNexToneなどに管理を預けている曲。', 'Prohibited: unauthorized reposts, covers, songs with human vocals, AI-composed songs, illegal content, defamation, publishing personal data, unauthorized saving or redistribution of audio, and songs managed by JASRAC, NexTone or other rights societies.', '禁止：擅自转载、翻唱、含真人歌声、AI作曲、违法内容、诽谤中伤、公开个人信息、擅自保存或再分发音源、委托JASRAC、NexTone等机构管理的歌曲。', '금지: 무단 전재, 커버곡, 사람 목소리가 들어간 곡, AI 작곡, 불법 내용, 비방, 개인정보 공개, 음원 무단 저장・재배포, JASRAC・NexTone 등에 관리를 맡긴 곡.', 'Запрещено: перепост без разрешения, каверы, человеческий вокал, музыка, сочинённая ИИ, незаконный контент, клевета, публикация личных данных, несанкционированное сохранение и распространение аудио, песни под управлением JASRAC, NexTone и других обществ.'],
    ['曲の画像やプロフィールの画像は、AIで作ったものもOKです。ただし、自分が使ってよい画像に限ります（他の人の作品や写真を無断で使わないでください）。', 'AI-made cover and profile images are OK, as long as you have the right to use them (no other people’s art or photos without permission).', '歌曲封面和头像可以使用AI生成的图片，但仅限您有权使用的图片（请勿擅自使用他人作品或照片）。', '곡 이미지와 프로필 이미지는 AI로 만든 것도 괜찮습니다. 단, 사용할 권리가 있는 이미지만 가능합니다.', 'Обложки и аватары, созданные ИИ, разрешены, если у вас есть право их использовать.'],
    ['違反には内容を見て、非公開、削除、利用停止などを行います。', 'Violations may lead to hiding, deletion or suspension.', '违规内容视情况予以隐藏、删除或停用账号。', '위반 시 내용에 따라 비공개, 삭제, 이용 정지 등을 합니다.', 'За нарушения — скрытие, удаление или блокировка.'],
    ['投稿者はいつでも曲を削除でき、誰でも退会できます。サイトは停止や終了の場合があります。曲は各自で保管してください。規約を変えるときは事前にお知らせします。', 'Posters can delete songs at any time, and anyone can delete their account. The site may stop or close, so keep your own copies. We will announce changes to these terms in advance.', '投稿者可随时删除歌曲，任何人都可注销账号。本站可能暂停或关闭，请自行保存歌曲。条款变更会事先通知。', '게시자는 언제든 곡을 삭제할 수 있고, 누구나 탈퇴할 수 있습니다. 사이트는 중단・종료될 수 있으니 곡은 각자 보관해주세요. 약관 변경 시 미리 알립니다.', 'Авторы могут удалить песни в любой момент, и любой может удалить аккаунт. Сайт может быть остановлен или закрыт — храните копии. Об изменениях условий сообщим заранее.'],
    ['プライバシー', 'Privacy', '隐私', '개인정보', 'Конфиденциальность'],
    ['預かるもの：メールアドレス、ニックネーム、いいねと再生リスト、フォロー（フォローした相手には、あなたのニックネームが見えます。ほかの人には見えません。登録するとPoroly公式を最初からフォローします。いつでも外せます）。プロフィールに書いた紹介文とリンク、コメント（貼ったGIFを含む）、ぽろりとその返信（ほかの利用者に公開されます）、曲への応援（作者には応援があったことだけが伝わり、誰からかは伝わりません）。ぽろりへのいいねは、書いた本人にだけ届きます。投稿する人はXのID、曲、歌詞。通報した内容。', 'We store: email address, nickname, likes and playlists, follows (only the person you follow sees your nickname; you follow Poroly official by default and can unfollow anytime), profile text and links, comments (incl. GIFs), porori and replies (visible to other users), cheers (the artist learns only that there was one, not who). Likes on a porori reach only its writer. For posters: X ID, songs, lyrics. Report contents.', '我们保存：邮箱、昵称、喜欢与播放列表、关注（仅被关注者能看到您的昵称；注册后默认关注Poroly官方，可随时取消）、个人简介和链接、评论（含GIF）、porori及其回复（对其他用户公开）、应援（作者只知道有人应援，不知道是谁）。porori的点赞只有作者本人能看到。投稿者另有X账号、歌曲、歌词。以及举报内容。', '보관 항목: 이메일, 닉네임, 좋아요와 재생목록, 팔로우(팔로우한 상대에게만 닉네임이 보입니다. 가입하면 Poroly 공식을 자동 팔로우하며 언제든 해제 가능), 프로필 소개와 링크, 댓글(GIF 포함), porori와 답글(다른 이용자에게 공개), 응원(작성자에게는 응원이 있었다는 것만 전달). porori 좋아요는 쓴 본인에게만 전달됩니다. 게시자는 X ID, 곡, 가사. 신고 내용.', 'Мы храним: e-mail, никнейм, лайки и плейлисты, подписки (ваш никнейм видит только тот, на кого вы подписаны; на официальный Poroly вы подписаны сразу и можете отписаться), описание и ссылки профиля, комментарии (с GIF), porori и ответы (видны другим), поддержку (артист знает лишь о факте, но не от кого). Лайки porori видит только автор. У авторов песен — X ID, песни, тексты. Содержание жалоб.'],
    ['使いみち：ログイン、承認、通知、問い合わせ対応。法律で必要な場合などを除き、第三者に渡しません。データの保存にSupabase、ページの配信にGitHub Pagesを使います。', 'Used for login, approval, notices and support. Not shared with third parties except as required by law. Data is stored with Supabase; pages are served by GitHub Pages.', '用途：登录、认证、通知、客服。除法律要求外不提供给第三方。数据存储使用Supabase，网页使用GitHub Pages。', '용도: 로그인, 승인, 알림, 문의 대응. 법률상 필요한 경우를 제외하고 제3자에게 제공하지 않습니다. 데이터 저장은 Supabase, 페이지 배포는 GitHub Pages를 사용합니다.', 'Используются для входа, одобрения, уведомлений и поддержки. Третьим лицам не передаются, кроме случаев по закону. Данные хранит Supabase, страницы раздаёт GitHub Pages.'],
    ['切り替えのため、ログインしたアカウントの情報をこの端末に保存します（ログアウトすると消えます）。退会するとデータを削除します。問い合わせ：poroly.official@gmail.com', 'For account switching, login info is saved on this device (removed on logout). Deleting your account deletes your data. Contact: poroly.official@gmail.com', '为便于切换账号，登录信息会保存在本设备（退出登录后删除）。注销账号后数据将删除。联系：poroly.official@gmail.com', '계정 전환을 위해 로그인 정보를 이 기기에 저장합니다(로그아웃하면 삭제). 탈퇴하면 데이터를 삭제합니다. 문의: poroly.official@gmail.com', 'Для переключения аккаунтов данные входа сохраняются на устройстве (удаляются при выходе). При удалении аккаунта данные стираются. Связь: poroly.official@gmail.com'],
    ['この版は、名前やメールアドレスを集めていません。いいねと再生リストは、あなたのスマホの中だけに保存します。', 'This version collects no names or emails. Likes and playlists are stored only on your phone.', '此版本不收集姓名或邮箱。喜欢和播放列表只保存在您的手机里。', '이 버전은 이름이나 이메일을 수집하지 않습니다.', 'Эта версия не собирает имена и e-mail.'],
    ['ページの配信にはGitHub Pagesを使っています。', 'Pages are served by GitHub Pages.', '网页由GitHub Pages提供。', '페이지는 GitHub Pages로 배포합니다.', 'Страницы раздаёт GitHub Pages.'],
    ['ログインと曲の投稿は準備中です。', 'Login and posting are coming soon.', '登录和投稿功能准备中。', '로그인과 곡 게시는 준비 중입니다.', 'Вход и публикация скоро.'],
    ['運営：NAGUWAVE', 'Run by NAGUWAVE', '运营：NAGUWAVE', '운영: NAGUWAVE', 'Оператор: NAGUWAVE'],
    ['Porolyができました', 'Poroly is here', 'Poroly上线了', 'Poroly가 생겼어요', 'Poroly открылся'],
    ['曲の再生、投稿、コメント、ぽろりが使えます。', 'You can listen, post songs, comment and write porori.', '可以听歌、投稿、评论和发porori。', '곡 재생, 게시, 댓글, porori를 사용할 수 있습니다.', 'Слушайте, публикуйте, комментируйте и пишите porori.'],
    ['再生位置', 'Playback position', '播放进度', '재생 위치', 'Позиция'],
    ['曲を選んでください', 'Pick a song', '请选择歌曲', '곡을 골라주세요', 'Выберите песню'],
    ['再生・一時停止', 'Play / pause', '播放/暂停', '재생/일시정지', 'Пуск / пауза'],
    ['次の曲', 'Next', '下一首', '다음 곡', 'Следующая'],
    ['前の曲', 'Previous', '上一首', '이전 곡', 'Предыдущая'],
    ['一曲リピート', 'Repeat one', '单曲循环', '한 곡 반복', 'Повтор песни'],
    ['おまかせ', 'Shuffle', '随机', '랜덤', 'Случайно'],
    ['← 曲の一覧', '← Back to list', '← 返回列表', '← 목록으로', '← К списку'],
    ['♡ いいね', '♡ Like', '♡ 喜欢', '♡ 좋아요', '♡ Нравится'],
    ['♥ いいね', '♥ Liked', '♥ 已喜欢', '♥ 좋아요', '♥ Нравится'],
    ['＋ 再生リスト', '+ Playlist', '＋ 播放列表', '+ 재생목록', '+ Плейлист'],
    ['新しいリストの名前', 'New playlist name', '新列表名称', '새 목록 이름', 'Название плейлиста'],
    ['作る', 'Create', '创建', '만들기', 'Создать'],
    ['歌詞', 'Lyrics', '歌词', '가사', 'Текст'],
    ['この曲を送る', 'Share song', '分享歌曲', '곡 공유', 'Поделиться'],
    ['この曲を通報する', 'Report this song', '举报此歌曲', '이 곡 신고', 'Пожаловаться на песню'],
    ['アーティスト', 'Artist', '艺术家', '아티스트', 'Артист'],
    ['運営', 'Staff', '运营', '운영', 'Команда'],
    ['ニコニコ', 'Niconico', 'Niconico', '니코니코', 'Niconico'],
    ['リットリンク', 'lit.link', 'lit.link', 'lit.link', 'lit.link'],
    ['リンク', 'Link', '链接', '링크', 'Ссылка'],
    ['動画', 'Video', '视频', '동영상', 'Видео'],
    ['テレビ', 'TV', '电视', 'TV', 'ТВ'],
    ['音楽', 'Music', '音乐', '음악', 'Музыка'],
    ['つぶやき', 'Posts', '动态', '포스트', 'Посты'],
    ['マイク', 'Mic', '麦克风', '마이크', 'Микрофон'],
    ['ヘッドホン', 'Headphones', '耳机', '헤드폰', 'Наушники'],
    ['ダウンロード', 'Download', '下载', '다운로드', 'Скачать'],
    ['応援', 'Cheer', '应援', '응원', 'Поддержка'],
    ['本', 'Book', '书', '책', 'Книга'],
    ['ゲーム', 'Game', '游戏', '게임', 'Игра'],
    ['プレゼント', 'Gift', '礼物', '선물', 'Подарок'],
    ['予定', 'Schedule', '日程', '일정', 'Расписание'],
    ['サイト', 'Website', '网站', '사이트', 'Сайт'],
    ['ショップ', 'Shop', '商店', '상점', 'Магазин'],
    ['イラスト', 'Illustration', '插画', '일러스트', 'Иллюстрация'],
    ['写真', 'Photo', '照片', '사진', 'Фото'],
    ['メール', 'Email', '邮件', '메일', 'Почта'],
    ['お気に入り', 'Favorite', '收藏', '즐겨찾기', 'Избранное'],
    ['アイコン', 'Icon', '图标', '아이콘', 'Значок'],
    ['リンクをコピーしました', 'Link copied', '链接已复制', '링크를 복사했습니다', 'Ссылка скопирована'],
    ['プロフィールを共有', 'Share profile', '分享主页', '프로필 공유', 'Поделиться профилем'],
    ['プロフィールを編集', 'Edit profile', '编辑资料', '프로필 편집', 'Изменить профиль'],
    ['曲がありません', 'No songs', '没有歌曲', '곡이 없습니다', 'Песен нет'],
    ['曲', 'songs', '首', '곡', 'песен'],
    ['歌詞はまだ登録されていません', 'No lyrics yet', '暂无歌词', '아직 가사가 없습니다', 'Текста пока нет'],
    ['このリストを消す', 'Delete this playlist', '删除此列表', '이 목록 삭제', 'Удалить плейлист'],
    ['まだ曲がありません', 'No songs yet', '还没有歌曲', '아직 곡이 없습니다', 'Пока нет песен'],
    ['再生画面の「＋ 再生リスト」から作れます', 'Create one with "+ Playlist" on the player', '可在播放页面的“＋ 播放列表”创建', '재생 화면의 "+ 재생목록"에서 만들 수 있어요', 'Создайте через «+ Плейлист» в плеере'],
    ['再生画面の♡を押すと、ここに入ります', 'Tap ♡ on the player to add songs here', '在播放页面点♡即可收藏到这里', '재생 화면의 ♡를 누르면 여기에 담겨요', 'Нажмите ♡ в плеере — песня появится здесь'],
    ['再生ボタンを押してください', 'Press play', '请点击播放按钮', '재생 버튼을 눌러주세요', 'Нажмите «Пуск»'],
    ['曲をタップしてください', 'Tap a song', '请点击歌曲', '곡을 눌러주세요', 'Нажмите на песню'],
    ['自分のスマホから選んだ曲は送れません', 'Songs from your phone cannot be shared', '手机本地歌曲无法分享', '내 폰에서 고른 곡은 보낼 수 없습니다', 'Песнями с телефона поделиться нельзя'],
    ['この曲は再生できません。MP3かM4Aで試してください', "Can't play this song. Try MP3 or M4A", '无法播放，请尝试MP3或M4A', '재생할 수 없습니다. MP3나 M4A로 시도해주세요', 'Не удаётся воспроизвести. Попробуйте MP3 или M4A'],
    ['もう一度戻ると閉じます', 'Go back again to close', '再次返回即关闭', '한 번 더 뒤로 가면 닫힙니다', 'Ещё раз «назад» — закрыть'],
    ['更新がありました。再読み込みしてください', 'Poroly was updated. Please reload', '有新版本，请重新加载', '업데이트가 있어요. 새로고침해주세요', 'Вышло обновление. Перезагрузите'],
    ['再読み込み', 'Reload', '重新加载', '새로고침', 'Обновить'],
    ['読み込みに失敗しました。通信を確認して開き直してください。', 'Failed to load. Check your connection and reopen.', '加载失败，请检查网络后重新打开。', '불러오지 못했습니다. 통신 상태를 확인하고 다시 열어주세요.', 'Ошибка загрузки. Проверьте сеть и откройте заново.'],
    ['曲の通報は再生画面からできます。', 'You can report songs from the player.', '可在播放页面举报歌曲。', '곡 신고는 재생 화면에서 할 수 있습니다.', 'Пожаловаться на песню можно в плеере.'],
    ['もう一度ログインが必要です。「別のアカウントを追加」から入ってください', 'Please log in again via "Add another account"', '需要重新登录，请从“添加其他账号”进入', '다시 로그인이 필요합니다. "다른 계정 추가"로 들어가주세요', 'Войдите снова через «Добавить аккаунт»'],
    ['聴くには登録（ログイン）が必要です。', 'Sign up (log in) to listen.', '收听需要注册（登录）。', '들으려면 가입(로그인)이 필요합니다.', 'Чтобы слушать, нужно войти.'],
    ['Googleでログイン', 'Log in with Google', '使用Google登录', 'Google로 로그인', 'Войти через Google'],
    ['LINEやXの中で開くとログインできないことがあります。そのときはChromeやSafariで開いてください。', 'Login may fail inside LINE or X. If so, open in Chrome or Safari.', '在LINE或X内打开可能无法登录，请用Chrome或Safari打开。', 'LINE이나 X 안에서 열면 로그인이 안 될 수 있습니다. Chrome이나 Safari에서 열어주세요.', 'Внутри LINE или X вход может не работать — откройте в Chrome или Safari.'],
    ['ニックネーム（30文字まで）', 'Nickname (up to 30)', '昵称（30字以内）', '닉네임 (30자까지)', 'Никнейм (до 30)'],
    ['利用規約とプライバシーに同意します（未成年の方は保護者の同意を得ています）', 'I agree to the Terms and Privacy (minors: I have guardian consent)', '我同意使用条款和隐私政策（未成年人已征得监护人同意）', '이용약관과 개인정보에 동의합니다 (미성년자는 보호자 동의를 받았습니다)', 'Согласен с Условиями и Конфиденциальностью (несовершеннолетние — с согласия опекуна)'],
    ['はじめる', 'Start', '开始', '시작하기', 'Начать'],
    ['ログアウト', 'Log out', '退出登录', '로그아웃', 'Выйти'],
    ['フォロー中', 'Following', '已关注', '팔로잉', 'Подписки'],
    ['フォローする', 'Follow', '关注', '팔로우', 'Подписаться'],
    ['フォロー（あなただけに見えます）', 'Following (only you see this)', '关注（仅自己可见）', '팔로우 (나에게만 보임)', 'Подписки (видите только вы)'],
    ['フォロワー', 'Followers', '粉丝', '팔로워', 'Подписчики'],
    ['まだいません', 'None yet', '暂无', '아직 없습니다', 'Пока никого'],
    ['どこが問題ですか？（500文字まで）', "What's the problem? (up to 500)", '请说明问题（500字以内）', '무엇이 문제인가요? (500자까지)', 'В чём проблема? (до 500)'],
    ['この曲はもう通報しています。', 'You already reported this song.', '您已举报过此歌曲。', '이미 신고한 곡입니다.', 'Вы уже жаловались на эту песню.'],
    ['通報しました。管理人が確認します。', 'Reported. The admin will check.', '已举报，管理员会确认。', '신고했습니다. 관리자가 확인합니다.', 'Жалоба отправлена, администратор проверит.'],
    ['曲の再生画面の「この曲を引用してぽろり」から書けます。', 'Write one with "Quote this song" on the player.', '在播放页面点“引用此歌曲发porori”即可发布。', '재생 화면의 "이 곡을 인용해 porori"에서 쓸 수 있어요.', 'Напишите через «Цитировать песню» в плеере.'],
    ['まだぽろりはありません。', 'No porori yet.', '还没有porori。', '아직 porori가 없습니다.', 'Пока нет porori.'],
    ['いいねしたぽろり', 'Liked porori', '赞过的porori', '좋아요한 porori', 'Понравившиеся porori'],
    ['ぽろりの♡を押すと、ここに入ります', 'Tap ♡ on a porori to save it here', '点porori的♡即可收藏到这里', 'porori의 ♡를 누르면 여기에 담겨요', 'Нажмите ♡ на porori, чтобы сохранить здесь'],
    ['コメントする', 'Comment', '发表评论', '댓글 달기', 'Комментировать'],
    ['コメント（500文字まで）', 'Comment (up to 500)', '评论（500字以内）', '댓글 (500자까지)', 'Комментарий (до 500)'],
    ['送る', 'Send', '发送', '보내기', 'Отправить'],
    ['❝ この曲を引用してぽろり', '❝ Quote this song (porori)', '❝ 引用此歌曲发porori', '❝ 이 곡을 인용해 porori', '❝ Цитировать песню (porori)'],
    ['📣 この曲に応援が届いています（あなただけに見えます）', '📣 This song got a cheer (only you see this)', '📣 这首歌收到了应援（仅自己可见）', '📣 이 곡에 응원이 도착했어요 (나에게만 보임)', '📣 Песню поддержали (видите только вы)'],
    ['📣 応援しています', '📣 Cheering', '📣 已应援', '📣 응원 중', '📣 Вы поддерживаете'],
    ['📣 この曲を応援する', '📣 Cheer this song', '📣 为这首歌应援', '📣 이 곡 응원하기', '📣 Поддержать песню'],
    ['この曲の感想', 'Thoughts on this song', '这首歌的感想', '이 곡의 감상', 'Отзывы о песне'],
    ['この曲はコメントを受け付けていません。', 'Comments are off for this song.', '此歌曲已关闭评论。', '이 곡은 댓글을 받지 않습니다.', 'Комментарии отключены.'],
    ['翻訳', 'Translate', '翻译', '번역', 'Перевести'],
    ['📌 ピン留め', '📌 Pinned', '📌 置顶', '📌 고정됨', '📌 Закреплено'],
    ['♥ 作者より', '♥ From the artist', '♥ 作者点赞', '♥ 작곡자로부터', '♥ От автора'],
    ['返信', 'Reply', '回复', '답글', 'Ответить'],
    ['返信する', 'Reply', '回复', '답글 달기', 'Ответить'],
    ['編集', 'Edit', '编辑', '수정', 'Изменить'],
    ['コメントを直す', 'Edit comment', '修改评论', '댓글 수정', 'Изменить комментарий'],
    ['保存する', 'Save', '保存', '저장', 'Сохранить'],
    ['保存', 'Save', '保存', '저장', 'Сохранить'],
    ['♥ を外す', 'Remove ♥', '取消♥', '♥ 취소', 'Убрать ♥'],
    ['♡ ハート', '♡ Heart', '♡ 点赞', '♡ 하트', '♡ Сердечко'],
    ['ピンを外す', 'Unpin', '取消置顶', '고정 해제', 'Открепить'],
    ['ピン留め', 'Pin', '置顶', '고정', 'Закрепить'],
    ['通報', 'Report', '举报', '신고', 'Жалоба'],
    ['このコメントはもう通報しています。', 'You already reported this comment.', '您已举报过此评论。', '이미 신고한 댓글입니다.', 'Вы уже жаловались на этот комментарий.'],
    ['削除', 'Delete', '删除', '삭제', 'Удалить'],
    ['このコメントを削除しますか？（返信も消えます）', 'Delete this comment? (replies too)', '删除此评论吗？（回复也会删除）', '이 댓글을 삭제할까요? (답글도 삭제)', 'Удалить комментарий (вместе с ответами)?'],
    ['❝ ぽろり', '❝ porori', '❝ porori', '❝ porori', '❝ porori'],
    ['♥ いいねが届いています（あなただけに見えます）', '♥ You got a like (only you see this)', '♥ 收到了赞（仅自己可见）', '♥ 좋아요가 도착했어요 (나에게만 보임)', '♥ Вам поставили лайк (видите только вы)'],
    ['見えなくする', 'Hide', '隐藏', '숨기기', 'Скрыть'],
    ['このぽろりを、曲のページとあなたの画面から見えなくしますか？（タイムラインには残ります）', 'Hide this porori from the song page and your screen? (It stays on the timeline)', '在歌曲页面和您的屏幕上隐藏此porori吗？（时间线上仍保留）', '이 porori를 곡 페이지와 내 화면에서 숨길까요? (타임라인에는 남습니다)', 'Скрыть porori со страницы песни и у себя? (В ленте останется)'],
    ['このぽろりはもう通報しています。', 'You already reported this porori.', '您已举报过此porori。', '이미 신고한 porori입니다.', 'Вы уже жаловались на это porori.'],
    ['このぽろりを削除しますか？', 'Delete this porori?', '删除此porori吗？', '이 porori를 삭제할까요?', 'Удалить это porori?'],
    ['GIFを貼る（3MBまで）', 'Attach a GIF (up to 3MB)', '添加GIF（3MB以内）', 'GIF 첨부 (3MB까지)', 'Прикрепить GIF (до 3 МБ)'],
    ['GIFをやめる', 'Remove GIF', '移除GIF', 'GIF 빼기', 'Убрать GIF'],
    ['GIFの画像を選んでください。', 'Please choose a GIF image.', '请选择GIF图片。', 'GIF 이미지를 골라주세요.', 'Выберите GIF.'],
    ['GIFは3MBまでです。', 'GIFs must be 3MB or less.', 'GIF最大3MB。', 'GIF는 3MB까지입니다.', 'GIF не больше 3 МБ.'],
    ['やめる', 'Cancel', '取消', '취소', 'Отмена'],
    ['ひとこと（140文字まで）', 'Your porori (up to 140)', '一句话（140字以内）', '한마디 (140자까지)', 'Пара слов (до 140)'],
    ['ぽろりする', 'Post', '发布', '올리기', 'Опубликовать'],
    ['みんなに見えます。比べたり、下げたりしないでね。', "Everyone can see it. Please don't compare or put down.", '所有人可见。请不要比较或贬低。', '모두에게 보입니다. 비교하거나 깎아내리지 말아주세요.', 'Видно всем. Не сравнивайте и не принижайте.'],
    ['もとに戻す', 'Undo', '撤销', '되돌리기', 'Вернуть'],
    ['見えなくしたぽろり', 'Hidden porori', '已隐藏的porori', '숨긴 porori', 'Скрытые porori'],
    ['活動名', 'Artist name', '艺名', '활동명', 'Творческое имя'],
    ['XのID（@なし）', 'X ID (without @)', 'X账号（不含@）', 'X ID (@ 제외)', 'X ID (без @)'],
    ['申請する', 'Apply', '申请', '신청', 'Подать заявку'],
    ['曲を投稿したい', 'Want to post songs', '我想投稿歌曲', '곡을 올리고 싶어요', 'Хочу публиковать песни'],
    ['申請を取り消す', 'Cancel application', '撤销申请', '신청 취소', 'Отозвать заявку'],
    ['Xでポストする', 'Post on X', '在X发布', 'X에 게시', 'Опубликовать в X'],
    ['申請中（あと少し！）', 'Application pending (almost there!)', '审核中（快好了！）', '신청 중 (거의 다 됐어요!)', 'Заявка на рассмотрении (почти готово!)'],
    ['② あとは待つだけ。管理人が確認したら、ここで曲を投稿できるようになります', '② Then just wait. Once the admin confirms, you can post songs here', '② 然后等待即可。管理员确认后，就可以在这里投稿了', '② 이제 기다리기만 하면 됩니다. 관리자가 확인하면 여기에서 곡을 올릴 수 있어요', '② Теперь ждите. После проверки здесь можно будет публиковать песни'],
    ['ポストしたくないときは、Xのプロフィールに合言葉を書いてもOKです。確認が終わったら消して大丈夫です。', "If you'd rather not post, put the code in your X profile. You can remove it after approval.", '如果不想发帖，也可以把验证码写在X简介里。确认后可删除。', '게시하기 싫다면 X 프로필에 코드를 적어도 됩니다. 확인 후에는 지워도 돼요.', 'Не хотите постить — добавьте код в профиль X. После проверки можно убрать.'],
    ['申請は承認されませんでした', 'Your application was not approved', '申请未通过', '신청이 승인되지 않았습니다', 'Заявка отклонена'],
    ['投稿は停止されています', 'Posting is suspended', '投稿已被停用', '게시가 정지되었습니다', 'Публикация приостановлена'],
    ['お問い合わせはメールでお願いします。', 'Please contact us by email.', '请通过邮件联系我们。', '문의는 메일로 부탁드립니다.', 'Напишите нам на почту.'],
    ['変換の部品を読みこめません', 'Could not load the converter', '无法加载转换组件', '변환 모듈을 불러올 수 없습니다', 'Не удалось загрузить конвертер'],
    ['この形のファイルは変換できません。WAVかMP3で試してください', "Can't convert this file type. Try WAV or MP3", '无法转换此格式，请尝试WAV或MP3', '이 형식은 변환할 수 없습니다. WAV나 MP3로 시도해주세요', 'Этот формат не конвертируется. Попробуйте WAV или MP3'],
    ['リストの名前（30文字まで）', 'Playlist name (up to 30)', '列表名称（30字以内）', '목록 이름 (30자까지)', 'Название (до 30)'],
    ['名前を入れて、曲を1つ以上えらんでください。', 'Enter a name and pick at least one song.', '请输入名称并至少选择一首歌。', '이름을 입력하고 곡을 1개 이상 골라주세요.', 'Введите название и выберите хотя бы одну песню.'],
    ['保存しました。', 'Saved.', '已保存。', '저장했습니다.', 'Сохранено.'],
    ['保存しました', 'Saved', '已保存', '저장했습니다', 'Сохранено'],
    ['＋ 新しいリストを作る', '+ New playlist', '＋ 新建列表', '+ 새 목록 만들기', '+ Новый плейлист'],
    ['再生リスト（プロフィールに出ます）', 'Playlists (shown on your profile)', '播放列表（显示在主页）', '재생목록 (프로필에 표시)', 'Плейлисты (видны в профиле)'],
    ['読みこみ中…', 'Loading…', '读取中…', '불러오는 중…', 'Загрузка…'],
    ['音量をそろえました。', 'Volume leveled.', '音量已统一。', '음량을 맞췄습니다.', 'Громкость выровнена.'],
    ['曲ごとの音量の差をなくします。終わるまで、この画面のままにしてください。', 'Evens out volume between songs. Keep this screen open until done.', '统一各首歌的音量。完成前请停留在此页面。', '곡마다 다른 음량을 맞춥니다. 끝날 때까지 이 화면을 유지해주세요.', 'Выравнивает громкость песен. Не уходите с экрана до конца.'],
    ['曲ファイル（WAVなどは自動でMP3に変換します）', 'Song file (WAV etc. is converted to MP3)', '歌曲文件（WAV等会自动转为MP3）', '곡 파일 (WAV 등은 자동으로 MP3 변환)', 'Файл песни (WAV и др. конвертируются в MP3)'],
    ['曲の画像（なくてもOK。正方形に切り取ります）', 'Cover image (optional, cropped square)', '封面图片（可选，裁剪为正方形）', '곡 이미지 (선택, 정사각형으로 자름)', 'Обложка (необязательно, квадрат)'],
    ['曲名', 'Title', '歌名', '곡 제목', 'Название'],
    ['歌声ソフト（例：初音ミク、重音テト）', 'Voice (e.g. Hatsune Miku, Kasane Teto)', '歌声库（如：初音未来、重音Teto）', '음성 (예: 하츠네 미쿠, 카사네 테토)', 'Голос (напр. Хацунэ Мику, Касанэ Тэто)'],
    ['気分タグ（空白で区切る、5つまで）', 'Mood tags (space-separated, up to 5)', '心情标签（空格分隔，最多5个）', '분위기 태그 (공백으로 구분, 5개까지)', 'Теги настроения (через пробел, до 5)'],
    ['歌詞（なくてもOK）', 'Lyrics (optional)', '歌词（可选）', '가사 (선택)', 'Текст (необязательно)'],
    ['自分で作った曲で、配信する権利があります。JASRACやNexToneに管理を預けていない曲です（画像も使っていいものです）', "I made this song and have the right to distribute it. It is not managed by JASRAC or NexTone (and I may use the image).", '这是我自己创作并有权发布的歌曲，未委托JASRAC或NexTone管理（图片也有权使用）', '직접 만든 곡이며 배포 권리가 있습니다. JASRAC・NexTone에 관리를 맡기지 않은 곡입니다 (이미지도 사용 가능한 것)', 'Я автор песни и вправе её распространять. Она не под управлением JASRAC или NexTone (и картинку использовать можно)'],
    ['公開する', 'Publish', '发布', '공개하기', 'Опубликовать'],
    ['曲ファイルを選んでください', 'Choose a song file', '请选择歌曲文件', '곡 파일을 골라주세요', 'Выберите файл песни'],
    ['元のファイルは200MBまでです', 'Source file must be 200MB or less', '原文件最大200MB', '원본 파일은 200MB까지입니다', 'Исходный файл — до 200 МБ'],
    ['曲名、歌声、権利の確認が必要です', 'Title, voice and rights confirmation are required', '需要填写歌名、歌声库并确认权利', '곡 제목, 음성, 권리 확인이 필요합니다', 'Нужны название, голос и подтверждение прав'],
    ['曲が長すぎます（MP3で15MBまで）', 'Song is too long (MP3 up to 15MB)', '歌曲过长（MP3最大15MB）', '곡이 너무 깁니다 (MP3 15MB까지)', 'Песня слишком длинная (MP3 до 15 МБ)'],
    ['アップロード中…', 'Uploading…', '上传中…', '업로드 중…', 'Загрузка на сервер…'],
    ['公開しました🎉', 'Published 🎉', '发布成功🎉', '공개했습니다 🎉', 'Опубликовано 🎉'],
    ['ドラッグして順番を変える', 'Drag to reorder', '拖动排序', '끌어서 순서 변경', 'Перетащите, чтобы изменить порядок'],
    ['曲への応援が50届くと、最初の実績がもらえます。', 'You get your first badge at 50 cheers.', '收到50次应援即可获得第一个成就。', '응원 50개를 받으면 첫 업적이 생겨요.', 'Первое достижение — за 50 поддержек.'],
    ['曲の画像を変える', 'Change cover image', '更换封面', '곡 이미지 변경', 'Сменить обложку'],
    ['画像を変えました', 'Image changed', '图片已更换', '이미지를 바꿨습니다', 'Картинка изменена'],
    ['この曲のコメントを受け付ける', 'Allow comments on this song', '允许评论此歌曲', '이 곡의 댓글 받기', 'Разрешить комментарии'],
    ['（非公開中）', '(hidden)', '（未公开）', '(비공개)', '(скрыто)'],
    ['歌詞を保存', 'Save lyrics', '保存歌词', '가사 저장', 'Сохранить текст'],
    ['この曲を削除', 'Delete this song', '删除此歌曲', '이 곡 삭제', 'Удалить песню'],
    ['曲を投稿する', 'Post a song', '投稿歌曲', '곡 올리기', 'Опубликовать песню'],
    ['実績（あなただけに見えます）', 'Badges (only you see this)', '成就（仅自己可见）', '업적 (나에게만 보임)', 'Достижения (видите только вы)'],
    ['自分の曲', 'My songs', '我的歌曲', '내 곡', 'Мои песни'],
    ['≡ をつかんで動かすと、プロフィールに並ぶ順番を変えられます', 'Drag ≡ to change the order on your profile', '拖动≡可调整主页上的顺序', '≡을 끌면 프로필에 보이는 순서를 바꿀 수 있어요', 'Перетаскивайте ≡, чтобы менять порядок в профиле'],
    ['まだありません', 'Nothing yet', '暂无', '아직 없습니다', 'Пока ничего'],
    ['画像を読みこめません', 'Could not load the image', '无法读取图片', '이미지를 불러올 수 없습니다', 'Не удалось открыть картинку'],
    ['これにする', 'Use this', '就用这个', '이걸로', 'Выбрать'],
    ['枠を指で動かせます。角を引っぱると大きさが変わります', 'Drag the frame; pull a corner to resize', '可用手指移动边框，拖动角调整大小', '틀을 손가락으로 옮기고, 모서리를 당겨 크기를 바꿔요', 'Двигайте рамку пальцем, тяните угол для размера'],
    ['アプリが新しくなりました。読み込み直すので、もう一度押してください。', 'The app was updated. It will reload; please tap again.', '应用已更新，即将重新加载，请再点一次。', '앱이 업데이트되었습니다. 새로고침 후 다시 눌러주세요.', 'Приложение обновилось. После перезагрузки нажмите ещё раз.'],
    ['変更', 'Change', '更换', '변경', 'Сменить'],
    ['ヘッダー画像を変更', 'Change header image', '更换页眉图片', '헤더 이미지 변경', 'Сменить шапку'],
    ['活動名（30文字まで）', 'Artist name (up to 30)', '艺名（30字以内）', '활동명 (30자까지)', 'Творческое имя (до 30)'],
    ['紹介文（500文字まで）', 'Bio (up to 500)', '简介（500字以内）', '소개 (500자까지)', 'О себе (до 500)'],
    ['＋ リンクを追加', '+ Add link', '＋ 添加链接', '+ 링크 추가', '+ Добавить ссылку'],
    ['表示する名前（なくてもOK）', 'Label (optional)', '显示名称（可选）', '표시 이름 (선택)', 'Подпись (необязательно)'],
    ['名前とアイコンを変える', 'Change label and icon', '修改名称和图标', '이름과 아이콘 변경', 'Изменить подпись и значок'],
    ['消す', 'Remove', '移除', '삭제', 'Убрать'],
    ['← 戻る', '← Back', '← 返回', '← 뒤로', '← Назад'],
    ['ここに書いたことは、ほかの人にも見えます。', 'What you write here is visible to others.', '此处内容他人可见。', '여기에 쓴 내용은 다른 사람에게도 보입니다.', 'Это увидят другие.'],
    ['リンクは https:// で始まるURLを入れてください。', 'Links must start with https://', '链接须以 https:// 开头。', '링크는 https:// 로 시작해야 합니다.', 'Ссылка должна начинаться с https://'],
    ['リンクを貼れるのはアーティストだけです。', 'Only artists can add links.', '仅艺术家可以添加链接。', '링크는 아티스트만 넣을 수 있습니다.', 'Ссылки могут добавлять только артисты.'],
    ['活動名を入れてください。', 'Enter an artist name.', '请输入艺名。', '활동명을 입력해주세요.', 'Введите творческое имя.'],
    ['さん', '', '', '님', ''],
    ['自分のページを見る', 'View my page', '查看我的主页', '내 페이지 보기', 'Моя страница'],
    ['アカウント切り替え', 'Switch account', '切换账号', '계정 전환', 'Сменить аккаунт'],
    ['＋ 別のアカウントを追加', '+ Add another account', '＋ 添加其他账号', '+ 다른 계정 추가', '+ Добавить аккаунт'],
    ['退会する', 'Delete account', '注销账号', '탈퇴하기', 'Удалить аккаунт'],
    ['退会すると、投稿した曲やいいねもすべて消えます。元に戻せません。よろしいですか？', 'Deleting your account removes your songs and likes permanently. Continue?', '注销后，您投稿的歌曲和喜欢将全部删除且无法恢复。确定吗？', '탈퇴하면 올린 곡과 좋아요가 모두 삭제되며 되돌릴 수 없습니다. 계속할까요?', 'Все песни и лайки будут удалены безвозвратно. Продолжить?'],
    ['届いた感想と返信', 'Responses and replies', '收到的感想和回复', '도착한 감상과 답글', 'Отзывы и ответы'],
    ['↻ 新着曲を更新', '↻ Refresh songs', '↻ 刷新新歌', '↻ 새 곡 새로고침', '↻ Обновить песни'],
    ['✓ 更新しました', '✓ Updated', '✓ 已刷新', '✓ 업데이트됨', '✓ Обновлено'],
    ['Xでお知らせする', 'Share on X', '在X上分享', 'X에 알리기', 'Рассказать в X'],
    ['閉じる', 'Close', '关闭', '닫기', 'Закрыть'],
    ['返信を表示', 'View replies', '查看回复', '답글 보기', 'Показать ответы'],
    ['返信を隠す', 'Hide replies', '收起回复', '답글 숨기기', 'Скрыть ответы'],
    ['この返信を削除しますか？', 'Delete this reply?', '删除此回复吗？', '이 답글을 삭제할까요?', 'Удалить этот ответ?'],
    ['この返信はもう通報しています。', 'You already reported this reply.', '您已举报过此回复。', '이미 신고한 답글입니다.', 'Вы уже жаловались на этот ответ.'],
    ['Porolyへようこそ', 'Welcome to Poroly', '欢迎来到Poroly', 'Poroly에 오신 걸 환영해요', 'Добро пожаловать в Poroly'],
    ['❝ ぽろりって？', '❝ What is a porori?', '❝ porori是什么？', '❝ porori란?', '❝ Что такое porori?'],
    ['曲を引用して書く、140文字までのひとことです。ホームに並んで、ほかの人が曲と出会うきっかけになります。', 'A short note (up to 140 characters) quoting a song. It appears on Home and helps others discover the song.', '引用歌曲写的短评（140字以内）。会显示在首页，帮助他人遇见这首歌。', '곡을 인용해 쓰는 140자까지의 한마디입니다. 홈에 올라가 다른 사람이 곡을 만나는 계기가 됩니다.', 'Короткая заметка (до 140 знаков) с цитатой песни. Она появляется на главной и помогает другим найти песню.'],
    ['💬 コメント', '💬 Comments', '💬 评论', '💬 댓글', '💬 Комментарии'],
    ['曲のページに残る感想です。', 'Thoughts that stay on the song page.', '留在歌曲页面的感想。', '곡 페이지에 남는 감상입니다.', 'Отзывы на странице песни.'],
    ['📣 応援', '📣 Cheer', '📣 应援', '📣 응원', '📣 Поддержка'],
    ['作った人にだけ届きます。', 'Only the creator receives it.', '只会传达给作者。', '만든 사람에게만 전달됩니다.', 'Её видит только автор.'],
    ['ここには、順位も数もありません。', 'No rankings and no numbers here.', '这里没有排名，也没有数字。', '여기에는 순위도 숫자도 없습니다.', 'Здесь нет рейтингов и цифр.'],
    ['アーティスト登録が承認されました', 'Your artist registration was approved', '艺术家认证已通过', '아티스트 등록이 승인되었습니다', 'Вы одобрены как артист'],
    ['マイページから曲を投稿できます。', 'You can now post songs from My Page.', '现在可以在“我的”页面投稿了。', '마이페이지에서 곡을 올릴 수 있어요.', 'Теперь публикуйте песни в профиле.'],
    ['このプロフィールは見つかりませんでした', 'Profile not found', '找不到该主页', '프로필을 찾을 수 없습니다', 'Профиль не найден'],
    ['読み込み中…', 'Loading…', '加载中…', '불러오는 중…', 'Загрузка…'],
    ['開き直す', 'Reopen', '重新打开', '다시 열기', 'Открыть заново'],
    ['言葉', 'Language', '语言', '언어', 'Язык'],
    // サーバーから返る注意
    ['使えない言葉が入っています。言いかたを変えてください', 'Contains a blocked word. Please rephrase', '包含禁用词，请换个说法', '사용할 수 없는 단어가 있습니다. 표현을 바꿔주세요', 'Есть запрещённое слово. Перефразируйте'],
    ['ぽろりにリンクは貼れません', 'Links are not allowed in porori', 'porori不能添加链接', 'porori에는 링크를 넣을 수 없습니다', 'В porori нельзя добавлять ссылки'],
    ['コメントにリンクは貼れません', 'Links are not allowed in comments', '评论不能添加链接', '댓글에는 링크를 넣을 수 없습니다', 'В комментарии нельзя добавлять ссылки'],
    ['少し時間をあけてから、ぽろりしてください', 'Please wait a little before posting again', '请稍后再发', '잠시 후에 올려주세요', 'Подождите немного перед новой записью'],
    ['少し時間をあけてから、コメントしてください', 'Please wait a little before commenting again', '请稍后再评论', '잠시 후에 댓글을 달아주세요', 'Подождите немного перед новым комментарием'],
    ['その名前は使えません', "That name can't be used", '该名称无法使用', '사용할 수 없는 이름입니다', 'Это имя использовать нельзя'],
    ['その名前はもう使われています', 'That name is already taken', '该名称已被使用', '이미 사용 중인 이름입니다', 'Это имя уже занято'],
    ['登録が必要です', 'Registration required', '需要注册', '가입이 필요합니다', 'Нужна регистрация'],
  ];
  const T = new Map(ROWS.map(r => [r[0], r.slice(1)]));

  // 名前や曲名が入る文。$1 などは訳さずにそのまま入る
  const PATTERNS = [
    [/^(.*) に切り替え$/, 'Switch to $1', '切换到 $1', '$1(으)로 전환', 'Переключиться на $1'],
    [/^(.*)さんへの返信$/, 'Reply to $1', '回复 $1', '$1님에게 답글', 'Ответ для $1'],
    [/^(.*)（編集済み）$/, '$1 (edited)', '$1（已编辑）', '$1 (수정됨)', '$1 (изменено)'],
    [/^● 「(.*)」にコメントが届いています$/, '● New comment on "$1"', '● 《$1》收到了评论', '● "$1"에 댓글이 도착했어요', '● Новый комментарий: «$1»'],
    [/^● 「(.*)」にぽろりが届いています$/, '● New porori on "$1"', '● 《$1》收到了porori', '● "$1"에 porori가 도착했어요', '● Новое porori: «$1»'],
    [/^「(.*)」にコメントが届いています$/, 'Comment on "$1"', '《$1》收到了评论', '"$1"에 댓글이 도착했어요', 'Комментарий: «$1»'],
    [/^「(.*)」にぽろりが届いています$/, 'Porori on "$1"', '《$1》收到了porori', '"$1"에 porori가 도착했어요', 'Porori: «$1»'],
    [/^● 「(.*)」のぽろりに返信が届いています$/, '● Reply to your porori on "$1"', '● 你在《$1》的porori收到了回复', '● "$1"의 porori에 답글이 도착했어요', '● Ответ на ваше porori: «$1»'],
    [/^「(.*)」のぽろりに返信が届いています$/, 'Reply to your porori on "$1"', '你在《$1》的porori收到了回复', '"$1"의 porori에 답글이 도착했어요', 'Ответ на ваше porori: «$1»'],
    [/^Porolyに『([\s\S]*)』を投稿しました$/, 'I posted "$1" on Poroly', '我在Poroly发布了《$1》', 'Poroly에 "$1"을(를) 올렸어요', 'Я опубликовал «$1» в Poroly'],
    [/^① @(\S+) で、合言葉をポストしてください$/, '① Post the code from @$1', '① 请用 @$1 发布验证码', '① @$1 계정으로 코드를 게시해주세요', '① Опубликуйте код с @$1'],
    [/^📣 応援 (\d+)$/, '📣 $1 cheers', '📣 应援 $1', '📣 응원 $1', '📣 Поддержка $1'],
    [/^音量をそろえる（(\d+)曲）$/, 'Level volume ($1 songs)', '统一音量（$1首）', '음량 맞추기 ($1곡)', 'Выровнять громкость ($1)'],
    [/^(\d+)曲$/, '$1 songs', '$1首', '$1곡', 'Песен: $1'],
    [/^(.*)のプロフィール｜Poroly$/, "$1's profile | Poroly", '$1的主页｜Poroly', '$1의 프로필｜Poroly', 'Профиль $1｜Poroly'],
    [/^この曲に出会えてよかった｜(.*)$/, 'Glad I found this song｜$1', '很高兴遇见这首歌｜$1', '이 곡을 만나서 다행이야｜$1', 'Рад, что нашёл эту песню｜$1'],
    [/^「(.*)」を消しますか？（曲は消えません）$/, 'Delete "$1"? (songs stay)', '删除“$1”吗？（歌曲不会删除）', '"$1"을(를) 삭제할까요? (곡은 남습니다)', 'Удалить «$1»? (песни останутся)'],
    [/^「(.*)」を消しますか？$/, 'Delete "$1"?', '删除“$1”吗？', '"$1"을(를) 삭제할까요?', 'Удалить «$1»?'],
    [/^「(.*)」を削除しますか？$/, 'Delete "$1"?', '删除“$1”吗？', '"$1"을(를) 삭제할까요?', 'Удалить «$1»?'],
    [/^Porolyのアーティスト申請をしました💧\nみんなもPorolyに投稿しよう！\n\n合言葉：([\s\S]*)$/, 'I applied to be a Poroly artist 💧\nJoin me!\n\n合言葉：$1', '我申请成为Poroly艺术家了💧\n大家也来投稿吧！\n\n合言葉：$1', 'Poroly 아티스트를 신청했어요💧\n함께 올려요!\n\n合言葉：$1', 'Подал заявку артиста в Poroly 💧\nПрисоединяйтесь!\n\n合言葉：$1'],
    [/^うまくいきませんでした：([\s\S]*)$/, 'Something went wrong: $1', '操作失败：$1', '실패했습니다: $1', 'Не получилось: $1'],
    [/^読み込みに失敗しました：([\s\S]*)$/, 'Failed to load: $1', '加载失败：$1', '불러오지 못했습니다: $1', 'Ошибка загрузки: $1'],
    [/^🎉 アーティスト登録が承認されました！\nマイページから曲を投稿できます。$/, '🎉 Your artist registration was approved!\nYou can post songs from My Page.', '🎉 艺术家认证已通过！\n可以在“我的”页面投稿了。', '🎉 아티스트 등록이 승인되었어요!\n마이페이지에서 곡을 올릴 수 있어요.', '🎉 Вы одобрены как артист!\nПубликуйте песни в профиле.'],
    [/^調整中… (.*)$/, 'Adjusting… $1', '调整中… $1', '조정 중… $1', 'Обработка… $1'],
    [/^音量をそろえてMP3に変換中… (.*)$/, 'Converting to MP3… $1', '正在转换为MP3… $1', 'MP3 변환 중… $1', 'Конвертация в MP3… $1'],
    [/^(\d+)曲目 (.*)$/, 'Song $1 $2', '第$1首 $2', '$1번째 곡 $2', 'Песня $1 $2'],
  ];

  const translate = raw => {
    if (n < 0 || !raw) return raw;
    const s = String(raw), core = s.trim();
    if (!core) return s;
    let out;
    const row = T.get(core);
    if (row) out = row[n];
    else for (const [re, ...to] of PATTERNS) {
      const m = core.match(re);
      if (m) { out = to[n].replace(/\$(\d)/g, (_, i) => translate(m[i])); break; }
    }
    if (out === undefined) return s;
    return s.slice(0, s.indexOf(core)) + out + s.slice(s.indexOf(core) + core.length);
  };
  window.TR = translate;

  // ---- 言葉を選ぶところ ----
  const picker = () => {
    const wrap = document.createElement('label'), sel = document.createElement('select');
    wrap.className = 'langpick';
    wrap.append('🌐', sel);
    sel.setAttribute('aria-label', 'Language / 言葉');
    for (const [code, name] of Object.entries(LANGS)) sel.append(new Option(name, code, false, code === lang));
    sel.onchange = () => {
      try { localStorage.setItem('poroly-lang', sel.value); } catch { }
      location.reload();
    };
    return wrap;
  };
  // どの画面でも右上から変えられる。ホームは「お知らせ」の横
  const bell = document.getElementById('bell');
  if (bell) {
    const side = document.createElement('span');
    side.className = 'topside';
    bell.replaceWith(side);
    side.append(picker(), bell);
  }
  for (const id of ['search', 'library', 'mypage', 'news']) {
    const head = document.querySelector('#' + id + ' > h2');
    if (!head) continue;
    const row = document.createElement('div');
    row.className = 'headrow';
    head.replaceWith(row);
    row.append(head, picker());
  }
  const gate = document.getElementById('gate');
  const gatePicker = () => { if (gate && gate.firstChild && !gate.querySelector('.langpick')) gate.append(picker()); };
  if (gate) new MutationObserver(gatePicker).observe(gate, { childList: true, subtree: true });

  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  if (n < 0) return;

  // 人が書いた内容には手を出さない
  const OWN = 'script, style, textarea, .body, #title, #now, #minisub, #lyrics, #artistname, #voices, #tags, .who b, .langpick select';
  const ATTRS = ['placeholder', 'aria-label', 'alt'];
  const text = node => {
    const p = node.parentElement;
    // 曲を選ぶ前の案内だけは訳す
    if (!p || (p.closest(OWN) && node.nodeValue !== '曲を選んでください' && node.nodeValue !== '再生ボタンを押してください' && node.nodeValue !== '歌詞はまだ登録されていません' && node.nodeValue !== '曲をタップしてください')) return;
    const to = translate(node.nodeValue);
    if (to !== node.nodeValue) node.nodeValue = to;
  };
  const attrs = el => ATTRS.forEach(a => {
    const v = el.getAttribute(a);
    if (v) { const to = translate(v); if (to !== v) el.setAttribute(a, to); }
  });
  const walk = root => {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1) return;
    attrs(root);
    root.childNodes.forEach(walk);
  };
  walk(document.body);
  const terms = document.querySelector('#terms > div');
  if (terms) {
    const note = document.createElement('p');
    note.textContent = ['This is a translation. The Japanese version is the official one.', '本页为译文，以日语版为准。', '번역본이며, 일본어판이 정본입니다.', 'Это перевод. Официальной является японская версия.'][n];
    terms.prepend(note);
  }
  new MutationObserver(list => list.forEach(m => {
    if (m.type === 'childList') m.addedNodes.forEach(walk);
    else if (m.type === 'characterData') text(m.target);
    else attrs(m.target);
  })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  for (const name of ['alert', 'confirm', 'prompt']) {
    const original = window[name].bind(window);
    window[name] = (message, ...rest) => {
      const whole = translate(message);
      // 「名前 ＋ 決まった文」や、複数行の文は、行ごとに訳す
      return original(whole !== message ? whole : String(message).split('\n').map(translate).join('\n'), ...rest);
    };
  }
})();
