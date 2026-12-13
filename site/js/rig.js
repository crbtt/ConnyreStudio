/* Cutout puppets.
   Each subject is one transparent PNG cut from the painting. A Rig splits it
   into parts with clip-path polygons (in the PNG's own pixel space) so a head
   can turn, a tail can wag or a wheel can roll, without repainting anything.
   Parts overlap only near their joints, the way paper puppets do. A part can
   name a parent, so a party hat rides along on a turning head. */

class Rig {
  constructor(host, { src, w, h, parts, alt = '' }) {
    this.w = w; this.h = h; this.parts = {};
    this.el = document.createElement('div');
    this.el.className = 'rig';
    this.el.style.aspectRatio = `${w} / ${h}`;
    if (alt) { this.el.setAttribute('role', 'img'); this.el.setAttribute('aria-label', alt); }
    else this.el.setAttribute('aria-hidden', 'true');
    const pct = (x, y) => `${(x / w * 100).toFixed(2)}% ${(y / h * 100).toFixed(2)}%`;
    parts.forEach((p, i) => {
      const d = document.createElement('div');
      d.className = 'rig-part rig-' + p.name;
      d.style.zIndex = p.z ?? i;
      const pv = p.pivot || (p.circle ? p.circle.slice(0, 2) : [w / 2, h / 2]);
      d.style.transformOrigin = pct(pv[0], pv[1]);
      const clip = document.createElement('div');
      clip.className = 'rig-clip';
      if (p.poly) clip.style.clipPath = 'polygon(' + p.poly.map(([x, y]) => pct(x, y)).join(',') + ')';
      if (p.circle) { const [cx, cy, r] = p.circle; clip.style.clipPath = `circle(${(r / w * 100).toFixed(2)}% at ${pct(cx, cy)})`; }
      const img = document.createElement('img');
      img.alt = ''; img.draggable = false; img.decoding = 'async'; Art.set(img, src);
      clip.appendChild(img);
      d.appendChild(clip);
      (p.parent ? this.parts[p.parent] : this.el).appendChild(d);
      this.parts[p.name] = d;
    });
    host.appendChild(this.el);
  }
  set(name, tf) { const p = this.parts[name]; if (p && p._tf !== tf) { p.style.transform = tf; p._tf = tf; } }
  // a point in sprite space -> client coordinates
  toClient(x, y) {
    const r = this.el.getBoundingClientRect();
    return [r.left + x / this.w * r.width, r.top + y / this.h * r.height];
  }
}

/* Part maps for the three cutouts. Coordinates are in each PNG's pixels. */
const RIGS = {
  snake: {
    src: 'art/cut/snake-only.png', w: 417, h: 496,
    parts: [
      { name: 'body', poly: [[0, 74], [56, 44], [92, 40], [112, 92], [262, 92], [417, 80], [417, 496], [0, 496], [0, 408], [90, 408], [102, 330], [96, 262], [0, 262]] },
      { name: 'rattle', poly: [[0, 258], [98, 258], [106, 330], [98, 408], [40, 410], [0, 404]], pivot: [94, 392] },
      { name: 'head', poly: [[52, 56], [104, 0], [240, 0], [242, 30], [206, 40], [204, 70], [192, 94], [118, 94], [66, 100]], pivot: [86, 92] },
      { name: 'tongue', parent: 'head', poly: [[198, 30], [264, 28], [264, 66], [200, 72]], pivot: [203, 56] },
    ],
  },
  fox: {
    src: 'art/cut/fox-sprite-clean.png', w: 406, h: 413,
    parts: [
      { name: 'body', poly: [[110, 140], [290, 140], [312, 200], [296, 260], [306, 413], [0, 413], [0, 236], [90, 236]] },
      { name: 'tail', poly: [[290, 190], [350, 196], [406, 226], [406, 413], [300, 413], [292, 330], [282, 250]], pivot: [298, 214] },
      { name: 'head', poly: [[0, 78], [40, 78], [44, 134], [132, 116], [128, 68], [176, 70], [182, 160], [152, 244], [60, 252], [0, 234]], pivot: [112, 232] },
      { name: 'hat', parent: 'head', poly: [[36, 0], [126, 0], [140, 120], [40, 138]], pivot: [88, 128] },
    ],
  },
  truck: {
    src: 'art/cut/truck-sprite.png', w: 519, h: 311,
    parts: [
      { name: 'chassis', poly: [[0, 170], [312, 170], [320, 116], [519, 116], [519, 311], [0, 311]], pivot: [280, 272] },
      { name: 'bass', poly: [[0, 0], [102, 0], [104, 174], [0, 174]], pivot: [48, 172] },
      { name: 'guitar', poly: [[100, 56], [172, 56], [178, 174], [102, 174]], pivot: [144, 172] },
      { name: 'horn', poly: [[168, 16], [282, 16], [282, 54], [240, 58], [238, 174], [174, 174]], pivot: [208, 172] },
      { name: 'fiddle', poly: [[238, 56], [302, 56], [306, 174], [236, 174]], pivot: [268, 172] },
      { name: 'wheelR', circle: [118, 272, 40] },
      { name: 'wheelF', circle: [447, 272, 39] },
    ],
  },
};
