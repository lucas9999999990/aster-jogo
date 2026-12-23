// ASTER (versão app) - base: utilidades, dados, save, desenho, áudio e entrada
"use strict";

const LARGURA = 1280, ALTURA = 720, PASSO_MS = 1000 / 60;
const VERSAO = "3.5";
// Rodando dentro do aplicativo instalado (APK do Android ou programa do Windows)
const NATIVO = location.hostname === "appassets.androidplatform.net" || location.protocol === "aster:";
const CELULAR = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

// ---------------------------------------------------------------- cores
const PRETO = [3, 3, 10], BRANCO = [255, 255, 255], CIANO = [0, 230, 255], AZUL_CLARO = [100, 220, 255];
const AMARELO = [255, 215, 0], LARANJA = [255, 140, 0], VERMELHO = [255, 60, 80], VERDE = [60, 255, 120];
const CINZA = [110, 118, 135], COR_TEXTO = [200, 220, 255], COR_SUAVE = [130, 150, 185];
const COR_DESTAQUE = [0, 255, 200], COR_PAINEL = [8, 14, 30];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const escolher = (l) => l[Math.floor(Math.random() * l.length)];
const TAU = Math.PI * 2;
const rad = (g) => (g * Math.PI) / 180;
const graus = (r) => (r * 180) / Math.PI;
const escurecer = (c, f) => { f = clamp(f, 0, 1); return [c[0] * f | 0, c[1] * f | 0, c[2] * f | 0]; };
const misturar = (a, b, t) => [lerp(a[0], b[0], t) | 0, lerp(a[1], b[1], t) | 0, lerp(a[2], b[2], t) | 0];
const css = (c, a) => (a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);
const formatar = (n) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
function amostra(lista, k) {
  const l = lista.slice();
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l.slice(0, k);
}

// ---------------------------------------------------------------- dados
const NAVES = [
  { nome: "NX-07 INTERCEPTOR", desc: "Caça versátil da frota. Ótimo para começar.", vel: 7.2, vidas: 3, dano: 1.0, cad: 8, preco: 0, cor: [70, 190, 255], esp: "sobrecarga", esp_nome: "SOBRECARGA", esp_desc: "Cadência triplicada e lasers perfurantes por 6 segundos." },
  { nome: "VALKYRIE MK-II", desc: "Plataforma de ataque com baterias de mísseis.", vel: 6.8, vidas: 3, dano: 1.05, cad: 9, preco: 0, cor: [255, 210, 40], esp: "misseis", esp_nome: "SALVA DE MÍSSEIS", esp_desc: "Dispara 18 mísseis teleguiados que caçam os inimigos." },
  { nome: "SOLAR FLARE", desc: "Interceptador solar movido a plasma estelar.", vel: 6.6, vidas: 3, dano: 1.15, cad: 9, preco: 600, cor: [255, 170, 30], esp: "raio", esp_nome: "RAIO SOLAR", esp_desc: "Feixe de plasma contínuo que derrete tudo à sua frente." },
  { nome: "VOID STALKER", desc: "Caçador do vazio profundo. Dobra o espaço.", vel: 6.9, vidas: 3, dano: 1.05, cad: 8, preco: 1000, cor: [190, 80, 255], esp: "buraco", esp_nome: "BURACO NEGRO", esp_desc: "Cria uma singularidade que suga e tritura inimigos e projéteis." },
  { nome: "STELLAR PHANTOM", desc: "Fantasma veloz, porém com blindagem leve.", vel: 7.9, vidas: 2, dano: 1.0, cad: 7, preco: 1500, cor: [240, 110, 255], esp: "tempo", esp_nome: "DISTORÇÃO TEMPORAL", esp_desc: "Desacelera inimigos e projéteis em 70% por 7 segundos." },
  { nome: "CRIMSON BLADE", desc: "Lâmina escarlate de combate corpo a corpo.", vel: 7.0, vidas: 3, dano: 1.25, cad: 10, preco: 2100, cor: [255, 60, 60], esp: "tempestade", esp_nome: "TEMPESTADE CARMESIM", esp_desc: "Três anéis de lâminas perfurantes disparados em 360 graus." },
  { nome: "TITAN HEAVY", desc: "Encouraçado pesado: lento, resistente e brutal.", vel: 5.6, vidas: 5, dano: 1.35, cad: 11, preco: 2800, cor: [255, 120, 50], esp: "fortaleza", esp_nome: "FORTALEZA", esp_desc: "Barreira que reflete os projéteis inimigos por 7 segundos." },
  { nome: "CYBER VIPER", desc: "Nave de guerra eletrônica com enxame de drones.", vel: 7.4, vidas: 3, dano: 0.95, cad: 7, preco: 3600, cor: [90, 255, 90], esp: "drones", esp_nome: "ENXAME DE DRONES", esp_desc: "Quatro drones de combate te escoltam e atiram por 10 segundos." },
  { nome: "NEBULA GHOST", desc: "Protótipo experimental com núcleo de nebulosa.", vel: 7.0, vidas: 3, dano: 1.2, cad: 8, preco: 4500, cor: [170, 255, 60], esp: "nova", esp_nome: "NOVA ESTELAR", esp_desc: "Explosão que atinge a tela inteira e apaga todos os projéteis." },
];
const CORES_RASTRO = [["Azul Plasma", [0, 200, 255]], ["Verde Neon", [50, 255, 100]], ["Fogo Solar", [255, 140, 0]],
  ["Violeta Iônico", [190, 90, 255]], ["Rubi", [255, 50, 80]], ["Ouro", [255, 215, 60]]];
