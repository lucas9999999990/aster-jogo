// ASTER (versão app) - recursos, fundo, efeitos e entidades
"use strict";

const REC = {};
async function carregarRecursos(progresso) {
  const nomes = [];
  for (let i = 1; i <= 9; i++) nomes.push(`nave${i}_jogo.png`, `nave${i}_vitrine.png`, `nave${i}_icone.png`);
  for (const t of ["caca", "kamikaze", "atirador", "tanque", "minador", "cargueiro"]) nomes.push(`inimigo_${t}.png`);
  for (let k = 0; k < 5; k++) nomes.push(`chefe_${k}.png`);
  for (let i = 1; i <= 3; i++) nomes.push(`aster${i}.png`);
  for (let k = 0; k < 6; k++) nomes.push(`fundo_${k}.jpg`, `planeta_${k}.png`);
  nomes.push("mina.png");
  let feitos = 0;
  await Promise.all(nomes.map((n) => carregarImagem(n).then(() => progresso(++feitos / nomes.length))));

  const branco = (img) => tingir(img, BRANCO);
  REC.naves = []; REC.navesBranco = []; REC.vitrine = []; REC.vitrineEscura = []; REC.icones = []; REC.iconesEscuros = [];
  for (let i = 1; i <= 9; i++) {
    const j = IMG[`nave${i}_jogo.png`], v = IMG[`nave${i}_vitrine.png`], ic = IMG[`nave${i}_icone.png`];
    REC.naves.push(j); REC.navesBranco.push(branco(j)); REC.vitrine.push(v); REC.vitrineEscura.push(escurecerImg(v, 0.88));
    REC.icones.push(ic); REC.iconesEscuros.push(escurecerImg(ic, 0.85));
  }
  REC.inimigos = {};
  for (const t of ["caca", "kamikaze", "atirador", "tanque", "minador", "cargueiro"]) {
    const img = IMG[`inimigo_${t}.png`];
    REC.inimigos[t] = [img, branco(img)];
  }
  REC.inimigos.mina = [IMG["mina.png"], branco(IMG["mina.png"])];
  // cargueiro virado para a esquerda
  const cg = IMG["inimigo_cargueiro.png"], cgE = novoCanvas(cg.width, cg.height), g = cgE.getContext("2d");
  g.translate(cg.width, 0); g.scale(-1, 1); g.drawImage(cg, 0, 0);
  REC.cargueiroEsq = [cgE, branco(cgE)];
  REC.chefes = [];
  for (let k = 0; k < 5; k++) { const img = IMG[`chefe_${k}.png`]; REC.chefes.push([img, branco(img)]); }
  REC.asteroides = [1, 2, 3].map((i) => IMG[`aster${i}.png`]);
  REC.coresAsteroide = [[255, 120, 40], [200, 80, 255], [60, 140, 255]];
  REC.lasers = NAVES.map((n) => criarLaser(n.cor));
  REC.laserFrenesi = criarLaser([255, 220, 90], 8, 28);
  REC.orbs = { verde: criarOrb([80, 255, 120]), vermelho: criarOrb([255, 70, 90], 7), roxo: criarOrb([200, 90, 255]),
    laranja: criarOrb([255, 160, 40], 7), ciano: criarOrb([80, 220, 255]), branco: criarOrb([230, 230, 255], 5),
    rosa: criarOrb([255, 90, 200], 8), amarelo: criarOrb([255, 230, 80], 6) };
  REC.missil = criarMissil();
  REC.refletido = criarLaser([0, 230, 255], 5, 18);
  REC.droneLaser = criarLaser([0, 255, 200], 4, 16);
  REC._lam = new Map(); REC._fant = new Map(); REC._ast = new Map();
  REC.lamina = (cor) => { const k = cor.join(); if (!REC._lam.has(k)) REC._lam.set(k, criarLamina(cor)); return REC._lam.get(k); };
  REC.fantasma = (idx, cor) => { const k = idx + ":" + cor.join(); if (!REC._fant.has(k)) REC._fant.set(k, tingir(REC.naves[idx], cor)); return REC._fant.get(k); };
  REC.asteroide = (tipo, diam) => {
    const k = tipo * 1000 + diam;
    if (!REC._ast.has(k)) { const s = novoCanvas(diam, diam); s.getContext("2d").drawImage(REC.asteroides[tipo], 0, 0, diam, diam); REC._ast.set(k, s); }
    return REC._ast.get(k);
  };
  aquecer();
}
// Desenha tudo uma vez ainda no carregamento, para a placa de vídeo já ter as imagens prontas.
function aquecer() {
  for (let i = 0; i < 9; i++) { REC.lamina(NAVES[i].cor); for (const [, cor] of CORES_RASTRO) REC.fantasma(i, cor); }
  for (let t = 0; t < REC.asteroides.length; t++) for (const [raio] of Object.values(AST_TAM)) REC.asteroide(t, Math.round(raio * 2.5));
  for (const [, cor] of CORES_RASTRO) for (let n = 6; n <= 84; n += 3) chamaMotor(cor, n);
  const cores = [...NAVES.map((n) => n.cor), ...CORES_CHEFE, ...CORES_RASTRO.map((r) => r[1]), ...REC.coresAsteroide, BRANCO, AMARELO, CIANO, [255, 120, 60], [255, 150, 50], [255, 200, 80], [255, 160, 60]];
  const sprites = [...Object.values(IMG), ...REC.navesBranco, ...Object.values(REC.inimigos).flat(), ...REC.cargueiroEsq, ...REC.chefes.flat(), ...REC.lasers,
    ...Object.values(REC.orbs), REC.missil, REC.refletido, REC.droneLaser, REC.laserFrenesi, ...REC._lam.values(), ...REC._fant.values(), ...REC._ast.values(), ..._chama.values(),
    vinheta([255, 190, 40]), vinheta([255, 30, 40]), vinheta([200, 20, 30])];
  for (const cor of cores) for (const m of [0, 0.4, 0.5]) for (const r of [8, 40]) sprites.push(glowSprite(r, misturar(cor, BRANCO, m)));
  ctx.save(); ctx.globalAlpha = 0.004;
  for (const s of sprites) if (s) ctx.drawImage(s, 0, 0, 8, 8);
  ctx.restore();
}

