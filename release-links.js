(() => {
  'use strict';

  const links = {
    code: '',
    model: '',
    dataset: '',
  };
  Object.entries(links).forEach(([name, link]) => {
    if (!link) return;
    let url;
    try {
      url = new URL(link);
    } catch {
      return;
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.host !== 'github.com') return;
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length < 2 || (name === 'code' && parts.length !== 2)) return;
    if (name !== 'code' && parts[2] !== 'releases') return;
    document.querySelectorAll(`[data-release-link="${name}"]`).forEach(element => {
      element.href = url.href;
      element.hidden = false;
    });
    document.querySelectorAll(`[data-release-pending="${name}"]`).forEach(element => { element.hidden = true; });
  });
})();