const UPGRADES = [
  ["casco", "Casco Reforçado", "+1 vida máxima por nível", [900, 2200]],
  ["canhao", "Canhões Calibrados", "+10% de dano por nível", [250, 500, 850, 1300, 1900]],
  ["cadencia", "Gatilho Rápido", "+8% de cadência de tiro por nível", [300, 600, 1000, 1500, 2200]],
  ["reator", "Reator Eficiente", "-15% de consumo de energia por nível", [200, 450, 800, 1200, 1700]],
  ["ima", "Ímã Gravitacional", "+30% de raio de coleta por nível", [150, 350, 600, 950, 1400]],
  ["arsenal", "Arsenal", "+1 bomba no início da partida", [350, 800, 1500]],
  ["nucleo", "Núcleo Especial", "+15% de carga do especial por nível", [350, 700, 1150, 1700, 2400]],
  ["arma", "Arma Inicial", "Começa com +1 nível de arma", [700, 1800]],
];
const PERKS = [
  ["perfurante", "Tiros Perfurantes", "Seus lasers atravessam os alvos.", 1, [0, 230, 255], "P"],
  ["dano", "Núcleo de Plasma", "+20% de dano em todos os ataques.", 5, [255, 90, 90], "D"],
  ["cadencia", "Gatilho Térmico", "+15% de cadência de tiro.", 4, [255, 200, 40], "C"],
  ["vida", "Blindagem Extra", "+1 vida máxima e reparo completo.", 3, [60, 255, 120], "+"],
  ["regen", "Reator Regenerativo", "A energia do reator se regenera aos poucos.", 3, [40, 150, 255], "R"],
  ["ima", "Campo Magnético", "+50% de raio de coleta de itens.", 3, [120, 200, 255], "M"],
  ["carga", "Sincronia", "O especial carrega 30% mais rápido.", 3, [255, 90, 220], "S"],
  ["dash", "Propulsores Vetoriais", "A esquiva recarrega 35% mais rápido.", 2, [150, 255, 220], ">"],
  ["misseis", "Mísseis Auxiliares", "Dispara mísseis teleguiados automaticamente.", 3, [255, 160, 60], "M"],
  ["escudo", "Gerador de Escudo", "Ganha um escudo de energia periodicamente.", 2, [0, 220, 255], "O"],
  ["critico", "Mira Laser", "+12% de chance de dano crítico (x2).", 3, [255, 240, 120], "!"],
  ["sorte", "Sorte Estelar", "+40% de chance de itens dos inimigos.", 3, [255, 215, 0], "$"],
  ["drone", "Drone de Suporte", "Um drone extra que atira junto com você.", 2, [0, 255, 200], "*"],
];
const PERK_POR_ID = PERKS.reduce((o, p) => { o[p[0]] = p; return o; }, {});
const CONQUISTAS = [
  ["chefe_1", "Caçador de Gigantes", "Derrote 1 chefe", 150, "chefes", 1],
  ["chefe_10", "Flagelo da Armada", "Derrote 10 chefes", 400, "chefes", 10],
  ["chefe_25", "Lenda Galáctica", "Derrote 25 chefes", 900, "chefes", 25],
  ["chefe_60", "Matador de Titãs", "Derrote 60 chefes", 2000, "chefes", 60],
  ["pts_5k", "Piloto Promissor", "Faça 5.000 pontos em uma partida", 150, "recorde", 5000],
  ["pts_15k", "Ás do Espaço", "Faça 15.000 pontos em uma partida", 400, "recorde", 15000],
  ["pts_40k", "Mestre Estelar", "Faça 40.000 pontos em uma partida", 1000, "recorde", 40000],
  ["pts_100k", "Imortal", "Faça 100.000 pontos em uma partida", 2500, "recorde", 100000],
  ["setor_3", "Explorador", "Alcance o setor 3", 200, "setor_max", 3],
  ["setor_6", "Desbravador", "Alcance o setor 6", 600, "setor_max", 6],
  ["setor_10", "Além da Borda", "Alcance o setor 10", 1500, "setor_max", 10],
  ["combo_25", "Em Chamas", "Faça um combo de 25", 200, "combo_max", 25],
  ["combo_75", "Imparável", "Faça um combo de 75", 600, "combo_max", 75],
  ["combo_150", "Tempestade Perfeita", "Faça um combo de 150", 1500, "combo_max", 150],
  ["abate_100", "Patrulheiro", "Destrua 100 naves inimigas", 150, "abates", 100],
  ["abate_1000", "Exterminador", "Destrua 1.000 naves inimigas", 600, "abates", 1000],
  ["abate_5000", "Aniquilador", "Destrua 5.000 naves inimigas", 1500, "abates", 5000],
  ["aster_300", "Minerador", "Destrua 300 asteroides", 200, "asteroides", 300],
  ["aster_2000", "Cinturão Limpo", "Destrua 2.000 asteroides", 800, "asteroides", 2000],
  ["esp_10", "Arma Secreta", "Use o especial 10 vezes", 200, "especiais", 10],
  ["esp_100", "Mestre das Técnicas", "Use o especial 100 vezes", 800, "especiais", 100],
  ["esq_100", "Reflexos de Cometa", "Use a esquiva 100 vezes", 250, "esquivas", 100],
  ["part_10", "Veterano", "Jogue 10 partidas", 200, "partidas", 10],
  ["part_50", "Dedicado", "Jogue 50 partidas", 700, "partidas", 50],
  ["nave_3", "Colecionador", "Possua 3 naves", 300, "naves", 3],
  ["nave_6", "Almirante", "Possua 6 naves", 700, "naves", 6],
  ["nave_9", "Frota Completa", "Possua todas as 9 naves", 2000, "naves", 9],
  ["cred_10k", "Magnata", "Ganhe 10.000 créditos em partidas", 800, "creditos_total", 10000],
  ["intocavel", "Intocável", "Derrote um chefe sem levar dano", 700, "chefes_sem_dano", 1],
  ["rush_5", "Maratonista", "Derrote 5 chefes numa partida de Boss Rush", 900, "boss_rush_max", 5],
  ["perks_6", "Adaptável", "Acumule 6 perks em uma partida", 400, "perks_max", 6],
  ["upg_1", "Engenheiro", "Maximize uma melhoria", 400, "upgrades_max", 1],
  ["upg_all", "Engenheiro-Chefe", "Maximize todas as melhorias", 3000, "upgrades_max", UPGRADES.length],
];
const SETORES = [["Cinturão de Órion", [30, 70, 160], [90, 30, 130]], ["Nebulosa Carmesim", [150, 30, 60], [70, 20, 110]],
  ["Vórtice Esmeralda", [20, 120, 95], [20, 50, 130]], ["Abismo Violeta", [110, 30, 160], [30, 30, 110]],
  ["Coroa Solar", [160, 85, 20], [120, 30, 40]], ["Fronteira Glacial", [40, 115, 160], [80, 80, 150]]];
