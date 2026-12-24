// Applies the saved theme before the first paint. This is a separate file
// because the Content-Security-Policy forbids inline scripts.
(function () {
  var theme = 'dark';
  try {
    theme = JSON.parse(localStorage.getItem('admin-theme')).state.theme;
  } catch (_) {
    // Nothing saved yet, or storage is blocked.
  }
  var dark =
    theme === 'system' ? matchMedia('(prefers-color-scheme: dark)').matches : theme !== 'light';
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
})();
