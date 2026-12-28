try {
  const theme = localStorage.getItem('ksb-theme');
  if (['dusk','day','night','cosmic','sunset'].includes(theme)) document.documentElement.dataset.theme = theme;
  if (localStorage.getItem('ksb-pause') === 'true') document.documentElement.classList.add('paused');
} catch {}
