const $ = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const next = $('#next');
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
  sound.hidden = false;
  // Web Audio allows volume ramps on phones that lock media element volume.
  if (location.protocol !== 'file:' && window.AudioContext) {
    mixer ??= new AudioContext();
    const gain = mixer.createGain();
    mixer.createMediaElementSource(current).connect(gain).connect(mixer.destination);
    gains.set(current, gain);
    const now = mixer.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + .85);
    if (previous) {
      const old = gains.get(previous).gain;
      old.cancelScheduledValues(now);
      old.setValueAtTime(old.value, now);
      old.linearRampToValueAtTime(0, now + .8);
      setTimeout(() => previous.pause(), 850);
    }
  } else if (previous) {
    const incoming = current;
    const start = performance.now();
    incoming.volume = 0;
    function fade(now) {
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
function greeting() {
  let order = 0;
  for (const word of ['¡Feliz', 'cumpleaños!']) {
    const row = document.createElement('span');
    $('h2').append(row, document.createElement('br'));
    for (const letter of word) {
      const item = document.createElement('i');
      item.textContent = letter;
      item.style.color = palette[order % palette.length];
      row.append(item);
      const drift = (Math.random() - .5) * 18;
      const angle = (Math.random() - .5) * 60;
      if (!reduced) item.animate([
        { transform: 'translate(' + drift + 'vw,-85vh) rotate(' + angle * 4 + 'deg)' },
        { transform: 'translate(' + drift / 3 + 'vw,2vh) rotate(' + angle + 'deg)', offset:.8 },
        { transform: 'translate(' + drift / 3 + 'vw,0) rotate(' + angle + 'deg)' }
      ], { delay:1500 + order * 125, duration:950, fill:'both', easing:'ease-in' });
      order++;
    }
  }
  if (!reduced) setTimeout(() => {
    for (const item of $('h2').querySelectorAll('i')) {
      const drop = item.getAnimations()[0];
      const transform = getComputedStyle(item).transform;
      drop?.cancel();
      item.animate([{transform}, {transform:'none'}], {duration:950,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
  }, 4650);
}

let active = $('#gift');
let page = 0;
let timer;
function arrow(delay = 5000) {
  clearTimeout(timer);
  next.disabled = true;
  timer = setTimeout(() => { next.disabled = false; }, delay);
}
function scene(id) {
  active.inert = true;
  active.classList.remove('active');
  active = $('#' + id);
  active.classList.add('active');
  active.inert = false;
  effects(id);
}
$('#gift button').onclick = () => {
  music(0);
  $('#cake').prepend($('#stars'));
  scene('cake');
};
$('#cake button').onclick = () => {
  scene('birthday');
  arrow();
};
$('.cover').onclick = () => {
  $('.cover').disabled = true;
  album.classList.add('open');
  arrow();
};
$('#doctor button').onclick = () => {
  music(3);
  scene('chat');
  arrow(10000);
};
next.onclick = async () => {
  next.disabled = true;
  switch (active.id) {
    case 'birthday':
      music(1);
      scene('snow');
      arrow();
      break;
    case 'snow':
      music(2);
      scene('flight');
      arrow();
      break;
    case 'flight':
      scene('album');
      break;
    case 'album':
      if (page < pages.length - 1) {
        pages[page++].classList.add('turned');
        arrow();
      } else {
        album.classList.remove('open');
        await wait(reduced ? 0 : 1500);
        scene('doctor');
      }
      break;
    case 'chat':
      music(4);
      scene('final');
      setTimeout(() => { sound.hidden = true; }, 400);
      setTimeout(() => { sound.hidden = false; }, 5400);
      greeting();
      break;
  }
};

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
  if (active.id !== 'birthday') effects(active.id);
});
