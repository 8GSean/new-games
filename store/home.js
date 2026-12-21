'use strict';
const $ = selector => document.querySelector(selector);
const icons = {
  home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1Z',
  volume:'M11 4 5 9H2v6h3l6 5Zm5 4q4 4 0 8m3-11q7 7 0 14',
  heart:'M12 21 3.7 13C-2 7 6 0 12 6c6-6 14 1 8.3 7Z',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  play:'M6 4Q6 2 8 3l13 8q2 1 0 2L8 21q-2 1-2-1Z',
  star:'m12 2 3 6.4 7 1-5 5 .9 7L12 18l-6 3.4 1-7-5-5 7-1Z',
  left:'m15 6-6 6 6 6', right:'m9 6 6 6-6 6',
  shuffle:'M3 6h2q3 0 5 3M3 18h2c6 0 8-12 14-12h2m-3-3 3 3-3 3m-4 6q2 3 5 3h2m-3-3 3 3-3 3'
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const games = [
  {name:'מרוץ הרוח', genre:'מרוצים', url:'./wind-run/index.html', description:'רוצו עם ניצוץ הקיפוד בין גבעות ירוקות ומפלים כחולים, אספו גבישים והפעילו את צורת הזהב!'},
  {name:'עולם הענק האדום', genre:'הרפתקה', url:'./red-giant/index.html', description:'עזרו לענקים למצוא את החלקים האבודים, בנו גשר וחפשו את כל 13 לבני הזהב.'},
  {name:'טיול חופשי בעיר', genre:'עולם פתוח', url:'./free-roam/index.html', description:'בחרו גיבור, צאו לריצה בעיר עם הזריחה וגדלו בחמישה שלבים עד שתעברו את גורדי השחקים!'},
  {name:'טיול חופשי באי', genre:'חקירה', url:'./red-giant/index.html?mode=explore', description:'צאו לסיבוב בקרוסלה, נגנו בתיאטרון ועלו לגג מגדל הנוקמים כדי לראות את כל האי.'}
];
const storageKey = 'guy-games.favorites';
let saved = new Set();
try { saved = new Set(JSON.parse(localStorage.getItem(storageKey))); } catch {}
// Keep game IDs stable for saved favorites and artwork.
const displayOrder = [2,1,3,0];
let slide = 0;
let selected = displayOrder[slide];
const cards = games.map(({name,genre,url}, i) => {
  const card = document.createElement('article');
  card.innerHTML = `<a href="${url}"><div class="art art${i}"></div>
    <div class="info"><div><h3>${name}</h3>${genre}</div>${icon('play')}</div></a>
    <button class="save">${icon('heart')}</button>`;
  card.querySelector('button').onclick = () => toggle(i);
  return card;
});
displayOrder.forEach((id,position) => {
  $('#games').append(cards[id]);
  const dot = document.createElement('button');
  dot.setAttribute('aria-label',games[id].name);
  dot.onclick = () => feature(position);
  $('#dots').append(dot);
});

function feature(i) {
  slide = (i + displayOrder.length) % displayOrder.length;
  selected = displayOrder[slide];
  const game = games[selected];
  $('#hero .art').className = 'art art' + selected;
  $('#hero h2').textContent = game.name;
  $('#hero p').textContent = game.description;
  $('#play').href = game.url;
  [...$('#dots').children].forEach((dot,j) => dot.setAttribute('aria-current',j === slide));
  mark($('#hero .save'),selected);
}
function mark(button,i) {
  button.setAttribute('aria-pressed',saved.has(i));
  button.setAttribute('aria-label',games[i].name + ' במועדפים');
}
function toggle(i) {
  if (saved.has(i)) saved.delete(i);
  else saved.add(i);
  try { localStorage.setItem(storageKey,JSON.stringify([...saved])); } catch {}
  render($('#hero').hidden);
  if (cards[i].hidden) ($('#games article:not([hidden]) a') || $('#home')).focus();
}
function render(filtered) {
  $('#hero').hidden = filtered;
  $('#home').setAttribute('aria-pressed',!filtered);
  $('#favorites').setAttribute('aria-pressed',filtered);
  $('.heading span').textContent = filtered ? 'המועדפים שלי' : 'כל המשחקים';
  cards.forEach((card,i) => {
    mark(card.querySelector('button'),i);
    card.hidden = filtered && !saved.has(i);
  });
  const count = cards.filter(c => !c.hidden).length;
  $('small').textContent = count;
  $('#empty').hidden = count > 0;
  $('#random').hidden = count < 2;
  mark($('#hero .save'),selected);
}
$('#home').onclick = () => render(false);
$('#favorites').onclick = () => render(true);
$('#hero .save').onclick = () => toggle(selected);
$('#next').onclick = () => feature(slide+1);
$('#prev').onclick = () => feature(slide-1);
$('#random').onclick = () => {
  const choices = cards.filter(c => !c.hidden);
  choices[Math.floor(Math.random()*choices.length)].querySelector('a').click();
};
feature(0);
render(false);
const volume = GameTools.audioSettings();

// Move to the nearest control in the requested direction.
function move(dx,dy) {
  if ($('#audioPanel').matches(':popover-open')) {
    volume.adjust((dx-dy)*5);
    return;
  }
  const current = document.activeElement;
  if (current === document.body) return ($('#hero').hidden ? $('#home') : $('#play')).focus();
  const center = el => {
    const r = el.getBoundingClientRect();
    return [r.x+r.width/2,r.y+r.height/2];
  };
  const [x,y] = center(current);
  let best, score = Infinity;
  for (const el of document.querySelectorAll('button,a')) {
    if (!el.offsetWidth) continue;
    const [cx,cy] = center(el);
    const forward = (cx-x)*dx+(cy-y)*dy;
    const distance = forward+2*Math.abs((cx-x)*dy-(cy-y)*dx);
    if (forward > 2 && distance < score) { best = el; score = distance; }
  }
  best?.focus();
}
const directions = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
addEventListener('keydown',e => {
  if (directions[e.key]) { e.preventDefault(); move(...directions[e.key]); }
});
let last = '';
function controller() {
  const pad = Array.from(navigator.getGamepads()).find(Boolean);
  const down = i => pad.buttons[i]?.pressed;
  const key = !pad ? '' : down(0) ? 'A' : down(1) ? 'B' :
    down(12)||pad.axes[1]<-.6 ? 'ArrowUp' : down(13)||pad.axes[1]>.6 ? 'ArrowDown' :
    down(14)||pad.axes[0]<-.6 ? 'ArrowLeft' : down(15)||pad.axes[0]>.6 ? 'ArrowRight' : '';
  if (key && key !== last) {
    if (key === 'A') {
      if (document.activeElement === document.body) move(0,1);
      else document.activeElement.click();
    } else if (key === 'B') {
      $('#audioPanel').hidePopover();
      render(false);
      $('#play').focus();
    } else move(...directions[key]);
  }
  last = key;
  requestAnimationFrame(controller);
}
if (navigator.getGamepads) {
  try { controller(); } catch { // Embedded previews may block gamepad access.
  }
}