// ================================================================ FUNDO
class Fundo {
  constructor() {
    const tons = [[255, 255, 255], [190, 215, 255], [255, 225, 190], [220, 200, 255]];
    this.camadas = [];
    for (const [vel, cor, tam, qtd] of [[0.35, [80, 90, 130], 1, 110], [0.9, [160, 170, 215], 1, 70], [2.1, [255, 255, 255], 2, 28]]) {
      const pts = [];
      for (let i = 0; i < qtd; i++) pts.push([rand(0, LARGURA), rand(0, ALTURA), tam === 1 ? cor : misturar(cor, escolher(tons), 0.6), rand(0, TAU)]);
      this.camadas.push([vel, cor, tam, pts]);
    }
    this.poeira = Array.from({ length: 7 }, () => [rand(0, LARGURA), rand(0, ALTURA), randInt(10, 26), rand(3.2, 4.6)]);
    this.t = 0; this.off = 0; this.planetaY = -200; this.warp = 0; this.setor = null; this.mult = 1;
    this.definirSetor(1);
  }
  definirSetor(s) {
    if (this.setor === s) return;
    this.setor = s;
    const idx = (s - 1) % SETORES.length;
    this.neb = IMG[`fundo_${idx}.jpg`];
    const pl = IMG[`planeta_${idx}.png`];
    this.planeta = pl ? [pl, 40 + ((idx * 1013 + 7) * 37) % Math.max(1, LARGURA - pl.width - 80)] : null;
    this.planetaY = -200;
  }
  atualizar(ts = 1) {
    const mult = this.warp > 0 ? 1 + (Math.min(this.warp, 60) / 60) * 13 : 1;
    if (this.warp > 0) this.warp--;
    this.t++;
    const h = this.neb ? this.neb.height : ALTURA * 2;
    this.off = (this.off + 0.25 * mult * ts) % h;
    this.planetaY += 0.12 * mult * ts;
    if (this.planeta && this.planetaY > ALTURA + 300) this.planetaY = -this.planeta[0].height - 60;
    for (const [vel, , , pts] of this.camadas) {
      const v = vel * mult * ts;
      for (const p of pts) { p[1] += v; if (p[1] > ALTURA) { p[1] -= ALTURA + 4; p[0] = rand(0, LARGURA); } }
    }
    for (const p of this.poeira) { p[1] += p[3] * mult * ts; if (p[1] > ALTURA + 40) { p[1] = -40; p[0] = rand(0, LARGURA); } }
    this.mult = mult;
  }
  desenhar(c) {
    if (this.neb) {
      const h = this.neb.height, oy = this.off;
      c.drawImage(this.neb, 0, oy - h, LARGURA, h);
      c.drawImage(this.neb, 0, oy, LARGURA, h);
    } else { c.fillStyle = "rgb(3,3,10)"; c.fillRect(0, 0, LARGURA, ALTURA); }
    if (this.planeta) c.drawImage(this.planeta[0], this.planeta[1], this.planetaY);
    const q = qualidade();
    for (const [vel, cor, tam, pts] of this.camadas) {
      if (this.mult > 1.5) {
        const comp = vel * this.mult * 2.5;
        c.strokeStyle = css(cor); c.lineWidth = tam; c.beginPath();
        for (const p of pts) { c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - comp); }
        c.stroke();
      } else if (tam === 1) {
        c.fillStyle = css(cor);
        for (const p of pts) c.fillRect(p[0] | 0, p[1] | 0, 1, 1);
      } else {
        for (const p of pts) {
          if (q >= 1) desenharGlow(c, p[0] + 1, p[1] + 1, 4, escurecer(p[2], 0.45 * (0.55 + 0.45 * Math.sin(this.t * 0.05 + p[3]))));
          c.fillStyle = css(p[2]); c.fillRect(p[0] | 0, p[1] | 0, 2, 2);
        }
      }
    }
    if (q >= 2) for (const [x, y, r] of this.poeira) desenharGlow(c, x, y, r, [14, 16, 26]);
  }
}

