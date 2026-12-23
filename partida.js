// ASTER (versão app) - a partida
"use strict";

const multCombo = (c) => (c < 10 ? 1 : c < 25 ? 1.5 : c < 50 ? 2 : c < 100 ? 3 : 4);
const PADROES_ARMA = { 1: [[0, 0]], 2: [[-9, 0], [9, 0]], 3: [[-12, -4], [0, 0], [12, 4]], 4: [[-16, -6], [-6, 0], [6, 0], [16, 6]],
  5: [[-18, -10], [-9, -4], [0, 0], [9, 4], [18, 10]], 6: [[-21, -14], [-13, -7], [-5, 0], [5, 0], [13, 7], [21, 14]] };

class Partida {
  constructor(fundo, idxNave, modo, retomando = false) {
    this.fundo = fundo; this.modo = modo; this.jog = new Jogador(idxNave); this.fx = new Efeitos();
    this.setor = 1; this.nivelChefe = 1;
    this.inimigos = []; this.asteroides = []; this.tiros = []; this.tirosIni = []; this.itens = [];
    this.chefe = null; this.pontos = 0; this.pontosExib = 0; this.combo = 0; this.comboTimer = 0; this.comboMax = 0;
    this.creditos = 0; this.progresso = 0; this.meta = this.calcMeta(); this.spawnTimer = 90; this.fila = [];
    this.estado = "jogando"; this.timerEstado = 0; this.frame = 0;
    this.tempoLento = 0; this.sobrecarga = 0; this.raioSolar = 0; this.buraco = null; this.drones = 0; this.fortaleza = 0;
    this.nova = null; this.misseisFila = 0; this.tMisseisFila = 0; this.tempestade = [];
    this.proximaVida = 7500; this.abates = 0; this.asteroidesDest = 0; this.chefes = 0; this.especiaisUsados = 0;
    this.danoNoChefe = false; this.banner = null; this.vinhetaDano = 0; this.tSuprimento = 0; this.dica = 480;
    this.fim = false; this.alertaEnergia = 0; this.somLaser = 0; this.recordeAntigo = SAVE.recorde; this.conquistasPartida = [];
    this.hudAlpha = 1; this.raspoes = 0; this.frenesi = 0; this.proxFrenesi = 50; this.congelar = 0;
    this.eventoFeito = false; this.chuva = 0; this.pedirPosChefe = false; this.dir = [0, -1];
    this.perkFeito = false;
    if (retomando) return;
    this.fundo.definirSetor(1); this.fundo.warp = 0;
    somarStat("partidas");
    if (modo === 1) this.iniciarAlerta(); else this.banner = new Banner(`SETOR ${this.setor}`, nomeSetor(this.setor), CIANO, 150);
  }
  calcMeta() { return 26 + 7 * this.setor; }
  multSetor() { return 1 + 0.1 * (this.setor - 1); }
  ts() { return this.estado === "morte" ? 0.35 : this.tempoLento > 0 ? 0.3 : 1; }
  anguloJogador(x, y) { return graus(Math.atan2(this.jog.y - y, this.jog.x - x)); }
  tiroInimigo(x, y, ang, vel, cor = "verde", raio = 6, guiado = 0) {
    if (this.tirosIni.length > 650) return;
    vel *= Math.min(1.4, 1 + 0.03 * (this.setor - 1));
    const a = rad(ang);
    const t = new Projetil(x, y, Math.cos(a) * vel, Math.sin(a) * vel, 1, raio, REC.orbs[cor], false, "orb");
    t.guiado = guiado; this.tirosIni.push(t);
  }
  spawnInimigo(tipo, x = null, y = -50, amp = null, elite = false) {
    if (x === null) x = rand(80, LARGURA - 80);
    const e = new Inimigo(tipo, x, y, this.setor, amp, elite);
    this.inimigos.push(e); return e;
  }
  spawnAsteroide(tam = null, x = null, y = null, vx = null, vy = null, tipo = null) {
    if (tam === null) tam = escolher([3, 3, 2, 2, 1]);
    if (x === null) x = rand(60, LARGURA - 60);
    if (y === null) y = rand(-120, -50);
    if (vx === null) vx = rand(-0.8, 0.8);
    if (vy === null) vy = rand(1.6, 3.0) + 0.12 * this.setor + (3 - tam) * 0.4;
    const a = new Asteroide(tam, x, y, vx, vy, this.setor, tipo);
    this.asteroides.push(a); return a;
  }
  alvos() {
    const l = this.inimigos.filter((e) => e.vivo && e.y > -30);
    if (this.chefe && this.chefe.atingivel()) l.push(this.chefe);
    return l;
  }
  alvoProximo(x, y) {
    let m = null, md = 1e12;
    for (const e of this.alvos()) { const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < md) { m = e; md = d; } }
    if (!m) for (const a of this.asteroides) if (a.vivo && a.y > 0) { const d = (a.x - x) ** 2 + (a.y - y) ** 2; if (d < md) { m = a; md = d; } }
    return m;
  }
  ganharPontos(base, x = null, y = null) {
    const v = base * multCombo(this.combo);
    this.pontos += v;
    if (x !== null && SAVE.config.numeros !== false) this.fx.texto(x, y - 10, `+${v | 0}`, v > base ? [255, 235, 140] : [200, 210, 230], 14, 35);
  }
  // ---------- diretor ----------
  iniciarAlerta() { this.estado = "alerta"; this.timerEstado = 210; this.banner = new Banner("ALERTA", "NAVE-MÃE INIMIGA SE APROXIMANDO", VERMELHO, 200, 64); }
  sortearElite() { return this.setor >= 3 && Math.random() < Math.min(0.25, 0.04 + 0.02 * this.setor); }
  iniciarEvento() {
    this.eventoFeito = true; AUDIO.tocar("evento");
    if (Math.random() < 0.5) { this.chuva = 420; this.banner = new Banner("CHUVA DE METEOROS", "Desvie ou destrua: cada pedra vale pontos", LARANJA, 150, 48); }
    else { this.spawnInimigo("cargueiro"); this.banner = new Banner("COMBOIO INIMIGO", "Destrua o cargueiro antes que ele escape!", VERDE, 150, 48); }
  }
  eventoSpawn() {
    const s = this.setor;
    const op = [["aster", 30], ["aster_grupo", 10], ["caca", 22], ["formacao", 14]];
    if (s >= 2 || this.frame > 60 * 35) op.push(["kamikaze", 10], ["atirador", 9]);
    if (s >= 3 || this.frame > 60 * 80) op.push(["tanque", 5 + s]);
    if (s >= 2) op.push(["minador", 6]);
    let r = Math.random() * op.reduce((a, b) => a + b[1], 0), ev = op[0][0];
    for (const [n, p] of op) { r -= p; if (r <= 0) { ev = n; break; } }
    if (ev === "aster") this.spawnAsteroide();
    else if (ev === "aster_grupo") { const x = rand(150, LARGURA - 150); for (let i = 0, n = randInt(3, 5); i < n; i++) this.spawnAsteroide(escolher([1, 2]), x + rand(-120, 120), -60 - i * 40); }
    else if (ev === "caca") this.spawnInimigo("caca", null, -50, null, this.sortearElite());
    else if (ev === "formacao") {
      const x = rand(220, LARGURA - 220);
      if (Math.random() < 0.5) for (let i = -2; i <= 2; i++) this.spawnInimigo("caca", x + i * 55, -50 - Math.abs(i) * 40, 0);
      else { const amp = rand(80, 180); for (let i = 0; i < 5; i++) this.fila.push([i * 14, () => this.spawnInimigo("caca", x, -50, amp)]); }
    } else if (ev === "kamikaze") { for (let i = 0, n = randInt(2, 3); i < n; i++) this.fila.push([i * 20, () => this.spawnInimigo("kamikaze")]); }
    else if (ev === "atirador") this.spawnInimigo("atirador", null, -50, null, this.sortearElite());
    else if (ev === "tanque") this.spawnInimigo("tanque", rand(150, LARGURA - 150), -70, null, this.sortearElite());
    else if (ev === "minador") this.spawnInimigo("minador");
  }
  atualizarDiretor() {
    if (this.estado === "jogando") {
      if (this.modo === 0) {
        this.spawnTimer--;
        if (this.spawnTimer <= 0 && this.inimigos.length + this.asteroides.length < 7 + this.setor) {
          this.eventoSpawn(); this.spawnTimer = Math.max(38, 100 - 6 * this.setor) + randInt(-15, 15);
        }
        if (!this.eventoFeito && this.progresso >= this.meta * 0.5) this.iniciarEvento();
        if (this.progresso >= this.meta) this.iniciarAlerta();
        if (Math.random() < 0.0012) this.itens.push(new Item(itemAleatorio(), rand(60, LARGURA - 60), -30, 0, 1));
      }
    } else if (this.estado === "alerta") {
      this.timerEstado--;
      if ([200, 140, 80].includes(this.timerEstado)) AUDIO.tocar("alerta");
      if (this.timerEstado === 120) AUDIO.tocarMusica("chefe");
      if (this.timerEstado <= 0 && (this.inimigos.length === 0 || this.timerEstado < -240)) {
        this.chefe = new Chefe(this.nivelChefe); this.danoNoChefe = false; this.estado = "chefe"; this.tSuprimento = 0; AUDIO.tocarMusica("chefe");
      }
    } else if (this.estado === "chefe") {
      if (++this.tSuprimento >= 600) { this.tSuprimento = 0; this.itens.push(new Item(escolher(["energia", "energia", "arma", "escudo", "bomba"]), rand(100, LARGURA - 100), -30, 0, 1)); }
    } else if (this.estado === "vitoria") {
      this.timerEstado--;
      if (this.timerEstado === 60) for (const it of this.itens) it.atraido = true;
      if (this.timerEstado <= 0 && !this.pedirPosChefe) this.pedirPosChefe = true;
    } else if (this.estado === "morte") {
      if (--this.timerEstado <= 0) this.fim = true;
    }
  }
  proximoSetor() { // chamado depois das telas de aprimoramento e loja
    this.pedirPosChefe = false; this.perkFeito = false; this.setor++; this.nivelChefe++; this.eventoFeito = false; this.chuva = 0;
    maxStat("setor_max", this.setor); this.progresso = 0; this.meta = this.calcMeta();
    this.fundo.definirSetor(this.setor); this.fundo.warp = 150;
    this.jog.energia = Math.min(100, this.jog.energia + 40); this.jog.inv = Math.max(this.jog.inv, 120);
    this.itens = []; this.tirosIni = [];
    this.banner = new Banner(`SETOR ${this.setor}`, nomeSetor(this.setor), CIANO, 170);
    AUDIO.tocar("warp", 0.8);
    if (this.modo === 1) { this.iniciarAlerta(); this.timerEstado = 260; }
    else { this.estado = "jogando"; this.spawnTimer = 200; AUDIO.tocarMusica("jogo"); }
  }
  // ---------- dano ----------
  causarDano(alvo, dano, x, y) {
    const j = this.jog;
    if (this.frenesi > 0) dano *= 1.3;
    if (Math.random() < j.crit) { dano *= 2; this.fx.texto(x, y - 18, "CRÍTICO!", [255, 240, 120], 15, 30); }
    alvo.hp -= dano; alvo.flash = 4;
    if (this.especialAtivo() === null) j.especial = Math.min(100, j.especial + dano * 0.35 * j.multCarga);
    if (alvo instanceof Chefe) { if (alvo.hp <= 0 && alvo.estado === "combate") this.matarChefe(alvo); return; }
    if (alvo.hp <= 0 && !alvo.morto) {
      alvo.morto = true; alvo.vivo = false;
      if (alvo instanceof Asteroide) this.destruirAsteroide(alvo); else this.destruirInimigo(alvo);
    }
  }
  registrarAbate(x, y, base, peso) {
    this.combo++; this.comboTimer = 150;
    if (this.combo > this.comboMax) { this.comboMax = this.combo; maxStat("combo_max", this.combo); }
    if (this.combo >= this.proxFrenesi) { this.proxFrenesi = (Math.floor(this.combo / 50) + 1) * 50; this.ativarFrenesi(); }
    this.ganharPontos(base, x, y);
    if (this.estado === "jogando") this.progresso += peso;
    if (this.especialAtivo() === null) this.jog.especial = Math.min(100, this.jog.especial + 2 * this.jog.multCarga);
  }
  ativarFrenesi() {
    this.frenesi = 480; AUDIO.tocar("frenesi"); tremer(6);
    const j = this.jog; this.fx.anel(j.x, j.y, 260, AMARELO, 5, 28); this.fx.flash(j.x, j.y, 160, [255, 220, 120], 16);
    this.banner = new Banner("FRENESI!", `COMBO ${this.combo}  ·  +30% DE DANO`, AMARELO, 110, 52);
  }
  soltarDrops(x, y, cristais, chanceItem, chanceCelula = 0.12) {
    for (let i = 0; i < cristais; i++) this.itens.push(new Item("cristal", x + rand(-10, 10), y + rand(-10, 10)));
    if (Math.random() < chanceCelula) this.itens.push(new Item("celula", x, y));
    if (Math.random() < chanceItem * this.jog.sorte) this.itens.push(new Item(itemAleatorio(), x, y, rand(-1, 1), -2));
    if (this.itens.length > 120) this.itens.splice(0, this.itens.length - 120);
  }
  explodirMina(m) {
    m.vivo = false; m.morto = true; this.fx.explosao(m.x, m.y, 0.7, [255, 80, 120]); AUDIO.tocar("explosao", 0.5, 50);
    const k = 8 + Math.min(6, this.setor >> 1), off = rand(0, 360);
    for (let i = 0; i < k; i++) this.tiroInimigo(m.x, m.y, off + 360 * i / k, 3.2, "rosa", 7);
  }
  destruirInimigo(e) {
    const esc = ({ tanque: 1.6, cargueiro: 2.2, mina: 0.6 }[e.tipo] || 1) * (e.elite ? 1.25 : 1);
    const cor = e.tipo === "cargueiro" ? [120, 255, 160] : e.elite ? [255, 200, 80] : [255, 120, 60];
    this.fx.explosao(e.x, e.y, esc, cor);
    AUDIO.tocar(e.tipo === "cargueiro" ? "explosao_g" : "explosao", 0.7, 35);
    tremer(e.tipo === "tanque" || e.elite ? 5 : e.tipo === "cargueiro" ? 9 : 2.5);
    if (e.tipo === "tanque" || e.tipo === "cargueiro" || e.elite) this.congelar = Math.max(this.congelar, 3);
    if (e.tipo !== "mina") { this.abates++; somarStat("abates"); }
    this.registrarAbate(e.x, e.y, e.pontos, e.peso);
    if (e.tipo === "cargueiro") {
      for (let i = 0; i < 3; i++) this.itens.push(new Item(itemAleatorio(), e.x + rand(-30, 30), e.y, rand(-3, 3), -3));
      for (let i = 0; i < 6; i++) this.itens.push(new Item("cristal_g", e.x + rand(-30, 30), e.y, rand(-4, 4), rand(-5, -1)));
      this.fx.texto(e.x, e.y - 40, "SUPRIMENTOS!", VERDE, 24, 80); AUDIO.tocar("item_raro"); return;
    }
    if (e.elite) { this.itens.push(new Item(itemAleatorio(), e.x, e.y, rand(-1, 1), -2)); this.fx.texto(e.x, e.y - 30, "ELITE!", [255, 215, 80], 18, 50); AUDIO.tocar("elite", 0.8); }
    this.soltarDrops(e.x, e.y, randInt(e.cred, e.cred + 1), e.tipo !== "tanque" ? 0.07 : 0.4);
  }
  destruirAsteroide(a) {
    this.fx.explosao(a.x, a.y, 0.6 + 0.25 * a.tam, a.cor); AUDIO.tocar("explosao", 0.5, 35);
    this.asteroidesDest++; somarStat("asteroides"); this.registrarAbate(a.x, a.y, a.pontos, a.peso);
    if (a.tam > 1) for (const l of [-1, 1]) {
      const ang = Math.atan2(a.vy, a.vx) + l * rand(0.4, 0.8), v = Math.hypot(a.vx, a.vy) * 1.15;
      this.spawnAsteroide(a.tam - 1, a.x + l * 8, a.y, Math.cos(ang) * v, Math.sin(ang) * v, a.tipo);
    }
    this.soltarDrops(a.x, a.y, Math.random() < 0.3 ? 1 : 0, a.tam === 3 ? 0.04 : 0, 0.06);
  }
  matarChefe(c) {
    c.estado = "morrendo"; c.morteT = 0; c.lasers = []; c.feixe = null; c.barragem = 0;
    this.congelar = Math.max(this.congelar, 10); AUDIO.tocar("explosao_g"); tremer(10);
    for (const t of this.tirosIni) this.fx.brilho(t.x, t.y, [255, 220, 120], 4, 14);
    this.tirosIni = [];
  }
  finalizarChefe(c) {
    this.fx.explosao(c.x, c.y, 4, c.cor); this.fx.flash(c.x, c.y, 320, [255, 230, 255], 22);
    this.fx.anel(c.x, c.y, 700, misturar(c.cor, BRANCO, 0.5), 6, 40);
    AUDIO.tocar("explosao_g"); tremer(22); this.congelar = Math.max(this.congelar, 14);
    this.chefes++; SAVE.chefes_derrotados = (SAVE.chefes_derrotados | 0) + 1;
    if (!this.danoNoChefe) { somarStat("chefes_sem_dano"); this.fx.texto(c.x, c.y + 70, "SEM DANO!  +300", AMARELO, 22, 90); this.pontos += 300; }
    if (this.modo === 1) maxStat("boss_rush_max", this.chefes);
    this.combo += 5; this.comboTimer = 150;
    this.ganharPontos(500 + 150 * (c.nivel - 1), c.x, c.y);
    for (let i = 0; i < 12 + 2 * c.nivel; i++) this.itens.push(new Item("cristal", c.x + rand(-50, 50), c.y + rand(-40, 40), rand(-4, 4), rand(-5, 0)));
    for (let i = 0; i < 4 + (c.nivel >> 1); i++) this.itens.push(new Item("cristal_g", c.x + rand(-40, 40), c.y, rand(-4, 4), rand(-5, -1)));
    for (let i = 0; i < 2; i++) this.itens.push(new Item(itemAleatorio(), c.x + rand(-40, 40), c.y, rand(-2, 2), -3));
    this.chefe = null; this.estado = "vitoria"; this.timerEstado = 200;
    this.banner = new Banner("SETOR CONCLUÍDO", c.nome + " DESTRUÍDO", AMARELO, 180);
    this.conquistasPartida.push(...verificarConquistas());
  }
  mudancaFase(c) {
    AUDIO.tocar("fase"); tremer(10); this.congelar = Math.max(this.congelar, 8); c.feixe = null; c.barragem = 0;
    this.fx.anel(c.x, c.y, 380, [255, 80, 120], 6, 30);
    for (const t of this.tirosIni) this.fx.brilho(t.x, t.y, [255, 200, 120], 4, 12);
    this.tirosIni = [];
    this.banner = new Banner(c.fase === 2 ? "FASE 2" : "FÚRIA", c.nome, [255, 90, 120], 110, 48);
  }
  danoJogador() {
    const j = this.jog;
    if (j.invulneravel() || this.fortaleza > 0 || this.estado === "morte" || j.morto) return;
    if (this.chefe) this.danoNoChefe = true;
    if (j.escudo) { j.escudo = false; j.inv = 70; AUDIO.tocar("escudo"); this.fx.anel(j.x, j.y, 90, CIANO, 4, 20); this.limparTirosPerto(130); return; }
    j.vidas--; this.combo = 0; this.proxFrenesi = 50; this.frenesi = 0; this.congelar = Math.max(this.congelar, 6);
    j.nivelArma = Math.max(1, j.nivelArma - 1); j.inv = 150;
    AUDIO.tocar("dano"); tremer(14); this.vinhetaDano = 30;
    if (navigator.vibrate && TOQUE.ativo) try { navigator.vibrate(60); } catch (e) {}
    this.fx.explosao(j.x, j.y, 1, [255, 90, 60]); this.limparTirosPerto(170);
    if (j.vidas <= 0) {
      j.vidas = 0; j.morto = true; this.estado = "morte"; this.timerEstado = 150;
      this.fx.explosao(j.x, j.y, 3, j.cfg.cor); this.fx.flash(j.x, j.y, 260, BRANCO, 25); AUDIO.tocar("explosao_g"); tremer(24);
    }
  }
  limparTirosPerto(r) {
    const j = this.jog;
    for (const t of this.tirosIni) if ((t.x - j.x) ** 2 + (t.y - j.y) ** 2 < r * r) { t.vivo = false; this.fx.brilho(t.x, t.y, [180, 220, 255], 4, 10); }
  }
  // ---------- ações ----------
  atirar() {
    const j = this.jog, sc = this.sobrecarga > 0, dano = j.multDano * this.multSetor(), perf = j.perfurante || sc, fr = this.frenesi > 0;
    for (const [dx, ang] of PADROES_ARMA[j.nivelArma]) {
      const a = rad(-90 + ang);
      this.tiros.push(new Projetil(j.x + dx, j.y - j.h * 0.4, Math.cos(a) * 15, Math.sin(a) * 15, dano, fr ? 8 : 6,
        fr ? REC.laserFrenesi : REC.lasers[j.idx], perf, "laser", true, 400, rad(ang)));
    }
    for (const [dx, dy] of j.posDrones()) this.tiros.push(new Projetil(dx, dy - 10, 0, -14, dano * 0.7, 5, REC.droneLaser, perf));
    this.fx.brilho(j.x, j.y - j.h * 0.45, j.cfg.cor, 9, 5);
    if (++this.somLaser % (sc ? 2 : 1) === 0) AUDIO.tocar(j.idx % 2 === 0 ? "laser" : "laser2", 0.55, 45);
    j.cooldown = j.cadFrames(sc);
  }
  lancarMissil(x, y, ang, dano) {
    const a = rad(ang);
    this.tiros.push(new Projetil(x, y, Math.cos(a) * 5, Math.sin(a) * 5, dano, 9, REC.missil, false, "missil", false, 200));
  }
  usarBomba() {
    const j = this.jog;
    if (j.bombas <= 0 || j.morto) { AUDIO.tocar("erro"); return; }
    j.bombas--; somarStat("bombas_usadas"); AUDIO.tocar("bomba"); tremer(18);
    this.fx.flash(j.x, j.y, 300, [255, 200, 120], 20); this.fx.anel(j.x, j.y, 900, [255, 160, 60], 8, 35);
    for (const t of this.tirosIni) this.fx.brilho(t.x, t.y, [255, 200, 120], 5, 14);
    this.tirosIni = [];
    const dano = 22 * this.multSetor() * j.multDano;
    for (const e of [...this.inimigos, ...this.asteroides]) if (e.vivo && e.y > -40) this.causarDano(e, dano, e.x, e.y);
    if (this.chefe && this.chefe.atingivel()) { this.causarDano(this.chefe, dano * 1.6, this.chefe.x, this.chefe.y); this.fx.texto(this.chefe.x, this.chefe.y + 60, `-${dano * 1.6 | 0}`, LARANJA, 24, 60); }
    j.inv = Math.max(j.inv, 60);
  }
  esquivar(dx, dy) {
    const j = this.jog;
    if (j.dashCd > 0 || j.dashT > 0 || j.morto) return;
    if (dx === 0 && dy === 0) dy = -1;
    const n = Math.hypot(dx, dy);
    j.dashDx = dx / n; j.dashDy = dy / n; j.dashT = 10; j.dashCd = j.dashCdMax; j.inv = Math.max(j.inv, 16);
    somarStat("esquivas"); AUDIO.tocar("dash", 0.8); this.fx.brilhos(j.x, j.y, j.corRastro, 8, 2.5, 7, 18);
  }
  especialAtivo() {
    if (this.sobrecarga > 0) return "sobrecarga";
    if (this.raioSolar > 0) return "raio";
    if (this.buraco && this.buraco.ativo()) return "buraco";
    if (this.tempoLento > 0) return "tempo";
    if (this.drones > 0) return "drones";
    if (this.fortaleza > 0) return "fortaleza";
    if (this.misseisFila > 0) return "misseis";
    if (this.tempestade.length) return "tempestade";
    if (this.nova) return "nova";
    return null;
  }
  fracEspecialAtivo() {
    if (this.sobrecarga > 0) return this.sobrecarga / 360;
    if (this.raioSolar > 0) return this.raioSolar / 210;
    if (this.buraco) return 1 - this.buraco.t / this.buraco.dur;
    if (this.tempoLento > 0) return this.tempoLento / 420;
    if (this.drones > 0) return this.drones / 600;
    if (this.fortaleza > 0) return this.fortaleza / 420;
    if (this.misseisFila > 0) return this.misseisFila / 18;
    if (this.tempestade.length) return this.tempestade.length / 3;
    return 0;
  }
  usarEspecial() {
    const j = this.jog;
    if (j.morto || j.especial < 100 || this.especialAtivo() !== null) { if (j.especial < 100) AUDIO.tocar("erro", 0.6, 150); return; }
    j.especial = 0; this.especiaisUsados++; somarStat("especiais"); AUDIO.tocar("especial"); tremer(8);
    const cor = j.cfg.cor;
    this.fx.flash(j.x, j.y, 140, cor, 18); this.fx.anel(j.x, j.y, 200, cor, 5, 25); this.fx.texto(j.x, j.y - 60, j.cfg.esp_nome, cor, 22, 70);
    switch (j.cfg.esp) {
      case "sobrecarga": this.sobrecarga = 360; break;
      case "misseis": this.misseisFila = 18; break;
      case "tempo": this.tempoLento = 420; break;
      case "raio": this.raioSolar = 210; break;
      case "buraco": this.buraco = new BuracoNegro(j.x, Math.max(150, j.y - 280)); break;
      case "tempestade": this.tempestade = [0, 14, 28]; break;
      case "drones": this.drones = 600; break;
      case "fortaleza": this.fortaleza = 420; break;
      case "nova": {
        this.nova = [j.x, j.y, 0];
        const dano = 34 * this.multSetor() * j.multDano;
        for (const t of this.tirosIni) this.fx.brilho(t.x, t.y, [220, 255, 160], 5, 16);
        this.tirosIni = [];
        for (const e of [...this.inimigos, ...this.asteroides]) if (e.vivo) this.causarDano(e, dano, e.x, e.y);
        if (this.chefe && this.chefe.atingivel()) { this.causarDano(this.chefe, dano * 1.4, this.chefe.x, this.chefe.y); this.fx.texto(this.chefe.x, this.chefe.y + 60, `-${dano * 1.4 | 0}`, [220, 255, 160], 26, 70); }
        j.inv = Math.max(j.inv, 90); tremer(20);
      }
    }
  }
  posDronesEspecial() {
    const j = this.jog;
    return [0, 1, 2, 3].map((k) => [j.x + Math.cos(this.frame * 0.06 + k * Math.PI / 2) * 66, j.y + Math.sin(this.frame * 0.06 + k * Math.PI / 2) * 66]);
  }
  atualizarEspeciais() {
    const j = this.jog;
    if (this.sobrecarga > 0) this.sobrecarga--;
    if (this.tempoLento > 0) this.tempoLento--;
    if (this.fortaleza > 0) {
      this.fortaleza--;
      for (const t of this.tirosIni) if ((t.x - j.x) ** 2 + (t.y - j.y) ** 2 < 72 * 72) {
        t.vivo = false;
        const ang = Math.atan2(-Math.abs(t.vy) - 3, -t.vx * 0.5);
        this.tiros.push(new Projetil(t.x, t.y, Math.cos(ang) * 12, Math.sin(ang) * 12, 3 * j.multDano * this.multSetor(), 6, REC.refletido, true, "laser", true, 400, ang + Math.PI / 2));
        this.fx.brilho(t.x, t.y, CIANO, 6, 10);
      }
    }
    if (this.misseisFila > 0 && --this.tMisseisFila <= 0) {
      const l = this.misseisFila % 2 ? -1 : 1;
      this.lancarMissil(j.x + l * 20, j.y, -90 + l * rand(35, 80), 4.5 * j.multDano * this.multSetor());
      AUDIO.tocar("missil", 0.7, 40); this.misseisFila--; this.tMisseisFila = 3;
    }
    if (this.tempestade.length) {
      this.tempestade = this.tempestade.map((t) => t - 1);
      while (this.tempestade.length && this.tempestade[0] <= 0) {
        const onda = 3 - this.tempestade.length; this.tempestade.shift();
        const lam = REC.lamina(j.cfg.cor);
        for (let i = 0; i < 24; i++) {
          const ang = i * 15 + onda * 7.5, a = rad(ang);
          this.tiros.push(new Projetil(j.x, j.y, Math.cos(a) * 9, Math.sin(a) * 9, 3.5 * j.multDano * this.multSetor(), 12, lam, true, "lamina", true, 160, a + Math.PI / 2));
        }
        AUDIO.tocar("dash", 1);
      }
    }
    if (this.drones > 0) {
      this.drones--;
      if (this.drones % 14 === 0) for (const [dx, dy] of this.posDronesEspecial()) {
        const alvo = this.alvoProximo(dx, dy), a = alvo ? Math.atan2(alvo.y - dy, alvo.x - dx) : -Math.PI / 2;
        this.tiros.push(new Projetil(dx, dy, Math.cos(a) * 13, Math.sin(a) * 13, 0.9 * j.multDano * this.multSetor(), 5, REC.droneLaser, false, "laser", true, 400, a + Math.PI / 2));
      }
    }
    if (this.raioSolar > 0) {
      this.raioSolar--;
      const dano = 0.45 * j.multDano * this.multSetor();
      for (const e of [...this.inimigos, ...this.asteroides]) if (e.vivo && Math.abs(e.x - j.x) < 30 + e.raio && e.y < j.y) {
        this.causarDano(e, dano, e.x, e.y);
        if (this.frame % 4 === 0) this.fx.faiscas(e.x, e.y + e.raio * 0.5, [255, 220, 120], 2, 5, 12);
      }
      const c = this.chefe;
      if (c && c.atingivel() && Math.abs(c.x - j.x) < c.a + 30) { this.causarDano(c, dano, c.x, c.y); if (this.frame % 3 === 0) this.fx.faiscas(j.x, c.y + c.b * 0.6, [255, 220, 120], 3, 6, 14); }
      for (const t of this.tirosIni) if (Math.abs(t.x - j.x) < 30 && t.y < j.y) t.vivo = false;
      if (this.frame % 10 === 0) tremer(2.5);
    }
    if (this.buraco) {
      const b = this.buraco; b.t++;
      const f = b.forca();
      if (f > 0) {
        for (const e of [...this.inimigos, ...this.asteroides]) {
          if (!e.vivo) continue;
          const dx = b.x - e.x, dy = b.y - e.y, d = Math.hypot(dx, dy) || 1;
          if (d < b.raio) {
            const pux = (2.4 * (1 - d / b.raio) + 0.6) * f;
            e.x += dx / d * pux; e.y += dy / d * pux;
            if (e instanceof Inimigo) e.x0 += dx / d * pux;
            if (d < 75) this.causarDano(e, 0.4 * j.multDano * this.multSetor() * f, e.x, e.y);
          }
        }
        for (const t of this.tirosIni) {
          const dx = b.x - t.x, dy = b.y - t.y, d = Math.hypot(dx, dy) || 1;
          if (d < 230) { t.vx += dx / d * 0.9 * f; t.vy += dy / d * 0.9 * f; }
          if (d < 30) t.vivo = false;
        }
        const c = this.chefe;
        if (c && c.atingivel() && Math.hypot(c.x - b.x, c.y - b.y) < 170) this.causarDano(c, 0.3 * j.multDano * this.multSetor() * f, c.x, c.y);
      }
      if (!b.ativo()) { this.fx.anel(b.x, b.y, 160, [200, 140, 255], 4, 20); this.buraco = null; }
    }
    if (this.nova) { this.nova[2] += 32; if (this.nova[2] > 1500) this.nova = null; }
    if (j.misseisLvl && !j.morto && ++j.tMisseis >= Math.max(45, 120 - 25 * j.misseisLvl)) {
      j.tMisseis = 0;
      if (this.alvos().length || this.asteroides.length) for (let k = 0; k < j.misseisLvl; k++) { const l = k % 2 === 0 ? -1 : 1; this.lancarMissil(j.x + l * 18, j.y, -90 + l * 50, 2.5 * j.multDano * this.multSetor()); }
    }
    if (j.escudoGen && !j.escudo && !j.morto && ++j.tEscudo >= 1500 / j.escudoGen) {
      j.tEscudo = 0; j.escudo = true; AUDIO.tocar("escudo", 0.7); this.fx.anel(j.x, j.y, 60, CIANO, 3, 18);
    }
  }
  coletar(it) {
    const j = this.jog, t = it.tipo;
    if (t === "cristal") { this.creditos += 2; AUDIO.tocar("moeda", 0.6, 40); return; }
    if (t === "cristal_g") { this.creditos += 10; AUDIO.tocar("moeda", 0.9, 40); return; }
    if (t === "celula") { j.energia = Math.min(100, j.energia + 8); AUDIO.tocar("moeda", 0.4, 60); return; }
    let [cor, , rot] = ITENS[t];
    AUDIO.tocar("powerup");
    if (t === "arma") { if (j.nivelArma < 6) { j.nivelArma++; rot = `ARMA NV ${j.nivelArma}`; } else { this.ganharPontos(100); rot = "ARMA MÁX  +100"; } }
    else if (t === "escudo") j.escudo = true;
    else if (t === "vida") { if (j.vidas < j.vidasMax) { j.vidas++; AUDIO.tocar("vida"); } else { this.ganharPontos(150); rot = "VIDA CHEIA  +150"; } }
    else if (t === "energia") j.energia = Math.min(100, j.energia + 35);
    else if (t === "bomba") j.bombas = Math.min(9, j.bombas + 1);
    else if (t === "resgate") { this.ganharPontos(150); j.energia = Math.min(100, j.energia + 20); this.creditos += 6; rot = "RESGATE  +150"; }
    this.fx.texto(it.x, it.y - 20, rot, cor, 17, 55); this.fx.anel(it.x, it.y, 45, cor, 3, 15);
  }
  // ---------- atualização ----------
  atualizarJogador() {
    const j = this.jog;
    if (j.morto) return;
    let dx = (ENTRADA.tecla(...K_DIR) ? 1 : 0) - (ENTRADA.tecla(...K_ESQ) ? 1 : 0);
    let dy = (ENTRADA.tecla(...K_BAIXO) ? 1 : 0) - (ENTRADA.tecla(...K_CIMA) ? 1 : 0);
    this.dir = [dx, dy];
    if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
    let [tdx, tdy] = TOQUE.ativo ? TOQUE.pegarDelta() : [0, 0];
    if (j.dashT > 0) {
      j.dashT--; j.x += j.dashDx * 19; j.y += j.dashDy * 19; j.rastros.push([j.x, j.y, 12]); j.vx = j.dashDx * j.vel; j.vy = j.dashDy * j.vel;
    } else if (tdx || tdy) {
      const lim = 48, cx = clamp(tdx, -lim, lim), cy = clamp(tdy, -lim, lim);
      TOQUE.delta[0] += tdx - cx; TOQUE.delta[1] += tdy - cy;
      j.x += cx; j.y += cy; j.vx += (cx - j.vx) * 0.5; j.vy += (cy - j.vy) * 0.5;
    } else {
      j.vx += (dx * j.vel - j.vx) * 0.35; j.vy += (dy * j.vel - j.vy) * 0.35; j.x += j.vx; j.y += j.vy;
    }
    j.x = clamp(j.x, 32, LARGURA - 32); j.y = clamp(j.y, ALTURA * 0.22, ALTURA - 40);
    j.inclinacao += (clamp(-j.vx * 1.4, -12, 12) - j.inclinacao) * 0.2;
    for (const r of j.rastros) r[2]--;
    j.rastros = j.rastros.filter((r) => r[2] > 0);
    if (j.dashCd > 0) j.dashCd--;
    if (j.inv > 0) j.inv--;
    if (Math.random() < 0.85) this.fx.brilho(j.x + rand(-6, 6), j.y + j.h * 0.45, j.corRastro, randInt(4, 7), 14, rand(-0.3, 0.3), rand(2.5, 4));
    if (this.estado !== "vitoria") j.energia -= j.dreno;
    j.energia = Math.min(100, j.energia + 0.012 * j.regen);
    if (j.energia <= 0) { j.energia = 0; this.fx.texto(j.x, j.y - 50, "PANE NO REATOR!", VERMELHO, 20, 70); j.inv = 0; j.escudo = false; this.danoJogador(); j.energia = 60; }
    if (j.energia < 20) { if (++this.alertaEnergia % 70 === 1) AUDIO.tocar("erro", 0.5); } else this.alertaEnergia = 0;
    const atirando = ENTRADA.tecla("Space", "KeyJ") || SAVE.config.auto_tiro || TOQUE.ativo;
    if (j.cooldown > 0) j.cooldown--;
    if (atirando && j.cooldown <= 0) this.atirar();
  }
  atualizar() {
    this.frame++;
    const ts = this.ts(), j = this.jog;
    if (this.estado !== "morte") this.atualizarJogador();
    this.atualizarEspeciais();
    this.atualizarDiretor();
    for (const f of this.fila) f[0]--;
    const prontos = this.fila.filter((f) => f[0] <= 0);
    this.fila = this.fila.filter((f) => f[0] > 0);
    for (const f of prontos) f[1]();
    for (const e of this.inimigos) e.atualizar(this, ts);
    for (const a of this.asteroides) a.atualizar(this, ts);
    const c = this.chefe;
    if (c) { c.atualizar(this, ts); if (c.estado === "morrendo" && c.morteT >= 120) this.finalizarChefe(c); }
    for (const t of this.tiros) {
      t.t++;
      if (t.tipo === "missil") {
        if (t.t > 8) {
          const alvo = this.alvoProximo(t.x, t.y);
          let at = Math.atan2(t.vy, t.vx);
          const des = alvo ? Math.atan2(alvo.y - t.y, alvo.x - t.x) : -Math.PI / 2;
          const d = ((des - at + Math.PI) % TAU + TAU) % TAU - Math.PI;
          at += clamp(d, -0.14, 0.14);
          const v = Math.min(13, Math.hypot(t.vx, t.vy) + 0.45);
          t.vx = Math.cos(at) * v; t.vy = Math.sin(at) * v;
        }
        this.fx.brilho(t.x - t.vx * 0.8, t.y - t.vy * 0.8, [255, 160, 60], 5, 9);
      }
      t.x += t.vx; t.y += t.vy;
      if (t.fora() || --t.vida <= 0) t.vivo = false;
    }
    for (const t of this.tirosIni) {
      if (t.guiado > 0 && !j.morto) {
        t.guiado -= ts;
        let at = Math.atan2(t.vy, t.vx);
        const alvo = Math.atan2(j.y - t.y, j.x - t.x), d = ((alvo - at + Math.PI) % TAU + TAU) % TAU - Math.PI;
        at += clamp(d, -0.035 * ts, 0.035 * ts);
        const v = Math.hypot(t.vx, t.vy); t.vx = Math.cos(at) * v; t.vy = Math.sin(at) * v;
        if (this.frame % 3 === 0) this.fx.brilho(t.x, t.y, [255, 90, 200], 5, 10);
      }
      t.x += t.vx * ts; t.y += t.vy * ts;
      if (t.fora()) t.vivo = false;
    }
    if (this.chuva > 0) {
      this.chuva--;
      if (this.chuva % 9 === 0) {
        const l = Math.floor(this.chuva / 140) % 2 === 0 ? 1 : -1;
        const x = l > 0 ? rand(-100, LARGURA * 0.6) : rand(LARGURA * 0.4, LARGURA + 100);
        this.spawnAsteroide(escolher([1, 1, 2]), x, -50, l * rand(2, 3.2), rand(4.5, 6.5));
      }
    }
    if (this.frenesi > 0) {
      this.frenesi--; this.comboTimer = Math.max(this.comboTimer, 150);
      if (this.frame % 3 === 0) this.fx.brilho(j.x + rand(-20, 20), j.y + rand(-20, 20), [255, 200, 60], 5, 16, 0, -1.5);
    }
    this.colisoes();
    for (const it of this.itens) {
      it.atualizar(this);
      if (it.vivo && !j.morto && (it.x - j.x) ** 2 + (it.y - j.y) ** 2 < (26 + it.raio) ** 2) { it.vivo = false; this.coletar(it); }
    }
    this.inimigos = this.inimigos.filter((e) => e.vivo);
    this.asteroides = this.asteroides.filter((a) => a.vivo);
    this.tiros = this.tiros.filter((t) => t.vivo);
    this.tirosIni = this.tirosIni.filter((t) => t.vivo);
    this.itens = this.itens.filter((i) => i.vivo);
    if (this.comboTimer > 0 && --this.comboTimer === 0) this.combo = 0;
    if (this.pontos >= this.proximaVida) {
      this.proximaVida += 7500;
      if (j.vidas < j.vidasMax) { j.vidas++; this.fx.texto(j.x, j.y - 50, "VIDA EXTRA!", VERDE, 22, 80); }
      else { j.bombas = Math.min(9, j.bombas + 1); this.fx.texto(j.x, j.y - 50, "BOMBA EXTRA!", LARANJA, 22, 80); }
      AUDIO.tocar("vida");
    }
    this.pontosExib += (this.pontos - this.pontosExib) * 0.15;
    if (this.vinhetaDano > 0) this.vinhetaDano--;
    if (this.dica > 0) this.dica--;
    if (this.banner) this.banner.passo();
    this.fx.atualizar();
    this.fundo.atualizar(ts);
    if (this.frame % 60 === 0) {
      if (this.pontos > SAVE.recorde) SAVE.recorde = this.pontos | 0;
      maxStat("setor_max", this.setor); maxStat("perks_max", j.totalPerks());
      this.conquistasPartida.push(...verificarConquistas());
    }
  }
  colisoes() {
    const j = this.jog, alvos = [...this.inimigos.filter((e) => e.vivo), ...this.asteroides.filter((a) => a.vivo)], c = this.chefe;
    for (const t of this.tiros) {
      if (!t.vivo) continue;
      for (const a of alvos) {
        if (!a.vivo) continue;
        const rr = a.raio + t.raio, dx = a.x - t.x;
        if (dx > rr || dx < -rr) continue;
        const dy = a.y - t.y;
        if (dx * dx + dy * dy < rr * rr) {
          if (t.alvos) { if (t.alvos.has(a)) continue; t.alvos.add(a); } else t.vivo = false;
          this.causarDano(a, t.dano, t.x, t.y); AUDIO.tocar("hit", 0.5, 30);
          this.fx.faiscas(t.x, t.y, a instanceof Asteroide ? a.cor : [255, 200, 150], 2, 4, 10);
          if (t.tipo === "missil") this.fx.explosao(t.x, t.y, 0.5, [255, 160, 60]);
          if (!t.vivo) break;
        }
      }
      if (t.vivo && c && c.atingivel() && c.contem(t.x, t.y, t.raio)) {
        if (t.alvos) { if (!t.alvos.has(c)) { t.alvos.add(c); this.causarDano(c, t.dano, t.x, t.y); } }
        else { t.vivo = false; this.causarDano(c, t.dano, t.x, t.y); }
        this.fx.faiscas(t.x, t.y, [255, 220, 150], 2, 4, 10); AUDIO.tocar("hit", 0.4, 40);
        if (t.tipo === "missil") this.fx.explosao(t.x, t.y, 0.5, [255, 160, 60]);
      } else if (t.vivo && c && c.estado === "combate" && c.inv > 0 && c.contem(t.x, t.y, t.raio)) {
        t.vivo = false; this.fx.brilho(t.x, t.y, [180, 180, 255], 5, 8);
      }
    }
    if (j.morto) return;
    const rj = j.raio;
    for (const t of this.tirosIni) {
      if (!t.vivo) continue;
      const rr = rj + t.raio * 0.8, dx = t.x - j.x, dy = t.y - j.y, d2 = dx * dx + dy * dy;
      if (d2 < rr * rr) { if (j.invulneravel() || this.fortaleza > 0) continue; t.vivo = false; this.danoJogador(); }
      else if (!t.raspou && d2 < (rr + 30) ** 2) {
        t.raspou = true; this.raspoes++; this.pontos += 6 * multCombo(this.combo);
        if (this.especialAtivo() === null) j.especial = Math.min(100, j.especial + 1.1 * j.multCarga);
        this.fx.brilhos((t.x + j.x) / 2, (t.y + j.y) / 2, [180, 230, 255], 2, 1.5, 4, 12);
        AUDIO.tocar("graze", 0.45, 70);
      }
    }
    for (const e of this.inimigos) if (e.vivo && (e.x - j.x) ** 2 + (e.y - j.y) ** 2 < (e.raio * 0.8 + rj + 6) ** 2) {
      if (!j.invulneravel() && this.fortaleza <= 0) { this.danoJogador(); this.causarDano(e, 999, e.x, e.y); }
      else if (this.fortaleza > 0 || j.dashT > 0) this.causarDano(e, 2, e.x, e.y);
    }
    for (const a of this.asteroides) if (a.vivo && (a.x - j.x) ** 2 + (a.y - j.y) ** 2 < (a.raio * 0.85 + rj + 4) ** 2) {
      if (!j.invulneravel() && this.fortaleza <= 0) { this.danoJogador(); this.causarDano(a, 999, a.x, a.y); }
    }
    if (c && c.estado === "combate") {
      for (const [lx, aviso] of c.lasers) if (aviso <= 0 && Math.abs(lx - j.x) < 22 + rj && j.y > c.y) this.danoJogador();
      if (c.contem(j.x, j.y, rj)) this.danoJogador();
      if (c.feixe && c.feixe[2] >= c.feixe[3] + 4) {
        const [ox, oy] = c.origemFeixe(), a = rad(c.anguloFeixe()), ux = Math.cos(a), uy = Math.sin(a), px = j.x - ox, py = j.y - oy;
        if (px * ux + py * uy > 0 && Math.abs(px * uy - py * ux) < 14 + rj) this.danoJogador();
      }
    }
  }
  // ---------- salvar e continuar ----------
  salvar() {
    const o = { v: 1, em: Date.now(), modo: this.modo, idx: this.jog.idx, p: soValores(this, CAMPOS_FORA), jog: soValores(this.jog, ["rastros", "w", "h"]) };
    o.inimigos = this.inimigos.filter((e) => e.vivo).map((e) => soValores(e));
    o.asteroides = this.asteroides.filter((e) => e.vivo).map((e) => soValores(e));
    o.itens = this.itens.filter((e) => e.vivo).map((e) => soValores(e));
    o.chefe = this.chefe ? soValores(this.chefe) : null;
    return o;
  }
  static restaurar(fundo, o) {
    const p = new Partida(fundo, o.idx, o.modo, true), refaz = (Classe, d) => Object.assign(Object.create(Classe.prototype), d);
    Object.assign(p, o.p); Object.assign(p.jog, o.jog);
    p.inimigos = o.inimigos.map((d) => {
      const e = refaz(Inimigo, d);
      [e.spr, e.sprB] = e.tipo === "cargueiro" && e.vx < 0 ? REC.cargueiroEsq : REC.inimigos[e.tipo];
      return e;
    });
    p.asteroides = o.asteroides.map((d) => refaz(Asteroide, d));
    p.itens = o.itens.map((d) => refaz(Item, d));
    if (o.chefe) { p.chefe = refaz(Chefe, o.chefe); [p.chefe.spr, p.chefe.sprB] = REC.chefes[p.chefe.var]; }
    p.jog.inv = Math.max(p.jog.inv, 150); p.dica = 0; p.pedirPosChefe = false; // volta protegido por uns instantes
    fundo.definirSetor(p.setor); fundo.warp = 0;
    return p;
  }
  // ---------- movimento suave em telas de 90/120/144 Hz ----------
  marcar() {
    const m = (e) => { e._x = e.x; e._y = e.y; };
    m(this.jog); if (this.chefe) m(this.chefe);
    for (const l of [this.inimigos, this.asteroides, this.tiros, this.tirosIni, this.itens]) for (let i = 0; i < l.length; i++) m(l[i]);
  }
  desenharSuave(c, alfa) {
    if (alfa >= 0.999) { this.desenhar(c); return; }
    const guard = [], ajusta = (e) => {
      if (e._x === undefined) return;
      const dx = e.x - e._x, dy = e.y - e._y;
      if (dx * dx + dy * dy > 6400) return; // salto (teleporte): não interpola
      guard.push(e, e.x, e.y); e.x = e._x + dx * alfa; e.y = e._y + dy * alfa;
    };
    ajusta(this.jog); if (this.chefe) ajusta(this.chefe);
    for (const l of [this.inimigos, this.asteroides, this.tiros, this.tirosIni, this.itens]) for (let i = 0; i < l.length; i++) ajusta(l[i]);
    this.desenhar(c);
    for (let i = 0; i < guard.length; i += 3) { guard[i].x = guard[i + 1]; guard[i].y = guard[i + 2]; }
  }
  // ---------- desenho ----------
  desenhar(c) {
    const j = this.jog;
    this.fundo.desenhar(c);
    if (this.buraco) this.buraco.desenhar(c, this.frame);
    for (const it of this.itens) it.desenhar(c);
    for (const a of this.asteroides) a.desenhar(c);
    for (const e of this.inimigos) e.desenhar(c, this.frame);
    if (this.chefe) this.chefe.desenhar(c, this.frame);
    c.globalCompositeOperation = "lighter";
    for (const t of this.tiros) if (t.adit) t.desenhar(c);
    c.globalCompositeOperation = "source-over";
    for (const t of this.tiros) if (!t.adit) t.desenhar(c);
    if (this.raioSolar > 0 && !j.morto) {
      const f = Math.min(1, this.raioSolar / 15), base = j.y - j.h * 0.4;
      aditivo(c, () => {
        for (const [lg, cor] of [[70, [70, 40, 0]], [44, [160, 100, 20]], [22, [255, 220, 120]], [8, [255, 255, 230]]]) {
          const lw = lg * f * (0.9 + 0.1 * Math.sin(this.frame * 0.8));
          if (lw > 0) { c.fillStyle = css(cor); c.fillRect(j.x - lw / 2, 0, lw, base); }
        }
      });
      desenharGlow(c, j.x, base, 40, [255, 200, 80]);
    }
    j.desenhar(c, this);
    if (this.drones > 0 && !j.morto) for (const [dx, dy] of this.posDronesEspecial()) { desenharGlow(c, dx, dy, 14, [0, 160, 140]); diamante(c, dx, dy, 8, [0, 255, 220], BRANCO); }
    if (this.fortaleza > 0 && !j.morto) {
      const r = 72 + 3 * Math.sin(this.frame * 0.25), al = this.fortaleza < 90 && this.frame % 10 < 5, cor = al ? [120, 60, 20] : [255, 160, 60];
      desenharGlow(c, j.x, j.y, r + 10, escurecer(cor, 0.25)); circulo(c, j.x, j.y, r, cor, 3); circulo(c, j.x, j.y, r - 6, misturar(cor, BRANCO, 0.5), 1);
    }
    c.globalCompositeOperation = "lighter";
    for (const t of this.tirosIni) t.desenhar(c);
    c.globalCompositeOperation = "source-over";
    this.fx.desenhar(c);
    if (this.nova) {
      const [x, y, r] = this.nova, f = Math.max(0, 1 - r / 1500);
      circulo(c, x, y, r, escurecer([220, 255, 160], f), Math.max(2, 14 * f)); circulo(c, x, y, r * 0.92, escurecer(BRANCO, f), Math.max(1, 5 * f));
    }
    if (this.tempoLento > 0) { c.fillStyle = "rgba(40,60,140,0.18)"; c.fillRect(0, 0, LARGURA, ALTURA); }
    if (this.frenesi > 0) desenharVinheta(c, [255, 190, 40], this.frenesi > 90 || this.frame % 10 < 5 ? (60 + 40 * Math.sin(this.frame * 0.2)) / 255 : 0.08);
    if (this.vinhetaDano > 0) desenharVinheta(c, [255, 30, 40], this.vinhetaDano / 30);
    else if ((j.vidas === 1 || j.energia < 20) && !j.morto) desenharVinheta(c, [200, 20, 30], (70 + 50 * Math.sin(this.frame * 0.1)) / 255);
    if (this.estado === "alerta" && this.frame % 40 < 20) {
      c.fillStyle = "rgb(180,20,40)";
      for (const yy of [0, ALTURA - 14]) for (let k = 0; k < LARGURA + 40; k += 40) {
        const o = this.frame % 40; c.beginPath(); c.moveTo(k - o, yy); c.lineTo(k + 20 - o, yy); c.lineTo(k + 6 - o, yy + 14); c.lineTo(k - 14 - o, yy + 14); c.fill();
      }
    }
    this.desenharHud(c);
    if (TOQUE.ativo) this.desenharBotoesToque(c);
    if (this.banner && this.banner.ativo()) this.banner.desenhar(c);
    if (this.dica > 0) this.desenharDica(c);
  }
  desenharDica(c) {
    const a = Math.min(1, this.dica / 40), w = TOQUE.ativo ? 900 : 760, x = LARGURA / 2 - w / 2, y = TOQUE.ativo ? ALTURA / 2 + 60 : ALTURA - 150;
    c.globalAlpha = a; retArred(c, x, y, w, 46, 10); c.fillStyle = css(COR_PAINEL, 0.63); c.fill(); c.globalAlpha = 1;
    texto(c, dica("WASD mover  |  ESPAÇO atirar  |  SHIFT esquivar  |  E especial  |  B bomba  |  ESC pausa",
      "Arraste o dedo em qualquer lugar para mover  ·  o tiro é automático  ·  use os botões à direita"), 15, COR_TEXTO, LARGURA / 2, y + 23, "center", true, a);
  }
  desenharBotoesToque(c) {
    const j = this.jog, at = this.especialAtivo(), corE = j.cfg.cor;
    const d = {
      especial: ["ESP", at ? this.fracEspecialAtivo() : j.especial / 100, corE, j.especial >= 100 && !at],
      esquiva: [">>", j.dashCdMax ? 1 - j.dashCd / j.dashCdMax : 1, [150, 255, 220], j.dashCd <= 0],
      bomba: ["B", j.bombas > 0 ? 1 : 0, LARANJA, j.bombas > 0],
      pausa: ["II", 1, AZUL_CLARO, true],
    };
    const apertados = new Set(TOQUE.apertados.values());
    for (const [nome, [bx, by, r]] of Object.entries(Toque.BOTOES)) {
      const [rot, frac, cor, pronto] = d[nome];
      circulo(c, bx, by, r, `rgba(10,16,32,${apertados.has(nome) ? 0.6 : 0.35})`);
      circulo(c, bx, by, r, escurecer(cor, 0.45), 2);
      if (frac < 1) { c.strokeStyle = css(cor); c.lineWidth = 4; c.beginPath(); c.arc(bx, by, r, -Math.PI / 2, -Math.PI / 2 + TAU * frac); c.stroke(); }
      else {
        const pul = pronto && nome === "especial" ? 0.75 + 0.25 * Math.sin(this.frame * 0.15) : 1;
        circulo(c, bx, by, r, escurecer(cor, pul), pronto ? 4 : 2);
        if (pronto && nome === "especial") desenharGlow(c, bx, by, r * 1.3, escurecer(cor, 0.35 * pul));
      }
      texto(c, rot, r > 40 ? 22 : 16, pronto ? cor : CINZA, bx, by, "center", false);
      if (nome === "bomba") texto(c, `x${j.bombas}`, 13, j.bombas ? BRANCO : CINZA, bx, by + 22, "center", false);
    }
  }
  desenharHud(c) {
    const j = this.jog;
    painel(c, 14, 12, 340, 78, AZUL_CLARO, 165);
    texto(c, "PONTOS", 12, COR_SUAVE, 30, 20);
    texto(c, formatar(this.pontosExib), 30, AMARELO, 30, 34);
    if (this.raspoes) texto(c, `RASPÕES ${this.raspoes}`, 11, [170, 220, 255], 150, 20);
    if (this.combo >= 2) {
      const m = multCombo(this.combo), cor = m === 1 ? BRANCO : m < 3 ? [255, 220, 80] : [255, 110, 60];
      texto(c, `COMBO ${this.combo}`, 14, cor, 340, 22, "topright");
      texto(c, `x${m.toFixed(1)}`, 26, cor, 340, 38, "topright");
      barra(c, 250, 74, 90, 4, this.comboTimer / 150, cor);
    }
    if (this.frenesi > 0) { barra(c, 14, 94, 340, 6, this.frenesi / 480, AMARELO); if (this.frame % 30 < 20) texto(c, "FRENESI", 12, AMARELO, 184, 104, "midtop"); }
    const x0 = LARGURA - 354;
    painel(c, x0, 12, 340, 78, CIANO, 165);
    texto(c, this.modo === 1 ? `BOSS RUSH  ·  CHEFE ${this.nivelChefe}` : `SETOR ${this.setor}`, 17, CIANO, x0 + 16, 20);
    texto(c, nomeSetor(this.setor), 13, COR_SUAVE, x0 + 16, 42);
    diamante(c, x0 + 248, 30, 9, [80, 230, 255]);
    texto(c, formatar(this.creditos), 20, [150, 240, 255], x0 + 326, 20, "topright");
    if (this.modo === 0 && this.estado === "jogando") { texto(c, "AMEAÇA", 11, COR_SUAVE, x0 + 16, 62); barra(c, x0 + 70, 65, 254, 7, this.progresso / this.meta, [255, 90, 110]); }
    else if (this.estado === "alerta" && this.frame % 30 < 18) texto(c, "CHEFE A CAMINHO!", 14, VERMELHO, x0 + 16, 60);
    // painel inferior
    const atras = (!j.morto && j.x < 440 + j.w / 2 && j.y > ALTURA - 112 - j.h / 2) || this.inimigos.some((e) => e.x < 440 && e.y > ALTURA - 140);
    this.hudAlpha += ((atras ? 0.27 : 1) - this.hudAlpha) * 0.2;
    c.globalAlpha = this.hudAlpha;
    const y0 = ALTURA - 112;
    painel(c, 14, y0, 400, 98, AZUL_CLARO, 165);
    const ic = REC.icones[j.idx];
    let bx;
    if (j.vidasMax <= 7) {
      for (let i = 0; i < j.vidasMax; i++) { const px = 30 + i * 28; if (i < j.vidas) c.drawImage(ic, px, y0 + 10); else circulo(c, px + 11, y0 + 22, 6, [60, 70, 90], 1); }
      bx = 40 + j.vidasMax * 28;
    } else { c.drawImage(ic, 30, y0 + 10); texto(c, `x${j.vidas}`, 16, BRANCO, 56, y0 + 12); bx = 110; }
    for (let i = 0; i < Math.min(j.bombas, 6); i++) { circulo(c, bx + i * 18, y0 + 22, 7, [120, 60, 10]); circulo(c, bx + i * 18, y0 + 22, 7, LARANJA, 2); }
    if (j.bombas > 6) texto(c, `+${j.bombas - 6}`, 13, LARANJA, bx + 108, y0 + 14);
    if (j.bombas === 0) texto(c, "SEM BOMBAS", 11, [120, 90, 70], bx - 6, y0 + 16);
    texto(c, "ARMA", 11, COR_SUAVE, 296, y0 + 9);
    for (let i = 0; i < 6; i++) { retArred(c, 296 + i * 17, y0 + 25, 13, 7, 2); c.fillStyle = css(i < j.nivelArma ? AMARELO : [50, 55, 70]); c.fill(); }
    if (j.escudo) texto(c, "ESCUDO", 11, CIANO, 296, y0 + 36);
    const corEn = j.energia >= 25 ? [60, 160, 255] : this.frame % 20 < 12 ? [255, 70, 80] : [140, 40, 50];
    texto(c, "REATOR", 11, COR_SUAVE, 30, y0 + 46); barra(c, 96, y0 + 48, 230, 10, j.energia / 100, corEn); texto(c, `${j.energia | 0}%`, 11, corEn, 336, y0 + 45);
    const at = this.especialAtivo(), cs = j.cfg.cor;
    texto(c, "ESPECIAL", 11, COR_SUAVE, 30, y0 + 68);
    if (at) { barra(c, 96, y0 + 70, 230, 10, this.fracEspecialAtivo(), misturar(cs, BRANCO, 0.4)); texto(c, "ATIVO", 11, BRANCO, 336, y0 + 67); }
    else {
      const pronto = j.especial >= 100, cb = !pronto || this.frame % 24 < 14 ? cs : misturar(cs, BRANCO, 0.6);
      barra(c, 96, y0 + 70, 230, 10, j.especial / 100, cb);
      texto(c, pronto ? (TOQUE.ativo ? "PRONTO" : "[E]") : `${j.especial | 0}%`, 11, pronto ? BRANCO : cs, 336, y0 + 67);
    }
    texto(c, j.cfg.esp_nome, 10, escurecer(cs, 0.9), 96, y0 + 83);
    const fr = j.dashCdMax ? 1 - j.dashCd / j.dashCdMax : 1;
    circulo(c, 384, y0 + 70, 13, [30, 36, 54]);
    if (fr >= 1) { circulo(c, 384, y0 + 70, 13, [150, 255, 220], 2); texto(c, ">>", 11, [150, 255, 220], 384, y0 + 70, "center", false); }
    else { c.strokeStyle = "rgb(150,255,220)"; c.lineWidth = 3; c.beginPath(); c.arc(384, y0 + 70, 13, -Math.PI / 2, -Math.PI / 2 + TAU * fr); c.stroke(); }
    c.globalAlpha = 1;
    let px = 430;
    for (const [pid, n] of Object.entries(j.perks)) {
      const cor = PERK_POR_ID[pid][4];
      circulo(c, px, ALTURA - 30, 12, escurecer(cor, 0.25)); circulo(c, px, ALTURA - 30, 12, cor, 1);
      texto(c, PERK_POR_ID[pid][5], 12, cor, px, ALTURA - 30, "center", false);
      if (n > 1) texto(c, String(n), 10, BRANCO, px + 9, ALTURA - 22, "center");
      px += 30;
    }
    const ch = this.chefe;
    if (ch && (ch.estado !== "entrando" || ch.y > -ch.h * 0.3)) {
      const w = 520, x = LARGURA / 2 - w / 2;
      texto(c, ch.nome, 16, misturar(ch.cor, BRANCO, 0.45), LARGURA / 2, 18, "center");
      retArred(c, x, 32, w, 14, 6); c.fillStyle = "rgb(25,10,20)"; c.fill();
      const fe = clamp(ch.hpExib / ch.hpMax, 0, 1), fr2 = clamp(ch.hp / ch.hpMax, 0, 1);
      if (fe > 0) { retArred(c, x, 32, w * fe, 14, 6); c.fillStyle = "rgb(255,240,240)"; c.fill(); }
      if (fr2 > 0) { retArred(c, x, 32, w * fr2, 14, 6); c.fillStyle = ch.fase < 3 ? "rgb(255,60,90)" : "rgb(255,120,40)"; c.fill(); }
      for (const m of [0.33, 0.66]) linha(c, x + w * m, 30, x + w * m, 48, BRANCO);
      retArred(c, x, 32, w, 14, 6); c.strokeStyle = "rgb(255,150,170)"; c.lineWidth = 1; c.stroke();
      texto(c, ASSINATURAS[ch.var], 10, escurecer(ch.cor, 0.9), LARGURA / 2, 56, "center");
    }
  }
}

