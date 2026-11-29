/* Footer bersama untuk seluruh halaman DOXY JOKI */
(function () {
  function addDoxyFooter() {
    if (document.querySelector('.doxy-site-footer')) return;
    var footer = document.createElement('footer');
    footer.className = 'doxy-site-footer';
    footer.innerHTML = '<p>Copyright © 2026 DOXY JOKI. All rights reserved.</p>' +
      '<p>Created by <a href="https://dinailongdigital.vercel.app" target="_blank" rel="noopener noreferrer">dinailongdigital.vercel.app</a></p>';
    document.body.appendChild(footer);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addDoxyFooter);
  } else {
    addDoxyFooter();
  }
})();
