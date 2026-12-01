/* Seasonal extras: Twinkle's Christmas hat.

   TO REMOVE OR CHANGE IT, edit the line below:
     'auto' = shows from 15 November to 6 January each year, then takes itself off
     'on'   = always shows
     'off'  = never shows
   (404.html is self-contained, so it has its own copy of the date check.)

   The hat goes on every <svg data-twinkle>. */
(function () {
  var HAT = 'auto';

  var now = new Date(), m = now.getMonth(), day = now.getDate();
  var festive = (m === 10 && day >= 15) || m === 11 || (m === 0 && day <= 6);
  if (HAT === 'off' || (HAT === 'auto' && !festive)) return;

  var NS = 'http://www.w3.org/2000/svg';
  var HAT_SVG =
    '<path d="M43 41 C45 20 55 1 69 1 C80 1 88 9 91 21 C84 15 78 14 73 17 C77 25 79 33 80 41 Z" fill="#D63B4F"/>' +
    '<rect x="39" y="37" width="45" height="11" rx="5.5" fill="#FFFFFF" stroke="#211D36" stroke-opacity=".18"/>' +
    '<circle cx="91" cy="23" r="6.5" fill="#FFFFFF" stroke="#211D36" stroke-opacity=".18"/>';

  var n = 0;
  function dress(svg) {
    if (svg.querySelector('.xmas-hat')) return;
    /* inside Twinkle's own group when there is one, so the hat bobs with it */
    var host = svg.querySelector(':scope > g[class]') || svg;
    var body = host.querySelector('path');
    if (!body) return;
    /* tuck Twinkle's top point under the hat, so it doesn't poke through */
    var id = 'hat-clip-' + (n++);
    var defs = document.createElementNS(NS, 'defs');
    defs.innerHTML = '<clipPath id="' + id + '"><path clip-rule="evenodd" d="M-60 -60 H180 V180 H-60 Z M50 -60 H72 V45 H50 Z"/></clipPath>';
    svg.insertBefore(defs, svg.firstChild);
    body.setAttribute('clip-path', 'url(#' + id + ')');
    var hat = document.createElementNS(NS, 'g');
    hat.setAttribute('class', 'xmas-hat');
    hat.setAttribute('transform', 'translate(19.7 15.4) scale(.68)'); /* hat size and position */
    hat.innerHTML = HAT_SVG;
    host.appendChild(hat);
    svg.style.overflow = 'visible';
  }

  document.querySelectorAll('svg[data-twinkle]').forEach(function (svg) {
    dress(svg);
    /* Twinkle is redrawn when clicked, so put the hat back on */
    new MutationObserver(function () { dress(svg); }).observe(svg, { childList: true });
  });
})();
