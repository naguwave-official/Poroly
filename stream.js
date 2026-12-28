// 曲を1本の音につなげて流す。
// 曲が変わっても audio が止まらないので、裏で曲が変わったときに無音になるのを防ぐ
const Stream = (() => {
  const CHUNK = 256 * 1024, AHEAD = 90;
  let ms = null, sb = null, segs = [], shown = null, id = 0, busy = false;

  // iPhone・iPadは今まで通りの流し方（確かめられていないため）
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // うまくいかなかったときは GAPLESS が false になり、前の流し方に戻る
  const usable = s => !!(!apple && window.GAPLESS !== false && window.MediaSource && MediaSource.isTypeSupported('audio/mpeg') && s && /\.mp3$/i.test(s.path || ''));
  const active = () => !!ms;
  const end = () => sb && sb.buffered.length ? sb.buffered.end(sb.buffered.length - 1) : 0;
  // 今の位置にある曲の区間
  const at = () => { let found = segs[0] || null; for (const g of segs) if (g.start <= audio.currentTime + 0.05) found = g; return found; };
  const pos = () => shown ? Math.max(0, audio.currentTime - shown.start) : 0;
  // 全部つなぐまでは、ファイルの大きさから長さを見積もる（投稿した曲は192kbps）
  const dur = () => !shown ? 0 : shown.end != null ? shown.end - shown.start : shown.blob.size * 8 / 192000;

  // s の次に流す曲。一覧の終わりで止めるときは null
  function after(s) {
    if (audio.loop) return s;
    const list = order(), here = list.indexOf(songs.findIndex(x => key(x) === key(s)));
    if (shuffled() && list.length > 1) {
      let to; do { to = Math.floor(Math.random() * list.length); } while (to === here);
      return songs[list[to]];
    }
    if (!looping && queue && here === list.length - 1) return null;
    return songs[list[(here + 1) % list.length]];
  }
  const blobOf = async s => { const r = await fetch(s.url); if (!r.ok) throw new Error(r.status); return r.blob(); };
  const done = buffer => new Promise((ok, ng) => {
    const off = () => { buffer.removeEventListener('updateend', yes); buffer.removeEventListener('error', no); };
    const yes = () => { off(); ok(); }, no = () => { off(); ng(new Error('append')); };
    buffer.addEventListener('updateend', yes);
    buffer.addEventListener('error', no);
  });
  async function remove(from, to) {
    if (to <= from) return;
    const wait = done(sb);
    sb.remove(from, to);
    await wait;
  }

  // 先の AHEAD 秒ぶんが入るまで、少しずつ足していく
  async function pump() {
    if (busy || !sb) return;
    busy = true;
    const mine = id;
    try {
      while (mine === id && end() - audio.currentTime < AHEAD) {
        if (sb.updating) await done(sb);
        if (mine !== id) break;
        // 聴き終わった曲は捨てる
        if (shown && sb.buffered.length && sb.buffered.start(0) < shown.start - 1) await remove(0, shown.start - 0.5);
        const last = segs[segs.length - 1];
        if (!last) break;
        if (last.sent < last.blob.size) {
          const data = await last.blob.slice(last.sent, last.sent + CHUNK).arrayBuffer();
          if (mine !== id || segs[segs.length - 1] !== last) continue;
          try {
            const wait = done(sb);
            sb.appendBuffer(data);
            await wait;
          } catch (e) {
            // いっぱいになったら、聴き終わったところを捨てる。捨てられなければ次の機会に
            if (e.name !== 'QuotaExceededError') throw e;
            const cut = audio.currentTime - 10;
            if (!sb.buffered.length || cut <= sb.buffered.start(0)) break;
            await remove(0, cut);
            continue;
          }
          last.sent += data.byteLength;
          if (last.sent >= last.blob.size) last.end = end();
          continue;
        }
        const s = after(last.s);
        if (!s || !usable(s)) { if (ms.readyState === 'open') ms.endOfStream(); break; }
        let blob;
        try { blob = key(s) === key(last.s) ? last.blob : await blobOf(s); }
        catch { if (mine === id && ms.readyState === 'open') ms.endOfStream(); break; }
        if (mine !== id) break;
        sb.timestampOffset = last.end;
        segs.push({ s, blob, sent: 0, start: last.end, end: null });
      }
    } catch (e) {
      if (mine === id) fail(e);
    } finally {
      busy = false;
      if (mine !== id) pump();
    }
  }
  // うまくいかなければ、今までの流し方に戻す
  function fail(e) {
    console.warn('stream', e);
    window.GAPLESS = false;
    stop();
    if (cur >= 0) play(cur);
  }
  function stop() {
    if (!ms) return;
    id++;
    URL.revokeObjectURL(audio.src);
    ms = sb = shown = null;
    segs = [];
    if ('mediaSession' in navigator) navigator.mediaSession.setActionHandler('seekto', null);
  }
  function start(s, from) {
    // すぐ後ろに用意してある曲なら、そこへ飛ぶだけにする（音を止めない）
    const ready = ms && segs.find(g => g !== shown && g.start > audio.currentTime && key(g.s) === key(s) && end() > g.start);
    if (ready) {
      shown = ready;
      audio.currentTime = ready.start;
      audio.play().catch(() => { });
      return;
    }
    stop();
    const mine = ++id, source = new MediaSource();
    ms = source;
    audio.src = URL.createObjectURL(source);
    audio.play().catch(e => { if (e.name !== 'AbortError') $('now').textContent = '再生ボタンを押してください'; });
    source.addEventListener('sourceopen', async () => {
      if (mine !== id || sb) return;
      try {
        const blob = await blobOf(s);
        if (mine !== id) return;
        sb = source.addSourceBuffer('audio/mpeg');
        shown = { s, blob, sent: 0, start: 0, end: null };
        segs = [shown];
        if (from) seek(from); else pump();
      } catch (e) { if (mine === id) fail(e); }
    });
    if ('mediaSession' in navigator) navigator.mediaSession.setActionHandler('seekto', d => seek(d.seekTime));
  }
  function seek(t) {
    if (!shown || !sb) return;
    const to = shown.start + Math.max(0, Math.min(t, dur() - 0.3));
    // 捨てたところまで戻るときは、その曲から作り直す
    if (sb.buffered.length && to < sb.buffered.start(0) - 0.1) {
      const s = shown.s;
      stop();
      start(s, t); // 作り直してから、同じところへ
      return;
    }
    // まだ足していない先へ飛ぶときは、長さを先に伸ばしておく（伸ばさないと手前で止められる）
    jump(to, id);
  }
  function jump(to, mine) {
    if (mine !== id || !sb || ms.readyState === 'closed') return;
    if (to > end()) {
      if (sb.updating) return setTimeout(jump, 20, to, mine);
      if (ms.readyState === 'open' && !(isFinite(ms.duration) && ms.duration > to + 1)) ms.duration = to + 1;
    }
    audio.currentTime = to;
    pump();
  }
  // 次の曲の決まり方（ループ・おまかせ）が変わったら、用意した分を作り直す
  async function restage() {
    if (!sb || !shown) return;
    const i = segs.indexOf(shown), later = segs[i + 1], mine = id;
    if (!later) return pump();
    segs.length = i + 1;
    try {
      if (sb.updating) await done(sb);
      if (mine !== id) return;
      await remove(later.start, Infinity);
      sb.timestampOffset = shown.end;
      pump();
    } catch (e) { if (mine === id) fail(e); }
  }
  // 次に用意してある曲（次へボタンで使う）
  const staged = () => { const g = shown && segs[segs.indexOf(shown) + 1]; return g ? g.s : null; };

  // 曲の境目をこえたら、画面の表示を次の曲にする
  function tick() {
    if (!shown) return;
    const g = at();
    if (g && g !== shown && g.start > shown.start) {
      shown = g;
      const i = songs.findIndex(x => key(x) === key(g.s));
      if (i >= 0) { cur = i; showSong(); if (shuffled() && !audio.loop) countOmakase(); }
    }
    if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && dur() > 0) {
      try { navigator.mediaSession.setPositionState({ duration: dur(), position: Math.min(pos(), dur()) }); } catch { }
    }
    pump();
  }
  return { usable, active, start, stop, seek, restage, staged, tick, pos, dur, fail };
})();
