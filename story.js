const $ = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const next = $('#next');
const back = $('#back');
const sound = $('#sound');
const album = $('.book');
const tracks = [
  'b464c994_50d4_4114_b57e_c0b3add1f024Cumpleanos_Feliz_Por_Ser_un_.m4a',
  'Снег_над_ленинградом_Микаэл_Таривердиев.m4a',
  '1677467421535656707No_Te_Apartes_de_Mi_140_audio_only_medium.m4a',
  'DtMF   Bad Bunny.mp3',
  'cd87f140_5101_4e41_95a3_531790b96121NA_140_audio_only_medium.m4a'
].map(file => {
  const audio = new Audio();
  audio.preload = 'metadata';
  audio.loop = true;
  audio.src = 'music/' + encodeURIComponent(file);
  return audio;
});

let current;
let paused = false;
let mixer;
const gains = new Map();
function showSoundState() {
  sound.classList.toggle('paused', paused);
  sound.setAttribute('aria-label', paused ? 'Reproducir música' : 'Pausar música');
}
function playCurrent() {
  const track = current;
  mixer?.resume().catch(() => {});
  track.play().catch(() => {
    if (current === track) {
      paused = true;
      showSoundState();
    }
  });
}
function music(index) {
  const previous = current;
  current = tracks[index];
  if (previous === current) return;
  if (!current) {
    previous?.pause();
    sound.hidden = true;
    return;
  }
  current.currentTime = 0;
  current.volume = 1;
  sound.hidden = false;
  // Web Audio allows volume ramps on phones that lock media element volume.
  if (location.protocol !== 'file:' && window.AudioContext) {
    mixer ??= new AudioContext();
    if (!gains.has(current)) {
      const sourceGain = mixer.createGain();
      mixer.createMediaElementSource(current).connect(sourceGain).connect(mixer.destination);
      gains.set(current, sourceGain);
    }
    const gain = gains.get(current);
    const now = mixer.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + .85);
    if (previous) {
      const old = gains.get(previous).gain;
      old.cancelScheduledValues(now);
      old.setValueAtTime(old.value, now);
      old.linearRampToValueAtTime(0, now + .8);
      setTimeout(() => { if (previous !== current) previous.pause(); }, 850);
    }
  } else if (previous) {
    const incoming = current;
    const start = performance.now();
    incoming.volume = 0;
    function fade(now) {
      if (current !== incoming) {
        if (previous !== current) previous.pause();
        return;
      }
      const amount = Math.max(0, Math.min(1, (now - start) / 850));
      previous.volume = 1 - amount;
      incoming.volume = amount;
      if (amount < 1) requestAnimationFrame(fade);
      else previous.pause();
    }
    requestAnimationFrame(fade);
  }
  if (!paused) playCurrent();
  showSoundState();
}
sound.onclick = () => {
  paused = !paused;
  if (paused) tracks.forEach(track => track.pause());
  else playCurrent();
  showSoundState();
};

const descriptions = ['Un cumpleaños juntos', 'Un partido de fútbol', 'El gato de tu hermana', 'En Moscú', 'En la Patagonia'];
const pages = descriptions.map((alt, index) => {
  const sheet = document.createElement('div');
  sheet.className = 'page';
  const photo = new Image();
  photo.src = 'assets/' + (7 + index) + '.png';
  photo.alt = alt;
  sheet.append(photo);
  $('.pages').prepend(sheet);
  return sheet;
});

const palette = ['#ff6c74','#ffc94a','#82d990','#80c4ff','#f699da','#bc9cff','#ffaa5c'];
const letterColors = ['#d94258','#d78710','#268769','#3073c7','#c74c91','#8157bd','#e35d25'];
let confettiTimer;
function greeting() {
  const title = $('#final h2');
  title.replaceChildren();
  const words = title.getAttribute('aria-label').split(' ');
  const count = words.join('').length;
  const fall = 1650;
  const interval = 130;
  const settleAt = 1100 + (count - 1) * interval + fall;
  let order = 0;
  for (const word of words) {
    const row = document.createElement('span');
    title.append(row);
    for (const letter of word) {
      const item = document.createElement('i');
      item.textContent = letter;
      item.style.color = letterColors[order % letterColors.length];
      row.append(item);
      const delay = 1100 + order++ * interval;
      if (reduced) continue;
      const drift = (Math.random() - .5) * 3;
      const angle = (Math.random() - .5) * 40;
      const duration = settleAt - delay + 900;
      const landed = 'translateX(' + drift + 'vw) rotate(' + angle + 'deg)';
      item.animate([
        { transform: 'translate(' + drift + 'vw,-110vh) rotate(' + angle * 5 + 'deg)', easing:'ease-in' },
        { transform: landed + ' translateY(1.5vh)', offset:fall * .86 / duration, easing:'ease-out' },
        { transform: landed, offset:fall / duration },
        { transform: landed, offset:(settleAt - delay) / duration, easing:'ease-in-out' },
        { transform:'none' }
      ], { delay, duration, fill:'backwards' });
    }
  }
  if (!reduced) confettiTimer = setTimeout(() => effects('birthday'), settleAt);
}

// The cover and each page are separate stops in both directions.
const steps = [
  { id:'gift' },
  { id:'cake', track:0 },
  { id:'birthday', track:0 },
  { id:'snow', track:1 },
  { id:'flight', track:2 },
  { id:'album', track:3 },
  ...pages.map((_, page) => ({ id:'album', track:3, page })),
  { id:'doctor', track:4 },
  { id:'chat', track:4, delay:10000 },
  { id:'final', track:0, delay:6500 }
];
let active = $('#gift');
let position = 0;
let locked = false;
let arrowTimer;