function nomeSetor(s) {
  const base = SETORES[(s - 1) % SETORES.length][0];
  const volta = Math.floor((s - 1) / SETORES.length);
  return volta === 0 ? base : `${base} ${["", "II", "III", "IV", "V", "VI"][Math.min(volta, 5)]}`;
}
const NOMES_CHEFE = ["DREADNOUGHT VORAX", "NAVE-MÃE KHAROS", "TITÃ OBSIDIANA", "LEVIATÃ SOMBRIO", "IMPERADOR NULO"];
const ASSINATURAS = ["BARRAGEM", "CORTINA DE PLASMA", "FEIXE DE OBSIDIANA", "ORBES CAÇADORES", "SALTO DIMENSIONAL"];
const CORES_CHEFE = [[170, 60, 255], [255, 200, 60], [60, 255, 140], [255, 70, 70], [90, 140, 255]];
const ITENS = { arma: [[255, 200, 40], "P", "ARMA +1"], escudo: [[0, 220, 255], "S", "ESCUDO"], vida: [[60, 255, 120], "+", "VIDA +1"],
  energia: [[40, 150, 255], "E", "REATOR +35"], bomba: [[255, 130, 30], "B", "BOMBA +1"], resgate: [[255, 100, 255], "R", "RESGATE"] };
const PESOS_ITENS = [["arma", 26], ["escudo", 16], ["energia", 24], ["bomba", 9], ["vida", 6], ["resgate", 19]];
function itemAleatorio() {
  let r = Math.random() * 100;
  for (const [n, p] of PESOS_ITENS) { r -= p; if (r <= 0) return n; }
  return "arma";
}

// ---------------------------------------------------------------- save
const CHAVE_SAVE = "aster_save_v3";
const SAVE_PADRAO = { versao: 2, recorde: 0, chefes_derrotados: 0, creditos: 0, naves: [0, 1], nave_sel: 0, rastro: 0,
  upgrades: {}, conquistas: [], stats: {}, modo: 0, partidas: {},
  config: { vol_musica: 0.45, vol_sfx: 0.6, tremor: true, fps: false, auto_tiro: false, numeros: true,
    qualidade: CELULAR ? 1 : 2, bloom: !CELULAR, sensibilidade: 1.3 } };
function carregarSave() {
  let dados = {};
  try { dados = JSON.parse(localStorage.getItem(CHAVE_SAVE) || "{}") || {}; } catch (e) { dados = {}; }
  const s = JSON.parse(JSON.stringify(SAVE_PADRAO));
  for (const k in dados) {
    if (k === "config" && typeof dados.config === "object") Object.assign(s.config, dados.config);
    else s[k] = dados[k];
  }
  let naves = (Array.isArray(s.naves) ? s.naves : []).map(Number).filter((n) => n >= 0 && n < 9);
  for (const b of [0, 1]) if (!naves.includes(b)) naves.push(b);
  s.naves = [...new Set(naves)].sort((a, b) => a - b);
  if (!s.naves.includes(s.nave_sel)) s.nave_sel = 0;
  if (typeof s.upgrades !== "object" || Array.isArray(s.upgrades)) s.upgrades = {};
  if (typeof s.stats !== "object" || Array.isArray(s.stats)) s.stats = {};
  if (!Array.isArray(s.conquistas)) s.conquistas = [];
  if (!s.partidas || typeof s.partidas !== "object" || Array.isArray(s.partidas)) s.partidas = {};
  return s;
}
const SAVE = carregarSave();
function gravarLocal() { try { localStorage.setItem(CHAVE_SAVE, JSON.stringify(SAVE)); } catch (e) { console.warn("save", e); } }
function gravarSave() {
  SAVE._mod = Math.max(Date.now(), (SAVE._mod || 0) + 1);
  gravarLocal();
  if (typeof NUVEM !== "undefined") NUVEM.agendarEnvio();
}
const stat = (k) => SAVE.stats[k] || 0;
const somarStat = (k, v = 1) => { SAVE.stats[k] = (SAVE.stats[k] || 0) + v; };
const maxStat = (k, v) => { if (v > (SAVE.stats[k] || 0)) SAVE.stats[k] = v; };
const nivelUpg = (u) => SAVE.upgrades[u] | 0;
const qualidade = () => SAVE.config.qualidade | 0;
function valorConquista(chave) {
  if (chave === "chefes") return SAVE.chefes_derrotados | 0;
  if (chave === "recorde") return SAVE.recorde | 0;
  if (chave === "naves") return SAVE.naves.length;
  if (chave === "upgrades_max") return UPGRADES.filter((u) => nivelUpg(u[0]) >= u[3].length).length;
  return stat(chave) | 0;
}
function verificarConquistas() {
  const novas = [];
  for (const [cid, nome, , rec, chave, meta] of CONQUISTAS) {
    if (SAVE.conquistas.includes(cid)) continue;
    if (valorConquista(chave) >= meta) {
      SAVE.conquistas.push(cid);
      SAVE.creditos += rec;
      NOTIF.adicionar("CONQUISTA DESBLOQUEADA", `${nome}  (+${rec} créditos)`, AMARELO, "conquista");
      novas.push(cid);
    }
  }
  return novas;
}