// ---------------------------------------------------------------- partida salva ("continuar de onde parou")
const CAMPOS_FORA = ["fundo", "jog", "fx", "inimigos", "asteroides", "tiros", "tirosIni", "itens", "chefe", "fila", "buraco", "nova", "banner", "congelar", "pedirPosChefe", "fim"];
const simples = (v) => v === null || ["number", "string", "boolean"].includes(typeof v);
const arred = (v) => (typeof v === "number" ? Math.round(v * 1e4) / 1e4 : v);
function soValores(obj, fora = []) { // copia só números, textos e listas deles (sem imagens nem funções)
  const o = {};
  for (const k of Object.keys(obj)) {
    if (k[0] === "_" || fora.includes(k)) continue;
    const v = obj[k];
    if (simples(v)) o[k] = arred(v);
    else if (Array.isArray(v) && v.every((i) => simples(i) || (Array.isArray(i) && i.every(simples)))) o[k] = v.map((i) => (Array.isArray(i) ? i.map(arred) : arred(i)));
    else if (k === "perks") o[k] = { ...v };
  }
  return o;
}
function partidaSalva(modo) {
  const s = SAVE.partidas && SAVE.partidas[modo];
  return s && s.v === 1 && !s.fim && s.p && s.jog && NAVES[s.idx] ? s : null;
}
function guardarPartida(p, nuvem = true) {
  if (!p || p.fim || p.jog.morto || p.estado === "morte") return;
  SAVE.partidas[p.modo] = p.salvar();
  if (nuvem) gravarSave(); else gravarLocal();
}
function apagarPartida(modo) {
  const s = SAVE.partidas[modo];
  if (s && !s.fim) SAVE.partidas[modo] = { fim: true, em: Date.now() }; // a marca avisa os outros aparelhos que ela acabou
}
