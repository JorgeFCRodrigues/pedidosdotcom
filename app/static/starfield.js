(function(){
  const canvas = document.getElementById('starfield-canvas');
  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, DPR = Math.max(1, window.devicePixelRatio || 1);
  const css = getComputedStyle(document.documentElement);
  const starDensity = parseFloat(css.getPropertyValue('--star-density')) || 0.001; // menor densidade
  let shootingChance = parseFloat(css.getPropertyValue('--shooting-chance')) || 0.004;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(prefersReducedMotion) shootingChance = 0;
  let stars = [], meteors = [];

  let constellations = [];
  let constellationTimer = null;

  let currentFamous = null;
  let famousTimer = null;
  let famousOpacity = 1;
  let famousFadeDirection = 0; // 0: estável, 1: fade in, -1: fade out
  let lastFamous = null;

  function resize(){
    DPR = Math.max(1, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.floor(width * DPR);
    canvas.height = Math.floor(height * DPR);
    ctx.setTransform(DPR,0,0,DPR,0,0);
    generateStars();
    startConstellationCycle(); // Inicia ciclo de constelações
  }

  function generateStars(){
    const count = Math.round(width * height * starDensity);
    stars = new Array(count).fill(0).map(() => {
      const size = Math.random() * 1.4 + Math.random() * 1.8;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: size,
        baseAlpha: 0.4 + Math.random() * 0.6,
        twinkleSpeed: 0.6 + Math.random() * 1.8,
        twinklePhase: Math.random() * Math.PI * 2,
        shape: 'star'  // só estrela de 5 pontas
      };
    });
  }

  function generateConstellations(stars) {
    constellations = [];
    const numConstellations = Math.min(100, Math.floor(stars.length / 8)); // Dobrou a geração
    const usedStars = new Set();
    for (let i = 0; i < numConstellations; i++) {
      let startIdx;
      let attempts = 0;
      do {
        startIdx = Math.floor(Math.random() * stars.length);
        attempts++;
        if (attempts > 100) break;
      } while (usedStars.has(startIdx));
      let constellation = [stars[startIdx]];
      usedStars.add(startIdx);

      // Adiciona vizinhos próximos
      for (let j = 1; j < 4 + Math.floor(Math.random() * 3); j++) {
        let last = constellation[constellation.length - 1];
        let nearest = null, nearestDist = Infinity, nearestIdx = -1;
        for (let k = 0; k < stars.length; k++) {
          if (usedStars.has(k)) continue;
          let dx = stars[k].x - last.x;
          let dy = stars[k].y - last.y;
          let dist = dx * dx + dy * dy;
          if (dist < nearestDist && dist < 12000) { // conecta se estiver perto
            nearestDist = dist;
            nearest = stars[k];
            nearestIdx = k;
          }
        }
        if (nearest) {
          constellation.push(nearest);
          usedStars.add(nearestIdx);
        } else break;
      }
      constellations.push(constellation);
    }
  }

  function startConstellationCycle() {
    generateConstellations(stars);
    if (constellationTimer) clearTimeout(constellationTimer);
    constellationTimer = setTimeout(startConstellationCycle, 30000); // 30 segundos
  }

  function drawStar(ctx, x, y, r, alpha, shape) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'white';
    ctx.strokeStyle = 'white';
    ctx.lineWidth = r / 3;

    if(shape === 'star'){
      const spikes = 5;
      const outerRadius = r;
      const innerRadius = r / 2;
      let rot = (Math.PI / 2) * 3;
      let xPos = 0;
      let yPos = 0;

      ctx.beginPath();
      ctx.moveTo(0, -outerRadius);
      for(let i = 0; i < spikes; i++){
        xPos = Math.cos(rot) * outerRadius;
        yPos = Math.sin(rot) * outerRadius;
        ctx.lineTo(xPos, yPos);
        rot += Math.PI / spikes;

        xPos = Math.cos(rot) * innerRadius;
        yPos = Math.sin(rot) * innerRadius;
        ctx.lineTo(xPos, yPos);
        rot += Math.PI / spikes;
      }
      ctx.lineTo(0, -outerRadius);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function spawnMeteor(){
    const length = 120 + Math.random() * 220;
    const speed = 6 + Math.random() * 10;
    const startX = Math.random() * width * 0.6;
    const startY = Math.random() * height * 0.3;
    const angle = (20 + Math.random() * 30) * Math.PI / 180;
    meteors.push({x:startX,y:startY,length,speed,angle,life:0,ttl:(width+height)/speed});
  }

  function drawConstellations(constellations, ctx) {
    for (const constellation of constellations) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.38)'; // Mais visível
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(constellation[0].x, constellation[0].y);
      for (let s of constellation.slice(1)) {
        ctx.lineTo(s.x, s.y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawFamousConstellation(ctx, width, height, constellation, opacity=1) {
    ctx.save();
    ctx.strokeStyle = `rgba(0,200,255,${0.85 * opacity})`;
    ctx.lineWidth = 2.5;
    for(const [a,b] of constellation.lines){
      ctx.beginPath();
      ctx.moveTo(constellation.points[a].x * width, constellation.points[a].y * height);
      ctx.lineTo(constellation.points[b].x * width, constellation.points[b].y * height);
      ctx.stroke();
    }
    // Estrelas principais
    for(const p of constellation.points){
      drawStar(ctx, p.x * width, p.y * height, 14, opacity, 'star');
    }
    ctx.restore();
  }

  const famousConstellations = [
    {
      name: "Órion",
      points: [
        {x: 0.25, y: 0.35}, // Betelgeuse
        {x: 0.35, y: 0.25}, // Bellatrix
        {x: 0.45, y: 0.32}, // Alnilam
        {x: 0.55, y: 0.25}, // Mintaka
        {x: 0.65, y: 0.35}, // Rigel
        {x: 0.45, y: 0.45}, // Saiph
      ],
      lines: [
        [0,1],[1,2],[2,3],[3,4],[2,5],[0,5],[4,5]
      ]
    },
    {
      name: "Cassiopeia",
      points: [
        {x: 0.15, y: 0.15},
        {x: 0.22, y: 0.20},
        {x: 0.30, y: 0.13},
        {x: 0.38, y: 0.20},
        {x: 0.45, y: 0.15}
      ],
      lines: [
        [0,1],[1,2],[2,3],[3,4]
      ]
    },
    {
      name: "Cruzeiro do Sul",
      points: [
        {x: 0.80, y: 0.70},
        {x: 0.85, y: 0.60},
        {x: 0.90, y: 0.75},
        {x: 0.95, y: 0.65},
        {x: 0.92, y: 0.68}
      ],
      lines: [
        [0,1],[1,2],[2,3],[1,4]
      ]
    },
    {
      name: "Escorpião",
      points: [
        {x: 0.60, y: 0.70},
        {x: 0.62, y: 0.60},
        {x: 0.65, y: 0.55},
        {x: 0.70, y: 0.60},
        {x: 0.75, y: 0.65},
        {x: 0.78, y: 0.75},
        {x: 0.74, y: 0.80}
      ],
      lines: [
        [0,1],[1,2],[2,3],[3,4],[4,5],[5,6]
      ]
    },
    {
      name: "Pégaso",
      points: [
        {x: 0.55, y: 0.18}, // cima-direita
        {x: 0.45, y: 0.18}, // cima-esquerda
        {x: 0.45, y: 0.28}, // baixo-esquerda
        {x: 0.55, y: 0.28}, // baixo-direita
      ],
      lines: [
        [0,1],[1,2],[2,3],[3,0]
      ]
    }
  ];

  function pickRandomFamous() {
    famousFadeDirection = -1; // inicia fade out
    setTimeout(() => {
      lastFamous = currentFamous;
      currentFamous = famousConstellations[Math.floor(Math.random() * famousConstellations.length)];
      famousFadeDirection = 1; // inicia fade in
    }, 700); // tempo do fade out
    if (famousTimer) clearTimeout(famousTimer);
    famousTimer = setTimeout(pickRandomFamous, 30000);
  }

  let lastTime = 0;
  function frame(t){
    const dt = Math.min(40, t - lastTime);
    lastTime = t;
    ctx.clearRect(0,0,width,height);

    for(let s of stars){
      const alpha = s.baseAlpha + Math.sin((t / 1000) * s.twinkleSpeed + s.twinklePhase) * 0.25;
      drawStar(ctx, s.x, s.y, s.r * 2, Math.max(0, alpha), s.shape);
    }

    drawConstellations(constellations, ctx);

    // Adicione esta linha para destacar a constelação famosa
    if(currentFamous) drawFamousConstellation(ctx, width, height, currentFamous);

    for(let i = meteors.length - 1; i >= 0; i--){
      const m = meteors[i];
      m.x += Math.cos(m.angle) * m.speed;
      m.y += Math.sin(m.angle) * m.speed;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createLinearGradient(m.x, m.y, m.x - Math.cos(m.angle)*m.length, m.y - Math.sin(m.angle)*m.length);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.6, 'rgba(255,255,255,0.25)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - Math.cos(m.angle)*m.length, m.y - Math.sin(m.angle)*m.length);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(m.x, m.y, 2.6, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fill();
      ctx.restore();
      if(m.x > width + 100 || m.y > height + 100) meteors.splice(i,1);
    }

    if(Math.random() < shootingChance) spawnMeteor();

    // Fade das constelações famosas
    if(famousFadeDirection !== 0){
      if(famousFadeDirection === 1){
        famousOpacity += 0.07;
        if(famousOpacity >= 1){
          famousOpacity = 1;
          famousFadeDirection = 0;
        }
      } else if(famousFadeDirection === -1){
        famousOpacity -= 0.07;
        if(famousOpacity <= 0){
          famousOpacity = 0;
          famousFadeDirection = 0;
        }
      }
    }

    // Desenha constelação famosa atual com opacidade
    if(currentFamous && famousOpacity > 0){
      drawFamousConstellation(ctx, width, height, currentFamous, famousOpacity);
    }
    // Desenha a anterior durante o fade out
    if(lastFamous && famousOpacity < 1){
      drawFamousConstellation(ctx, width, height, lastFamous, 1-famousOpacity);
    }

    requestAnimationFrame(frame);
  }

  function init(){
    resize();
    window.addEventListener('resize', ()=>resize());
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }

  if(document.readyState === 'complete' || document.readyState === 'interactive') init();
  else document.addEventListener('DOMContentLoaded', init);

  pickRandomFamous();
})();