// ---------------------------------------------------------------- canvas e desenho
const tela = document.getElementById("tela");
const ctx = tela.getContext("2d", { alpha: false });
let ESCALA_RENDER = 1, ESCALA_AUTO = 1; // ESCALA_AUTO baixa sozinha em aparelhos que não dão conta
function ajustarResolucao() {
  ESCALA_RENDER = [0.7, 0.85, 1][qualidade()] * ESCALA_AUTO;
  tela.width = Math.round(LARGURA * ESCALA_RENDER);
  tela.height = Math.round(ALTURA * ESCALA_RENDER);
  ctx.setTransform(ESCALA_RENDER, 0, 0, ESCALA_RENDER, 0, 0);
  ctx.imageSmoothingEnabled = true;
}
function novoCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}
const FONTE = "'Bahnschrift','Segoe UI','Roboto','Helvetica Neue',Arial,sans-serif";
let FONTE_TITULO_OK = false;
function fonte(tam, titulo) {
  return titulo && FONTE_TITULO_OK ? `${tam}px AsterTitulo, ${FONTE}` : `bold ${Math.round(tam * 0.98)}px ${FONTE}`;
}
const ANCORAS = { topleft: ["left", "top"], center: ["center", "middle"], midleft: ["left", "middle"],
  midright: ["right", "middle"], topright: ["right", "top"], midtop: ["center", "top"], midbottom: ["center", "bottom"] };
