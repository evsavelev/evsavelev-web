(() => {
  const known = new Map([
    ['t.me','telegram'], ['max.ru','max'], ['wa.me','whatsapp'],
    ['api.whatsapp.com','whatsapp'], ['web.whatsapp.com','whatsapp']
  ]);
  const allowed = new Set(known.values());
  const report = (goal, channel) => {
    if (typeof window.ym !== 'function') return;
    try {
    if (goal === 'ev_messenger_click' && allowed.has(channel)) {
      window.ym(113000419, 'reachGoal', goal, {channel});
    } else if (goal === 'ev_demo_click') {
      window.ym(113000419, 'reachGoal', goal);
    }
    } catch { /* analytics must not block a visitor's action */ }
  };
  window.evTrackMessenger = channel => report('ev_messenger_click', channel);
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    if (link.dataset.service === 'demo') report('ev_demo_click');
    try {
      const url = new URL(link.href, location.href);
      if (url.protocol === 'https:') {
        const channel = known.get(url.hostname);
        if (channel) report('ev_messenger_click', channel);
      }
    } catch { /* an invalid href is not an analytics event */ }
  }, true);
})();
