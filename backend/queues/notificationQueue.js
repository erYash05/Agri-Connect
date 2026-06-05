const queue = [];

function enqueueNotification(notification) {
  queue.push({ ...notification, queuedAt: new Date() });
  return queue[queue.length - 1];
}

function drainNotifications() {
  return queue.splice(0, queue.length);
}

module.exports = { enqueueNotification, drainNotifications };