function texto(c, txt, tam, cor, x, y, ancora = "topleft", sombra = true, alpha = 1, titulo = false) {
  const a = ANCORAS[ancora] || ANCORAS.topleft;
  c.font = fonte(tam, titulo);
  c.textAlign = a[0]; c.textBaseline = a[1];
  if (alpha !== 1) c.globalAlpha = alpha;
  if (sombra) { c.fillStyle = "#000"; c.fillText(txt, x + 2, y + 2); }
  c.fillStyle = css(cor); c.fillText(txt, x, y);
  if (alpha !== 1) c.globalAlpha = 1;
}
function larguraTexto(txt, tam) { ctx.font = fonte(tam); return ctx.measureText(txt).width; }
function quebrarTexto(txt, tam, larg) {
  const linhas = []; let atual = "";
  for (const p of txt.split(" ")) {
    const t = (atual + " " + p).trim();
    if (larguraTexto(t, tam) <= larg) atual = t; else { if (atual) linhas.push(atual); atual = p; }
  }
  if (atual) linhas.push(atual);
  return linhas;
}
const _brilho = new Map();
function tituloBrilhante(c, txt, tam, cor, x, y, titulo = true) {
  const k = txt + tam + cor + titulo + FONTE_TITULO_OK;
  let s = _brilho.get(k);
  if (!s) {
    ctx.font = fonte(tam, titulo);
    const w = ctx.measureText(txt).width + 80, h = tam * 1.6 + 60;
    s = novoCanvas(w, h);
    const g = s.getContext("2d");
    g.font = fonte(tam, titulo); g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = css(cor, 0.85); g.shadowBlur = tam * 0.35;
    g.fillStyle = css(escurecer(cor, 0.7)); g.fillText(txt, w / 2, h / 2);
    g.shadowBlur = tam * 0.12; g.fillText(txt, w / 2, h / 2);
    g.shadowBlur = 0; g.fillStyle = css(cor); g.fillText(txt, w / 2, h / 2);
    _brilho.set(k, s);
  }
  c.drawImage(s, x - s.width / 2, y - s.height / 2);
}
// Um brilho por matiz (não por tom): o tom escuro vira transparência. Evita criar imagens durante a partida.
const _glow = new Map();
let GLOW_ALFA = 1;
function glowSprite(r, cor) {
  const m = Math.max(cor[0], cor[1], cor[2]), k = 255 / (m || 1), q = 17;
  GLOW_ALFA = m / 255;
  const a = Math.round(cor[0] * k / q), b = Math.round(cor[1] * k / q), d = Math.round(cor[2] * k / q), R = r <= 16 ? 16 : 64;
  const ch = R * 65536 + a * 256 + b * 16 + d;
  let s = _glow.get(ch);
  if (!s) {
    const cc = [a * q, b * q, d * q];
    s = novoCanvas(R * 2, R * 2);
    const g = s.getContext("2d"), gr = g.createRadialGradient(R, R, 0, R, R, R);
    gr.addColorStop(0, css(cc, 1)); gr.addColorStop(0.25, css(cc, 0.55));
    gr.addColorStop(0.55, css(cc, 0.18)); gr.addColorStop(1, css(cc, 0));
    g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2);
    _glow.set(ch, s);
  }
  return s;
}
function desenharGlow(c, x, y, r, cor) {
  if (r < 2 || (cor[0] | cor[1] | cor[2]) === 0) return;
  const s = glowSprite(r, cor), op = c.globalCompositeOperation, al = c.globalAlpha;
  c.globalCompositeOperation = "lighter"; c.globalAlpha = al * GLOW_ALFA;
  c.drawImage(s, x - r, y - r, r * 2, r * 2);
  c.globalAlpha = al; c.globalCompositeOperation = op;
}
function aditivo(c, f) { const op = c.globalCompositeOperation; c.globalCompositeOperation = "lighter"; f(); c.globalCompositeOperation = op; }
function retArred(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
}
function painel(c, x, y, w, h, corBorda = AZUL_CLARO, alpha = 175, cantos = true, corFundo = COR_PAINEL) {
  retArred(c, x, y, w, h, 10);
  c.fillStyle = css(corFundo, alpha / 255); c.fill();
  c.strokeStyle = css(escurecer(corBorda, 0.55)); c.lineWidth = 1; c.stroke();
  if (cantos) {
    const L = 16, x0 = x + 2, y0 = y + 2, x1 = x + w - 3, y1 = y + h - 3;
    c.strokeStyle = css(corBorda); c.lineWidth = 2; c.beginPath();
    c.moveTo(x0, y0 + L); c.lineTo(x0, y0 + 4); c.moveTo(x0 + 4, y0); c.lineTo(x0 + L, y0);
    c.moveTo(x1, y0 + L); c.lineTo(x1, y0 + 4); c.moveTo(x1 - 4, y0); c.lineTo(x1 - L, y0);
    c.moveTo(x0, y1 - L); c.lineTo(x0, y1 - 4); c.moveTo(x0 + 4, y1); c.lineTo(x0 + L, y1);
    c.moveTo(x1, y1 - L); c.lineTo(x1, y1 - 4); c.moveTo(x1 - 4, y1); c.lineTo(x1 - L, y1);
    c.stroke();
  }
}
function barra(c, x, y, w, h, frac, cor, fundo = [18, 24, 40], borda = [80, 100, 140]) {
  const r = Math.max(1, h / 2);
  retArred(c, x, y, w, h, r); c.fillStyle = css(fundo); c.fill();
  const fw = w * clamp(frac, 0, 1);
  if (fw > 0) {
    retArred(c, x, y, Math.max(fw, 2), h, Math.min(r, fw / 2)); c.fillStyle = css(cor); c.fill();
    if (fw > 4 && h >= 6) { retArred(c, x + 2, y + 1, fw - 4, Math.max(1, h / 3), h / 3); c.fillStyle = css(misturar(cor, BRANCO, 0.55)); c.fill(); }
  }
  retArred(c, x, y, w, h, r); c.strokeStyle = css(borda); c.lineWidth = 1; c.stroke();
}
function diamante(c, x, y, r, cor, borda = BRANCO) {
  c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.75, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.75, y); c.closePath();
  c.fillStyle = css(cor); c.fill(); c.strokeStyle = css(borda); c.lineWidth = 1; c.stroke();
}
function circulo(c, x, y, r, cor, larg = 0) {
  c.beginPath(); c.arc(x, y, Math.max(0.5, r), 0, TAU);
  if (larg) { c.strokeStyle = typeof cor === "string" ? cor : css(cor); c.lineWidth = larg; c.stroke(); }
  else { c.fillStyle = typeof cor === "string" ? cor : css(cor); c.fill(); }
}
function linha(c, x0, y0, x1, y1, cor, larg = 1) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = css(cor); c.lineWidth = larg; c.stroke();
}
const _vinheta = new Map();
function vinheta(cor) {
  const k = cor.join();
  let s = _vinheta.get(k);
  if (!s) {
    s = novoCanvas(LARGURA / 4, ALTURA / 4);
    const g = s.getContext("2d");
    const gr = g.createRadialGradient(s.width / 2, s.height / 2, s.width * 0.25, s.width / 2, s.height / 2, s.width * 0.62);
    gr.addColorStop(0, css(cor, 0)); gr.addColorStop(1, css(cor, 1));
    g.fillStyle = gr; g.fillRect(0, 0, s.width, s.height);
    _vinheta.set(k, s);
  }
  return s;
}
function desenharVinheta(c, cor, alpha) {
  c.globalAlpha = clamp(alpha, 0, 1);
  c.drawImage(vinheta(cor), 0, 0, LARGURA, ALTURA);
  c.globalAlpha = 1;
}
function desenharSprite(c, img, x, y, ang = 0, alpha = 1) {
  if (alpha !== 1) c.globalAlpha = alpha;
  if (!ang) c.drawImage(img, x - img.width / 2, y - img.height / 2);
  else { c.save(); c.translate(x, y); c.rotate(ang); c.drawImage(img, -img.width / 2, -img.height / 2); c.restore(); }
  if (alpha !== 1) c.globalAlpha = 1;
}
function tingir(img, cor) {
  const s = novoCanvas(img.width, img.height);
  const g = s.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = css(cor); g.fillRect(0, 0, s.width, s.height);
  return s;
}
function escurecerImg(img, f) {
  const s = novoCanvas(img.width, img.height);
  const g = s.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = `rgba(10,12,20,${f})`; g.fillRect(0, 0, s.width, s.height);
  return s;
}
function encaixar(img, w, h) {
  const e = Math.min(w / img.width, h / img.height);
  const s = novoCanvas(img.width * e, img.height * e);
  s.getContext("2d").drawImage(img, 0, 0, s.width, s.height);
  return s;
}

