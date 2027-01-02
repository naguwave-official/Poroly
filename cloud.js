// ログイン・アーティスト申請・投稿・通報（Supabase）
(() => {
  if (typeof POROLY === 'undefined' || !POROLY.url || !POROLY.key) return;

  const gate = $('gate'), account = $('account');
  gate.hidden = false;
  const say = (...nodes) => { gate.replaceChildren(el('h1', 'Poroly'), ...nodes); gate.hidden = false; };
  if (!window.supabase) { say(el('p', '読み込みに失敗しました。通信を確認して開き直してください。')); return; }

  const db = window.supabase.createClient(POROLY.url, POROLY.key, { auth: { flowType: 'pkce' } });
  const builtIn = songs.slice();
  const terms = $('terms'), privacy = $('privacy');
  privacy.querySelector('div').replaceChildren(
    el('p', '預かるもの：メールアドレス、ニックネーム、いいねと再生リスト、フォロー（フォローした相手には、あなたのニックネームが見えます。ほかの人には見えません。登録するとPoroly公式を最初からフォローします。公式のフォローは外せません。ほかのフォローはいつでも外せます）。プロフィールに書いた紹介文とリンク、コメント（貼ったGIFを含む）、ぽろりとその返信（ほかの利用者に公開されます）、曲への応援（作者には応援があったことだけが伝わり、誰からかは伝わりません）。ぽろり・返信・コメントへのいいねは、書いた本人にだけ届きます。投稿する人はXのID、曲、歌詞。通報した内容。'),
    el('p', 'Porolyを支えてくれる人を知って大切に育てていくために、公式のプロフィールを見ると、ニックネームと見た日時が運営にだけ伝わります。'),
    el('p', 'おまかせ再生で流れた曲は、誰が聴いたか分からない形で回数だけを数えます。'),
    el('p', '使いみち：ログイン、承認、通知、問い合わせ対応。法律で必要な場合などを除き、第三者に渡しません。データの保存にSupabase、ページの配信にGitHub Pagesを使います。'),
    el('p', '切り替えのため、ログインしたアカウントの情報をこの端末に保存します（ログアウトすると消えます）。退会するとデータを削除します。問い合わせ：poroly.official@gmail.com'));
  $('soon').remove();
  const note = document.querySelector('#mypage .empty');
  if (note) note.textContent = '曲の通報は再生画面からできます。';

  let user = null, profile = null, artist = null, admin = false, mine = [], syncTimer;

  // ---- アカウント切り替え（一度ログインしたアカウントをこの端末に覚えておく） ----
  const ACCOUNTS = 'poroly-accounts';
  const accounts = () => { try { return JSON.parse(localStorage.getItem(ACCOUNTS)) || []; } catch (e) { return []; } };
  const keep = list => { try { localStorage.setItem(ACCOUNTS, JSON.stringify(list)); } catch (e) {} };
  function remember(session, name) {
    const list = accounts(), id = session.user.id;
    let a = list.find(x => x.id === id);
    if (!a) list.push(a = { id, name: session.user.email });
    if (name) a.name = name;
    a.access_token = session.access_token;
    a.refresh_token = session.refresh_token;
    keep(list);
  }
  const forget = id => keep(accounts().filter(a => a.id !== id));
  // 鍵は使うたびに新しくなるので、そのつど覚え直す
  db.auth.onAuthStateChange((event, session) => { if (session) remember(session); });

  // 失敗は必ず画面に出す
  const must = async q => { const { data, error } = await q; if (error) throw error; return data; };
  const run = fn => async e => {
    if (e) e.preventDefault();
    const b = (e && e.submitter) || (e && e.currentTarget);
    if (b) b.disabled = true;
    try { await fn(e); } catch (err) { alert('うまくいきませんでした：' + err.message); }
    if (b) b.disabled = false;
  };
  const button = (text, fn, cls) => { const b = el('button', text, cls); b.onclick = run(fn); return b; };
  // 管理者用：この端末に、申請・通報の通知を届ける
  function pushBox() {
    const note = el('p', '', 'note');
    const on = button('この端末で通知を受け取る', async () => {
      if (!('serviceWorker' in navigator) || !window.PushManager) throw new Error('このブラウザは通知に対応していません');
      if (await Notification.requestPermission() !== 'granted') throw new Error('通知が許可されていません。ブラウザの設定から許可してください');
      const res = await fetch(POROLY.url + '/functions/v1/notify-admin');
      if (!res.ok) throw new Error('通知の準備に失敗しました');
      const { publicKey } = await res.json();
      await navigator.serviceWorker.register('sw.js');
      const reg = await navigator.serviceWorker.ready;
      const bytes = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
      await must(db.from('admin_push').upsert({ endpoint: sub.endpoint }, { onConflict: 'endpoint', ignoreDuplicates: true }));
      note.textContent = 'この端末の通知はオンです';
    });
    return box('【管理】スマホへの通知', on, note);
  }
  const input = (label, attrs) => {
    const wrap = el('label', label), i = document.createElement(attrs.rows ? 'textarea' : 'input');
    Object.assign(i, attrs);
    wrap.append(i);
    return [wrap, i];
  };
  const box = (title, ...nodes) => { const d = el('div', '', 'box form'); d.append(el('b', title), ...nodes); return d; };
  const check = text => {
    const wrap = el('label', '', 'check'), i = el('input');
    i.type = 'checkbox';
    wrap.append(i, document.createTextNode(text));
    return [wrap, i];
  };

  const switchButtons = () => accounts().filter(a => !user || a.id !== user.id).map(a =>
    button(a.name + ' に切り替え', async () => {
      const { error } = await db.auth.setSession({ access_token: a.access_token, refresh_token: a.refresh_token });
      if (error) { forget(a.id); await renderAccount(); throw new Error('もう一度ログインが必要です。「別のアカウントを追加」から入ってください'); }
      location.reload();
    }));
  async function google(choose) {
    if (/^#(song|artist)=/.test(location.hash)) sessionStorage.setItem('poroly-song', location.hash);
    const options = { redirectTo: location.origin + location.pathname };
    if (choose) options.queryParams = { prompt: 'select_account' };
    const { error } = await db.auth.signInWithOAuth({ provider: 'google', options });
    if (error) throw error;
  }

  // ---- ログインと同意 ----
  function loginScreen() {
    say(el('p', '曲と、ぽろりと出会う。'), el('p', '聴くには登録（ログイン）が必要です。'),
      button('Googleでログイン', () => google(true), 'big'),
      ...switchButtons(),
      el('p', 'LINEやXの中で開くとログインできないことがあります。そのときはChromeやSafariで開いてください。', 'empty'),
      terms.cloneNode(true), privacy.cloneNode(true));
  }
  function welcomeScreen() {
    const [nameBox, name] = input('ニックネーム（30文字まで）', { maxLength: 30, required: true });
    const [agreeBox, agree] = check('利用規約とプライバシーに同意します（未成年の方は保護者の同意を得ています）');
    agree.required = true;
    const form = el('form', '', 'form'), ok = el('button', 'はじめる', 'big');
    ok.type = 'submit';
    form.append(nameBox, agreeBox, ok);
    form.onsubmit = run(async () => {
      if (!name.value.trim() || !agree.checked) return;
      await must(db.from('profiles').insert({ id: user.id, name: name.value.trim() }));
      await enter();
    });
    say(el('p', 'あと少しで聴けます'), form, terms.cloneNode(true), privacy.cloneNode(true), button('ログアウト', logout));
  }
  async function logout() {
    forget(user.id);
    await db.auth.signOut({ scope: 'local' });
    localStorage.removeItem('poroly');
    location.reload();
  }

  // ---- いいねと再生リストを機種をまたいで保存 ----
  async function sync() {
    // 前に使っていた別のアカウントのいいねを混ぜない
    if (localStorage.getItem('poroly-user') && localStorage.getItem('poroly-user') !== user.id) {
      saved = { likes: [], lists: [] };
      localStorage.removeItem('poroly');
    }
    localStorage.setItem('poroly-user', user.id);
    const row = await must(db.from('userdata').select('data').maybeSingle());
    if (row && row.data.likes) { saved = { likes: row.data.likes, lists: row.data.lists || [] }; save(); }
    const local = save;
    save = () => {
      local();
      clearTimeout(syncTimer);
      syncTimer = setTimeout(async () => {
        const { error } = await db.from('userdata').upsert({ user_id: user.id, data: saved });
        if (error) console.warn(error.message);
      }, 800);
    };
    save();
  }

  // ---- フォロー（だれがだれをフォローしているかは本人にしか見えない） ----
  let follows = [], followers = [];
  async function loadFollows() {
    const rows = await must(db.from('follows').select('artist').eq('follower', user.id).order('created_at', { ascending: false }));
    follows = rows.map(r => r.artist);
    followers = canPage() ? await must(db.rpc('my_followers')) : [];
  }
  window.followButton = (info, stay) => { // stay: 一覧の中では画面を作り直さない（開いたままにする）
    const b = el('button', '', 'yt edit');
    const show = () => {
      const on = follows.includes(info.user_id);
      b.textContent = on ? 'フォロー中' : 'フォローする';
      b.setAttribute('aria-pressed', on);
    };
    b.onclick = run(async () => {
      if (follows.includes(info.user_id)) await must(db.from('follows').delete().eq('follower', user.id).eq('artist', info.user_id));
      else await must(db.from('follows').insert({ artist: info.user_id }));
      await loadFollows();
      show();
      if (!stay) await renderAccount();
    });
    show();
    // 公式は、お知らせを届けるために外せない
    if (info.official && follows.includes(info.user_id)) b.disabled = true;
    return b;
  };
  let openFollow = 'following';
  function followBox() {
    const pages = window.PAGES || [];
    // X のように、アイコン・名前・ひとこと・フォローボタンを縦に並べる
    const row = (id, name) => {
      // アーティストでない人や、まだプロフィールを書いていない人のページも開ける
      const page = pages.find(p => p.user_id === id) || { user_id: id, name, artist: false, official: false, bio: '', links: [] };
      const open = () => showArtist(page.name, page);
      const line = el('div', '', 'person'), face = el('button', '', 'pface'), main = el('button', '', 'pmain');
      if (page.avatar) face.append(picture(page.avatar));
      else if (page.official) { const i = el('img'); i.alt = ''; i.src = 'icon-512.png'; face.append(i); }
      else face.textContent = [...page.name.trim()][0] || '';
      face.setAttribute('aria-label', page.name);
      main.append(el('b', page.name, 'pname'));
      if (page.bio) main.append(el('span', page.bio, 'pbio'));
      face.onclick = main.onclick = open;
      line.append(face, main);
      // フォローできるのはアーティスト（と公式）だけ
      if (page.artist && id !== user.id) line.append(window.followButton(page, true));
      return line;
    };
    const following = follows.map(id => pages.find(p => p.user_id === id && p.artist)).filter(Boolean);
    // マイページの「フォロー」「フォロワー」を押すと、一覧のページに移る（人数は出さない）
    const items = [['following', 'フォロー', () => following.map(p => row(p.user_id, p.name))]];
    if (canPage()) items.push(['followers', 'フォロワー', () => followers.map(f => row(f.user_id, f.name))]);
    if (!items.some(x => x[0] === openFollow)) openFollow = 'following';
    const tabs = (cls, go) => {
      const bar = el('div', '', cls);
      items.forEach(([key, label]) => {
        const t = el('button', label);
        t.type = 'button';
        t.dataset.fol = key;
        t.onclick = () => go(key);
        bar.append(t);
      });
      return bar;
    };
    const top = tabs('foltabs', key => { draw(key); show('follows'); });
    const list = el('div'), bar = tabs('foltabs', key => draw(key));
    function draw(key) {
      openFollow = key;
      bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.fol === key));
      const rows = items.find(x => x[0] === key)[2]();
      list.replaceChildren(el('p', 'あなただけに見えます', 'empty'), ...(rows.length ? rows : [el('p', 'まだいません', 'empty')]));
    }
    $('followsbody').replaceChildren(bar, list);
    draw(openFollow);
    return top;
  }

  // ---- 曲 ----
  async function loadSongs() {
    // 順番に待たず、まとめて取りに行く（起動を速くするため）
    const [[rows, urls], pages, playlists] = await Promise.all([
      must(db.from('songs').select('*').order('created_at', { ascending: false })).then(async rows =>
        [rows, rows.length ? await must(db.storage.from('songs').createSignedUrls(rows.map(r => r.path), 60 * 60 * 24)) : []]),
      must(db.from('pages').select('*')),
      must(db.from('playlists').select('*').order('created_at'))
    ]);
    const playing = songs[cur] ? key(songs[cur]) : null;
    mine = rows.filter(r => r.user_id === user.id).sort((a, b) => (a.pos ?? -1) - (b.pos ?? -1));
    const cloud = rows.map((r, i) => ({
      id: r.id, user_id: r.user_id, name: r.title, artist: r.artist, voice: r.voice, tags: r.tags, lyrics: r.lyrics,
      warning: r.warning, secret: r.secret, hidden: r.hidden, pos: r.pos, comments_off: r.comments_off, created_at: r.created_at, art: r.art ? db.storage.from('pages').getPublicUrl(r.art).data.publicUrl : '', artPath: r.art, official: r.official, path: r.path, url: urls[i] && urls[i].signedUrl
    })).filter(s => s.url && !s.hidden);
    songs = [...cloud, ...builtIn];
    window.PAGES = pages;
    window.PLAYLISTS = playlists;
    window.IMG = path => db.storage.from('pages').getPublicUrl(path).data.publicUrl;
    cur = songs.findIndex(s => key(s) === playing);
    queue = null;
    render();
    renderSaved();
  }

  $('report').onclick = run(async () => {
    const s = songs[cur];
    const reason = prompt('どこが問題ですか？（500文字まで）');
    if (!reason || !reason.trim()) return;
    const { error } = await db.from('reports').insert({ song_id: s.id, reason: reason.trim().slice(0, 500) });
    if (error && error.code !== '23505') throw error;
    alert(error ? 'この曲はもう通報しています。' : '通報しました。管理人が確認します。');
  });

  // 公式だけ：チェックの付けまちがいを直す（隠し曲にする／戻す）
  $('adminsecret').onclick = run(async () => {
    const s = songs[cur];
    if (!admin || !confirm('「' + s.name + '」を' + (s.secret ? '隠し曲から戻しますか？' : '隠し曲にしますか？'))) return;
    await must(db.from('songs').update({ secret: !s.secret }).eq('id', s.id));
    location.reload();
  });

  // 公式だけ：再生画面から、どのアーティストの曲でも削除できる
  $('admindel').onclick = run(async () => {
    const s = songs[cur];
    if (!admin || !confirm('「' + s.name + '」を削除しますか？')) return;
    const row = await must(db.from('songs').select('path, art').eq('id', s.id).single());
    await must(db.from('songs').delete().eq('id', s.id));
    await db.storage.from('songs').remove([row.path]);
    if (row.art) await db.storage.from('pages').remove([row.art]);
    location.reload();
  });

  // ---- ぽろり（曲を1つそえた140文字まで。新しい順。数は出さない） ----
  let likes = [], poroReplies = [];
  const replyLikes = [], commentLikes = [];
  // いいねが読めなくても、感想はそのまま出す
  async function loadLikes(table, rows) {
    const { data } = await db.from(table).select('*');
    if (data) rows.splice(0, rows.length, ...data);
  }
  // 返信とコメントのいいね。数は出さず、書いた本人にだけ届く
  function addLike({ card, tools, table, key, id, rows, mineToo }) {
    if (mineToo) {
      if (rows.some(l => l[key] === id && l.user_id !== user.id)) card.append(el('p', '♥ いいねが届いています（あなただけに見えます）', 'got'));
      return;
    }
    const mine = l => l[key] === id && l.user_id === user.id;
    const heart = button('', async () => {
      if (rows.some(mine)) {
        await must(db.from(table).delete().eq(key, id).eq('user_id', user.id));
        rows.splice(rows.findIndex(mine), 1);
      } else {
        await must(db.from(table).insert({ [key]: id }));
        rows.push({ [key]: id, user_id: user.id });
      }
      show();
    });
    const show = () => { const on = rows.some(mine); heart.textContent = on ? '♥ いいね' : '♡ いいね'; heart.setAttribute('aria-pressed', on); };
    show();
    tools.append(heart);
  }
  // ぽろりへの返信。読めなくても、ぽろりはそのまま出す
  async function loadReplies() {
    const { data } = await db.from('poro_replies').select('*').order('created_at', { ascending: false }).limit(500);
    if (data) poroReplies = [...data].reverse();
    await loadLikes('poro_reply_likes', replyLikes);
  }
  function replyCard(r, p, s) {
    const card = el('div', '', 'poro'), who = el('div', '', 'who'), name = el('b');
    const page = (window.PAGES || []).find(x => x.user_id === r.user_id);
    name.textContent = page ? page.name : r.name;
    if (page && (page.official || page.artist)) {
      name.insertAdjacentHTML('beforeend', page.official ? OFFICIAL : MARK);
      name.onclick = () => showArtist(page.name, page);
    }
    who.append(whoIs(name, page), el('span', new Date(r.created_at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })));
    const mineToo = r.user_id === user.id, tools = el('div', '', 'tools');
    if (!mineToo) tools.append(translateButton(r.body), button('通報', async () => {
      const reason = prompt('どこが問題ですか？（500文字まで）');
      if (!reason || !reason.trim()) return;
      const { error } = await db.from('poro_reply_reports').insert({ reply_id: r.id, reason: reason.trim().slice(0, 500) });
      if (error && error.code !== '23505') throw error;
      alert(error ? 'この返信はもう通報しています。' : '通報しました。管理人が確認します。');
    }));
    if (mineToo || admin || p.user_id === user.id) tools.append(button('削除', async () => {
      if (!confirm('この返信を削除しますか？')) return;
      await must(db.from('poro_replies').delete().eq('id', r.id));
      await reloadReplies(p, card.closest('[data-poro]'));
    }));
    card.append(who, el('p', r.body, 'body'));
    addLike({ card, tools, table: 'poro_reply_likes', key: 'reply_id', id: r.id, rows: replyLikes, mineToo });
    card.append(tools);
    return card;
  }
  // その ぽろり の返信欄だけを作り直す
  const openReplies = new Set();
  function drawReplies(p, list) {
    const s = songs.find(x => x.id === p.song_id);
    list.replaceChildren(...poroReplies.filter(r => r.poro_id === p.id).map(r => replyCard(r, p, s)));
    // 返信は「返信を表示」を押すまで閉じておく（数は出さない）
    const open = openReplies.has(p.id), more = list.previousElementSibling;
    list.hidden = !open || !list.childNodes.length;
    more.hidden = !list.childNodes.length;
    more.textContent = open ? '返信を隠す' : '返信を表示';
    more.setAttribute('aria-expanded', open);
  }
  async function reloadReplies(p, card) {
    await loadReplies();
    document.querySelectorAll('[data-poro="' + p.id + '"] > .replies').forEach(list => drawReplies(p, list));
  }

  async function loadPoros() {
    await loadReplies();
    const rows = await must(db.from('pororis').select('*').order('created_at', { ascending: false }).limit(50));
    likes = await must(db.from('poro_likes').select('*'));
    const top = el('p', '曲の再生画面の「この曲を引用してぽろり」から書けます。', 'empty');
    // 自分の曲で見えなくしたものは、自分の画面には出さない
    const list = rows.filter(p => {
      const s = songs.find(x => x.id === p.song_id);
      return !p.song_id || (s && !(p.hidden_by_artist && s.user_id === user.id));
    });
    const plain = admin ? el('button', 'ぽろりする', 'big') : null;
    if (plain) plain.onclick = composePlain;
    $('poros').replaceChildren(top, ...(plain ? [plain] : []), ...(list.length ? list.map(poroCard) : [el('p', 'まだぽろりはありません。', 'empty')]));
  }
  // ライブラリ：自分がいいねしたぽろり（自分にだけ見える）
  async function loadLikedPoros() {
    likes = await must(db.from('poro_likes').select('*'));
    await loadReplies();
    const ids = likes.filter(l => l.user_id === user.id).map(l => l.poro_id);
    const rows = ids.length ? await must(db.from('pororis').select('*').in('id', ids).order('created_at', { ascending: false })) : [];
    const list = rows.filter(p => !p.song_id || songs.some(s => s.id === p.song_id));
    $('likedporos').replaceChildren(el('h2', 'いいねしたぽろり'), ...(list.length ? list.map(poroCard) : [el('p', 'ぽろりの♡を押すと、ここに入ります', 'empty')]));
  }
  // 再生画面（曲のページ）に、その曲のコメントとぽろりを一緒に並べる（ピン留め、あとは新しい順）
  window.songPoros = async s => {
    const area = $('songporos');
    area.hidden = !(s && s.id);
    if (area.hidden) return area.replaceChildren();
    if (area.dataset.song !== s.id) area.replaceChildren();
    area.dataset.song = s.id;
    const newest = t => db.from(t).select('*').eq('song_id', s.id).order('created_at', { ascending: false }).limit(200);
    const own = s.user_id === user.id;
    // 応援は作者にだけ届く。数も順番もなし
    const [c, p, ch] = await Promise.all([newest('comments'), newest('pororis'),
      own ? db.rpc('my_cheered_songs') : db.from('cheers').select('*').eq('song_id', s.id).eq('user_id', user.id), loadReplies(), loadLikes('comment_likes', commentLikes)]);
    if (c.error || p.error || area.dataset.song !== s.id) return;
    const off = s.comments_off;
    const comments = off ? [] : c.data, top = comments.filter(x => !x.parent_id);
    const items = [...top, ...p.data.filter(x => !x.hidden_by_artist)]
      .sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0) || String(y.created_at).localeCompare(String(x.created_at)));
    const write = el('button', 'コメントする', 'big');
    write.onclick = () => writer({ song: s, label: 'コメント（500文字まで）', max: 500, ok: '送る', gif: true,
      send: (body, file) => addComment({ song_id: s.id, body }, file) });
    const quote = el('button', '❝ この曲を引用してぽろり', 'big');
    quote.onclick = () => compose(s.id);
    let cheer = null;
    if (own) {
      if ((ch.data || []).includes(s.id)) cheer = el('p', '📣 この曲に応援が届いています（あなただけに見えます）', 'got');
    } else if (!ch.error) {
      const on = ch.data.length > 0;
      cheer = el('button', on ? '📣 応援しています' : '📣 この曲を応援する', 'big');
      cheer.onclick = run(async () => {
        cheer.disabled = true;
        await must(on ? db.from('cheers').delete().eq('song_id', s.id).eq('user_id', user.id) : db.from('cheers').insert({ song_id: s.id }));
        await window.songPoros(s);
      });
    }
    area.replaceChildren(...(cheer ? [cheer] : []), el('h2', 'この曲の感想'), off ? el('p', 'この曲はコメントを受け付けていません。', 'empty') : write, quote,
      ...items.map(x => {
        if (!('parent_id' in x)) return poroCard(x);
        const card = commentCard(x, s);
        const replies = comments.filter(r => r.parent_id === x.id).reverse();
        if (replies.length) {
          const list = el('div', '', 'replies');
          list.append(...replies.map(r => commentCard(r, s)));
          card.append(list);
        }
        return card;
      }));
  };
  // コメントを書き込む（GIFがあれば先にアップロードして、失敗したら消す）
  async function addComment(row, file) {
    let gif = null;
    if (file) {
      gif = user.id + '/' + crypto.randomUUID() + '.gif';
      await must(db.storage.from('gifs').upload(gif, file, { contentType: 'image/gif' }));
    }
    const { error } = await db.from('comments').insert({ ...row, gif });
    if (error) {
      if (gif) await db.storage.from('gifs').remove([gif]);
      throw error;
    }
  }
  // コメントを消す。返信とGIFの画像も一緒に
  async function dropComment(id) {
    const replies = await must(db.from('comments').select('gif').eq('parent_id', id));
    const self = await must(db.from('comments').select('gif').eq('id', id));
    const gifs = [...self, ...replies].map(x => x.gif).filter(Boolean);
    if (gifs.length) await db.storage.from('gifs').remove(gifs);
    await must(db.from('comments').delete().eq('id', id));
  }
  function gifImg(path) {
    const img = el('img', '', 'gif');
    img.src = db.storage.from('gifs').getPublicUrl(path).data.publicUrl;
    img.alt = 'GIF';
    img.loading = 'lazy';
    return img;
  }
  // ぽろりとコメントの、名前の前に出すアイコン
  function whoIs(name, page) {
    const box = el('span', '', 'by'), face = el('i', '', 'face');
    if (page && page.avatar) face.append(picture(page.avatar));
    else if (page && page.official) { const i = el('img'); i.alt = ''; i.src = 'icon-512.png'; face.append(i); }
    else face.textContent = [...name.textContent.trim()][0] || '';
    if (name.onclick) face.onclick = name.onclick;
    box.append(face, name);
    return box;
  }

  // 押すと Google翻訳で、選んでいる言葉に訳して開く（押すまで何も送らない）
  function translateButton(text) {
    const zh = /tw|hk|mo|hant/i.test(navigator.language || '') ? 'zh-TW' : 'zh-CN';
    const to = window.LANG === 'zh' ? zh : window.LANG || 'ja';
    return button('翻訳', () => {
      window.open('https://translate.google.com/?sl=auto&op=translate&tl=' + encodeURIComponent(to) + '&text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  }

  function commentCard(c, s) {
    const card = el('div', '', 'poro'), who = el('div', '', 'who'), name = el('b');
    const page = (window.PAGES || []).find(x => x.user_id === c.user_id);
    name.textContent = page ? page.name : c.name;
    if (page && (page.official || page.artist)) {
      name.insertAdjacentHTML('beforeend', page.official ? OFFICIAL : MARK);
      name.onclick = () => showArtist(page.name, page);
    }
    const date = new Date(c.created_at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    who.append(whoIs(name, page), el('span', date + (c.edited ? '（編集済み）' : '')));
    if (c.pinned) card.append(el('p', '📌 ピン留め', 'got'));
    card.append(who);
    if (c.body) card.append(el('p', c.body, 'body'));
    if (c.gif) card.append(gifImg(c.gif));
    if (c.hearted) card.append(el('p', '♥ 作者より', 'got'));
    const mineToo = c.user_id === user.id, owner = s.user_id === user.id, tools = el('div', '', 'tools');
    const after = async () => { await window.songPoros(s); };
    const act = (text, fn) => tools.append(button(text, async () => { await fn(); await after(); }));
    tools.append(button('返信', () => writer({ song: s, label: page ? page.name + 'さんへの返信' : c.name + 'さんへの返信', max: 500, ok: '返信する', gif: true,
      send: (body, file) => addComment({ song_id: s.id, parent_id: c.parent_id || c.id, body }, file) })));
    if (mineToo) tools.append(button('編集', () => writer({ song: s, label: 'コメントを直す', max: 500, ok: '保存する', value: c.body, hasGif: !!c.gif,
      send: body => must(db.from('comments').update({ body }).eq('id', c.id)) })));
    if (owner) {
      act(c.hearted ? '♥ を外す' : '♡ ハート', () => must(db.rpc('mark_comment', { comment: c.id, heart: !c.hearted })));
      if (!c.parent_id) act(c.pinned ? 'ピンを外す' : 'ピン留め', () => must(db.rpc('mark_comment', { comment: c.id, pin: !c.pinned })));
    }
    if (!mineToo) tools.append(button('通報', async () => {
      const reason = prompt('どこが問題ですか？（500文字まで）');
      if (!reason || !reason.trim()) return;
      const { error } = await db.from('comment_reports').insert({ comment_id: c.id, reason: reason.trim().slice(0, 500) });
      if (error && error.code !== '23505') throw error;
      alert(error ? 'このコメントはもう通報しています。' : '通報しました。管理人が確認します。');
    }));
    if (mineToo || owner || admin) tools.append(button('削除', async () => {
      if (!confirm('このコメントを削除しますか？（返信も消えます）')) return;
      await dropComment(c.id);
      await after();
    }));
    if (mineToo || !owner) addLike({ card, tools, table: 'comment_likes', key: 'comment_id', id: c.id, rows: commentLikes, mineToo });
    if (!mineToo && c.body) tools.prepend(translateButton(c.body));
    card.append(tools);
    return card;
  }
  async function reloadPoros() {
    await loadPoros();
    if (songs[cur]) await window.songPoros(songs[cur]);
  }
  function poroCard(p) {
    const s = songs.find(x => x.id === p.song_id);
    const card = el('div', '', 'poro'), who = el('div', '', 'who'), name = el('b');
    const page = (window.PAGES || []).find(x => x.user_id === p.user_id);
    name.textContent = page ? page.name : p.name;
    if (page && (page.official || page.artist)) {
      name.insertAdjacentHTML('beforeend', page.official ? OFFICIAL : MARK);
      name.onclick = () => showArtist(page.name, page);
    }
    who.append(whoIs(name, page), el('span', new Date(p.created_at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })));
    // 公式のぽろりは、ひと目でわかる見た目にする
    const official = !!(page && page.official);
    if (official) card.classList.add('official');
    card.append(el('p', official ? '公式からのぽろり' : '❝ ぽろり', 'got'), who, el('p', p.body, 'body'));
    if (s) {
      const chip = el('button', '', 'song');
      chip.append(artImg(s, true), el('span', '▶︎ ' + s.name + (s.artist ? ' ／ ' + s.artist : '')));
      chip.onclick = () => { queue = null; play(songs.indexOf(s)); };
      card.append(chip);
    }
    const mineToo = p.user_id === user.id, tools = el('div', '', 'tools');
    if (mineToo && likes.some(l => l.poro_id === p.id && l.user_id !== user.id)) card.append(el('p', '♥ いいねが届いています（あなただけに見えます）', 'got'));
    if (!mineToo) {
      const liked = () => likes.some(l => l.poro_id === p.id && l.user_id === user.id);
      const heart = button('', async () => {
        if (liked()) {
          await must(db.from('poro_likes').delete().eq('poro_id', p.id).eq('user_id', user.id));
          likes = likes.filter(l => !(l.poro_id === p.id && l.user_id === user.id));
        } else {
          await must(db.from('poro_likes').insert({ poro_id: p.id }));
          likes.push({ poro_id: p.id, user_id: user.id });
        }
        show();
      });
      const show = () => { heart.textContent = liked() ? '♥ いいね' : '♡ いいね'; heart.setAttribute('aria-pressed', liked()); };
      show();
      tools.append(heart);
    }
    if (!mineToo && s && s.user_id === user.id) tools.append(button('見えなくする', async () => {
      if (!confirm('このぽろりを、曲のページとあなたの画面から見えなくしますか？（タイムラインには残ります）')) return;
      await must(db.rpc('hide_poro', { poro: p.id, hide: true }));
      await reloadPoros();
    }));
    if (!mineToo) tools.append(button('通報', async () => {
      const reason = prompt('どこが問題ですか？（500文字まで）');
      if (!reason || !reason.trim()) return;
      const { error } = await db.from('poro_reports').insert({ poro_id: p.id, reason: reason.trim().slice(0, 500) });
      if (error && error.code !== '23505') throw error;
      alert(error ? 'このぽろりはもう通報しています。' : '通報しました。管理人が確認します。');
    }));
    if (mineToo || admin) tools.append(button('削除', async () => {
      if (!confirm('このぽろりを削除しますか？')) return;
      await must(db.from('pororis').delete().eq('id', p.id));
      card.remove();
      await reloadPoros();
    }));
    if (!mineToo) tools.prepend(translateButton(p.body));
    if (s || !p.song_id) tools.prepend(button('返信', () => writer({ song: s, label: (page ? page.name : p.name) + 'さんへの返信', max: 140, ok: '返信する',
      send: async body => { await must(db.from('poro_replies').insert({ poro_id: p.id, body })); openReplies.add(p.id); await reloadReplies(p); } })));
    card.append(tools);
    const answers = el('div', '', 'replies');
    card.dataset.poro = p.id;
    const more = el('button', '', 'more');
    more.type = 'button';
    more.onclick = () => { openReplies.has(p.id) ? openReplies.delete(p.id) : openReplies.add(p.id); drawReplies(p, answers); };
    card.append(more, answers);
    drawReplies(p, answers);
    return card;
  }
  // 書く画面（開いたときの曲に書く。途中で次の曲になっても変わらない）
  function writer({ song, label, max, ok: okText, value, note, send, gif, hasGif }) {
    const over = el('div', '', 'crop compose'), form = el('form', '', 'form');
    // 公式の引用なしぽろりには、曲の欄を出さない
    const quote = song ? el('div', '', 'quote') : null;
    if (quote) {
      const words = el('span');
      words.append(el('b', song.name), el('small', song.artist || ''));
      quote.append(artImg(song, true), words);
    }
    const [b, body] = input(label, { rows: 5, maxLength: max, required: !gif && !hasGif, value: value || '' });
    // GIFは端末にあるものを選んで貼る（コメントだけ）
    let pick = null, extra = [];
    if (gif) {
      const [fl, file] = input('GIFを貼る（3MBまで）', { type: 'file', accept: 'image/gif' });
      const preview = el('img', '', 'gif'), off = el('button', 'GIFをやめる');
      off.type = 'button';
      const set = f => {
        if (preview.src) URL.revokeObjectURL(preview.src);
        pick = f;
        preview.hidden = off.hidden = !f;
        if (f) preview.src = URL.createObjectURL(f); else { preview.removeAttribute('src'); file.value = ''; }
      };
      file.onchange = () => {
        const f = file.files[0];
        if (f && (f.type !== 'image/gif' || f.size > 3145728)) { alert(f.type !== 'image/gif' ? 'GIFの画像を選んでください。' : 'GIFは3MBまでです。'); return set(null); }
        set(f || null);
      };
      off.onclick = () => set(null);
      set(null);
      extra = [fl, preview, off];
    }
    const bar = el('div', '', 'cropbar'), cancel = el('button', 'やめる'), ok = el('button', okText);
    ok.type = 'submit';
    cancel.onclick = () => over.remove();
    bar.append(cancel, ok);
    form.append(bar, b, ...extra, ...(quote ? [quote] : []), ...(note ? [el('p', note, 'empty')] : []));
    form.onsubmit = run(async () => {
      const text = body.value.trim();
      if (!text && !pick && !hasGif) return;
      ok.disabled = true;
      try { await send(text, pick); } finally { ok.disabled = false; }
      over.remove();
      await window.songPoros(songs[cur]);
    });
    over.append(form);
    document.body.append(over);
    body.focus();
  }
  // 聴いている曲を引用して書く
  function compose(songId) {
    const s = songs.find(x => x.id === songId);
    if (!s) return;
    writer({ song: s, label: 'ひとこと（140文字まで）', max: 140, ok: 'ぽろりする', note: 'みんなに見えます。比べたり、下げたりしないでね。',
      send: async body => { await must(db.from('pororis').insert({ song_id: s.id, body })); await loadPoros(); } });
  }
  // 公式だけは、曲を引用しないでも書ける
  function composePlain() {
    writer({ label: 'ひとこと（140文字まで）', max: 140, ok: 'ぽろりする', note: 'みんなに見えます。比べたり、下げたりしないでね。',
      send: async body => { await must(db.from('pororis').insert({ body })); await loadPoros(); } });
  }
  document.querySelector('nav [data-page=library]').addEventListener('click', () => { loadLikedPoros().catch(e => console.warn(e.message)); });
  document.querySelector('nav [data-page=home]').addEventListener('click', () => { loadPoros().catch(e => console.warn(e.message)); });
  // アーティストが見えなくしたぽろりを、もとに戻せるようにする
  async function hiddenBox() {
    const ids = mine.map(s => s.id);
    if (!ids.length) return [];
    const rows = await must(db.from('pororis').select('*').eq('hidden_by_artist', true).order('created_at', { ascending: false }));
    const list = rows.filter(p => ids.includes(p.song_id)).map(p => {
      const d = el('div', '', 'item');
      d.append(el('p', p.name + '：' + p.body), button('もとに戻す', async () => {
        await must(db.rpc('hide_poro', { poro: p.id, hide: false }));
        await refresh();
      }));
      return d;
    });
    return list.length ? [box('見えなくしたぽろり', ...list)] : [];
  }

  // ---- 公式のプロフィールを見にきた人（公式アカウントにだけ表示） ----
  window.profileVisit = async (info, official) => {
    if (!user || !info || !official) return;
    // 記録できなくても、プロフィールはそのまま見られる
    if (!admin) { await db.rpc('visit_official'); return; }
    if (info.user_id !== user.id) return;
    const shown = window.shownArtist, { data, error } = await db.rpc('official_visitors');
    if (error || window.shownArtist !== shown) return;
    const d = el('details');
    d.append(el('summary', '見にきた人（公式だけに見えます）'), ...(data.length ? data.map(v => {
      const line = el('div', '', 'person'), main = el('div');
      main.append(el('b', v.name, 'pname'), el('span', new Date(v.visited_at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }), 'pbio'));
      line.append(main);
      return line;
    }) : [el('p', 'まだいません', 'empty')]));
    $('artistinfo').append(d);
  };

  // ---- マイページ ----
  function artistBox() {
    if (!artist) {
      const [n, name] = input('活動名', { maxLength: 30, required: true });
      const [x, id] = input('XのID（@なし）', { maxLength: 15, required: true, pattern: '[A-Za-z0-9_]+' });
      const form = el('form'), ok = el('button', '申請する', 'big');
      ok.type = 'submit';
      form.append(n, x, ok);
      form.onsubmit = run(async () => {
        await must(db.from('artists').insert({ user_id: user.id, artist_name: name.value.trim(), x_id: id.value.trim().replace(/^@/, '') }));
        await refresh();
      });
      return box('曲を投稿したい', form);
    }
    const cancel = button('申請を取り消す', async () => { await must(db.from('artists').delete().eq('user_id', user.id)); await refresh(); });
    if (artist.status === 'pending') {
      const post = el('a', 'Xでポストする', 'yt');
      post.href = 'https://x.com/intent/post?text=' + encodeURIComponent((window.TR || String)('Porolyのアーティスト申請をしました💧\nみんなもPorolyに投稿しよう！\n\n合言葉：' + artist.code) + '\n' + location.origin + location.pathname + '\n@NAGUWAVE #Poroly');
      post.target = '_blank';
      post.rel = 'noopener';
      return box('申請中（あと少し！）',
        el('p', '① @' + artist.x_id + ' で、合言葉をポストしてください'), el('p', artist.code, 'code'), post,
        el('p', '② あとは待つだけ。管理人が確認したら、ここで曲を投稿できるようになります'),
        el('p', 'ポストしたくないときは、Xのプロフィールに合言葉を書いてもOKです。確認が終わったら消して大丈夫です。', 'empty'),
        cancel);
    }
    if (artist.status === 'rejected') return box('申請は承認されませんでした', cancel);
    if (artist.status === 'suspended') return box('投稿は停止されています', el('p', 'お問い合わせはメールでお願いします。'));
    // 投稿のフォームは「＋」のページに出す。ここには自分の曲などが残る
    const all = uploadBox();
    $('postbody').replaceChildren(all.firstElementChild);
    // 誤タップ防止：「＋」を押すと下から「投稿する」が出て、押すとフォームのページに移る
    const sheet = $('postsheet'), close = () => { sheet.hidden = true; };
    $('postnav').onclick = () => { sheet.hidden = false; };
    $('postgo').onclick = () => { close(); show('post'); };
    $('postcancel').onclick = close;
    sheet.onclick = e => { if (e.target === sheet) close(); };
    return all;
  }

  // ---- 音量をそろえる（どの曲も -14 LUFS くらいにする） ----
  const TARGET = -14, CEILING = .97;
  // 人の耳の感じ方に近づけた音の大きさ（ITU-R BS.1770）
  function loudness(channels, rate) {
    const biquad = (x, b0, b1, b2, a1, a2) => {
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < x.length; i++) {
        const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
      }
    };
    const step = Math.round(rate / 10), power = new Float64Array(Math.floor(channels[0].length / step));
    for (const data of channels) {
      const x = Float32Array.from(data);
      let k = Math.tan(Math.PI * 1681.974450955533 / rate), q = .7071752369554196;
      const vh = Math.pow(10, 3.999843853973347 / 20), vb = Math.pow(vh, .4996667741545416);
      let a0 = 1 + k / q + k * k;
      biquad(x, (vh + vb * k / q + k * k) / a0, 2 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0);
      k = Math.tan(Math.PI * 38.13547087602444 / rate); q = .5003270373238773; a0 = 1 + k / q + k * k;
      biquad(x, 1, -2, 1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0);
      for (let n = 0; n < power.length; n++) {
        let sum = 0;
        for (let i = n * step; i < (n + 1) * step; i++) sum += x[i] * x[i];
        power[n] += sum / step;
      }
    }
    const lufs = p => -.691 + 10 * Math.log10(p), mean = a => a.reduce((t, v) => t + v, 0) / a.length;
    let blocks = [];
    for (let n = 0; n + 4 <= power.length; n++) blocks.push((power[n] + power[n + 1] + power[n + 2] + power[n + 3]) / 4);
    blocks = blocks.filter(p => lufs(p) > -70);
    if (!blocks.length) return null;
    const gate = lufs(mean(blocks)) - 10;
    return lufs(mean(blocks.filter(p => lufs(p) > gate)));
  }
  // 大きさをそろえる。音が割れそうな所だけ、なめらかに抑える
  function level(channels, rate) {
    const now = loudness(channels, rate);
    if (now === null) return;
    const gain = Math.min(10, Math.pow(10, (TARGET - now) / 20));
    const size = Math.round(rate / 200), length = channels[0].length, count = Math.ceil(length / size);
    const need = new Float32Array(count);
    for (let n = 0; n < count; n++) {
      let peak = 0;
      for (const d of channels) for (let i = n * size, end = Math.min(length, i + size); i < end; i++) peak = Math.max(peak, Math.abs(d[i]));
      need[n] = peak * gain > CEILING ? CEILING / (peak * gain) : 1;
    }
    const soft = need.map((v, n) => Math.min(v, n ? need[n - 1] : v, n + 1 < count ? need[n + 1] : v));
    for (let n = 1; n < count; n++) soft[n] = Math.min(soft[n], soft[n - 1] + (1 - soft[n - 1]) * .05);
    for (let n = count - 2; n >= 0; n--) soft[n] = Math.min(soft[n], soft[n + 1] + (1 - soft[n + 1]) * .5);
    for (const d of channels) for (let i = 0; i < length; i++) {
      const at = Math.max(0, i / size - .5), n = Math.min(count - 1, Math.floor(at)), m = Math.min(count - 1, n + 1);
      const v = d[i] * gain * (soft[n] + (soft[m] - soft[n]) * Math.min(1, at - n));
      d[i] = Math.max(-1, Math.min(1, v));
    }
  }

  // ---- MP3への変換（端末の中でやる。lamejs を使用） ----
  async function toMp3(file, progress) {
    progress(0);
    if (!window.lamejs) await new Promise((ok, ng) => {
      const tag = el('script');
      tag.src = 'lame.min.js';
      tag.onload = ok;
      tag.onerror = () => ng(new Error('変換の部品を読みこめません'));
      document.head.append(tag);
    });
    let sound;
    try { sound = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await file.arrayBuffer()); }
    catch { throw new Error('この形のファイルは変換できません。WAVかMP3で試してください'); }
    const channels = Math.min(2, sound.numberOfChannels);
    const encoder = new lamejs.Mp3Encoder(channels, 44100, 192);
    const source = [...Array(channels).keys()].map(c => sound.getChannelData(c));
    await new Promise(r => setTimeout(r, 30));
    level(source, 44100);
    const parts = [], size = 1152 * 40;
    for (let at = 0; at < sound.length; at += size) {
      const pcm = source.map(d => Int16Array.from(d.subarray(at, at + size), v => Math.max(-1, Math.min(1, v)) * 32767));
      parts.push(encoder.encodeBuffer(...pcm));
      progress(Math.floor(at / sound.length * 100));
      await new Promise(r => setTimeout(r));
    }
    parts.push(encoder.flush());
    return new Blob(parts, { type: 'audio/mpeg' });
  }

  // ---- プロフィールに出す再生リスト ----
  function playlistBox() {
    const thumb = s => { const i = new Image(); i.alt = ''; i.src = s.art ? db.storage.from('pages').getPublicUrl(s.art).data.publicUrl : 'icon-192.png'; return i; };
    const editor = list => {
      const [n, name] = input('リストの名前（30文字まで）', { maxLength: 30, value: list ? list.name : '' });
      // ids の順番が、そのまま再生順（チェックした順に後ろへ足す）
      let ids = list ? list.song_ids.filter(id => mine.some(s => s.id === id)) : [];
      const chosen = el('div');
      const draw = () => chosen.replaceChildren(...(ids.length > 1 ? [el('p', '≡ をつかんで動かすと、再生順を変えられます')] : []), ...ids.map(id => {
        const s = mine.find(x => x.id === id), row = el('div', '', 'order pick');
        row.dataset.id = id;
        row.append(window.dragHandle(row, order => { ids = order; }), thumb(s), el('b', s.title));
        return row;
      }));
      const picks = mine.map(s => {
        const [wrap, c] = check(s.title);
        c.checked = ids.includes(s.id);
        c.onchange = () => { ids = c.checked ? [...ids, s.id] : ids.filter(id => id !== s.id); draw(); };
        wrap.insertBefore(thumb(s), c.nextSibling);
        return wrap;
      });
      draw();
      const save = button(list ? '保存する' : '作る', async () => {
        if (!name.value.trim() || !ids.length) { alert('名前を入れて、曲を1つ以上えらんでください。'); return; }
        const row = { name: name.value.trim(), song_ids: ids.slice(0, 100) };
        await must(list ? db.from('playlists').update(row).eq('id', list.id) : db.from('playlists').insert(row));
        await refresh();
        alert('保存しました。');
      });
      const remove = list ? [button('このリストを消す', async () => {
        if (!confirm('「' + list.name + '」を消しますか？（曲は消えません）')) return;
        await must(db.from('playlists').delete().eq('id', list.id));
        await refresh();
      }, 'del')] : [];
      const d = el('details');
      d.append(el('summary', list ? list.name : '＋ 新しいリストを作る'), n, chosen, el('p', '入れる曲'), ...picks, save, ...remove);
      return d;
    };
    const own = (window.PLAYLISTS || []).filter(l => l.user_id === user.id);
    const d = box('再生リスト（プロフィールに出ます）', ...own.map(editor), editor(null));
    return d;
  }

  // 前に投稿した曲の音量をそろえる（新しいファイルを置いてから、古いほうを消す）
  function levelButton() {
    const todo = mine.filter(s => !s.leveled);
    if (!todo.length) return [];
    const b = el('button', '音量をそろえる（' + todo.length + '曲）', 'big');
    b.onclick = run(async () => {
      for (const [n, s] of todo.entries()) {
        const label = (n + 1) + '/' + todo.length + '曲目 ';
        b.textContent = label + '読みこみ中…';
        const file = await must(db.storage.from('songs').download(s.path));
        const data = await toMp3(file, p => { b.textContent = label + '調整中… ' + p + '%'; });
        if (data.size > 15 * 1024 * 1024) continue;
        const path = user.id + '/' + crypto.randomUUID() + '.mp3';
        await must(db.storage.from('songs').upload(path, data, { contentType: 'audio/mpeg' }));
        const { error } = await db.from('songs').update({ path, leveled: true }).eq('id', s.id);
        if (error) { await db.storage.from('songs').remove([path]); throw error; }
        await db.storage.from('songs').remove([s.path]);
      }
      await refresh();
      alert('音量をそろえました。');
    });
    return [el('p', '曲ごとの音量の差をなくします。終わるまで、この画面のままにしてください。'), b];
  }

  const parseTags = text => text.split(/\s+/).filter(Boolean).slice(0, 5);

  function uploadBox() {
    const [f, file] = input('曲ファイル（WAVなどは自動でMP3に変換します）', { type: 'file', accept: 'audio/*,.mp3,.m4a,.wav,.flac', required: true });
    const [p, picture] = input('曲の画像（なくてもOK。正方形に切り取ります）', { type: 'file', accept: 'image/*' });
    const thumb = el('img', '', 'thumb');
    thumb.alt = '';
    thumb.hidden = true;
    p.append(thumb);
    cropOnPick(picture, 1, 1000, blob => { thumb.src = URL.createObjectURL(blob); thumb.hidden = false; });
    const [t, title] = input('曲名', { maxLength: 60, required: true });
    const [v, voice] = input('歌声ソフト（例：初音ミク、重音テト）', { maxLength: 30, required: true });
    const [g, tags] = input('気分タグ（空白で区切る、5つまで）', { maxLength: 60 });
    const [l, lyrics] = input('歌詞（なくてもOK）', { rows: 6, maxLength: 5000 });
    const [h, secret] = check('隠し曲にする（歌なしの曲用。新着やおまかせには出ず、プロフィールの「隠し曲」にだけ並びます。ボカロ曲の数まで）');
    const [r, rights] = check('自分で作った曲で、配信する権利があります。JASRACやNexToneに管理を預けていない曲です（画像も使っていいものです）');
    rights.required = true;
    const form = el('form'), ok = el('button', '公開する', 'big');
    ok.type = 'submit';
    form.append(f, p, t, v, g, l, h, r, ok);
    // 曲ファイル・曲名・歌声ソフト・権利の確認がそろうまで押せない
    const need = el('p', '', 'note');
    form.insertBefore(need, ok);
    const ready = () => {
      const missing = [[file.files.length, '曲ファイル'], [title.value.trim(), '曲名'], [voice.value.trim(), '歌声ソフト'], [rights.checked, '権利の確認']]
        .filter(([done]) => !done).map(([, name]) => name);
      ok.disabled = !!missing.length;
      need.hidden = !missing.length;
      // 足りないものだけを並べる
      const lang = window.LANG || 'ja', names = missing.map(n => (window.TR || String)(n));
      need.textContent = {
        ja: names.join('、') + 'を選択すれば公開できます',
        en: 'To publish, add: ' + names.join(', '),
        zh: '选择' + names.join('、') + '后即可发布',
        ko: names.join(', ') + '을(를) 선택하면 공개할 수 있어요',
        ru: 'Чтобы опубликовать, добавьте: ' + names.join(', ')
      }[lang];
    };
    form.oninput = form.onchange = ready;
    ready();
    form.onsubmit = run(async () => {
      const picked = file.files[0];
      if (!picked) throw new Error('曲ファイルを選んでください');
      if (picked.size > 200 * 1024 * 1024) throw new Error('元のファイルは200MBまでです');
      if (!rights.checked || !title.value.trim() || !voice.value.trim()) throw new Error('曲名、歌声、権利の確認が必要です');
      try {
        // どの形でも、音量をそろえてMP3にしてから送る
        const data = await toMp3(picked, n => { ok.textContent = '音量をそろえてMP3に変換中… ' + n + '%'; }), ext = 'mp3';
        if (data.size > 15 * 1024 * 1024) throw new Error('曲が長すぎます（MP3で15MBまで）');
        ok.textContent = 'アップロード中…';
        const path = user.id + '/' + crypto.randomUUID() + '.' + ext;
        await must(db.storage.from('songs').upload(path, data, { contentType: 'audio/mpeg' }));
        let art = '';
        try { if (picture.blob) art = await putImage('art', picture.blob); }
        catch (e) { await db.storage.from('songs').remove([path]); throw e; }
        const { error } = await db.from('songs').insert({
          art, title: title.value.trim(), voice: voice.value.trim(), path, rights: true, warning: false, leveled: true,
          lyrics: lyrics.value, tags: parseTags(tags.value), secret: secret.checked
        });
        if (error) {
          await db.storage.from('songs').remove([path]);
          if (art) await db.storage.from('pages').remove([art]);
          throw error;
        }
        const posted = title.value.trim();
        await refresh();
        postedNotice(posted, songs.find(s => s.path === path));
      } finally { ok.textContent = '公開する'; }
    });
    // ≡ をつかんで動かして、プロフィールに並ぶ順番を変える
    const songHandle = row => window.dragHandle(row, run(async ids => {
      for (const [n, id] of ids.entries()) await must(db.from('songs').update({ pos: n }).eq('id', id));
      await refresh();
    }));
    // 応援の実績（50ごと）。正確な数は出さない
    const badges = el('div', '', 'badges');
    db.rpc('my_milestone').then(({ data, error }) => {
      if (error) return;
      for (let n = 50; n <= data; n += 50) badges.append(el('span', '📣 応援 ' + n));
      if (!data) badges.append(el('p', '曲への応援が50届くと、最初の実績がもらえます。', 'empty'));
    });
    const list = mine.map((s, n) => {
      const d = el('details'), [lb, text] = input('歌詞', { rows: 6, maxLength: 5000, value: s.lyrics });
      const [gb, tagText] = input('気分タグ（空白で区切る、5つまで）', { maxLength: 60, value: (s.tags || []).join(' ') });
      const [pb, pic] = input('曲の画像を変える', { type: 'file', accept: 'image/*' });
      cropOnPick(pic, 1, 1000, async blob => {
        const art = await putImage('art', blob);
        const old = s.art;
        await must(db.from('songs').update({ art }).eq('id', s.id));
        if (old) await db.storage.from('pages').remove([old]);
        alert('画像を変えました');
        await refresh();
      });
      const [cw, open] = check('この曲のコメントを受け付ける');
      open.checked = !s.comments_off;
      open.onchange = run(async () => {
        await must(db.from('songs').update({ comments_off: !open.checked }).eq('id', s.id));
        await refresh();
      });
      d.append(el('summary', s.title + (s.hidden ? '（非公開中）' : '')), cw, pb, gb,
        button('タグを保存', async () => { await must(db.from('songs').update({ tags: parseTags(tagText.value) }).eq('id', s.id)); alert('保存しました'); await refresh(); }),
        lb,
        button('歌詞を保存', async () => { await must(db.from('songs').update({ lyrics: text.value }).eq('id', s.id)); alert('保存しました'); await refresh(); }),
        // 曲の削除は運営だけ
        ...(admin ? [button('この曲を削除', async () => {
          if (!confirm('「' + s.title + '」を削除しますか？')) return;
          await must(db.storage.from('songs').remove([s.path]));
          await must(db.from('songs').delete().eq('id', s.id));
          if (s.art) await db.storage.from('pages').remove([s.art]);
          await refresh();
        }, 'del')] : []));
      const row = el('div', '', 'order');
      row.dataset.id = s.id;
      row.append(...(mine.length > 1 ? [songHandle(row)] : []), d);
      return row;
    });
    const wrap = el('div');
    wrap.append(box('曲を投稿する', form),
      box('実績（あなただけに見えます）', badges),
      box('自分の曲', ...levelButton(), ...(list.length > 1 ? [el('p', '≡ をつかんで動かすと、プロフィールに並ぶ順番を変えられます')] : []), ...(list.length ? list : [el('p', 'まだありません')])),
      ...(mine.length ? [playlistBox()] : []));
    return wrap;
  }

  // ---- 今オンラインの人数（運営アカウントにだけ表示） ----
  // 端末ごとのランダムな番号だけを送る。名前やアカウントは送らない
  const onlineCount = el('p', '数えています…');
  let presence;
  function watchOnline() {
    if (presence) return;
    let id;
    try { id = localStorage.getItem('poroly-presence'); } catch { }
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      try { localStorage.setItem('poroly-presence', id); } catch { }
    }
    presence = db.channel('online', { config: { presence: { key: id } } });
    // 運営は数を見るだけで、自分は数に入れない
    if (admin) presence.on('presence', { event: 'sync' }, () => { onlineCount.textContent = Object.keys(presence.presenceState()).length + '人'; });
    // 画面を開いている間だけ数に入る
    const mark = () => { if (!admin) document.hidden ? presence.untrack() : presence.track({}); };
    presence.subscribe(status => {
      if (status === 'SUBSCRIBED') mark();
      else if (admin) onlineCount.textContent = 'つながっていません';
    });
    document.addEventListener('visibilitychange', mark);
  }

  // ---- おまかせ再生の傾向（公式アカウントだけが見られる） ----
  // 曲ごと・日ごとの回数だけを送る。公式で聴いたぶんは数えない
  window.omakasePlayed = song => { if (user && !admin) db.rpc('count_omakase', { song }).then(() => { }, () => { }); };
  async function omakaseBox() {
    const { data, error } = await db.rpc('omakase_stats');
    if (error) return box('【管理】おまかせ再生', el('p', '読みこめませんでした', 'empty'));
    // 日本時間の日付で区切る
    const since = days => new Date(Date.now() + 9 * 3600e3 - (days - 1) * 864e5).toISOString().slice(0, 10);
    const sum = rows => rows.reduce((n, r) => n + Number(r.plays), 0);
    const total = sum(data);
    // 回数の多い曲（同じ回数なら並べる）
    const bySong = new Map();
    data.forEach(r => { const k = r.title + ' ／ ' + r.artist; bySong.set(k, (bySong.get(k) || 0) + Number(r.plays)); });
    const most = Math.max(0, ...bySong.values());
    const top = [...bySong].filter(x => x[1] === most).map(x => x[0]);
    const count = songs.filter(s => s.id).length;
    const share = (title, name) => {
      const groups = new Map();
      data.forEach(r => groups.set(name(r), (groups.get(name(r)) || 0) + Number(r.plays)));
      const d = el('details');
      d.open = title.startsWith('曲ごと');
      d.append(el('summary', title), ...[...groups].sort((a, b) => b[1] - a[1]).map(([label, n]) => el('p', label + '：' + n + '回（' + Math.round(n / total * 100) + '%）')));
      return d;
    };
    return box('【管理】おまかせ再生',
      el('p', '今日 ' + sum(data.filter(r => r.day >= since(1))) + '回 ／ 7日間 ' + sum(data.filter(r => r.day >= since(7))) + '回 ／ 30日間 ' + total + '回'),
      el('p', 'どの曲も同じ当たりやすさです' + (count ? '（' + count + '曲なので、1曲あたり約' + (100 / count).toFixed(1) + '%）' : '')),
      ...(total ? [el('p', 'いちばん当たっている曲（30日間）：' + top.join('、') + '（' + most + '回）'), share('曲ごとの配分（30日間）', r => r.title + ' ／ ' + r.artist), share('アーティストごとの配分（30日間）', r => r.artist), share('日ごとの回数', r => r.day.slice(5).replace('-', '/'))]
        : [el('p', 'まだ記録がありません', 'empty')]));
  }

  async function adminBox() {
    const artists = await must(db.from('artists').select('*').order('created_at'));
    const reports = await must(db.from('reports').select('*, songs(title, artist, hidden)').eq('done', false).order('created_at'));
    const hidden = await must(db.from('songs').select('id, title, artist').eq('hidden', true));
    const setStatus = (a, status) => async () => {
      const ask = status === 'suspended' ? ' の投稿を停止しますか？\nこの人の曲はすべて非公開になります。'
        : status === 'rejected' ? ' の申請を却下しますか？'
        : a.status === 'suspended' ? ' の停止を解除しますか？\n曲は「非公開の曲」から公開に戻してください。' : ' を承認しますか？';
      if (!confirm(a.artist_name + ask)) return;
      await must(db.from('artists').update({ status }).eq('user_id', a.user_id));
      if (status === 'suspended') await must(db.from('songs').update({ hidden: true }).eq('user_id', a.user_id));
      await refresh();
    };
    const setHidden = (id, value) => async () => { await must(db.from('songs').update({ hidden: value }).eq('id', id)); await refresh(); };
    const person = a => {
      const d = el('div', '', 'item'), link = el('a', '@' + a.x_id);
      link.href = 'https://x.com/' + a.x_id; link.target = '_blank'; link.rel = 'noopener';
      d.append(el('p', a.artist_name), link);
      if (a.status === 'pending') d.append(el('p', '合言葉：' + a.code), button('承認', setStatus(a, 'approved')), button('却下', setStatus(a, 'rejected')));
      // 押し間違えないように、停止と解除は「操作」を開いた中にしまう
      if (a.status === 'approved' || a.status === 'suspended') {
        const more = el('details');
        more.append(el('summary', a.status === 'suspended' ? '操作（停止中）' : '操作'), a.status === 'approved'
          ? button('投稿を停止', setStatus(a, 'suspended'), 'del') : button('停止を解除', setStatus(a, 'approved')));
        d.append(more);
      }
      return d;
    };
    const waiting = artists.filter(a => a.status === 'pending');
    const reported = reports.map(r => {
      const d = el('div', '', 'item');
      d.append(el('p', r.songs ? r.songs.title + ' ／ ' + r.songs.artist : '削除された曲'), el('p', r.reason),
        button(r.songs && r.songs.hidden ? '公開に戻す' : '非公開にする', setHidden(r.song_id, !(r.songs && r.songs.hidden))),
        button('対応済みにする', async () => { await must(db.from('reports').update({ done: true }).eq('id', r.id)); await refresh(); }));
      return d;
    });
    const poroReports = await must(db.from('poro_reports').select('*, pororis(body, name)').eq('done', false).order('created_at'));
    const poroReported = poroReports.map(r => {
      const d = el('div', '', 'item');
      d.append(el('p', r.pororis ? r.pororis.name + '：' + r.pororis.body : '削除されたぽろり'), el('p', '理由：' + r.reason),
        button('ぽろりを削除', async () => { if (!confirm('削除しますか？')) return; await must(db.from('pororis').delete().eq('id', r.poro_id)); await refresh(); }, 'del'),
        button('問題なし', async () => { await must(db.from('poro_reports').update({ done: true }).eq('id', r.id)); await refresh(); }));
      return d;
    });
    const replyReports = await must(db.from('poro_reply_reports').select('*, poro_replies(body, name)').eq('done', false).order('created_at'));
    const replyReported = replyReports.map(r => {
      const d = el('div', '', 'item');
      d.append(el('p', r.poro_replies ? r.poro_replies.name + '：' + r.poro_replies.body : '削除された返信'), el('p', '理由：' + r.reason),
        button('返信を削除', async () => { if (!confirm('削除しますか？')) return; await must(db.from('poro_replies').delete().eq('id', r.reply_id)); await refresh(); }, 'del'),
        button('問題なし', async () => { await must(db.from('poro_reply_reports').update({ done: true }).eq('id', r.id)); await refresh(); }));
      return d;
    });
    const commentReports = await must(db.from('comment_reports').select('*, comments(body, name, gif)').eq('done', false).order('created_at'));
    const commentReported = commentReports.map(r => {
      const d = el('div', '', 'item');
      d.append(el('p', r.comments ? r.comments.name + '：' + r.comments.body : '削除されたコメント'), ...(r.comments && r.comments.gif ? [gifImg(r.comments.gif)] : []), el('p', '理由：' + r.reason),
        button('コメントを削除', async () => { if (!confirm('削除しますか？')) return; await dropComment(r.comment_id); await refresh(); }, 'del'),
        button('問題なし', async () => { await must(db.from('comment_reports').update({ done: true }).eq('id', r.id)); await refresh(); }));
      return d;
    });
    const words = await must(db.from('ng_words').select('word'));
    const [wl, word] = input('使えなくする言葉を追加（2文字以上）', { maxLength: 40 });
    const ng = el('details');
    ng.append(el('summary', 'NGワードを見る・追加する'), wl, button('追加する', async () => {
      const w = word.value.trim().toLowerCase();
      if (w.length < 2) return;
      await must(db.from('ng_words').insert({ word: w }));
      await refresh();
    }), ...words.map(x => button(x.word + ' ×', async () => {
      if (!confirm('「' + x.word + '」をNGワードから外しますか？')) return;
      await must(db.from('ng_words').delete().eq('word', x.word));
      await refresh();
    })));
    const open = waiting.length + reports.length + poroReports.length + commentReports.length + replyReports.length;
    $('bell').textContent = open ? 'お知らせ●' : 'お知らせ';
    $('bell').dataset.waiting = open ? '1' : '';
    const wrap = el('div');
    wrap.append(
      pushBox(),
      box('【管理】今オンライン', onlineCount),
      box('【管理】申請 ' + waiting.length + '件', ...waiting.map(person)),
      box('【管理】通報 ' + reports.length + '件', ...reported),
      box('【管理】ぽろりの通報 ' + poroReports.length + '件', ...poroReported),
      box('【管理】返信の通報 ' + replyReports.length + '件', ...replyReported),
      box('【管理】コメントの通報 ' + commentReports.length + '件', ...commentReported),
      box('【管理】NGワード', ng),
      box('【管理】非公開の曲', ...hidden.map(s => { const d = el('div', '', 'item'); d.append(el('p', s.title + ' ／ ' + s.artist), button('公開に戻す', setHidden(s.id, false))); return d; })),
      box('【管理】アーティスト', ...artists.filter(a => a.status !== 'pending').map(person)));
    return wrap;
  }

  // ---- みんなに見えるページ（紹介文とリンク） ----
  const canPage = () => admin || (artist && artist.status === 'approved');
  // 写真は端末で切り抜いて小さくしてから送る（撮影場所などの情報も消える）
  // aspect が 0 なら自由な形。やめたときは null を返す
  function crop(file, aspect, max) {
    return new Promise((ok, ng) => {
      const src = URL.createObjectURL(file), img = el('img');
      const over = el('div', '', 'crop'), stage = el('div', '', 'cropstage'), area = el('div', '', 'croparea'), sel = el('div', '', 'cropsel');
      ['nw', 'ne', 'sw', 'se'].forEach(c => { const h = el('i', '', c); h.dataset.c = c; sel.append(h); });
      let r = null, start = null;
      const close = () => { over.remove(); URL.revokeObjectURL(src); };
      const draw = () => Object.assign(sel.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      img.onload = () => {
        const W = img.clientWidth, H = img.clientHeight;
        let w = W, h = H;
        if (aspect) { h = W / aspect; if (h > H) { h = H; w = H * aspect; } else w = W; }
        r = { x: (W - w) / 2, y: (H - h) / 2, w, h };
        draw();
      };
      img.onerror = () => { close(); ng(new Error('画像を読みこめません')); };
      sel.onpointerdown = e => {
        e.preventDefault();
        sel.setPointerCapture(e.pointerId);
        start = { x: e.clientX, y: e.clientY, r: { ...r }, c: e.target.dataset.c };
      };
      sel.onpointerup = sel.onpointercancel = () => { start = null; };
      sel.onpointermove = e => {
        if (!start) return;
        const W = img.clientWidth, H = img.clientHeight, s = start.r, c = start.c;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (!c) {
          r.x = clamp(s.x + dx, 0, W - s.w);
          r.y = clamp(s.y + dy, 0, H - s.h);
          return draw();
        }
        // 角を動かすときは、反対の角を固定する
        const left = c.includes('w'), top = c.includes('n');
        const ax = left ? s.x + s.w : s.x, ay = top ? s.y + s.h : s.y;
        const maxW = left ? ax : W - ax, maxH = top ? ay : H - ay;
        let w = clamp(s.w + (left ? -dx : dx), Math.min(64, maxW), maxW);
        let h = clamp(s.h + (top ? -dy : dy), Math.min(64, maxH), maxH);
        if (aspect) { h = w / aspect; if (h > maxH) { h = maxH; w = h * aspect; } }
        r = { x: left ? ax - w : ax, y: top ? ay - h : ay, w, h };
        draw();
      };
      const cancel = el('button', 'やめる'), done = el('button', 'これにする');
      cancel.onclick = () => { close(); ok(null); };
      done.onclick = () => {
        if (!r) return;
        const k = img.naturalWidth / img.clientWidth, sw = r.w * k, sh = r.h * k;
        const scale = Math.min(1, max / Math.max(sw, sh)), c = el('canvas');
        c.width = Math.max(1, Math.round(sw * scale));
        c.height = Math.max(1, Math.round(sh * scale));
        c.getContext('2d').drawImage(img, r.x * k, r.y * k, sw, sh, 0, 0, c.width, c.height);
        const save = quality => c.toBlob(b => {
          if (b && b.size > 1000000 && quality > .5) return save(quality - .15);
          close();
          b ? ok(b) : ng(new Error('画像を読みこめません'));
        }, 'image/jpeg', quality);
        save(.85);
      };
      const bar = el('div', '', 'cropbar');
      bar.append(cancel, done);
      area.append(img, sel);
      stage.append(area);
      over.append(el('p', '枠を指で動かせます。角を引っぱると大きさが変わります'), stage, bar);
      document.body.append(over);
      img.src = src;
    });
  }
  // ファイルを選んだら切り抜き画面を出して、結果を input.blob に入れる
  function cropOnPick(field, aspect, max, after) {
    field.onchange = run(async () => {
      field.blob = null;
      if (!field.files[0]) return;
      const blob = await crop(field.files[0], aspect, max);
      field.value = '';
      if (!blob) return;
      field.blob = blob;
      await after(blob);
    });
  }
  async function putImage(kind, blob) {
    const path = user.id + '/' + kind + '-' + Date.now() + '.jpg';
    await must(db.storage.from('pages').upload(path, blob, { contentType: 'image/jpeg' }));
    return path;
  }

  // ---- プロフィールの編集画面 ----
  function editScreen() {
    // 画面の部品が古いままのときは、読み込み直す
    if (!$('edit')) { alert('アプリが新しくなりました。読み込み直すので、もう一度押してください。'); location.reload(); return; }
    const page = (window.PAGES || []).find(p => p.user_id === user.id);
    const info = page || { name: profile.name, avatar: '', header: '' };
    // 画像は、タップして選んで切り抜くと、その場で見た目が変わる
    const chooser = cls => {
      const wrap = el('label', '', 'tapimg ' + cls), file = el('input', '', 'hide');
      file.type = 'file';
      file.accept = 'image/*';
      wrap.append(file);
      return [wrap, file];
    };
    const preview = blob => { const img = el('img'); img.alt = ''; img.src = URL.createObjectURL(blob); return img; };
    const head = el('div', '', 'phead');
    const face = avatar(info, admin, !canPage());
    const [iconLabel, icon] = chooser('');
    cropOnPick(icon, 1, 400, blob => {
      face.querySelectorAll('img, svg').forEach(n => n.remove());
      face.childNodes.forEach(n => { if (n.nodeType === 3) n.textContent = ''; });
      face.prepend(preview(blob));
    });
    face.append(el('em', '変更'));
    iconLabel.append(face);
    let banner = {};
    if (canPage()) {
      const [headLabel, file] = chooser('banner');
      banner = file;
      if (info.header) headLabel.append(picture(info.header));
      headLabel.append(el('em', 'ヘッダー画像を変更'));
      cropOnPick(file, 3, 1200, blob => {
        headLabel.querySelectorAll('img').forEach(n => n.remove());
        headLabel.insertBefore(preview(blob), headLabel.querySelector('em'));
      });
      head.append(headLabel);
    } else iconLabel.style.display = 'block';
    head.append(iconLabel);
    if (!canPage()) face.style.marginTop = '0';

    const renamable = artist && artist.status === 'approved';
    const [nm, artistName] = input('活動名（30文字まで）', { maxLength: 30, required: true, value: renamable ? artist.artist_name : '' });
    const [b, bio] = input('紹介文（500文字まで）', { rows: 5, maxLength: 500 });
    bio.value = page ? page.bio : '';
    const links = el('div'), rows = [];
    const add = el('button', '＋ リンクを追加');
    const addRow = item => {
      if (rows.length >= 8) return;
      const data = item ? parseLink(item) : { url: '', name: '', icon: '' };
      const [u, url] = input('リンク', { type: 'url', maxLength: 300, placeholder: 'https://...', value: data.url });
      const [n, name] = input('表示する名前（なくてもOK）', { maxLength: 40, value: data.name });
      const pick = el('label', 'アイコン'), select = el('select');
      select.append(new Option('おまかせ', ''), ...Object.entries(ICONS).map(([k, v]) => new Option(v[0], k)));
      select.value = data.icon;
      pick.append(select);
      const more = el('details'), row = el('div', '', 'linkedit'), entry = { url, name, icon: select };
      more.append(el('summary', '名前とアイコンを変える'), n, pick);
      const remove = el('button', '消す', 'del');
      remove.onclick = () => { rows.splice(rows.indexOf(entry), 1); row.remove(); add.hidden = false; };
      row.append(u, more, remove);
      links.insertBefore(row, add);
      rows.push(entry);
      add.hidden = rows.length >= 8;
    };
    add.onclick = () => addRow();
    links.append(add);
    ((page && page.links) || []).forEach(addRow);

    const form = el('form', '', 'form'), back = el('button', '← 戻る'), ok = el('button', '保存', 'big');
    ok.type = 'submit';
    back.onclick = () => show('mypage');
    const top = el('div', '', 'topbar'), topSave = el('button', '保存');
    topSave.type = 'submit';
    top.append(back, el('h2', 'プロフィールを編集'), topSave);
    form.append(top, head, ...(renamable ? [nm] : []), b, ...(canPage() ? [links] : []), el('p', 'ここに書いたことは、ほかの人にも見えます。', 'empty'), ok);
    form.onsubmit = run(async () => {
      const list = (canPage() ? rows : []).map(r => {
        const url = r.url.value.trim(), name = r.name.value.trim().replace(/\s+/g, ' '), extra = r.icon.value ? r.icon.value + '|' + name : name;
        return url ? (extra ? url + ' ' + extra : url) : '';
      }).filter(Boolean);
      if (list.some(u => !/^https?:\/\/\S+( .{1,60})?$/.test(u) || u.split(' ')[0].length > 300)) { alert('リンクは https:// で始まるURLを入れてください。'); return; }
      if (!canPage() && /https?:\/\/|www\./i.test(bio.value)) { alert('リンクを貼れるのはアーティストだけです。'); return; }
      const newName = artistName.value.trim();
      if (renamable && newName !== artist.artist_name) {
        if (!newName) { alert('活動名を入れてください。'); return; }
        await must(db.rpc('rename_artist', { new_name: newName }));
      }
      const row = { user_id: user.id, bio: bio.value.trim(), links: list }, old = [];
      if (icon.blob) { row.avatar = await putImage('icon', icon.blob); if (page && page.avatar) old.push(page.avatar); }
      if (banner.blob) { row.header = await putImage('header', banner.blob); if (page && page.header) old.push(page.header); }
      await must(db.from('pages').upsert(row));
      if (old.length) await db.storage.from('pages').remove(old);
      await refresh();
      show('mypage');
      alert('保存しました。');
    });
    $('edit').replaceChildren(form);
    show('edit');
    $('player').hidden = true;
  }
  window.openEdit = editScreen;

  async function renderAccount() {
    const shownName = artist && artist.status === 'approved' ? artist.artist_name : profile.name;
    keep(accounts().map(a => a.id === user.id ? { ...a, name: shownName } : a));
    // 上の段はアイコンと、右上に編集・自分のページ
    const card = el('div', '', 'box form me'), head = el('div', '', 'mehead'), side = el('div', '', 'meside');
    const title = el('b', shownName, 'mename');
    title.insertAdjacentHTML('beforeend', admin ? OFFICIAL : artist && artist.status === 'approved' ? MARK : '');
    title.append(' さん');
    const mypage = (window.PAGES || []).find(p => p.user_id === user.id);
    window.ME = user.id;
    const me = mypage || { user_id: user.id, name: artist && artist.status === 'approved' ? artist.artist_name : profile.name, artist: canPage(), official: admin, bio: '', links: [] };
    const icon = avatar(me, me.official, !me.artist);
    icon.classList.add('myicon');
    icon.onclick = () => showArtist(me.name, me);
    side.append(button('プロフィールを編集', editScreen), button('自分のページを見る', () => showArtist(me.name, me)));
    head.append(icon, side);
    card.append(head, title, followBox());
    const nodes = [card];
    if (admin) nodes.push(await adminBox(), await omakaseBox());
    const canPost = !!artist && artist.status === 'approved';
    $('postnav').hidden = !canPost;
    if (!canPost) $('postsheet').hidden = true;
    if (!canPost) { $('postbody').replaceChildren(); if (!$('post').hidden) show('mypage'); }
    nodes.push(artistBox());
    nodes.push(...await hiddenBox());
    const leave = button('退会する', async () => {
      if (!confirm('退会すると、投稿した曲やいいねもすべて消えます。元に戻せません。よろしいですか？')) return;
      const images = await must(db.storage.from('pages').list(user.id));
      if (images.length) await must(db.storage.from('pages').remove(images.map(f => user.id + '/' + f.name)));
      const gifs = await must(db.storage.from('gifs').list(user.id, { limit: 1000 }));
      if (gifs.length) await must(db.storage.from('gifs').remove(gifs.map(f => user.id + '/' + f.name)));
      clearTimeout(syncTimer);
      await must(db.rpc('delete_me'));
      // 曲がDBから消えたあとでないと、本人は曲ファイルを消せない
      if (mine.length) await must(db.storage.from('songs').remove(mine.map(s => s.path)));
      await logout();
    }, 'del');
    // めったに使わない操作は「設定」のページにまとめる
    $('settingsbody').replaceChildren(box('アカウント切り替え', ...switchButtons(), button('＋ 別のアカウントを追加', () => google(true))), button('ログアウト', logout), leave);
    nodes.splice(1, 0, button('⚙ 設定', () => show('settings'), 'opensettings'));
    account.replaceChildren(...nodes);
  }

  // 曲を公開できたあとに出す画面。Xには本人がボタンを押して投稿する
  function postedNotice(title, song) {
    const back = el('div', '', 'guide'), card = el('div'), share = el('a', 'Xでお知らせする', 'big xshare');
    const url = location.origin + location.pathname + (song ? '#song=' + encodeURIComponent(key(song)) : '');
    share.href = 'https://x.com/intent/post?text=' + encodeURIComponent((window.TR || String)('Porolyに『' + title + '』を投稿しました') + '\n' + url + '\n#Poroly');
    share.target = '_blank';
    share.rel = 'noopener';
    card.setAttribute('role', 'dialog');
    card.append(el('h2', '公開しました🎉'), share, button('閉じる', () => back.remove()));
    back.append(card);
    document.body.append(back);
  }

  // 曲を止めずに、新しい曲とぽろりを読み直す
  $('renew').onclick = run(async () => {
    const b = $('renew');
    b.disabled = true;
    b.textContent = '読みこみ中…';
    try {
      await loadSongs();
      await loadPoros();
      await feedbackNotice();
      b.textContent = '✓ 更新しました';
    } catch (e) {
      b.textContent = '↻ 新着曲を更新';
      throw e;
    } finally {
      b.disabled = false;
      setTimeout(() => { if (!b.disabled) b.textContent = '↻ 新着曲を更新'; }, 2000);
    }
  });

  async function refresh(shown, before) {
    [artist] = await Promise.all([must(db.from('artists').select('*').eq('user_id', user.id).maybeSingle()), before]);
    await Promise.all([loadSongs(), loadFollows()]);
    if (shown) shown(); // 曲がそろったら画面を出す。残りはうしろで読む
    await Promise.all([loadPoros(), renderAccount().then(() => { navFace(); approvalNotice(); }), feedbackNotice()]);
  }

  // 下のメニューの「マイページ」には、自分のアイコンを出す（未設定なら人の絵のまま）
  let plainFace = null;
  function navFace() {
    const spot = document.querySelector('nav [data-page=mypage] i');
    if (!plainFace) plainFace = spot.firstElementChild;
    const page = (window.PAGES || []).find(p => p.user_id === user.id);
    let img = null;
    if (page && page.avatar) img = picture(page.avatar);
    else if (admin) { img = el('img'); img.alt = ''; img.src = 'icon-512.png'; }
    spot.replaceChildren(img || plainFace);
  }

  // ---- 自分の曲に感想が届いたお知らせ（数は出さない） ----
  let unbell = null;
  async function feedbackNotice() {
    const own = songs.filter(s => s.id && s.user_id === user.id);
    const box1 = $('feedback');
    const ids = own.map(s => s.id), seenKey = 'poroly-feedback-' + user.id;
    let seen = '';
    try { seen = localStorage.getItem(seenKey) || ''; } catch { }
    const got = [];
    for (const [table, word] of own.length ? [['comments', 'コメント'], ['pororis', 'ぽろり']] : []) {
      // うまく読めなくても、アプリはそのまま使えるようにする
      const { data } = await db.from(table).select(table === 'pororis' ? 'song_id, user_id, created_at, hidden_by_artist' : 'song_id, user_id, created_at').in('song_id', ids).order('created_at', { ascending: false }).limit(50);
      (data || []).filter(x => x.user_id !== user.id && !x.hidden_by_artist).forEach(x => got.push({ ...x, word }));
    }
    // 自分のぽろりへの返信
    const posted = await db.from('pororis').select('id, song_id').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
    if (posted.data && posted.data.length) {
      const { data } = await db.from('poro_replies').select('poro_id, user_id, created_at').in('poro_id', posted.data.map(x => x.id)).order('created_at', { ascending: false }).limit(50);
      (data || []).filter(x => x.user_id !== user.id).forEach(x => {
        const p = posted.data.find(o => o.id === x.poro_id);
        if (p && (!p.song_id || songs.some(s => s.id === p.song_id))) got.push({ ...x, song_id: p.song_id, word: '返信' });
      });
    }
    // フォローしている人の、新しい曲とぽろり（この1週間ぶん）
    if (follows.length) {
      const week = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const nameOf = id => ((window.PAGES || []).find(p => p.user_id === id) || {}).name;
      songs.filter(s => s.id && !s.hidden && !s.secret && s.user_id !== user.id && follows.includes(s.user_id) && Date.parse(s.created_at) > week)
        .forEach(s => got.push({ song_id: s.id, user_id: s.user_id, created_at: s.created_at, word: '新曲', who: nameOf(s.user_id) || s.artist }));
      const { data } = await db.from('pororis').select('song_id, user_id, name, created_at').in('user_id', follows).eq('hidden_by_artist', false).order('created_at', { ascending: false }).limit(50);
      (data || []).filter(x => x.user_id !== user.id && Date.parse(x.created_at) > week && (!x.song_id || songs.some(s => s.id === x.song_id)))
        .forEach(x => got.push({ ...x, word: 'フォローのぽろり', who: nameOf(x.user_id) || x.name }));
    }
    got.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    const lines = new Map();
    got.forEach(x => {
      const k = (x.song_id || x.poro_id || '') + x.word + (x.who || '');
      if (!lines.has(k)) lines.set(k, x);
    });
    const fresh = x => !seen || Date.parse(x.created_at) > Date.parse(seen);
    box1.replaceChildren(...(lines.size ? [box('あなたへのお知らせ', ...[...lines.values()].slice(0, 20).map(x => {
      const s = songs.find(o => o.id === x.song_id);
      const text = !x.song_id ? (x.word === '返信' ? 'ぽろりに返信が届いています' : x.who + 'さんがぽろりしました')
        : x.word === '新曲' ? x.who + 'さんが「' + s.name + '」を投稿しました'
        : x.word === 'フォローのぽろり' ? x.who + 'さんが「' + s.name + '」をぽろりしました'
        : x.word === '返信' ? '「' + s.name + '」のぽろりに返信が届いています' : '「' + s.name + '」に' + x.word + 'が届いています';
      return button((fresh(x) ? '● ' : '') + text, () => {
        if (!s) { show('home'); loadPoros().catch(e => console.warn(e.message)); return; }
        queue = null; play(songs.indexOf(s)); $('player').hidden = false;
      });
    }))] : []));
    if (!got.length || !fresh(got[0])) return;
    const bell = $('bell');
    const waiting = admin && bell.dataset.waiting === '1';
    bell.textContent = 'お知らせ●';
    if (unbell) bell.removeEventListener('click', unbell);
    unbell = () => {
      try { localStorage.setItem(seenKey, got[0].created_at); } catch { }
      bell.textContent = waiting ? 'お知らせ●' : 'お知らせ';
    };
    bell.addEventListener('click', unbell, { once: true });
  }

  // ---- はじめての人への案内（端末ごとに1回だけ） ----
  function welcomeGuide() {
    try { if (localStorage.getItem('poroly-guide')) return; localStorage.setItem('poroly-guide', '1'); } catch { return; }
    const back = el('div', '', 'guide'), card = el('div');
    const item = (title, text) => { const d = el('div', '', 'gitem'); d.append(el('b', title), el('p', text)); return d; };
    card.setAttribute('role', 'dialog');
    card.append(el('h2', 'Porolyへようこそ'),
      item('❝ ぽろりって？', '曲を引用して書く、140文字までのひとことです。ホームに並んで、ほかの人が曲と出会うきっかけになります。'),
      item('💬 コメント', '曲のページに残る感想です。'),
      item('📣 応援', '作った人にだけ届きます。'),
      el('p', 'ここには、順位も数もありません。', 'empty'),
      button('はじめる', () => back.remove(), 'big'));
    back.append(card);
    document.body.append(back);
  }

  // 戻ってきたときに、新しい感想がないか見る
  document.addEventListener('visibilitychange', () => { if (!document.hidden && user && profile && gate.hidden) feedbackNotice().catch(() => { }); });

  // ---- 承認されたお知らせ（端末ごとに1回だけ） ----
  let told = false;
  function approvalNotice() {
    if (admin || !artist || artist.status !== 'approved') return;
    $('newsextra').replaceChildren(box('アーティスト登録が承認されました', el('p', '下の「＋」から曲を投稿できます。')));
    // 出した時点で「見た」と覚える（次に開いても出さない）
    const seen = 'poroly-approved-' + user.id;
    if (told) return;
    try { if (localStorage.getItem(seen)) return; localStorage.setItem(seen, '1'); } catch { }
    told = true;
    $('bell').textContent = 'お知らせ●';
    $('bell').addEventListener('click', () => { $('bell').textContent = 'お知らせ'; }, { once: true });
    setTimeout(() => alert('🎉 アーティスト登録が承認されました！\n下の「＋」から曲を投稿できます。'), 300);
  }

  // 申請中の人がアプリに戻ってきたら、承認されたかを見に行く
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !user || !artist || artist.status !== 'pending') return;
    const { data } = await db.from('artists').select('status').eq('user_id', user.id).maybeSingle();
    if (data && data.status !== 'pending') await refresh();
  });

  async function enter() {
    const [row, isAdmin] = await Promise.all([must(db.from('profiles').select('*').eq('id', user.id).maybeSingle()), must(db.rpc('is_admin'))]);
    profile = row;
    if (!profile) { welcomeScreen(); return; }
    const { data: now } = await db.auth.getSession();
    remember(now.session, profile.name);
    admin = isAdmin;
    document.body.classList.toggle('admin', !!admin);
    watchOnline();
    await refresh(() => { gate.hidden = true; }, sync());
    gate.hidden = true;
    welcomeGuide();
    const want = sessionStorage.getItem('poroly-song') || location.hash;
    sessionStorage.removeItem('poroly-song');
    const i = songs.findIndex(s => '#song=' + encodeURIComponent(key(s)) === want);
    if (i >= 0) { play(i); $('player').hidden = false; }
    if (want.startsWith('#artist=')) {
      const p = window.PAGES.find(p => p.artist && '#artist=' + p.user_id === want);
      history.replaceState(null, '', location.pathname);
      if (p) showArtist(p.name, p);
      else alert('このプロフィールは見つかりませんでした');
    }
  }

  say(el('p', '読み込み中…'));
  db.auth.getSession().then(async ({ data }) => {
    if (!data.session) return loginScreen();
    user = data.session.user;
    try { await enter(); }
    catch (e) { say(el('p', '読み込みに失敗しました：' + e.message), button('開き直す', () => location.reload()), button('ログアウト', logout)); }
  });
})();