function showAlbum(page) {
  const open = page !== undefined;
  album.classList.toggle('open', open);
  $('.cover').disabled = open;
  pages.forEach((sheet, i) => {
    sheet.classList.toggle('turned', open && i < page);
    sheet.setAttribute('aria-hidden', i !== page);
  });
}

function scene(id) {
  if (active.id === id) return;
  active.inert = true;
  active.classList.remove('active');
  active = $('#' + id);
  if (id === 'gift' || id === 'cake') active.prepend($('#stars'));
  active.classList.add('active');
  active.inert = false;
  effects(id);
  if (id === 'final') greeting();
}

async function move(direction) {
  const target = steps[position + direction];
  if (locked || !target) return;
  locked = true;
  clearTimeout(arrowTimer);
  clearTimeout(confettiTimer);
  back.disabled = next.disabled = true;
  const from = active.id;
  if (from === 'album' && target.id === 'doctor') {
    album.classList.add('closing');
    album.classList.remove('open');
    await wait(reduced ? 0 : 1400);
    album.classList.remove('closing');
  }
  position += direction;
  if (target.id === 'album') {
    if (from !== 'album') $('#album').classList.toggle('returning', from === 'doctor');
    showAlbum(target.page);
  }
  music(target.track);
  scene(target.id);

  const interactive = active.querySelector('.object:enabled');
  arrowTimer = setTimeout(() => {
    back.disabled = position === 0;
    next.disabled = position === steps.length - 1 || Boolean(interactive);
  }, target.delay ?? 5000);

  const transition = { album:from === 'flight' ? 2100 : 1200, flight:2350, chat:1900, doctor:1400 };
  await wait(reduced ? 220 : transition[target.id] ?? 850);
  locked = false;
}

next.onclick = () => move(1);
back.onclick = () => move(-1);
$('main').addEventListener('click', event => {
  if (event.target.closest('.arrow, #sound')) return;
  // Keep the left edge available even when an object spans the whole screen.
  const object = event.target.closest('.object:enabled');
  const openObject = object && (position === 0 || event.detail === 0 || event.clientX >= innerWidth * .4);
  move(openObject || event.clientX >= innerWidth / 2 ? 1 : -1);
});

function surface(canvas) {
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(innerWidth * scale);
  canvas.height = Math.round(innerHeight * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  return ctx;
}
function stars() {
  const ctx = surface($('#stars'));
  const width = innerWidth, height = innerHeight;
  let seed = 22;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < Math.min(1300, width * height / 1050); i++) {
    ctx.beginPath();
    ctx.fillStyle = i % 3 ? '#ffdda3' : '#e4f5ff';
    ctx.globalAlpha = .22 + random() * .7;
    ctx.arc(random()*width, random()*height, .25 + random()**4 * 1.5, 0, Math.PI*2);
    ctx.fill();
  }
  for (const [x,y,size] of [[.15,.13,8],[.83,.25,11],[.07,.52,7],[.86,.63,8],[.21,.74,10],[.73,.9,6],[.39,.06,4],[.94,.43,4],[.22,.33,5],[.09,.88,4],[.76,.39,5]]) {
    ctx.save();
    ctx.translate(width*x,height*y);
    ctx.fillStyle = '#ffe4a8';
    ctx.globalAlpha = .96;
    ctx.shadowColor = '#ffb84f';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0,-size*1.45);
    ctx.quadraticCurveTo(1,-1,size,0);
    ctx.quadraticCurveTo(1,1,0,size*1.45);
    ctx.quadraticCurveTo(-1,1,-size,0);
    ctx.quadraticCurveTo(-1,-1,0,-size*1.45);
    ctx.fill();
    ctx.restore();
  }
}
stars();
let frame;
function effects(id) {
  cancelAnimationFrame(frame);
  $('#weather').classList.toggle('autumn', id === 'album');
  const ctx = surface($('#weather'));
  if (reduced || !['snow','album','birthday'].includes(id)) return;
  const leaves = id === 'album', confetti = id === 'birthday';
  const width = innerWidth, height = innerHeight;
  const count = leaves ? 22 : confetti ? 190 : 120;
  const particles = Array.from({length:count}, (_, i) => ({
    x:Math.random()*width, y:Math.random(), size:Math.random(), phase:i*3.57,
    speed:.7+Math.random()*.65, color:palette[i%palette.length]
  }));
  const start = performance.now();
  function draw(now) {
    const time = (now-start)/1000;
    ctx.clearRect(0,0,width,height);
    if (confetti && time > 4.4) return;
    for (const p of particles) {
      const t = time*p.speed;
      const x = p.x + Math.sin(p.phase+t*1.5)*(leaves ? 44 : 17);
      const y = confetti ? (t*.62-p.y*.72)*height :
        (p.y*(height+90)+t*(30+p.size*63))%(height+90)-45;
      ctx.save();
      ctx.translate(x,y);
      if (leaves) {
        const size = 14+24*p.size;
        ctx.globalAlpha = .4+.45*p.size;
        ctx.rotate(p.phase+t);
        ctx.scale(Math.cos(p.phase+t*.9),1);
        ctx.drawImage($('.maple'),-size/2,-size/2,size,size);
      } else if (confetti) {
        ctx.rotate(p.phase+t*4);
        ctx.fillStyle = p.color;
        ctx.fillRect(-4,-7,8*Math.cos(t*8),13);
      } else {
        ctx.globalAlpha = .28+.6*p.size;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0,0,.5+p.size**2*2.3,0,Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
}
addEventListener('resize', () => {
  stars();
  if (!['birthday','final'].includes(active.id)) effects(active.id);
});