// sprites procedurais
function criarLaser(cor, w = 6, h = 24) {
  const pad = 8, s = novoCanvas(w + pad * 2, h + pad * 2), g = s.getContext("2d");
  for (let i = pad; i > 0; i--) {
    const f = (1 - i / pad) ** 2 * 0.75;
    g.fillStyle = css(escurecer(cor, f)); g.beginPath();
    g.ellipse(s.width / 2, s.height / 2, w / 2 + i, h / 2 + i, 0, 0, TAU); g.fill();
  }
  g.fillStyle = css(cor); g.beginPath(); g.ellipse(s.width / 2, s.height / 2, w / 2, h / 2, 0, 0, TAU); g.fill();
  g.fillStyle = css(misturar(cor, BRANCO, 0.75)); g.beginPath();
  g.ellipse(s.width / 2, s.height / 2, Math.max(1, w / 4), h / 2 - 2, 0, 0, TAU); g.fill();
  return s;
}
function criarOrb(cor, r = 6) {
  const pad = r + 6, t = (r + pad) * 2, s = novoCanvas(t, t), g = s.getContext("2d"), c = t / 2;
  const gr = g.createRadialGradient(c, c, r * 0.5, c, c, r + pad);
  gr.addColorStop(0, css(cor, 0.9)); gr.addColorStop(0.4, css(cor, 0.35)); gr.addColorStop(1, css(cor, 0));
  g.fillStyle = gr; g.fillRect(0, 0, t, t);
  g.fillStyle = css(cor); g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill();
  g.fillStyle = css(misturar(cor, BRANCO, 0.85)); g.beginPath(); g.arc(c, c, Math.max(2, r - 3), 0, TAU); g.fill();
  return s;
}
function criarLamina(cor) {
  const s = novoCanvas(34, 34), g = s.getContext("2d");
  for (const [w, f] of [[6, 0.25], [4, 0.5], [2, 1]]) {
    g.strokeStyle = css(escurecer(cor, f)); g.lineWidth = w; g.beginPath();
    g.ellipse(17, 17, 14, 11, 0, rad(200), rad(340)); g.stroke();
  }
  g.strokeStyle = css(misturar(cor, BRANCO, 0.7)); g.lineWidth = 2; g.beginPath();
  g.ellipse(17, 17, 11, 8, 0, rad(215), rad(325)); g.stroke();
  return s;
}
function criarMissil() {
  const s = novoCanvas(10, 24), g = s.getContext("2d");
  g.fillStyle = "rgb(200,205,215)"; retArred(g, 3, 4, 4, 16, 2); g.fill();
  g.fillStyle = "rgb(255,80,60)"; g.beginPath(); g.moveTo(5, 0); g.lineTo(2, 6); g.lineTo(8, 6); g.fill();
  g.fillStyle = "rgb(140,145,160)"; g.beginPath(); g.moveTo(3, 16); g.lineTo(0, 22); g.lineTo(3, 20); g.fill();
  g.beginPath(); g.moveTo(7, 16); g.lineTo(10, 22); g.lineTo(7, 20); g.fill();
  return s;
}
const _chama = new Map();
function chamaMotor(cor, comp) {
  comp = Math.max(8, Math.floor(comp / 3) * 3);
  const k = cor.join() + ":" + comp;
  let s = _chama.get(k);
  if (!s) {
    const w = 22, h = comp + 6;
    s = novoCanvas(w, h);
    const g = s.getContext("2d");
    for (let i = 10; i > 0; i--) {
      const f = i / 10;
      let c = misturar(escurecer(cor, 0.25), BRANCO, (1 - f) ** 2 * 0.9);
      c = escurecer(c, 0.35 + 0.65 * (1 - f));
      const ww = Math.max(2, w * f), hh = Math.max(3, h * (0.35 + 0.65 * f));
      g.fillStyle = css(c); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(w / 2, hh / 2, ww / 2, hh / 2, 0, 0, TAU); g.fill();
    }
    _chama.set(k, s);
  }
  return s;
}

// ---------------------------------------------------------------- áudio
const SONS = ["laser", "laser2", "hit", "explosao", "explosao_g", "bomba", "powerup", "vida", "moeda", "item_raro", "menu",
  "ok", "erro", "conquista", "alerta", "evento", "mina", "dash", "warp", "missil", "graze", "especial", "frenesi",
  "escudo", "teleporte", "elite", "dano", "laser_chefe", "fase", "inicio"];
