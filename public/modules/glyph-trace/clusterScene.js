// Project 3D points onto HTML buttons. This keeps every shot focusable and works without WebGL.
(() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const tau = Math.PI * 2;

  // Opening composition of the sample reel. Each tuple is x, y and apparent width.
  // Turn on the axes to see the measured coordinates instead.
  const wide = [
    [.495,.485,.209], [.238,.192,.143], [.793,.198,.146], [.691,.48,.12],
    [.873,.61,.148], [.086,.318,.082], [.313,.473,.081], [.415,.107,.076],
    [.16,.60,.15], [.756,.872,.073], [.614,.801,.125], [.925,.32,.063],
    [.587,.15,.112], [.095,.856,.065], [.292,.835,.125], [.45,.895,.074]
  ];
  const tall = [
    [.508,.49,.40], [.25,.219,.30], [.744,.226,.26], [.839,.437,.20],
    [.805,.672,.269], [.113,.383,.171], [.371,.335,.155], [.901,.079,.14],
    [.176,.561,.24], [.7,.913,.155], [.468,.72,.26], [.889,.84,.149],
    [.523,.091,.224], [.089,.087,.141], [.208,.825,.267], [.461,.901,.143]
  ];

  class Galaxy {
    constructor(root, onZoom) {
      this.root = root;
      this.cloud = root.querySelector('#cloud');
      this.canvas = root.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.onZoom = onZoom;
      this.points = [];
      this.shots = [];
      this.axes = false;
      this.pointers = new Map();
      this.home();
      this.bind();
      const resize = new ResizeObserver(() => this.layout());
      resize.observe(root);
      resize.observe(root.parentElement.querySelector('.toolbar'));
      resize.observe(root.parentElement.querySelector('.view-foot'));
    }

    home() {
      this.yaw = this.axes ? -.32 : 0;
      this.pitch = this.axes ? .18 : 0;
      this.panX = this.panY = 0;
      this.zoomTo(1);
    }

    zoomTo(value) {
      this.zoom = clamp(value, .35, 4);
      this.onZoom(this.zoom);
      this.invalidate();
    }

    setShots(shots) {
      this.shots = shots;
      this.layout();
    }

    layout() {
      const w = this.root.clientWidth, h = this.root.clientHeight;
      if (!w || !h) return;
      this.width = w;
      this.height = h;
      const top = this.root.parentElement.querySelector('.toolbar').offsetHeight + 6;
      const bottom = this.root.parentElement.querySelector('.view-foot').offsetHeight + 3;
      const avail = Math.max(85, h - top - bottom);
      this.cx = w / 2;
      this.cy = top + avail / 2;
      const ratio = w / avail;
      const portrait = ratio < 1.12;
      const scaledW = Math.min(w, avail * 3.15);
      this.distance = Math.max(w * .72, avail * 1.15);
      const sample = this.shots.length === 16 && this.shots[0].sample != null && !this.axes;
      const base = clamp(Math.sqrt(w * avail / Math.max(1, this.shots.length)) * .66, 42, Math.min(w * .52, avail * .92, 305));
      this.points = this.shots.map((shot, i) => {
        const node = this.cloud.children[i];
        let x, y, z, size;
        if (sample) {
          const [u,v,s] = (portrait ? tall : wide)[shot.sample];
          const depth = (s / (portrait ? .25 : .135) - 1) * .47;
          z = depth * this.distance;
          x = (u - .5) * w * (1 - depth);
          y = (v - .5) * avail * (1 - depth);
          size = s * scaledW * Math.min(1, (portrait ? .87 : 2.4) / ratio) ** .58 * (1 - depth);
        } else {
          z = (shot.contrast / 100 - .5) * this.distance * .62;
          x = (shot.brightness / 255 - .5) * (w - base * 1.3) * .95;
          y = (.5 - shot.warmth / 100) * Math.max(0, avail - base * .83) * .95;
          size = base;
          if (!this.axes && this.shots.length === 1) x = y = z = 0;
        }
        return { x, y, z, size, node };
      });
      if (!sample && !this.axes) this.spread(avail);
      const dpr = Math.min(devicePixelRatio, 2);
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.drawSpace();
      this.invalidate();
    }

    // Separate similar frames without losing the overall trait distribution.
    spread(avail) {
      const points = this.points;
      if (!points.length) return;
      for (const p of points) {
        p.scale = 1 - p.z / this.distance;
        p.x /= p.scale;
        p.y /= p.scale;
      }
      const width = points[0].size;
      const step = Math.min(width * 1.16, Math.sqrt(this.width * avail / points.length) * .99);
      for (let pass = 0; pass < 24; pass++) {
        const cells = new Map();
        for (const p of points) {
          const col = Math.floor(p.x / step), row = Math.floor(p.y / (step * .64));
          for (let i = col - 1; i <= col + 1; i++) {
            for (let j = row - 1; j <= row + 1; j++) {
              const neighbors = cells.get(i + ',' + j);
              if (!neighbors) continue;
              for (const q of neighbors) {
                const dx = p.x - q.x, dy = p.y - q.y;
                const ax = step - Math.abs(dx), ay = step * .64 - Math.abs(dy);
                if (ax < 0 || ay < 0) continue;
                if (ax * .64 < ay || (!dx && !dy && pass % 2)) {
                  const push = (Math.sign(dx) || 1) * ax * .5;
                  p.x += push; q.x -= push;
                } else {
                  const push = (Math.sign(dy) || 1) * ay * .5;
                  p.y += push; q.y -= push;
                }
              }
            }
          }
          const key = col + ',' + row;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(p);
        }
        for (const p of points) {
          const bx = Math.max(0, (this.width - width / p.scale) / 2 - 9);
          const by = Math.max(0, (avail - width / p.scale * .5625) / 2 - 6);
          p.x = clamp(p.x, -bx, bx);
          p.y = clamp(p.y, -by, by);
        }
      }
      for (const p of points) { p.x *= p.scale; p.y *= p.scale }
    }

    // Cache the dust and stars so orbiting only redraws the guides and shot positions.
    drawSpace() {
      const {width:w, height:h} = this;
      const bg = document.createElement('canvas');
      bg.width = this.canvas.width;
      bg.height = this.canvas.height;
      const c = bg.getContext('2d');
      c.scale(bg.width / w, bg.height / h);
      let seed = 577;
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const dots = (n, mist) => {
        for (let i = 0; i < n; i++) {
          const x = random() * w;
          const y = mist ? this.cy + (x - this.cx) * -.16 + (random()+random()+random()-1.5) * h * .23 : random() * h;
          const size = random() ** 5;
          c.globalAlpha = (.2 + random() * .8) * (mist ? .23 : .24 + .58 * size);
          c.fillStyle = random() > .85 ? '#ceffa3' : '#dfe9ff';
          const radius = mist ? .15 + size * .46 : .32 + size * .88;
          c.beginPath(); c.arc(x, y, radius, 0, tau); c.fill();
        }
      };
      dots(w * h / 520, false);
      dots(w * h / 50, true);
      this.space = bg;
    }

    drawGuides(project) {
      const {ctx:c, width:w, height:h, cx, cy} = this;
      c.clearRect(0,0,w,h);
      c.drawImage(this.space,0,0,w,h);
      const orbit = (rx, ry, angle, opacity, markers) => {
        c.save();
        c.translate(cx + this.panX * .2, cy + this.panY * .2);
        c.rotate(angle + Math.sin(this.yaw) * .22);
        c.scale(this.zoom ** .32, this.zoom ** .32);
        ry *= 1 + Math.sin(this.pitch) * .4;
        c.lineWidth = .85;
        c.strokeStyle = `rgba(183,202,230,${opacity})`;
        c.beginPath(); c.ellipse(0,0,rx,ry,0,0,tau); c.stroke();
        for (const a of markers) {
          const t = a + this.yaw * .4;
          const x = Math.cos(t) * rx, y = Math.sin(t) * ry;
          const glow = c.createRadialGradient(x,y,0,x,y,10);
          glow.addColorStop(0, '#bdff7077'); glow.addColorStop(1, '#b8ff7100');
          c.fillStyle = glow; c.fillRect(x-10,y-10,20,20);
          c.fillStyle = '#cbff85';
          c.beginPath(); c.arc(x,y,1.8,0,tau); c.fill();
        }
        c.restore();
      };
      const a = w > h ? 0 : Math.PI * .5;
      const major = Math.max(w,h * .81), minor = Math.min(w,h);
      orbit(major*.54,minor*.272,a-.22,.16,[.66,2.51,4.38]);
      orbit(major*.39,minor*.195,a-.22,.22,[1.23,3.75,5.88]);
      orbit(major*.257,minor*.155,a-.22,.24,[2.34,5.34]);
      orbit(major*.468,minor*.135,a+.32,.14,[.38,3.34]);
      if (!this.axes) return;
      const center = project(0,0,0);
      const axis = (x,y,z,color,label) => {
        const from = project(-x,-y,-z), to = project(x,y,z);
        c.strokeStyle = color;
        c.globalAlpha = .65;
        c.beginPath(); c.moveTo(from.x,from.y); c.lineTo(to.x,to.y); c.stroke();
        c.globalAlpha = 1; c.fillStyle = color;
        c.font = 'bold 13px monospace';
        c.fillText(label,to.x+(to.x > center.x ? -10 : 4),to.y+14);
      };
      axis(cx*.93,0,0,'#82afff','X');
      axis(0,-h*.32,0,'#ffac75','Y');
      axis(0,0,this.distance*.49,'#c2a1ff','Z');
    }

    invalidate() {
      if (this.frame) return;
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        if (this.root.hidden || !this.space) return;
        const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
        const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
        const project = (x,y,z) => {
          const z1 = z * cy - x * sy;
          const depth = z1 * cp + y * sp;
          const scale = this.zoom / Math.max(.4, 1 - depth / this.distance);
          return {
            x: this.cx + this.panX + (x * cy + z * sy) * scale,
            y: this.cy + this.panY + (y * cp - z1 * sp) * scale, scale, depth
          };
        };
        this.drawGuides(project);
        for (const point of this.points) {
          const {x,y,scale,depth} = project(point.x,point.y,point.z);
          const el = point.node, width = Math.max(40, point.size * scale);
          el.style.width = width + 'px';
          el.style.transform = `translate3d(${x-width/2}px,${y-width*.28125}px,0)`;
          el.style.zIndex = 2000 + Math.round(depth / this.distance * 1000);
          el.firstElementChild.style.filter = `brightness(${clamp(.94 + depth/this.distance*.95, .45, 1.08)})`;
          el.classList.toggle('tiny', width < 108);
        }
      });
    }

    bind() {
      const root = this.root;
      root.addEventListener('wheel', e => {
        e.preventDefault();
        this.zoomTo(this.zoom * Math.exp(-clamp(e.deltaY,-150,150) * .0016));
      }, {passive:false});
      const gap = () => {
        const [p,q] = this.pointers.values();
        return Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY);
      };
      root.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        if (!this.pointers.size) this.moved = false;
        this.pointers.set(e.pointerId,e);
        if (this.pointers.size === 2) { this.initialGap = gap(); this.moved = true }
      });
      root.addEventListener('pointermove', e => {
        const prev = this.pointers.get(e.pointerId);
        if (!prev) return;
        const dx = e.clientX - prev.clientX, dy = e.clientY - prev.clientY;
        if (!this.moved && Math.hypot(dx,dy) < 5) return;
        root.setPointerCapture(e.pointerId);
        this.moved = true;
        root.classList.add('dragging');
        this.pointers.set(e.pointerId, e);
        if (this.pointers.size >= 2) {
          const distance = gap();
          this.zoomTo(this.zoom * distance / Math.max(1,this.initialGap));
          this.initialGap = distance;
        } else if (e.shiftKey) {
          this.panX += dx; this.panY += dy;
        } else {
          this.yaw += dx * .005;
          this.pitch = clamp(this.pitch - dy * .005, -1.5, 1.5);
        }
        this.invalidate();
      });
      const release = e => {
        this.pointers.delete(e.pointerId);
        if (!this.pointers.size) root.classList.remove('dragging');
      };
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
      root.addEventListener('click', e => {
        if (this.moved && e.detail) e.stopPropagation();
      }, true);
    }
  }
  window.GlyphTrace.Galaxy = Galaxy;
})();
