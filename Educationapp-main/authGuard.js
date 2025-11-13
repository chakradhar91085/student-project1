// Simple client-side auth guard. Include on pages that should require login.
(function(){
  // Allow the login page itself to be visited without token
  if (location.pathname && location.pathname.endsWith('login.html')) return;
  const token = localStorage.getItem('token');
  if (!token) {
    // Redirect to login and preserve return URL
    const ret = encodeURIComponent(location.pathname + location.search + location.hash);
    location.href = 'login.html' + (ret ? '?redirect=' + ret : '');
  }
})();