const MUSICAS = { menu: "musica_menu", jogo: "musica_jogo", chefe: "musica_chefe" };
class Audio {
  constructor() {
    this.ok = false; this.buf = {}; this.ultimo = {}; this.vozes = 0;
    this.faixaPedida = null; this.faixaAtual = null; this.fonteMus = null; this.ganhoMus = null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ac = new AC();
      this.sfx = this.ac.createGain(); this.sfx.connect(this.ac.destination);
      this.mus = this.ac.createGain(); this.mus.connect(this.ac.destination);
      this.ok = true;
      this.atualizarVolume();
    } catch (e) { console.warn("sem áudio", e); }
  }
  destravar() { if (this.ok && this.ac.state !== "running") this.ac.resume().catch(() => {}); }
  async carregar(nome, progresso) {
    try {
      const r = await fetch(`${nome}.mp3`);
      const dados = await r.arrayBuffer();
      this.buf[nome] = await new Promise((ok, erro) => this.ac.decodeAudioData(dados, ok, erro));
    } catch (e) { console.warn("som", nome, e); }
    if (progresso) progresso();
  }
  async carregarTudo(progresso) {
    if (!this.ok) return;
    const lista = SONS.concat(Object.values(MUSICAS));
    let feitos = 0;
    const passo = () => progresso(++feitos / lista.length);
    const fila = lista.slice();
    const trab = async () => { while (fila.length) await this.carregar(fila.shift(), passo); };
    await Promise.all([trab(), trab(), trab(), trab()]);
  }
  tocar(nome, vol = 1, intervalo = 0) {
    if (!this.ok || this.ac.state !== "running") return;
    const b = this.buf[nome];
    if (!b) return;
    const agora = performance.now();
    if (intervalo) { if (agora - (this.ultimo[nome] || -1e9) < intervalo) return; this.ultimo[nome] = agora; }
    if (this.vozes > 22) return;
    const src = this.ac.createBufferSource(); src.buffer = b;
    const g = this.ac.createGain(); g.gain.value = clamp(vol, 0, 1);
    src.connect(g); g.connect(this.sfx);
    this.vozes++;
    src.onended = () => { this.vozes--; g.disconnect(); };
    src.start();
  }
  tocarMusica(faixa) {
    if (!this.ok || faixa === this.faixaPedida) return;
    this.faixaPedida = faixa;
    this._trocar();
  }
  _trocar() {
    const b = this.buf[MUSICAS[this.faixaPedida]];
    if (!b || this.ac.state !== "running") return;
    const t = this.ac.currentTime;
    if (this.fonteMus) {
      const velha = this.fonteMus, gv = this.ganhoMus;
      gv.gain.cancelScheduledValues(t); gv.gain.setValueAtTime(gv.gain.value, t); gv.gain.linearRampToValueAtTime(0, t + 0.5);
      setTimeout(() => { try { velha.stop(); } catch (e) {} gv.disconnect(); }, 700);
    }
    const src = this.ac.createBufferSource(); src.buffer = b; src.loop = true;
    const g = this.ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.9);
    src.connect(g); g.connect(this.mus); src.start(t + 0.05);
    this.fonteMus = src; this.ganhoMus = g; this.faixaAtual = this.faixaPedida;
  }
  verificar() { // chamada a cada quadro: inicia a música assim que o áudio for liberado
    if (this.ok && this.faixaPedida && this.faixaAtual !== this.faixaPedida && this.ac.state === "running") this._trocar();
  }
  atualizarVolume() {
    if (!this.ok) return;
    this.sfx.gain.value = clamp(SAVE.config.vol_sfx, 0, 1);
    this.mus.gain.value = clamp(SAVE.config.vol_musica * 0.7, 0, 1);
  }
}
const AUDIO = new Audio();

// ---------------------------------------------------------------- imagens
const IMG = {};
function carregarImagem(nome) {
  return new Promise((ok) => {
    const i = new Image();
    i.onload = async () => { // já deixa a imagem decodificada, para não engasgar na primeira vez que aparece
      try { IMG[nome] = await createImageBitmap(i); } catch (e) { IMG[nome] = i; }
      ok();
    };
    i.onerror = () => { console.warn("imagem", nome); ok(); };
    i.src = nome;
  });
}

// ---------------------------------------------------------------- notificações e tremor
class Notificacoes {
  constructor() { this.fila = []; this.atual = null; this.t = 0; }
  adicionar(titulo, txt, cor = AMARELO, som = "conquista") { this.fila.push([titulo, txt, cor, som]); }
  desenhar(c) {
    if (!this.atual && this.fila.length) { this.atual = this.fila.shift(); this.t = 0; if (this.atual[3]) AUDIO.tocar(this.atual[3]); }
    if (!this.atual) return;
    this.t++;
    const dur = 230, [titulo, txt, cor] = this.atual;
    const k = this.t < 18 ? 1 - (1 - this.t / 18) ** 3 : this.t > dur - 18 ? (dur - this.t) / 18 : 1;
    const w = Math.max(360, larguraTexto(txt, 15) + 70);
    const x = LARGURA - (w + 14) * k, y = 96;
    painel(c, x, y, w, 62, cor, 215);
    diamante(c, x + 26, y + 31, 12, cor);
    texto(c, titulo, 13, cor, x + 48, y + 10);
    texto(c, txt, 15, BRANCO, x + 48, y + 30);
    if (this.t >= dur) this.atual = null;
  }
}
const NOTIF = new Notificacoes();
const TREMOR = { v: 0 };
function tremer(i) { if (SAVE.config.tremor !== false) TREMOR.v = Math.max(TREMOR.v, i); }