// ================================================================ EFEITOS
class Particula {
  constructor(x, y, vx, vy, vida, cor, tam, tipo, atrito = 0.96) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.vida = this.vidaMax = vida;
    this.cor = cor; this.tam = tam; this.tipo = tipo; this.atrito = atrito; this.ang = 0; this.vang = 0;
  }
}
class Efeitos {
  constructor() {
    this.parts = []; this.aneis = []; this.flashes = []; this.textos = [];
    const q = qualidade();
    this.limite = [220, 400, 650][q]; this.densidade = [0.45, 0.75, 1][q];
  }
  faiscas(x, y, cor, n = 8, vel = 6, vida = 18) {
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(vel * 0.3, vel);
      this.parts.push(new Particula(x, y, Math.cos(a) * v, Math.sin(a) * v, randInt(vida >> 1, vida), cor, 2, "faisca", 0.93)); }
  }
  brilhos(x, y, cor, n = 6, vel = 3, tam = 6, vida = 22) {
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(0, vel);
      this.parts.push(new Particula(x, y, Math.cos(a) * v, Math.sin(a) * v, randInt(vida >> 1, vida), cor, randInt(Math.max(2, tam >> 1), tam), "glow", 0.94)); }
  }
  brilho(x, y, cor, tam = 5, vida = 12, vx = 0, vy = 0) { this.parts.push(new Particula(x, y, vx, vy, vida, cor, tam, "glow", 0.97)); }
  fumaca(x, y, n = 4, tam = 16) {
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(0.2, 1.4);
      this.parts.push(new Particula(x, y, Math.cos(a) * v, Math.sin(a) * v, randInt(25, 45), [0, 0, 0], randInt(tam >> 1, tam), "fumaca", 0.97)); }
  }
  destrocos(x, y, cor, n = 6, vel = 5, tam = 5) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(vel * 0.4, vel);
      const p = new Particula(x, y, Math.cos(a) * v, Math.sin(a) * v, randInt(28, 50), misturar(cor, [60, 60, 70], rand(0.2, 0.6)), randInt(Math.max(2, tam - 2), tam + 2), "destroco", 0.965);
      p.ang = rand(0, TAU); p.vang = rand(-0.35, 0.35); this.parts.push(p);
    }
  }
  brasas(x, y, cor, n = 6, raio = 20) {
    for (let i = 0; i < n; i++) this.parts.push(new Particula(x + rand(-raio, raio), y + rand(-raio, raio), rand(-0.6, 0.6), rand(-1.6, -0.4), randInt(30, 60), misturar(cor, [255, 230, 120], 0.5), 2, "brasa", 0.985));
  }
  anel(x, y, rmax, cor, larg = 4, vida = 22) { this.aneis.push([x, y, 4, rmax, cor, vida, vida, larg]); }
  flash(x, y, raio, cor, vida = 10) { this.flashes.push([x, y, raio, cor, vida, vida]); }
  texto(x, y, txt, cor, tam = 16, vida = 45) { if (this.textos.length < 40) this.textos.push([x, y, String(txt), cor, tam, vida, vida]); }
  explosao(x, y, esc = 1, cor = [255, 150, 50]) {
    const k = this.densidade;
    this.flash(x, y, 55 * esc, misturar(cor, BRANCO, 0.4), 10);
    this.flash(x, y, 24 * esc, BRANCO, 6);
    this.anel(x, y, 70 * esc, cor, Math.max(2, 4 * esc | 0), 20);
    if (esc >= 1) this.anel(x, y, 110 * esc, misturar(cor, BRANCO, 0.5), 1, 26);
    this.faiscas(x, y, misturar(cor, BRANCO, 0.5), 14 * esc * k | 0, 7 * Math.sqrt(esc), 22);
    this.brilhos(x, y, cor, 10 * esc * k | 0, 3.2 * Math.sqrt(esc), 9 * Math.min(2, esc) | 0, 26);
    if (k >= 0.7) this.fumaca(x, y, 4 * esc | 0, 18 * Math.min(2, esc) | 0);
    this.destrocos(x, y, cor, (5 * esc * k | 0) + 1, 5.5 * Math.sqrt(esc), 4 + 2 * Math.min(2, esc) | 0);
    if (esc >= 1) this.brasas(x, y, cor, 6 * esc * k | 0, 18 * esc);
  }
  atualizar() {
    if (this.parts.length > this.limite) this.parts.splice(0, this.parts.length - this.limite);
    let n = 0;
    for (const p of this.parts) {
      p.x += p.vx; p.y += p.vy; p.vx *= p.atrito; p.vy *= p.atrito; p.vida--; p.ang += p.vang;
      if (p.vida > 0) this.parts[n++] = p;
    }
    this.parts.length = n;
    for (const a of this.aneis) { a[2] += (a[3] - a[2]) * 0.16; a[5]--; }
    this.aneis = this.aneis.filter((a) => a[5] > 0);
    for (const f of this.flashes) f[4]--;
    this.flashes = this.flashes.filter((f) => f[4] > 0);
    for (const t of this.textos) { t[1] -= 0.9; t[5]--; }
    this.textos = this.textos.filter((t) => t[5] > 0);
  }
  desenhar(c) {
    for (const p of this.parts) if (p.tipo === "fumaca") {
      const f = p.vida / p.vidaMax, r = p.tam * (1.6 - f * 0.6);
      c.globalAlpha = 0.45 * f; c.fillStyle = "rgb(70,70,85)"; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "lighter";
    for (const p of this.parts) {
      const f = p.vida / p.vidaMax;
      if (p.tipo === "glow") {
        const r = Math.max(2, p.tam * (0.4 + 0.6 * f));
        const s = glowSprite(r, p.cor);
        c.globalAlpha = Math.max(0.12, f) * GLOW_ALFA;
        c.drawImage(s, p.x - r, p.y - r, r * 2, r * 2);
      } else if (p.tipo === "brasa") {
        c.globalAlpha = f; c.fillStyle = css(p.cor); c.fillRect(p.x, p.y, 2, 2);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    for (const p of this.parts) {
      const f = p.vida / p.vidaMax;
      if (p.tipo === "faisca") {
        linha(c, p.x, p.y, p.x - p.vx * 2.2, p.y - p.vy * 2.2, escurecer(p.cor, 0.3 + 0.7 * f), p.tam);
      } else if (p.tipo === "destroco") {
        const r = p.tam, ca = Math.cos(p.ang), sa = Math.sin(p.ang);
        const quente = clamp((f - 0.55) * 2.2, 0, 1);
        c.fillStyle = css(misturar(escurecer(p.cor, 0.35 + 0.65 * f), [255, 170, 80], quente));
        c.beginPath(); c.moveTo(p.x + ca * r, p.y + sa * r); c.lineTo(p.x - sa * r * 0.6, p.y + ca * r * 0.6);
        c.lineTo(p.x - ca * r * 0.8, p.y - sa * r * 0.8); c.fill();
      }
    }
    for (const a of this.aneis) {
      const f = a[5] / a[6], larg = Math.max(1, a[7] * f);
      if (a[2] > larg) circulo(c, a[0], a[1], a[2], escurecer(a[4], f), larg);
    }
    for (const fl of this.flashes) {
      const f = fl[4] / fl[5];
      desenharGlow(c, fl[0], fl[1], Math.max(4, fl[2] * (0.6 + 0.4 * f)), escurecer(fl[3], f));
    }
    for (const t of this.textos) {
      const f = t[5] / t[6];
      texto(c, t[2], t[4], t[3], t[0], t[1], "center", true, Math.min(1, f * 2.5));
    }
  }
}

class Banner {
  constructor(titulo, sub = "", cor = AMARELO, dur = 150, tam = 56) { Object.assign(this, { titulo, sub, cor, dur, tam }); this.t = 0; }
  ativo() { return this.t < this.dur; }
  passo() { this.t++; }
  desenhar(c) {
    const f = Math.min(1, this.t / 15, (this.dur - this.t) / 20);
    if (f <= 0) return;
    const y = ALTURA / 2 - 70, alt = Math.max(2, 110 * f);
    c.fillStyle = `rgba(0,0,0,${0.6 * f})`; c.fillRect(0, y - alt / 2 + 10, LARGURA, alt);
    linha(c, 0, y - alt / 2 + 10, LARGURA, y - alt / 2 + 10, escurecer(this.cor, f));
    linha(c, 0, y + alt / 2 + 10, LARGURA, y + alt / 2 + 10, escurecer(this.cor, f));
    texto(c, this.titulo, this.tam, this.cor, LARGURA / 2, y, "center", true, f);
    if (this.sub) texto(c, this.sub, 18, BRANCO, LARGURA / 2, y + 40, "center", true, f);
  }
}

// ================================================================ ENTIDADES
class Projetil {
  constructor(x, y, vx, vy, dano, raio, spr, perfura = false, tipo = "laser", adit = true, vida = 400, ang = null) {
    Object.assign(this, { x, y, vx, vy, dano, raio, spr, tipo, adit, vida });
    this.alvos = perfura ? new Set() : null; this.vivo = true; this.t = 0; this.raspou = false; this.guiado = 0;
    this.ang = ang; // rotação fixa do sprite (radianos), se houver
  }
  fora() { return this.y < -40 || this.y > ALTURA + 40 || this.x < -40 || this.x > LARGURA + 40; }
  desenhar(c) {
    let ang = this.ang;
    if (this.tipo === "missil") ang = Math.atan2(this.vy, this.vx) + Math.PI / 2;
    const s = this.spr;
    if (ang) { c.save(); c.translate(this.x, this.y); c.rotate(ang); c.drawImage(s, -s.width / 2, -s.height / 2); c.restore(); }
    else c.drawImage(s, this.x - s.width / 2, this.y - s.height / 2);
  }
}

const TIPOS_INI = { caca: [3, 24, 40, 1.0, 1], kamikaze: [2, 17, 30, 0.8, 1], atirador: [6, 25, 60, 1.5, 2], tanque: [16, 40, 120, 3.0, 4],
  minador: [7, 27, 80, 1.6, 2], mina: [2, 15, 20, 0.3, 0], cargueiro: [45, 46, 350, 2.0, 8] };

class Inimigo {
  constructor(tipo, x, y, setor, amp = null, elite = false) {
    const [hp, raio, pontos, peso, cred] = TIPOS_INI[tipo];
    const esc = 1 + 0.3 * (setor - 1);
    Object.assign(this, { tipo, elite, raio, pontos, peso, cred, setor });
    this.hp = this.hpMax = hp * esc * (elite ? 2.4 : 1);
    if (elite) { this.pontos *= 2; this.cred *= 2; }
    [this.spr, this.sprB] = REC.inimigos[tipo];
    this.x = this.x0 = x; this.y = y; this.t = 0; this.flash = 0; this.vivo = true; this.morto = false;
    this.fase = rand(0, TAU); this.vx = 0; this.vy = 0;
    if (tipo === "caca") { this.vy = rand(1.4, 2.0) + 0.07 * setor; this.amp = amp === null ? rand(40, 140) : amp; this.freq = rand(0.018, 0.03); this.tiro = rand(50, 110); }
    else if (tipo === "kamikaze") { this.estado = 0; this.ang = 90; }
    else if (tipo === "atirador") { this.ty = rand(90, 250); this.tiro = 70; this.rajada = 0; this.tRajada = 0; this.permanencia = 540; }
    else if (tipo === "tanque") { this.vy = 0.7; this.vx = escolher([-0.6, 0.6]); this.tiro = 90; }
    else if (tipo === "minador") { const l = escolher([-1, 1]); this.x = this.x0 = l > 0 ? -60 : LARGURA + 60; this.y = rand(90, 230); this.vx = l * (1.7 + 0.08 * setor); this.tiro = 50; }
    else if (tipo === "mina") { this.vy = 0.55; this.timer = 330; this.armada = false; }
    else if (tipo === "cargueiro") {
      const l = escolher([-1, 1]); this.x = this.x0 = l > 0 ? -90 : LARGURA + 90; this.y = rand(150, 250); this.vx = l * 1.15;
      if (l < 0) [this.spr, this.sprB] = REC.cargueiroEsq;
    }
  }
  atualizar(p, ts) {
    this.t += ts;
    if (this.flash > 0) this.flash--;
    const j = p.jog, cad = Math.max(0.55, 1 - 0.05 * (this.setor - 1)) * (this.elite ? 0.75 : 1);
    switch (this.tipo) {
      case "caca":
        this.y += this.vy * ts; this.x = this.x0 + Math.sin(this.t * this.freq + this.fase) * this.amp;
        this.tiro -= ts;
        if (this.tiro <= 0) { if (this.y > 0 && this.y < ALTURA * 0.7) p.tiroInimigo(this.x, this.y + 22, 90, 4.2, "verde"); this.tiro = rand(80, 130) * cad; }
        break;
      case "kamikaze":
        if (this.estado === 0) {
          this.y += 3.2 * ts;
          if (this.y > 100 || this.t > 60) { this.estado = 1; const a = Math.atan2(j.y - this.y, j.x - this.x); this.vx = Math.cos(a) * 2.5; this.vy = Math.sin(a) * 2.5; AUDIO.tocar("missil", 0.6, 120); }
        } else {
          const vel = Math.min(9.5 + 0.2 * this.setor, Math.hypot(this.vx, this.vy) + 0.22 * ts);
          let at = Math.atan2(this.vy, this.vx);
          if (this.t < 150) { const alvo = Math.atan2(j.y - this.y, j.x - this.x); const d = ((alvo - at + Math.PI) % TAU + TAU) % TAU - Math.PI; at += clamp(d, -0.045 * ts, 0.045 * ts); }
          this.vx = Math.cos(at) * vel; this.vy = Math.sin(at) * vel; this.x += this.vx * ts; this.y += this.vy * ts; this.ang = graus(at);
          if (p.frame % 2 === 0) p.fx.brilho(this.x - this.vx * 2, this.y - this.vy * 2, [255, 140, 40], 5, 10);
        }
        break;
      case "atirador":
        this.x = this.x0 + Math.sin(this.t * 0.02 + this.fase) * 50;
        if (this.permanencia > 0) {
          this.y += (this.ty - this.y) * 0.04 * ts; this.permanencia -= ts; this.tiro -= ts;
          if (this.tiro <= 0) { this.rajada = 3; this.tRajada = 0; this.tiro = 115 * cad; }
          if (this.rajada > 0) { this.tRajada -= ts; if (this.tRajada <= 0) { p.tiroInimigo(this.x, this.y + 20, p.anguloJogador(this.x, this.y), 5.4, "ciano"); this.rajada--; this.tRajada = 7; } }
        } else { this.y -= 2.4 * ts; if (this.y < -80) this.vivo = false; }
        break;
      case "tanque":
        this.y += this.vy * ts; this.x += this.vx * ts;
        if (this.x < 70 || this.x > LARGURA - 70) this.vx *= -1;
        this.tiro -= ts;
        if (this.tiro <= 0) { if (this.y > 0) for (let a = 60; a <= 120; a += 15) p.tiroInimigo(this.x, this.y + 40, a, 3.6, "laranja", 7); this.tiro = 110 * cad; }
        break;
      case "minador":
        this.x += this.vx * ts; this.y += Math.sin(this.t * 0.05 + this.fase) * 0.6 * ts; this.tiro -= ts;
        if (this.tiro <= 0 && this.x > 40 && this.x < LARGURA - 40) { p.spawnInimigo("mina", this.x, this.y + 24); AUDIO.tocar("mina", 0.35, 200); this.tiro = 78 * cad; }
        if ((this.vx > 0 && this.x > LARGURA + 80) || (this.vx < 0 && this.x < -80)) this.vivo = false;
        return;
      case "mina":
        this.y += this.vy * ts; this.timer -= ts;
        if (!this.armada && !j.morto && (j.x - this.x) ** 2 + (j.y - this.y) ** 2 < 125 ** 2) { this.armada = true; this.timer = Math.min(this.timer, 34); AUDIO.tocar("mina", 0.7, 90); }
        if (this.timer <= 0) { p.explodirMina(this); return; }
        break;
      case "cargueiro":
        this.x += this.vx * ts; this.y += Math.sin(this.t * 0.03) * 0.3 * ts;
        if (this.t % 4 < ts) { const l = this.vx > 0 ? -1 : 1; p.fx.brilho(this.x + l * 60, this.y + rand(-10, 10), [120, 255, 160], 6, 12, l * 2.5, 0); }
        if ((this.vx > 0 && this.x > LARGURA + 120) || (this.vx < 0 && this.x < -120)) this.vivo = false;
        return;
    }
    if (this.y > ALTURA + 80 || this.x < -120 || this.x > LARGURA + 120) this.vivo = false;
  }
  desenhar(c, frame) {
    const spr = this.flash > 0 ? this.sprB : this.spr;
    let ang = 0;
    if (this.tipo === "kamikaze" && this.estado === 1) ang = rad(this.ang - 90);
    else if (this.tipo === "mina") {
      ang = rad(this.t * 3);
      if (Math.floor(frame / (this.armada ? 3 : 12)) % 2 === 0) desenharGlow(c, this.x, this.y, this.armada ? 30 : 18, this.armada ? [160, 20, 40] : [90, 20, 30]);
    }
    if (this.elite) desenharGlow(c, this.x, this.y, this.raio * 1.9, escurecer([255, 190, 40], 0.55 * (0.6 + 0.4 * Math.sin(frame * 0.15))));
    if (this.tipo === "cargueiro") desenharGlow(c, this.x + (this.vx > 0 ? -1 : 1) * spr.width * 0.46, this.y, 22, [40, 160, 90]);
    else if (this.tipo !== "mina") desenharGlow(c, this.x, this.y - spr.height * 0.38, this.tipo !== "tanque" ? 10 : 18, [150, 30, 30]);
    desenharSprite(c, spr, this.x, this.y, ang);
    if (this.elite) {
      const r = this.raio * 1.25;
      c.strokeStyle = "rgb(255,215,80)"; c.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const a0 = frame * 0.05 + k * TAU / 3; c.beginPath(); c.arc(this.x, this.y, r, a0, a0 + 1.2); c.stroke(); }
    }
    if ((this.tipo === "tanque" || this.tipo === "cargueiro" || this.elite) && this.hp < this.hpMax) {
      const larg = this.tipo === "cargueiro" ? 90 : 70;
      const cor = this.tipo === "cargueiro" ? [120, 255, 160] : this.elite ? [255, 200, 80] : [255, 90, 90];
      barra(c, this.x - larg / 2, this.y - spr.height / 2 - 10, larg, 5, this.hp / this.hpMax, cor);
    }
  }
}

const AST_TAM = { 3: [38, 5.0, 15, 1.0], 2: [25, 2.5, 10, 0.5], 1: [15, 1.0, 5, 0.25] };
class Asteroide {
  constructor(tam, x, y, vx, vy, setor, tipo = null) {
    const [raio, hp, pontos, peso] = AST_TAM[tam];
    Object.assign(this, { tam, raio, pontos, peso, x, y, vx, vy });
    this.hp = this.hpMax = hp * (1 + 0.25 * (setor - 1));
    this.tipo = tipo === null ? randInt(0, REC.asteroides.length - 1) : tipo;
    this.ang = rand(0, TAU); this.vrot = rad(rand(-2, 2)); this.diam = Math.round(raio * 2.5);
    this.flash = 0; this.vivo = true; this.morto = false; this.cor = REC.coresAsteroide[this.tipo % 3]; this.elite = false;
  }
  atualizar(p, ts) {
    this.x += this.vx * ts; this.y += this.vy * ts; this.ang += this.vrot * ts;
    if (this.flash > 0) this.flash--;
    if (this.y > ALTURA + 70 || this.x < -90 || this.x > LARGURA + 90) this.vivo = false;
  }
  desenhar(c) {
    desenharSprite(c, REC.asteroide(this.tipo, this.diam), this.x, this.y, this.ang);
    if (this.flash > 0) desenharGlow(c, this.x, this.y, this.raio * 0.9, escurecer(this.cor, 0.5));
  }
}

class Chefe {
  constructor(nivel) {
    this.nivel = nivel; this.var = (nivel - 1) % NOMES_CHEFE.length;
    this.hpMax = 300 * (1 + 0.45 * (nivel - 1)); this.hp = this.hpExib = this.hpMax;
    [this.spr, this.sprB] = REC.chefes[this.var];
    this.cor = CORES_CHEFE[this.var];
    this.w = this.spr.width; this.h = this.spr.height; this.a = this.w * 0.42; this.b = this.h * 0.4; this.raio = Math.max(this.a, this.b);
    this.x = LARGURA / 2; this.y = -this.h; this.ty = 150; this.estado = "entrando"; this.t = 0; this.flash = 0;
    this.vivo = true; this.morto = false; this.fase = 1; this.inv = 0;
    this.t1 = 60; this.t2 = 120; this.tEsp = 0; this.ciclo = 0; this.tAnel = 100; this.tLaser = 180; this.tInv = 300;
    this.angEsp = 0; this.lasers = []; this.morteT = 0;
    this.tAssin = 200; this.barragem = 0; this.tBarragem = 0; this.feixe = null; this.tp = 0; this.alpha = 1;
    const base = NOMES_CHEFE[this.var];
    this.nome = nivel <= NOMES_CHEFE.length ? base : `${base} MK-${nivel}`;
    this.elite = false;
  }
  atingivel() { return this.estado === "combate" && this.inv <= 0 && this.tp <= 0; }
  contem(x, y, r = 0) {
    if (this.tp > 0) return false;
    const dx = (x - this.x) / (this.a + r), dy = (y - this.y) / (this.b + r);
    return dx * dx + dy * dy < 1;
  }
  atualizar(p, ts) {
    this.t += ts;
    if (this.flash > 0) this.flash--;
    this.hpExib += (this.hp - this.hpExib) * 0.06;
    if (this.estado === "entrando") {
      this.y += (this.ty - this.y) * 0.025 * ts + 0.4 * ts;
      if (this.y >= this.ty - 2) { this.y = this.ty; this.estado = "combate"; this.t = 0; }
      return;
    }
    if (this.estado === "morrendo") {
      this.morteT++;
      if (this.morteT % 6 === 0) {
        p.fx.explosao(this.x + rand(-this.a, this.a), this.y + rand(-this.b, this.b), rand(0.6, 1.3), escolher([[255, 150, 50], this.cor]));
        AUDIO.tocar("explosao", 0.8, 60); tremer(6);
      }
      this.y += 0.3;
      return;
    }
    const frac = this.hp / this.hpMax, nova = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
    if (nova > this.fase) { this.fase = nova; this.inv = 70; p.mudancaFase(this); }
    if (this.inv > 0) this.inv -= ts;
    const velMov = this.fase < 3 ? 0.010 : 0.016;
    this.x = LARGURA / 2 + Math.sin(this.t * velMov) * (LARGURA / 2 - 170);
    this.y = this.ty + Math.sin(this.t * velMov * 2.1) * 30;
    if (this.tp > 0) {
      this.tp--;
      if (this.tp === 30) { this.t += rand(120, 260); p.fx.anel(this.x, this.y, 160, this.cor, 4, 22); }
      if (this.tp === 0) {
        AUDIO.tocar("teleporte", 0.8); p.fx.flash(this.x, this.y, 140, this.cor, 14);
        const k = Math.min(40, 24 + 2 * this.nivel);
        for (let i = 0; i < k; i++) { p.tiroInimigo(this.x, this.y, 360 * i / k, 2.6, "ciano", 6); p.tiroInimigo(this.x, this.y, 360 * i / k + 180 / k, 4.0, "roxo", 6); }
      }
      this.alpha = Math.abs(this.tp - 30) / 30;
      return;
    }
    this.alpha = 1;
    if (this.inv > 0) return;
    this.atualizarAssinatura(p, ts);
    const n = this.nivel, vm = Math.min(1.6, 1 + 0.06 * (n - 1)), baseY = this.y + this.b * 0.8;
    if (this.fase === 1) {
      this.t1 -= ts;
      if (this.t1 <= 0) { const a = p.anguloJogador(this.x, baseY); for (const o of [-14, 0, 14]) p.tiroInimigo(this.x, baseY, a + o, 5 * vm, "vermelho", 7); this.t1 = 55; }
      this.t2 -= ts;
      if (this.t2 <= 0) { const k = Math.min(17, 9 + n); for (let i = 0; i < k; i++) p.tiroInimigo(this.x, baseY, 35 + 110 * i / (k - 1), 3.6 * vm, "roxo"); this.t2 = 130; }
    } else if (this.fase === 2) {
      this.ciclo += ts;
      if (this.ciclo % 300 < 190) {
        this.tEsp -= ts;
        if (this.tEsp <= 0) { this.angEsp += 11; const br = n >= 3 ? 3 : 2; for (let k = 0; k < br; k++) p.tiroInimigo(this.x, this.y, this.angEsp + 360 * k / br, 3.3 * vm, "roxo"); this.tEsp = 5; }
      }
      this.t1 -= ts;
      if (this.t1 <= 0) { for (const l of [-1, 1]) { const ax = this.x + l * this.a * 0.7; p.tiroInimigo(ax, baseY, p.anguloJogador(ax, baseY), 6.2 * vm, "vermelho", 7); } this.t1 = 70; }
    } else {
      this.tAnel -= ts;
      if (this.tAnel <= 0) { const k = Math.min(30, 16 + 2 * n), off = rand(0, 360); for (let i = 0; i < k; i++) p.tiroInimigo(this.x, this.y, off + 360 * i / k, 3.1 * vm, "vermelho", 7); this.tAnel = 105; }
      this.tLaser -= ts;
      if (this.tLaser <= 0) { const xs = [p.jog.x]; for (let i = 0; i < 1 + Math.min(2, n >> 1); i++) xs.push(rand(80, LARGURA - 80)); for (const lx of xs) this.lasers.push([lx, 70, 42, false]); this.tLaser = 230; }
      this.tInv -= ts;
      if (this.tInv <= 0) { for (const l of [-1, 1]) p.spawnInimigo("kamikaze", this.x + l * this.a, this.y); this.tInv = 380; }
      this.t1 -= ts;
      if (this.t1 <= 0) { const a = p.anguloJogador(this.x, baseY); for (const o of [-10, 0, 10]) p.tiroInimigo(this.x, baseY, a + o, 5.6 * vm, "laranja", 7); this.t1 = 62; }
    }
    for (const l of this.lasers) {
      if (l[1] > 0) l[1] -= ts;
      else { if (!l[3]) { l[3] = true; AUDIO.tocar("laser_chefe", 0.8, 100); tremer(4); } l[2] -= ts; }
    }
    this.lasers = this.lasers.filter((l) => l[2] > 0);
  }
  atualizarAssinatura(p, ts) {
    if (this.barragem > 0) {
      this.tBarragem -= ts;
      if (this.tBarragem <= 0) {
        for (const l of [-1, 1]) { const ax = this.x + l * this.a * 0.55, ay = this.y + this.b * 0.5; p.tiroInimigo(ax, ay, p.anguloJogador(ax, ay) + rand(-4, 4), 6.4, "amarelo", 6); }
        this.barragem--; this.tBarragem = 4;
      }
    }
    if (this.feixe) {
      const f = this.feixe; f[2] += ts;
      if (f[2] >= f[3] && !f[5]) { f[5] = true; AUDIO.tocar("laser_chefe", 0.9); tremer(5); }
      if (f[2] >= f[3] + f[4]) this.feixe = null;
    }
    this.tAssin -= ts * (this.fase === 1 ? 1 : this.fase === 2 ? 1.35 : 1.7);
    if (this.tAssin > 0 || this.feixe || this.barragem > 0) return;
    this.tAssin = 330;
    const v = this.var;
    if (v === 0) { this.barragem = 14 + 2 * this.fase; this.tBarragem = 0; }
    else if (v === 1) {
      if (Math.random() < 0.5 || this.fase === 1) {
        const vao = rand(160, LARGURA - 160);
        for (let x = 30; x < LARGURA; x += 44) if (Math.abs(x - vao) > 95) p.tiroInimigo(x, -10, 90, 2.4 + 0.25 * this.fase, "amarelo", 7);
        AUDIO.tocar("alerta", 0.4);
      } else for (let i = -1; i <= 1; i++) p.spawnInimigo("caca", this.x + i * 70, this.y + 40, 60);
    } else if (v === 2) {
      const centro = p.anguloJogador(this.x, this.y), l = escolher([-1, 1]), amp = 55 + 10 * this.fase;
      this.feixe = [centro - l * amp, centro + l * amp, 0, 55, 120, false];
    } else if (v === 3) {
      for (let k = 0; k < 4 + this.fase; k++) p.tiroInimigo(this.x, this.y + this.b * 0.4, 90 + (k - (3 + this.fase) / 2) * 26, 3.0, "rosa", 8, 130);
      AUDIO.tocar("missil", 0.8);
    } else { this.tp = 60; AUDIO.tocar("teleporte", 0.8); }
  }
  anguloFeixe() {
    const f = this.feixe;
    if (!f) return null;
    if (f[2] < f[3]) return f[0];
    let k = (f[2] - f[3]) / f[4]; k = k * k * (3 - 2 * k);
    return f[0] + (f[1] - f[0]) * k;
  }
  origemFeixe() { return [this.x, this.y + this.b * 0.45]; }
  desenhar(c, frame) {
    if (this.estado === "morrendo" && this.morteT > 100 && frame % 4 < 2) return;
    const spr = this.flash > 0 || (this.inv > 0 && frame % 6 < 3) ? this.sprB : this.spr;
    const corM = this.fase < 3 ? this.cor : [255, 60, 90];
    if (this.alpha < 1) {
      desenharSprite(c, spr, this.x, this.y, 0, this.alpha);
      desenharGlow(c, this.x, this.y, 40 + 60 * (1 - this.alpha), escurecer(this.cor, 0.6));
      return;
    }
    for (const l of [-0.45, 0.45]) desenharGlow(c, this.x + this.w * l, this.y - this.h * 0.46, 20 + 4 * Math.sin(frame * 0.3), corM);
    desenharSprite(c, spr, this.x, this.y);
    desenharGlow(c, this.x, this.y + this.h * 0.05, 16 + 5 * Math.sin(frame * 0.2), escurecer(corM, 0.8));
    const ang = this.anguloFeixe();
    if (ang !== null) {
      const [ox, oy] = this.origemFeixe(), a = rad(ang), fx = ox + Math.cos(a) * 1600, fy = oy + Math.sin(a) * 1600;
      if (this.feixe[2] < this.feixe[3]) {
        if (frame % 6 < 4) {
          linha(c, ox, oy, fx, fy, [255, 90, 120], 2);
          const a2 = rad(this.feixe[1]); linha(c, ox, oy, ox + Math.cos(a2) * 1600, oy + Math.sin(a2) * 1600, [120, 40, 60], 1);
        }
      } else {
        const at = this.feixe[2] - this.feixe[3], f = Math.min(1, at / 8, (this.feixe[4] - at) / 10);
        aditivo(c, () => { for (const [lg, cor] of [[40, [40, 120, 60]], [24, [60, 200, 110]], [10, [210, 255, 220]]]) linha(c, ox, oy, fx, fy, cor, Math.max(1, lg * f)); });
        desenharGlow(c, ox, oy, 46, [60, 200, 110]);
      }
    }
    const topo = this.y + this.b * 0.6;
    for (const [lx, aviso, ativo] of this.lasers) {
      if (aviso > 0) { if (frame % 8 < 5) { linha(c, lx, topo, lx, ALTURA, [255, 60, 80], 2); texto(c, "!", 30, [255, 80, 90], lx, ALTURA - 60, "center"); } }
      else {
        const f = Math.min(1, ativo / 10);
        aditivo(c, () => { for (const [lg, cor] of [[54, [60, 10, 30]], [30, [150, 40, 90]], [12, [255, 200, 230]]]) { const lw = lg * f; if (lw > 0) { c.fillStyle = css(cor); c.fillRect(lx - lw / 2, topo, lw, ALTURA - topo); } } });
      }
    }
  }
}

class Item {
  constructor(tipo, x, y, vx = null, vy = null) {
    Object.assign(this, { tipo, x, y });
    this.vx = vx === null ? rand(-2.5, 2.5) : vx; this.vy = vy === null ? rand(-4, -1) : vy;
    this.t = randInt(0, 100); this.vivo = true; this.atraido = false;
    this.cristal = ["cristal", "cristal_g", "celula"].includes(tipo); this.raio = this.cristal ? 9 : 17;
  }
  atualizar(p) {
    this.t++;
    const j = p.jog, dx = j.x - this.x, dy = j.y - this.y, d = Math.hypot(dx, dy) || 1;
    const alc = this.cristal ? j.ima : j.ima * 0.6;
    if ((d < alc || this.atraido) && p.estado !== "morte") {
      this.atraido = true; const v = Math.min(17, 5 + this.t * 0.15);
      this.vx += (dx / d * v - this.vx) * 0.25; this.vy += (dy / d * v - this.vy) * 0.25;
    } else { this.vx *= 0.96; this.vy = Math.min(this.vy + 0.08, this.cristal ? 1.9 : 1.4); }
    this.x += this.vx; this.y += this.vy;
    if (this.y > ALTURA + 30) this.vivo = false;
  }
  desenhar(c) {
    if (this.cristal) {
      const cor = { cristal: [80, 230, 255], cristal_g: [255, 210, 60], celula: [60, 140, 255] }[this.tipo];
      const r = this.tipo !== "cristal_g" ? 6 : 9;
      desenharGlow(c, this.x, this.y, r * 3, escurecer(cor, 0.6));
      const lg = Math.abs(Math.cos(this.t * 0.12)) * 0.75 + 0.25;
      c.beginPath(); c.moveTo(this.x, this.y - r); c.lineTo(this.x + r * 0.75 * lg, this.y); c.lineTo(this.x, this.y + r); c.lineTo(this.x - r * 0.75 * lg, this.y); c.closePath();
      c.fillStyle = css(cor); c.fill(); c.strokeStyle = css(misturar(cor, BRANCO, 0.7)); c.lineWidth = 1; c.stroke();
      return;
    }
    const [cor, letra] = ITENS[this.tipo];
    const pul = Math.sin(this.t * 0.12), r = this.raio + pul * 1.5, y = this.y + Math.sin(this.t * 0.07) * 3;
    desenharGlow(c, this.x, y, r * 2.2, escurecer(cor, 0.55 + 0.15 * pul));
    circulo(c, this.x, y, r, escurecer(cor, 0.25)); circulo(c, this.x, y, r, cor, 2);
    circulo(c, this.x, y, r - 5, misturar(cor, BRANCO, 0.6), 1);
    texto(c, letra, 18, BRANCO, this.x, y, "center");
  }
}

class Jogador {
  constructor(idx) {
    const cfg = NAVES[idx];
    this.idx = idx; this.cfg = cfg; this.spr = REC.naves[idx]; this.w = this.spr.width; this.h = this.spr.height;
    this.corRastro = CORES_RASTRO[SAVE.rastro % CORES_RASTRO.length][1];
    this.x = LARGURA / 2; this.y = ALTURA - 110; this.vx = 0; this.vy = 0; this.vel = cfg.vel;
    this.vidasMax = cfg.vidas + nivelUpg("casco"); this.vidas = this.vidasMax; this.bombas = 1 + nivelUpg("arsenal");
    this.energia = 100; this.nivelArma = Math.min(6, 2 + nivelUpg("arma")); this.escudo = false; this.inv = 90; this.cooldown = 0;
    this.multDano = cfg.dano * (1 + 0.1 * nivelUpg("canhao")); this.multCad = 1 + 0.08 * nivelUpg("cadencia");
    this.dreno = 0.022 * (1 - 0.15 * nivelUpg("reator")); this.ima = 110 * (1 + 0.3 * nivelUpg("ima"));
    this.multCarga = 1 + 0.15 * nivelUpg("nucleo"); this.especial = 0;
    this.dashT = 0; this.dashCd = 0; this.dashCdMax = 75; this.dashDx = 0; this.dashDy = -1;
    this.rastros = []; this.inclinacao = 0; this.raio = 11; this.perks = {};
    this.crit = 0; this.sorte = 1; this.perfurante = false; this.regen = 0; this.dronesPerk = 0; this.misseisLvl = 0; this.tMisseis = 0;
    this.escudoGen = 0; this.tEscudo = 0; this.morto = false;
  }
  cadFrames(sc) { const f = this.cfg.cad / this.multCad; return Math.max(2, sc ? f / 3 : f); }
  aplicarPerk(pid) {
    this.perks[pid] = (this.perks[pid] || 0) + 1;
    switch (pid) {
      case "perfurante": this.perfurante = true; break;
      case "dano": this.multDano *= 1.2; break;
      case "cadencia": this.multCad *= 1.15; break;
      case "vida": this.vidasMax++; this.vidas = this.vidasMax; break;
      case "regen": this.regen++; break;
      case "ima": this.ima *= 1.5; break;
      case "carga": this.multCarga *= 1.3; break;
      case "dash": this.dashCdMax = Math.floor(this.dashCdMax * 0.65); break;
      case "misseis": this.misseisLvl++; break;
      case "escudo": this.escudoGen++; break;
      case "critico": this.crit += 0.12; break;
      case "sorte": this.sorte += 0.4; break;
      case "drone": this.dronesPerk++; break;
    }
  }
  totalPerks() { return Object.values(this.perks).reduce((a, b) => a + b, 0); }
  invulneravel() { return this.inv > 0 || this.dashT > 0; }
  posDrones() {
    const p = [];
    if (this.dronesPerk >= 1) p.push([this.x - 42, this.y + 8], [this.x + 42, this.y + 8]);
    if (this.dronesPerk >= 2) p.push([this.x - 64, this.y + 24], [this.x + 64, this.y + 24]);
    return p;
  }
  desenhar(c, p) {
    if (this.morto) return;
    for (const [gx, gy, v] of this.rastros) desenharSprite(c, REC.fantasma(this.idx, this.corRastro), gx, gy, 0, 0.47 * v / 12);
    const flick = rand(0.8, 1.2);
    if (p.frenesi > 0) desenharGlow(c, this.x, this.y, 16 + 58 * (0.6 + 0.4 * Math.sin(p.frame * 0.3)), [120, 85, 10]);
    const comp = (26 + Math.max(0, -this.vy) * 4 + (this.dashT > 0 ? 14 : 0)) * flick;
    const ch = chamaMotor(this.corRastro, comp);
    aditivo(c, () => c.drawImage(ch, this.x - ch.width / 2, this.y + this.h * 0.36));
    desenharGlow(c, this.x, this.y + this.h * 0.45, 17 * flick, escurecer(this.corRastro, 0.9));
    const pisca = this.inv > 0 && this.dashT === 0 && Math.floor(p.frame / 4) % 2 === 0 && p.fortaleza <= 0;
    if (!pisca) {
      desenharSprite(c, this.spr, this.x, this.y, -rad(this.inclinacao));
      if (p.sobrecarga > 0) desenharGlow(c, this.x, this.y, 34, escurecer(this.cfg.cor, 0.35));
    }
    if (this.escudo) {
      const r = 40 + 2 * Math.sin(p.frame * 0.15);
      desenharGlow(c, this.x, this.y, r + 10, [0, 40, 60]);
      circulo(c, this.x, this.y, r + 3, escurecer(CIANO, 0.5), 1); circulo(c, this.x, this.y, r, CIANO, 2);
      c.strokeStyle = "rgb(200,250,255)"; c.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const a0 = p.frame * 0.06 + k * TAU / 3; c.beginPath(); c.arc(this.x, this.y, r + 5, a0, a0 + 0.7); c.stroke(); }
    }
    for (const [dx, dy] of this.posDrones()) { desenharGlow(c, dx, dy, 12, [0, 150, 120]); diamante(c, dx, dy, 7, [0, 255, 200], [200, 255, 240]); }
  }
}

class BuracoNegro {
  constructor(x, y) { this.x = x; this.y = y; this.t = 0; this.dur = 330; this.raio = 260; }
  ativo() { return this.t < this.dur; }
  forca() { return Math.min(1, this.t / 20, (this.dur - this.t) / 25); }
  desenhar(c, frame) {
    const f = this.forca();
    if (f <= 0) return;
    desenharGlow(c, this.x, this.y, 110 * f + 8, [90, 30, 160]);
    c.fillStyle = "rgb(200,140,255)";
    for (let i = 0; i < 10; i++) {
      const a = frame * 0.09 + i * TAU / 10;
      for (let k = 0; k < 3; k++) {
        const r = (70 - ((frame * 1.6 + k * 23 + i * 7) % 70)) * f + 26;
        c.fillRect(this.x + Math.cos(a + k * 0.7 + r * 0.04) * r, this.y + Math.sin(a + k * 0.7 + r * 0.04) * r, 2, 2);
      }
    }
    circulo(c, this.x, this.y, 26 * f, [0, 0, 0]);
    circulo(c, this.x, this.y, 27 * f + 1, [220, 160, 255], 2);
  }
}
