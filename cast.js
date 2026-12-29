// The character cards on the Meme Battle page.
import { drawMeme } from './art.js';
import { POWERS } from './powers.js';
const { memes } = await (await fetch('/Meme-battle/roster.json')).json(), box = document.getElementById('cast');
box.innerHTML = memes.map(({ id, name, title }) => { const p = POWERS[id]; return `<div><canvas data-m="${id}" aria-hidden="true"></canvas><b>${name}</b><span>${title}</span><p><b>${p.power}.</b> ${p.does}.</p><p><b>As a teammate:</b> ${p.helps}.</p></div>`; }).join('');
const paint = () => box.querySelectorAll('canvas').forEach(c => drawMeme(c, c.dataset.m, {}));
paint(); addEventListener('resize', paint);
