'use strict';

const paper = document.querySelector('#paper');
const image = paper.querySelector('img');
const zoom = document.querySelector('#zoom');
zoom.hidden = false;
document.body.classList.add('zoomable');

// Keep the selected part of the document in view when zooming in.
function toggleZoom(x = 0.5, y = 0.5) {
  const enlarged = document.body.classList.toggle('enlarged');
  zoom.querySelector('span').textContent = enlarged ? 'Zoom out' : 'Zoom in';
  if (enlarged) {
    paper.tabIndex = 0;
    paper.scrollLeft = x * image.offsetWidth - paper.clientWidth / 2;
    paper.scrollTop = y * image.offsetHeight - paper.clientHeight / 2;
    paper.focus({preventScroll:true});
  } else {
    paper.removeAttribute('tabindex');
    zoom.focus({preventScroll:true});
  }
}
zoom.addEventListener('click', () => toggleZoom());
image.addEventListener('click', event => {
  const box = image.getBoundingClientRect();
  toggleZoom((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('enlarged')) toggleZoom();
});
