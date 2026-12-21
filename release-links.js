(() => {
  'use strict';

  const links = {
    code: '',
    model: '',
    dataset: '',
    paper: '',
  };
  const hosts = {
    code: ['github.com'],
    model: ['huggingface.co'],
    dataset: ['huggingface.co'],
    paper: ['arxiv.org', 'openaccess.thecvf.com', 'openreview.net'],
  };

  Object.entries(links).forEach(([name, link]) => {
    if (!link) return;
    let url;
    try {
      url = new URL(link);
    } catch {
      return;
    }
    if (url.protocol !== 'https:' || url.username || url.password || !hosts[name].includes(url.hostname)) return;
    const parts = url.pathname.split('/').filter(Boolean);
    if (name === 'dataset' && (parts[0] !== 'datasets' || parts.length !== 3)) return;
    if (name === 'model' && (parts[0] === 'datasets' || parts.length !== 2)) return;
    if (name === 'code' && parts.length !== 2) return;
    document.querySelectorAll(`[data-release-link="${name}"]`).forEach(element => {
      element.href = url.href;
      element.hidden = false;
    });
    document.querySelectorAll(`[data-release-pending="${name}"]`).forEach(element => { element.hidden = true; });
  });
})();
