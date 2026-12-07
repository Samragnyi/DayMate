/* global firebase, clients */
/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-messaging-compat.js');

const swUrl = new URL(self.location.href);
const apiKey = swUrl.searchParams.get('apiKey') || '';
const authDomain = swUrl.searchParams.get('authDomain') || '';
const projectId = swUrl.searchParams.get('projectId') || '';
const storageBucket = swUrl.searchParams.get('storageBucket') || '';
const messagingSenderId = swUrl.searchParams.get('messagingSenderId') || '';
const appId = swUrl.searchParams.get('appId') || '';

if (apiKey && projectId && messagingSenderId && appId) {
  firebase.initializeApp({
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
  });

  const messaging = firebase.messaging();
  messaging.onBackgroundMessage((payload) => {
    const title = payload?.notification?.title || 'DayMate Reminder';
    const body = payload?.notification?.body || 'You have a scheduled DayMate check-in.';
    const route = payload?.data?.route || 'reminders';
    const reminderId = payload?.data?.reminderId || '';
    const sourceType = payload?.data?.sourceType || 'manual';
    const tag = payload?.data?.occurrenceKey || reminderId || 'daymate-reminder';

    self.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      data: { route, reminderId, sourceType },
      tag,
      renotify: false,
      actions:
        sourceType === 'cycle'
          ? [{ action: 'open', title: 'Open DayMate' }]
          : [
              { action: 'complete', title: sourceType === 'task' ? 'Complete Task' : 'Done' },
              { action: 'snooze', title: 'Snooze 10m' },
            ],
    });
  });
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const action = event.action || 'open';
  const route = data.route || 'reminders';
  const reminderId = data.reminderId || '';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.postMessage({
            type: 'DAYMATE_NOTIFICATION_ACTION',
            action,
            reminderId,
            route,
          });
          return client.focus();
        }
      }
      if (clients.openWindow) {
        const params = new URLSearchParams({
          route,
          reminderId,
          action,
        });
        return clients.openWindow(`/?${params.toString()}`);
      }
      return undefined;
    })
  );
});
