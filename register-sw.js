if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(reg => {
    let last = 0;
    function checkWorker() {
      if (!navigator.onLine || Date.now() - last < 60000) return;
      last = Date.now();
      reg.update().catch(console.warn);
    }
    checkWorker();
    window.addEventListener('online', checkWorker);
    window.addEventListener('pageshow', checkWorker);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkWorker();
    });
  }).catch(console.warn);
}
