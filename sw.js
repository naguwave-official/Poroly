// 管理者のスマホに、申請・通報の通知を出すためだけのもの（キャッシュはしない）
self.addEventListener('push', e => {
  e.waitUntil(self.registration.showNotification('Poroly', {
    body: 'アーティスト申請か通報が届いています',
    icon: 'icon-192.png', tag: 'poroly-admin', renotify: true
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    return open ? open.focus() : clients.openWindow('./');
  }));
});