// ---------------------------------------------------------------- entrada
const ENTRADA = {
  teclas: new Set(), eventos: [], ponteiros: new Map(),
  tecla(...cods) { return cods.some((c) => this.teclas.has(c)); },
};
const K_CIMA = ["ArrowUp", "KeyW"], K_BAIXO = ["ArrowDown", "KeyS"], K_ESQ = ["ArrowLeft", "KeyA"], K_DIR = ["ArrowRight", "KeyD"];
const K_OK = ["Enter", "NumpadEnter", "Space"], K_VOLTAR = ["Escape", "Backspace"];
const tem = (lista, c) => lista.includes(c);
function posLogica(ev) {
  const r = tela.getBoundingClientRect();
  return [(ev.clientX - r.left) / r.width * LARGURA, (ev.clientY - r.top) / r.height * ALTURA];
}
class Toque {
  constructor() {
    this.ativo = CELULAR; this.movId = null; this.movUlt = null; this.delta = [0, 0]; this.ultDir = [0, -1];
    this.pedidos = []; this.apertados = new Map();
  }
  botaoEm(x, y) {
    for (const [n, [bx, by, r]] of Object.entries(Toque.BOTOES)) if ((x - bx) ** 2 + (y - by) ** 2 <= (r + 14) ** 2) return n;
    return null;
  }
  soltarTudo() { this.movId = null; this.movUlt = null; this.delta = [0, 0]; this.apertados.clear(); this.pedidos = []; }
  evento(ev) { // eventos de ponteiro tipo toque durante a partida
    if (ev.tipo === "baixo") {
      const b = this.botaoEm(ev.x, ev.y);
      if (b) { this.pedidos.push(b); this.apertados.set(ev.id, b); }
      else if (this.movId === null) { this.movId = ev.id; this.movUlt = [ev.x, ev.y]; }
    } else if (ev.tipo === "move") {
      if (ev.id === this.movId && this.movUlt) {
        const s = SAVE.config.sensibilidade || 1.3;
        const dx = (ev.x - this.movUlt[0]) * s, dy = (ev.y - this.movUlt[1]) * s;
        this.delta[0] += dx; this.delta[1] += dy;
        if (dx * dx + dy * dy > 4) { const n = Math.hypot(dx, dy); this.ultDir = [dx / n, dy / n]; }
        this.movUlt = [ev.x, ev.y];
      }
    } else if (ev.tipo === "cima") {
      if (ev.id === this.movId) { this.movId = null; this.movUlt = null; }
      this.apertados.delete(ev.id);
    }
  }
  pegarDelta() { const d = this.delta; this.delta = [0, 0]; return d; }
}
// fora da classe para funcionar em aparelhos com WebView antigo (Android 7 a 9 sem atualização)
Toque.BOTOES = { especial: [LARGURA - 92, ALTURA - 104, 64], esquiva: [LARGURA - 232, ALTURA - 70, 50],
    bomba: [LARGURA - 92, ALTURA - 262, 46], pausa: [LARGURA - 42, 132, 28] };
const TOQUE = new Toque();
const dica = (teclado, toque) => (TOQUE.ativo ? toque : teclado);

function instalarEntrada() {
  addEventListener("keydown", (e) => {
    AUDIO.destravar();
    if (e.target && /INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)) return; // digitando no formulário de conta
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (!e.repeat) ENTRADA.eventos.push({ tipo: "tecla", code: e.code });
    ENTRADA.teclas.add(e.code);
  });
  addEventListener("keyup", (e) => ENTRADA.teclas.delete(e.code));
  addEventListener("blur", () => { ENTRADA.teclas.clear(); ENTRADA.eventos.push({ tipo: "foco" }); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) ENTRADA.eventos.push({ tipo: "foco" }); });
  const pe = (tipo) => (e) => {
    e.preventDefault();
    AUDIO.destravar();
    const toque = e.pointerType !== "mouse";
    if (toque && !TOQUE.ativo) TOQUE.ativo = true;
    const [x, y] = posLogica(e);
    const ev = { tipo, x, y, id: e.pointerId, toque, botoes: e.buttons };
    if (tipo === "move") {
      const ant = ENTRADA.ponteiros.get(e.pointerId);
      ev.dy = ant ? y - ant[1] : 0;
      if (ant || !toque) ENTRADA.ponteiros.set(e.pointerId, [x, y]);
      if (!ant && toque) return;
    } else if (tipo === "baixo") {
      ENTRADA.ponteiros.set(e.pointerId, [x, y]);
      try { tela.setPointerCapture(e.pointerId); } catch (er) {}
    } else ENTRADA.ponteiros.delete(e.pointerId);
    ENTRADA.eventos.push(ev);
  };
  tela.addEventListener("pointerdown", pe("baixo"));
  tela.addEventListener("pointermove", pe("move"));
  tela.addEventListener("pointerup", pe("cima"));
  tela.addEventListener("pointercancel", pe("cima"));
  tela.addEventListener("wheel", (e) => { e.preventDefault(); ENTRADA.eventos.push({ tipo: "roda", dy: Math.sign(e.deltaY) }); }, { passive: false });
  tela.addEventListener("contextmenu", (e) => e.preventDefault());
}
// toque/clique de menu: qualquer ponteiro pressionado
const cliqueMenu = (ev) => (ev.tipo === "baixo" ? [ev.x, ev.y] : null);
const dentro = (p, x, y, w, h) => p && p[0] >= x && p[0] <= x + w && p[1] >= y && p[1] <= y + h;
const BOTAO_VOLTAR = [16, 14, 124, 44];
function desenharBotaoVoltar(c) {
  const [x, y, w, h] = BOTAO_VOLTAR;
  painel(c, x, y, w, h, AZUL_CLARO, 180, false);
  c.fillStyle = css(COR_DESTAQUE); c.beginPath();
  c.moveTo(x + 16, y + h / 2); c.lineTo(x + 28, y + h / 2 - 9); c.lineTo(x + 28, y + h / 2 + 9); c.fill();
  texto(c, "VOLTAR", 16, BRANCO, x + 38, y + h / 2, "midleft");
}
function desenharBotao(c, x, y, w, h, txt, ativo = true, cor = COR_DESTAQUE) {
  retArred(c, x, y, w, h, 10); c.fillStyle = ativo ? "rgb(0,60,60)" : "rgb(20,26,40)"; c.fill();
  c.strokeStyle = css(ativo ? cor : [70, 80, 100]); c.lineWidth = 2; c.stroke();
  texto(c, txt, 18, ativo ? cor : BRANCO, x + w / 2, y + h / 2, "center");
}
function telaCheia() {
  const d = document;
  try {
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else {
      const el = d.documentElement;
      const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: "hide" });
      if (p && p.then) p.then(() => { try { screen.orientation.lock("landscape").catch(() => {}); } catch (e) {} }).catch(() => {});
    }
  } catch (e) {}
}
