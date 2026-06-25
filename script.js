const $ = el => document.querySelector(el);
const $$ = el => document.querySelectorAll(el);

const config = {
  physicsAccuracy: 3,
  mouseInfluence: 10,
  mouseCut: 5,
  gravity: 1200,
  clothHeight: 30,
  clothWidth: 75,
  startY: 20,
  spacing: 12,
  tearDistance: 60,
  width: 900,
  height: 500
};

const mouse = {
  down: false,
  button: 1,
  x: 0,
  y: 0,
  px: 0,
  py: 0
};

let canvas, ctx, cloth, boundsX, boundsY;

class Point {
  constructor(x, y) {
    Object.assign(this, {
      x,
      y,
      px: x,
      py: y,
      vx: 0,
      vy: 0,
      pinX: null,
      pinY: null,
      constraints: []
    });
  }

  update(dt) {
    if (mouse.down) {
      const dx = this.x - mouse.x;
      const dy = this.y - mouse.y;
      const dist = Math.hypot(dx, dy);

      if (mouse.button === 1 && dist < config.mouseInfluence) {
        this.px = this.x - (mouse.x - mouse.px) * 1.8;
        this.py = this.y - (mouse.y - mouse.py) * 1.8;
      } else if (dist < config.mouseCut) {
        this.constraints = [];
      }
    }

    this.addForce(0, config.gravity);

    const nx = this.x + (this.x - this.px) * 0.99 + (this.vx / 2) * dt * dt;
    const ny = this.y + (this.y - this.py) * 0.99 + (this.vy / 2) * dt * dt;

    this.px = this.x;
    this.py = this.y;
    this.x = nx;
    this.y = ny;

    this.vx = this.vy = 0;
  }

  draw() {
    for (const c of this.constraints) c.draw();
  }

  resolve() {
    if (this.pinX != null) {
      this.x = this.pinX;
      this.y = this.pinY;
      return;
    }

    for (const c of this.constraints) c.resolve();

    if (this.x > boundsX) this.x = 2 * boundsX - this.x;
    if (this.x < 1) this.x = 2 - this.x;
    if (this.y < 1) this.y = 2 - this.y;
    if (this.y > boundsY) this.y = 2 * boundsY - this.y;
  }

  attach(p) {
    this.constraints.push(new Constraint(this, p));
  }

  remove(c) {
    this.constraints.splice(this.constraints.indexOf(c), 1);
  }

  addForce(x, y) {
    this.vx += x;
    this.vy += y;
  }

  pin(x, y) {
    this.pinX = x;
    this.pinY = y;
  }
}

class Constraint {
  constructor(p1, p2) {
    this.p1 = p1;
    this.p2 = p2;
    this.length = config.spacing;
  }

  resolve() {
    const dx = this.p1.x - this.p2.x;
    const dy = this.p1.y - this.p2.y;
    const dist = Math.hypot(dx, dy);
    const diff = (this.length - dist) / dist;

    if (dist > config.tearDistance) {
      this.p1.remove(this);
      return;
    }

    const px = dx * diff * 0.5;
    const py = dy * diff * 0.5;

    this.p1.x += px;
    this.p1.y += py;
    this.p2.x -= px;
    this.p2.y -= py;
  }

  draw() {
    ctx.moveTo(this.p1.x, this.p1.y);
    ctx.lineTo(this.p2.x, this.p2.y);
  }
}

class Cloth {
  constructor() {
    this.points = [];
    const startX =
      canvas.width / 2 - (config.clothWidth * config.spacing) / 2;

    for (let y = 0; y <= config.clothHeight; y++) {
      for (let x = 0; x <= config.clothWidth; x++) {
        const p = new Point(
          startX + x * config.spacing,
          config.startY + y * config.spacing
        );

        if (x !== 0) p.attach(this.points.at(-1));
        if (y === 0) p.pin(p.x, p.y);
        if (y !== 0) {
          p.attach(this.points[x + (y - 1) * (config.clothWidth + 1)]);
        }

        this.points.push(p);
      }
    }
  }

  update() {
    for (let i = 0; i < config.physicsAccuracy; i++) {
      for (const p of this.points) p.resolve();
    }
    for (const p of this.points) p.update(0.016);
  }

  draw() {
    ctx.beginPath();
    for (const p of this.points) p.draw();
    ctx.stroke();
  }
}

const loop = () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  cloth.update();
  cloth.draw();
  requestAnimationFrame(loop);
};

const setupMouse = () => {
  const getPos = e => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  canvas.onmousedown = e => {
    [mouse.x, mouse.y] = getPos(e);
    mouse.px = mouse.x;
    mouse.py = mouse.y;
    mouse.button = e.which;
    mouse.down = true;
    e.preventDefault();
  };

  canvas.onmouseup = e => {
    mouse.down = false;
    e.preventDefault();
  };

  canvas.onmousemove = e => {
    mouse.px = mouse.x;
    mouse.py = mouse.y;
    [mouse.x, mouse.y] = getPos(e);
    e.preventDefault();
  };

  canvas.oncontextmenu = e => e.preventDefault();
};

window.onload = () => {
  canvas = document.getElementById('cloth');
  ctx = canvas.getContext('2d');

  canvas.width = config.width;
  canvas.height = config.height;

  boundsX = canvas.width - 1;
  boundsY = canvas.height - 1;

  ctx.strokeStyle = '#526e8c';

  setupMouse();
  cloth = new Cloth();
  loop();
};
