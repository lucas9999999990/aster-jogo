// ASTER (versão app) - telas, laço principal e instalação
"use strict";

let FUNDO = null;
const PILHA = [];
const topo = () => PILHA[PILHA.length - 1];
function irPara(t) { PILHA.length = 0; PILHA.push(t); }
function empilhar(t) { PILHA.push(t); }
function desempilhar() { PILHA.pop(); }
function instantaneo() { const s = novoCanvas(tela.width, tela.height); s.getContext("2d").drawImage(tela, 0, 0); return s; }
function fundoEscuro(c, snap, a = 170) { c.drawImage(snap, 0, 0, LARGURA, ALTURA); c.fillStyle = `rgba(0,0,0,${a / 255})`; c.fillRect(0, 0, LARGURA, ALTURA); }
function ajustarVolume(chave, d) { SAVE.config[chave] = Math.round(clamp(SAVE.config[chave] + d, 0, 1) * 100) / 100; AUDIO.atualizarVolume(); AUDIO.tocar("menu"); }

// ---------------------------------------------------------------- instalação (PWA)
const INSTALAR = { prompt: null };
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); INSTALAR.prompt = e; });
const EH_APP = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
const EH_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
function podeInstalar() { return !NATIVO && !EH_APP && (INSTALAR.prompt || EH_IOS || CELULAR); }

// ---------------------------------------------------------------- aviso de versão nova (APK e programa do Windows)
const NO_ANDROID = location.hostname === "appassets.androidplatform.net";
const DA_LOJA = /AsterLoja/.test(navigator.userAgent); // na Play Store quem atualiza é a própria loja
const BOTAO_ATUALIZAR = [LARGURA - 446, 54, 420, 46];
const ATUALIZACAO = {
  nova: null, _ultima: 0,
  maior(a, b) { // "3.10" é maior que "3.9"
    const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
  },
  async verificar() {
    if (!NATIVO || DA_LOJA || Date.now() - this._ultima < 3600000) return;
    this._ultima = Date.now();
    try {
      const r = await fetch("https://lucas9999999990.github.io/aster-jogo/versao.json?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json(), link = NO_ANDROID ? d.apk : d.exe;
      if (!/^\d+(\.\d+){0,2}$/.test(d.versao) || !String(link).startsWith("https://github.com/lucas9999999990/aster-jogo/releases/download/")) return;
      if (!this.maior(d.versao, VERSAO) || (this.nova && this.nova.versao === d.versao)) return;
      this.nova = { versao: d.versao, link };
      NOTIF.adicionar("VERSÃO NOVA DO ASTER", `A ${d.versao} já pode ser baixada pelo menu`, COR_DESTAQUE, "ok");
    } catch (e) { this._ultima = 0; } // sem internet: tenta na próxima vez
  },
  baixar() {
    if (!this.nova) return;
    if (NO_ANDROID) location.href = this.nova.link; else window.open(this.nova.link); // abre no navegador do aparelho
  },
};

class TelaInstalar {
  constructor(snap) { this.snap = snap; }
  eventos(evs) { for (const ev of evs) if (cliqueMenu(ev) || ev.tipo === "tecla") { desempilhar(); return; } }
  atualizar() {}
  desenhar(c) {
    fundoEscuro(c, this.snap, 200);
    painel(c, LARGURA / 2 - 420, 120, 840, 460, CIANO, 230);
    tituloBrilhante(c, "INSTALAR O ASTER", 38, CIANO, LARGURA / 2, 170, false);
    const linhas = EH_IOS ? ["No iPhone/iPad (Safari):", "1. Toque no botão Compartilhar (quadrado com a seta para cima).",
      "2. Escolha \"Adicionar à Tela de Início\".", "3. Abra o ASTER pelo ícone: ele funciona mesmo sem internet."]
      : ["No Android (Chrome):", "1. Toque no menu ⋮ do Chrome (canto superior direito).",
        "2. Escolha \"Instalar app\" ou \"Adicionar à tela inicial\".", "3. Abra o ASTER pelo ícone: ele funciona mesmo sem internet."];
    linhas.forEach((l, i) => texto(c, l, i ? 20 : 22, i ? COR_TEXTO : AMARELO, LARGURA / 2 - 370, 240 + i * 56));
    texto(c, "Toque para voltar", 16, AZUL_CLARO, LARGURA / 2, 540, "center");
  }
}

// ---------------------------------------------------------------- carregamento
class TelaCarregamento {
  constructor() { this.frac = 0; this.txt = "Carregando..."; this.pronto = false; this.t = 0; }
  eventos(evs) { if (this.pronto && evs.some((e) => cliqueMenu(e) || e.tipo === "tecla")) { AUDIO.destravar(); irPara(new TelaMenu()); } }
  atualizar() { this.t++; }
  desenhar(c) {
    c.fillStyle = "rgb(3,3,10)"; c.fillRect(0, 0, LARGURA, ALTURA);
    if (FUNDO) { FUNDO.atualizar(); FUNDO.desenhar(c); }
    tituloBrilhante(c, "ASTER", 110, AMARELO, LARGURA / 2, ALTURA / 2 - 80, true);
    if (!this.pronto) { barra(c, LARGURA / 2 - 250, ALTURA / 2 + 40, 500, 10, this.frac, COR_DESTAQUE); texto(c, this.txt, 16, COR_SUAVE, LARGURA / 2, ALTURA / 2 + 75, "center"); }
    else texto(c, TOQUE.ativo ? "TOQUE NA TELA PARA COMEÇAR" : "CLIQUE OU APERTE UMA TECLA PARA COMEÇAR", 24,
      this.t % 60 < 40 ? COR_DESTAQUE : escurecer(COR_DESTAQUE, 0.5), LARGURA / 2, ALTURA / 2 + 60, "center");
  }
}

// ---------------------------------------------------------------- menu principal
class TelaMenu {
  constructor() {
    this.sel = 0; this.modo = (SAVE.modo | 0) % 2; this.t = 0; this.confNova = 0; AUDIO.tocarMusica("menu"); ATUALIZACAO.verificar();
  }
  salva() { return partidaSalva(this.modo) || partidaSalva(1 - this.modo); }
  itens() { const l = [...(this.salva() ? ["CONTINUAR"] : []), "JOGAR", "HANGAR", "MELHORIAS", "CONQUISTAS", "RANKING", NUVEM.logado() ? "CONTA" : "ENTRAR / CRIAR CONTA", "OPÇÕES"]; if (podeInstalar()) l.push("INSTALAR APP"); if (ATUALIZACAO.nova) l.push("BAIXAR ATUALIZAÇÃO"); return l; }
  posItem(i, n) { const esp = n > 8 ? 42 : n > 7 ? 46 : 50; return 236 + i * esp; }
  escolher(it) {
    if (it === "JOGAR" && partidaSalva(this.modo) && this.confNova <= 0) { this.confNova = 200; AUDIO.tocar("erro"); return; }
    AUDIO.tocar("ok");
    if (it === "CONTINUAR") { const s = this.salva(); SAVE.modo = s.modo; irPara(new TelaJogo(s.modo, s)); empilhar(new TelaRetomar(topo())); }
    else if (it === "JOGAR") { apagarPartida(this.modo); SAVE.modo = this.modo; gravarSave(); irPara(new TelaJogo(this.modo)); }
    else if (it === "HANGAR") empilhar(new TelaHangar());
    else if (it === "MELHORIAS") empilhar(new TelaMelhorias());
    else if (it === "CONQUISTAS") empilhar(new TelaConquistas());
    else if (it === "OPÇÕES") empilhar(new TelaOpcoes());
    else if (it === "RANKING") empilhar(new TelaRanking(this.modo));
    else if (it === "CONTA" || it === "ENTRAR / CRIAR CONTA") empilhar(new TelaConta());
    else if (it === "BAIXAR ATUALIZAÇÃO") ATUALIZACAO.baixar();
    else if (it === "INSTALAR APP") {
      if (INSTALAR.prompt) { INSTALAR.prompt.prompt(); INSTALAR.prompt.userChoice.finally(() => { INSTALAR.prompt = null; }); }
      else empilhar(new TelaInstalar(instantaneo()));
    }
  }
  eventos(evs) {
    const itens = this.itens();
    for (const ev of evs) {
      const p = cliqueMenu(ev);
      if (p) {
        itens.forEach((it, i) => {
          const y = this.posItem(i, itens.length);
          if (dentro(p, 110, y - 21, 440, 41.9)) { this.sel = i; if (it === "JOGAR" && p[0] > 300 && this.confNova <= 0) { this.modo = 1 - this.modo; AUDIO.tocar("menu"); } else this.escolher(it); }
        });
        if (ATUALIZACAO.nova && dentro(p, ...BOTAO_ATUALIZAR)) this.escolher("BAIXAR ATUALIZAÇÃO");
        else if (dentro(p, 780, 160, 300, 380)) this.escolher("HANGAR");
      }
      if (ev.tipo === "tecla") {
        if (tem(K_CIMA, ev.code)) { this.sel = (this.sel - 1 + itens.length) % itens.length; AUDIO.tocar("menu"); }
        else if (tem(K_BAIXO, ev.code)) { this.sel = (this.sel + 1) % itens.length; AUDIO.tocar("menu"); }
        else if ((tem(K_ESQ, ev.code) || tem(K_DIR, ev.code)) && itens[this.sel] === "JOGAR") { this.modo = 1 - this.modo; this.confNova = 0; AUDIO.tocar("menu"); }
        else if (tem(K_OK, ev.code)) this.escolher(itens[this.sel]);
      }
    }
  }
  atualizar() { this.t++; if (this.confNova > 0) this.confNova--; FUNDO.atualizar(); }
  desenhar(c) {
    const itens = this.itens(), salva = this.salva();
    if (this.sel >= itens.length) this.sel = 0;
    FUNDO.desenhar(c);
    tituloBrilhante(c, "ASTER", 120, AMARELO, 330, 120, true);
    texto(c, `v${VERSAO}`, 13, COR_SUAVE, 330, 186, "center");
    if (NUVEM.logado()) texto(c, `PILOTO: ${NUVEM.apelido || "conectado"}`, 15, COR_DESTAQUE, LARGURA - 26, 22, "topright");
    else if (NUVEM.configurada()) texto(c, "VISITANTE · progresso salvo só neste aparelho", 14, AMARELO, LARGURA - 26, 22, "topright");
    itens.forEach((it, i) => {
      const y = this.posItem(i, itens.length), at = i === this.sel;
      const txt = it === "JOGAR" ? `JOGAR   <  ${["CAMPANHA", "BOSS RUSH"][this.modo]}  >` : it === "CONTINUAR" ? `CONTINUAR   SETOR ${salva.p.setor}  ·  ${formatar(salva.p.pontos)}` : it;
      const conf = it === "JOGAR" && this.confNova > 0;
      if (at) {
        const pul = 0.5 + 0.5 * Math.sin(this.t * 0.12);
        retArred(c, 120, y - 20, 420, 40, 10); c.fillStyle = "rgb(0,50,55)"; c.fill();
        c.strokeStyle = css(misturar(COR_DESTAQUE, BRANCO, pul * 0.3)); c.lineWidth = 2; c.stroke();
        c.fillStyle = css(COR_DESTAQUE); c.beginPath(); c.moveTo(134, y - 7); c.lineTo(146, y); c.lineTo(134, y + 7); c.fill();
      }
      if (conf) texto(c, dica("ENTER DE NOVO: APAGA A PARTIDA SALVA", "TOQUE DE NOVO: APAGA A SALVA"), 17, VERMELHO, 162, y, "midleft");
      else texto(c, txt, at ? 23 : 20, (it === "CONTINUAR" || it === "BAIXAR ATUALIZAÇÃO" || it === "INSTALAR APP" || it === "ENTRAR / CRIAR CONTA") && !at ? AMARELO : at ? COR_DESTAQUE : BRANCO, 162, y, "midleft");
    });
    if (itens[this.sel] === "CONTINUAR") {
      const q = new Date(salva.em), z = (n) => String(n).padStart(2, "0");
      texto(c, `${["Campanha", "Boss Rush"][salva.modo]}  ·  ${NAVES[salva.idx].nome}  ·  salva em ${z(q.getDate())}/${z(q.getMonth() + 1)} às ${z(q.getHours())}:${z(q.getMinutes())}`,
        14, COR_SUAVE, 130, this.posItem(itens.length, itens.length) - 12);
    } else if (itens[this.sel] === "JOGAR") {
      let d = this.modo === 0 ? "Atravesse setores, enfrente ondas e derrote o chefe de cada setor." : "Somente chefes, um atrás do outro. Quanto você aguenta?";
      if (TOQUE.ativo) d += "  (toque no modo para trocar)";
      texto(c, d, 14, COR_SUAVE, 130, this.posItem(itens.length, itens.length) - 12);
    }
    if (ATUALIZACAO.nova) desenharBotao(c, ...BOTAO_ATUALIZAR, `VERSÃO ${ATUALIZACAO.nova.versao}  ·  ${dica("CLIQUE", "TOQUE")} PARA BAIXAR`, true, AMARELO);
    const idx = SAVE.nave_sel;
    desenharNaveVitrine(c, idx, 930, 300, this.t, false, CORES_RASTRO[SAVE.rastro % CORES_RASTRO.length][1]);
    texto(c, NAVES[idx].nome, 26, COR_DESTAQUE, 930, 470, "center");
    texto(c, `ESPECIAL: ${NAVES[idx].esp_nome}`, 15, NAVES[idx].cor, 930, 502, "center");
    rodape(c, true);
  }
}
function rodape(c, completo) {
  painel(c, 14, ALTURA - 62, LARGURA - 28, 48, AZUL_CLARO, 170, false);
  diamante(c, 40, ALTURA - 38, 10, [80, 230, 255]);
  texto(c, `${formatar(SAVE.creditos)} créditos`, 17, [150, 240, 255], 58, ALTURA - 38, "midleft");
  if (completo) {
    texto(c, `RECORDE  ${formatar(SAVE.recorde)}`, 17, AMARELO, LARGURA / 2 - 120, ALTURA - 38, "center");
    texto(c, `CHEFES  ${SAVE.chefes_derrotados}`, 17, [255, 140, 160], LARGURA / 2 + 110, ALTURA - 38, "center");
    texto(c, `CONQUISTAS  ${SAVE.conquistas.length}/${CONQUISTAS.length}`, 17, COR_DESTAQUE, LARGURA - 34, ALTURA - 38, "midright");
  }
}
function desenharNaveVitrine(c, idx, cx, cy, t, bloqueada, corRastro) {
  const img = bloqueada ? REC.vitrineEscura[idx] : REC.vitrine[idx], fl = Math.sin(t * 0.05) * 8;
  c.strokeStyle = "rgb(20,60,80)"; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy + 125, 120, 20, 0, 0, TAU); c.stroke();
  desenharGlow(c, cx, cy + 125, 90, [0, 50, 70]);
  if (!bloqueada) {
    const cor = corRastro || NAVES[idx].cor, ch = chamaMotor(cor, 34 + 6 * Math.sin(t * 0.4));
    aditivo(c, () => c.drawImage(ch, cx - ch.width, cy + img.height / 2 + fl - 26, ch.width * 2, ch.height * 1.8));
    desenharGlow(c, cx, cy + img.height / 2 + fl - 10, 34 + 6 * Math.sin(t * 0.4), escurecer(cor, 0.9));
  }
  c.drawImage(img, cx - img.width / 2, cy - img.height / 2 + fl);
  if (bloqueada) texto(c, "BLOQUEADA", 22, [160, 170, 190], cx, cy + fl, "center");
}

// ---------------------------------------------------------------- hangar
class TelaHangar {
  constructor() { this.idx = SAVE.nave_sel; this.t = 0; this.msg = ""; this.msgT = 0; }
  acao(a) {
    if (a === "voltar") { gravarSave(); desempilhar(); return; }
    if (a === "esq") { this.idx = (this.idx + 8) % 9; AUDIO.tocar("menu"); }
    else if (a === "dir") { this.idx = (this.idx + 1) % 9; AUDIO.tocar("menu"); }
    else if (a === "ok") {
      const cfg = NAVES[this.idx];
      if (SAVE.naves.includes(this.idx)) { SAVE.nave_sel = this.idx; gravarSave(); AUDIO.tocar("ok"); this.msg = `${cfg.nome} equipada!`; this.msgT = 90; }
      else if (SAVE.creditos >= cfg.preco) {
        SAVE.creditos -= cfg.preco; SAVE.naves = [...new Set([...SAVE.naves, this.idx])].sort((a, b) => a - b); SAVE.nave_sel = this.idx;
        AUDIO.tocar("item_raro"); this.msg = `${cfg.nome} adquirida!`; this.msgT = 120; verificarConquistas(); gravarSave();
      } else { AUDIO.tocar("erro"); this.msg = "Créditos insuficientes. Jogue para ganhar mais!"; this.msgT = 120; }
    }
  }
  eventos(evs) {
    const px = 640, py = 100, ph = 500;
    for (const ev of evs) {
      const p = cliqueMenu(ev);
      if (p) {
        if (dentro(p, ...BOTAO_VOLTAR)) this.acao("voltar");
        else if (dentro(p, 96, 250, 70, 100)) this.acao("esq");
        else if (dentro(p, 494, 250, 70, 100)) this.acao("dir");
        else if (dentro(p, px + 130, py + ph - 74, 340, 48)) this.acao("ok");
        else {
          for (let i = 0; i < 9; i++) { const mx = 330 - 4 * 52 + i * 52; if (dentro(p, mx - 24, 496, 48, 48)) { this.idx = i; AUDIO.tocar("menu"); } }
          CORES_RASTRO.forEach((_, i) => { const cx = px + 42 + i * 34; if ((p[0] - cx) ** 2 + (p[1] - (py + 384)) ** 2 < 17 ** 2) { SAVE.rastro = i; AUDIO.tocar("menu"); } });
        }
      }
      if (ev.tipo === "tecla") {
        if (tem(K_ESQ, ev.code)) this.acao("esq");
        else if (tem(K_DIR, ev.code)) this.acao("dir");
        else if (ev.code === "Tab" || tem(K_CIMA, ev.code) || tem(K_BAIXO, ev.code)) { SAVE.rastro = (SAVE.rastro + (tem(K_CIMA, ev.code) ? 5 : 1)) % 6; AUDIO.tocar("menu"); }
        else if (tem(K_VOLTAR, ev.code)) this.acao("voltar");
        else if (tem(K_OK, ev.code)) this.acao("ok");
      }
    }
  }
  atualizar() { this.t++; FUNDO.atualizar(); if (this.msgT > 0) this.msgT--; }
  desenhar(c) {
    const idx = this.idx, cfg = NAVES[idx], possui = SAVE.naves.includes(idx), px = 640, py = 100, pw = 600, ph = 500;
    FUNDO.desenhar(c);
    tituloBrilhante(c, "HANGAR", 44, CIANO, LARGURA / 2, 50, false);
    desenharBotaoVoltar(c);
    desenharNaveVitrine(c, idx, 330, 300, this.t, !possui, CORES_RASTRO[SAVE.rastro % 6][1]);
    c.fillStyle = css(COR_DESTAQUE);
    c.beginPath(); c.moveTo(120, 300); c.lineTo(140, 285); c.lineTo(140, 315); c.fill();
    c.beginPath(); c.moveTo(540, 300); c.lineTo(520, 285); c.lineTo(520, 315); c.fill();
    for (let i = 0; i < 9; i++) {
      const mx = 330 - 4 * 52 + i * 52, my = 520;
      retArred(c, mx - 22, my - 22, 44, 44, 8); c.fillStyle = i === idx ? "rgb(0,60,60)" : "rgb(20,26,40)"; c.fill();
      c.strokeStyle = css(i === idx ? COR_DESTAQUE : [60, 70, 90]); c.lineWidth = i === idx ? 2 : 1; c.stroke();
      const ic = SAVE.naves.includes(i) ? REC.icones[i] : REC.iconesEscuros[i];
      c.drawImage(ic, mx - ic.width / 2, my - ic.height / 2);
      if (i === SAVE.nave_sel) circulo(c, mx + 16, my - 16, 4, AMARELO);
    }
    painel(c, px, py, pw, ph, cfg.cor, 205);
    texto(c, cfg.nome, 30, cfg.cor, px + 30, py + 22);
    texto(c, cfg.desc, 15, COR_TEXTO, px + 30, py + 64);
    [["VELOCIDADE", cfg.vel / 8], ["BLINDAGEM", cfg.vidas / 5], ["PODER DE FOGO", cfg.dano / 1.4], ["CADÊNCIA", 7 / cfg.cad]].forEach(([n, v], i) => {
      const y = py + 104 + i * 32; texto(c, n, 13, COR_SUAVE, px + 30, y); barra(c, px + 170, y + 3, 270, 10, v, cfg.cor);
    });
    texto(c, `${cfg.vidas} vidas`, 13, BRANCO, px + 456, py + 136);
    let y = py + 246;
    texto(c, "ESPECIAL", 13, COR_SUAVE, px + 30, y);
    texto(c, cfg.esp_nome, 22, misturar(cfg.cor, BRANCO, 0.3), px + 30, y + 20);
    quebrarTexto(cfg.esp_desc, 15, pw - 60).forEach((l, i) => texto(c, l, 15, COR_TEXTO, px + 30, y + 52 + i * 21));
    y = py + 350;
    const [nomeR, corR] = CORES_RASTRO[SAVE.rastro % 6];
    texto(c, dica("RASTRO DO MOTOR  [TAB / CIMA / BAIXO]", "RASTRO DO MOTOR  (toque na cor)"), 13, COR_SUAVE, px + 30, y);
    CORES_RASTRO.forEach(([, cr], i) => { const cx = px + 42 + i * 34; circulo(c, cx, y + 34, 11, cr); if (i === SAVE.rastro % 6) circulo(c, cx, y + 34, 14, BRANCO, 2); });
    texto(c, nomeR, 15, corR, px + 260, y + 26);
    const by = py + ph - 74;
    if (possui) {
      if (SAVE.nave_sel === idx) texto(c, "EQUIPADA", 22, AMARELO, px + pw / 2, by + 24, "center");
      else desenharBotao(c, px + 150, by, 300, 48, dica("ENTER  ·  EQUIPAR", "EQUIPAR"));
    } else {
      const pode = SAVE.creditos >= cfg.preco, cor = pode ? [150, 240, 255] : [200, 90, 100];
      retArred(c, px + 130, by, 340, 48, 10); c.fillStyle = pode ? "rgb(20,40,60)" : "rgb(40,20,26)"; c.fill(); c.strokeStyle = css(cor); c.lineWidth = 2; c.stroke();
      diamante(c, px + 200, by + 24, 10, cor); texto(c, `COMPRAR  ${formatar(cfg.preco)}`, 20, cor, px + 218, by + 24, "midleft");
    }
    rodape(c, false);
    if (this.msgT > 0) texto(c, this.msg, 17, AMARELO, LARGURA / 2, ALTURA - 38, "center");
    else texto(c, dica("ESQ/DIR trocar nave  ·  ENTER equipar/comprar  ·  ESC voltar", "Toque nas setas ou nas miniaturas para trocar de nave"), 15, AZUL_CLARO, LARGURA / 2 + 80, ALTURA - 38, "center");
  }
}

// ---------------------------------------------------------------- melhorias
class TelaMelhorias {
  constructor() { this.sel = 0; this.msg = ""; this.msgT = 0; }
  comprar() {
    const [uid, nome, , custos] = UPGRADES[this.sel], nv = nivelUpg(uid);
    if (nv >= custos.length) { AUDIO.tocar("erro"); this.msg = "Esta melhoria já está no nível máximo."; }
    else if (SAVE.creditos < custos[nv]) { AUDIO.tocar("erro"); this.msg = "Créditos insuficientes."; }
    else { SAVE.creditos -= custos[nv]; SAVE.upgrades[uid] = nv + 1; AUDIO.tocar("powerup"); this.msg = `${nome} melhorado para o nível ${nv + 1}!`; verificarConquistas(); gravarSave(); }
    this.msgT = 100;
  }
  eventos(evs) {
    const px = LARGURA / 2 - 480, pw = 960;
    for (const ev of evs) {
      const p = cliqueMenu(ev);
      if (p) {
        if (dentro(p, ...BOTAO_VOLTAR)) { gravarSave(); desempilhar(); return; }
        UPGRADES.forEach((_, i) => { if (dentro(p, px, 116 + i * 64, pw, 56)) { if (this.sel === i) this.comprar(); else { this.sel = i; AUDIO.tocar("menu"); } } });
      }
      if (ev.tipo === "tecla") {
        if (tem(K_CIMA, ev.code)) { this.sel = (this.sel + 7) % 8; AUDIO.tocar("menu"); }
        else if (tem(K_BAIXO, ev.code)) { this.sel = (this.sel + 1) % 8; AUDIO.tocar("menu"); }
        else if (tem(K_VOLTAR, ev.code)) { gravarSave(); desempilhar(); return; }
        else if (tem(K_OK, ev.code)) this.comprar();
      }
    }
  }
  atualizar() { FUNDO.atualizar(); if (this.msgT > 0) this.msgT--; }
  desenhar(c) {
    const px = LARGURA / 2 - 480, pw = 960;
    FUNDO.desenhar(c);
    tituloBrilhante(c, "MELHORIAS PERMANENTES", 40, AMARELO, LARGURA / 2, 50, false);
    texto(c, "Valem para todas as naves e todas as partidas", 15, COR_SUAVE, LARGURA / 2, 88, "center");
    desenharBotaoVoltar(c);
    UPGRADES.forEach(([uid, nome, desc, custos], i) => {
      const y = 116 + i * 64, at = i === this.sel, nv = nivelUpg(uid);
      painel(c, px, y, pw, 56, at ? COR_DESTAQUE : [70, 80, 110], at ? 200 : 160, at);
      texto(c, nome, 20, at ? COR_DESTAQUE : BRANCO, px + 24, y + 7);
      texto(c, desc, 14, COR_SUAVE, px + 24, y + 33);
      for (let k = 0; k < custos.length; k++) { retArred(c, px + 470 + k * 34, y + 20, 28, 14, 3); c.fillStyle = css(k < nv ? AMARELO : [50, 56, 74]); c.fill(); }
      if (nv >= custos.length) texto(c, "MÁXIMO", 18, AMARELO, px + pw - 28, y + 28, "midright");
      else { const cor = SAVE.creditos >= custos[nv] ? [150, 240, 255] : [200, 90, 100]; diamante(c, px + pw - 140, y + 28, 9, cor); texto(c, formatar(custos[nv]), 19, cor, px + pw - 124, y + 28, "midleft"); }
    });
    rodape(c, false);
    if (this.msgT > 0) texto(c, this.msg, 17, AMARELO, LARGURA / 2 + 60, ALTURA - 38, "center");
    else texto(c, dica("CIMA/BAIXO escolher  ·  ENTER comprar  ·  ESC voltar", "Toque para escolher  ·  toque de novo para comprar"), 15, AZUL_CLARO, LARGURA / 2 + 60, ALTURA - 38, "center");
  }
}

// ---------------------------------------------------------------- conquistas
class TelaConquistas {
  constructor() { this.scroll = 0; this.alvo = 0; }
  eventos(evs) {
    const maxS = Math.max(0, CONQUISTAS.length - 8);
    for (const ev of evs) {
      const p = cliqueMenu(ev);
      if (p && dentro(p, ...BOTAO_VOLTAR)) { desempilhar(); return; }
      if (ev.tipo === "move" && (ev.toque || ev.botoes & 1) && ev.dy) { this.alvo = clamp(this.alvo - ev.dy / 62, 0, maxS); this.scroll = this.alvo; }
      if (ev.tipo === "roda") this.alvo = clamp(Math.round(this.alvo) + ev.dy, 0, maxS);
      if (ev.tipo === "tecla") {
        if (tem(K_VOLTAR, ev.code) || tem(K_OK, ev.code)) { desempilhar(); return; }
        if (tem(K_CIMA, ev.code)) this.alvo = Math.max(0, Math.round(this.alvo) - 1);
        else if (tem(K_BAIXO, ev.code)) this.alvo = Math.min(maxS, Math.round(this.alvo) + 1);
      }
    }
  }
  atualizar() { FUNDO.atualizar(); this.scroll += (this.alvo - this.scroll) * 0.25; }
  desenhar(c) {
    FUNDO.desenhar(c);
    const feitas = SAVE.conquistas.length, px = LARGURA / 2 - 470, pw = 940, alt = 62;
    tituloBrilhante(c, "CONQUISTAS", 42, AMARELO, LARGURA / 2, 46, false);
    texto(c, `${feitas} de ${CONQUISTAS.length} desbloqueadas`, 15, COR_SUAVE, LARGURA / 2, 84, "center");
    barra(c, LARGURA / 2 - 200, 102, 400, 8, feitas / CONQUISTAS.length, AMARELO);
    desenharBotaoVoltar(c);
    c.save(); c.beginPath(); c.rect(px, 124, pw, 8 * alt); c.clip();
    CONQUISTAS.forEach(([cid, nome, desc, rc, chave, meta], i) => {
      const y = 124 + (i - this.scroll) * alt;
      if (y < 124 - alt || y > 124 + 8 * alt) return;
      const ok = SAVE.conquistas.includes(cid), cor = ok ? AMARELO : [90, 100, 125];
      painel(c, px, y + 3, pw, alt - 8, cor, ok ? 190 : 150, ok);
      diamante(c, px + 30, y + alt / 2, 13, ok ? cor : [40, 45, 60], cor);
      texto(c, nome, 19, ok ? AMARELO : BRANCO, px + 58, y + 10);
      texto(c, desc, 14, COR_SUAVE, px + 58, y + 34);
      if (ok) texto(c, "CONCLUÍDA", 15, COR_DESTAQUE, px + pw - 24, y + 14, "topright");
      else { const at = Math.min(valorConquista(chave), meta); barra(c, px + pw - 290, y + 20, 170, 8, at / meta, [120, 160, 220]); texto(c, `${formatar(at)}/${formatar(meta)}`, 13, COR_SUAVE, px + pw - 110, y + 14); }
      texto(c, `+${rc}`, 13, [150, 240, 255], px + pw - 24, y + 36, "topright");
    });
    c.restore();
    texto(c, dica("CIMA/BAIXO rolar  ·  ESC voltar", "Arraste para rolar a lista"), 15, AZUL_CLARO, LARGURA / 2, ALTURA - 50, "center");
  }
}

// ---------------------------------------------------------------- opções
class TelaOpcoes {
  constructor() { this.sel = 0; }
  itens() {
    const c = SAVE.config, lig = (v, f = false) => ((v === undefined ? !f : v) ? "LIGADO" : "DESLIGADO");
    return [["Volume da música", `${Math.round(c.vol_musica * 100)}%`, "vol_musica"], ["Volume dos efeitos", `${Math.round(c.vol_sfx * 100)}%`, "vol_sfx"],
      ["Qualidade gráfica", ["BAIXA", "MÉDIA", "ALTA"][qualidade()], "qualidade"], ["Tela cheia", document.fullscreenElement ? "LIGADA" : "DESLIGADA", "tela_cheia"],
      ["Tremor de tela", lig(c.tremor), "tremor"], ["Tiro automático (teclado)", lig(c.auto_tiro, true), "auto_tiro"],
      ["Números de pontos", lig(c.numeros), "numeros"], ["Sensibilidade do toque", `${(c.sensibilidade || 1.3).toFixed(1)}x`, "sensibilidade"],
      ["Mostrar FPS", lig(c.fps, true), "fps"], ["Voltar", "", null]];
  }
  mudar(chave, d) {
    const c = SAVE.config;
    if (!chave) { gravarSave(); desempilhar(); return; }
    if (chave.startsWith("vol")) { ajustarVolume(chave, 0.1 * d); return; }
    if (chave === "qualidade") { c.qualidade = (qualidade() + d + 3) % 3; ajustarResolucao(); }
    else if (chave === "sensibilidade") c.sensibilidade = Math.round(clamp((c.sensibilidade || 1.3) + 0.1 * d, 0.6, 2.5) * 10) / 10;
    else if (chave === "tela_cheia") telaCheia();
    else c[chave] = !(c[chave] === undefined ? ["tremor", "numeros"].includes(chave) : c[chave]);
    AUDIO.tocar("menu");
  }
  eventos(evs) {
    const itens = this.itens(), px = LARGURA / 2 - 360, pw = 720, alt = 54, y0 = 108;
    for (const ev of evs) {
      const p = cliqueMenu(ev);
      if (p) {
        if (dentro(p, ...BOTAO_VOLTAR)) { gravarSave(); desempilhar(); return; }
        itens.forEach(([, , ch], i) => {
          if (dentro(p, px, y0 + i * alt, pw, alt - 6)) {
            this.sel = i;
            const graduado = ["vol_musica", "vol_sfx", "qualidade", "sensibilidade"].includes(ch);
            this.mudar(ch, graduado && p[0] < px + pw * 0.62 ? -1 : 1);
          }
        });
      }
      if (ev.tipo === "tecla") {
        if (tem(K_CIMA, ev.code)) { this.sel = (this.sel - 1 + itens.length) % itens.length; AUDIO.tocar("menu"); }
        else if (tem(K_BAIXO, ev.code)) { this.sel = (this.sel + 1) % itens.length; AUDIO.tocar("menu"); }
        else if (tem(K_VOLTAR, ev.code)) { gravarSave(); desempilhar(); return; }
        else if (tem(K_ESQ, ev.code) || tem(K_DIR, ev.code) || tem(K_OK, ev.code)) {
          const ch = itens[this.sel][2];
          if (!ch && !tem(K_OK, ev.code)) continue;
          this.mudar(ch, tem(K_ESQ, ev.code) ? -1 : 1);
          if (!ch) return;
        }
      }
    }
  }
  atualizar() { FUNDO.atualizar(); }
  desenhar(c) {
    const itens = this.itens(), px = LARGURA / 2 - 360, pw = 720, alt = 54, y0 = 108;
    FUNDO.desenhar(c);
    tituloBrilhante(c, "OPÇÕES", 44, CIANO, LARGURA / 2, 56, false);
    desenharBotaoVoltar(c);
    itens.forEach(([nome, valor], i) => {
      const y = y0 + i * alt, at = i === this.sel;
      painel(c, px, y, pw, alt - 6, at ? COR_DESTAQUE : [70, 80, 110], at ? 195 : 150, at);
      texto(c, nome, 19, at ? COR_DESTAQUE : BRANCO, px + 26, y + (alt - 6) / 2, "midleft");
      if (valor) texto(c, at || TOQUE.ativo ? `<  ${valor}  >` : valor, 18, AMARELO, px + pw - 26, y + (alt - 6) / 2, "midright");
    });
    texto(c, dica("CIMA/BAIXO escolher  ·  ESQ/DIR alterar  ·  ESC voltar", "Toque à esquerda do valor para diminuir e à direita para aumentar"), 15, AZUL_CLARO, LARGURA / 2, ALTURA - 24, "center");
  }
}

// ---------------------------------------------------------------- jogo
class TelaJogo {
  constructor(modo, salva = null) {
    this.modo = modo; this.tSalvar = 0; this.p = salva ? Partida.restaurar(FUNDO, salva) : new Partida(FUNDO, SAVE.nave_sel, modo);
    TOQUE.soltarTudo(); AUDIO.tocarMusica(modo === 1 || this.p.estado === "chefe" ? "chefe" : "jogo"); AUDIO.tocar("inicio", 0.7);
  }
  pausar() { TOQUE.soltarTudo(); guardarPartida(this.p); empilhar(new TelaPausa(this, instantaneo())); }
  eventos(evs) {
    const p = this.p;
    for (const ev of evs) {
      if (ev.tipo === "tecla") {
        if (ev.code === "Escape" || ev.code === "KeyP") { this.pausar(); return; }
        if (ev.code === "KeyB" || ev.code === "KeyQ") p.usarBomba();
        else if (ev.code === "KeyE" || ev.code === "KeyL") p.usarEspecial();
        else if (ev.code === "ShiftLeft" || ev.code === "ShiftRight" || ev.code === "KeyK") p.esquivar(...p.dir);
      } else if (ev.tipo === "foco") { if (!p.fim) { this.pausar(); return; } }
      else if (ev.toque && ["baixo", "move", "cima"].includes(ev.tipo)) TOQUE.evento(ev);
    }
    while (TOQUE.pedidos.length) {
      const n = TOQUE.pedidos.shift();
      if (n === "especial") p.usarEspecial();
      else if (n === "bomba") p.usarBomba();
      else if (n === "esquiva") { const d = p.dir[0] || p.dir[1] ? p.dir : TOQUE.ultDir; p.esquivar(...d); }
      else if (n === "pausa") { this.pausar(); return; }
    }
  }
  atualizar() {
    const p = this.p;
    if (p.pedirPosChefe) {
      p.pedirPosChefe = false;
      const snap = instantaneo();
      TOQUE.soltarTudo();
      const loja = () => empilhar(new TelaLoja(p, snap, () => { desempilhar(); TOQUE.soltarTudo(); p.proximoSetor(); guardarPartida(p); }));
      if (p.perkFeito) loja();
      else empilhar(new TelaPerks(p, snap, () => { desempilhar(); p.perkFeito = true; loja(); guardarPartida(p); }));
      guardarPartida(p);
      return;
    }
    p.marcar();
    if (p.congelar > 0) { p.congelar--; return; }
    p.atualizar();
    if (p.jog.morto && !this.apagada) { this.apagada = true; apagarPartida(p.modo); gravarSave(); }
    if (++this.tSalvar >= 1200) { this.tSalvar = 0; guardarPartida(p, false); } // a cada 20 s, só no aparelho
    if (p.fim) irPara(new TelaResultado(p));
  }
  desenhar(c, alfa = 1) { this.p.desenharSuave(c, alfa); }
}

// contagem 3, 2, 1 ao continuar uma partida salva
class TelaRetomar {
  constructor(jogo) { this.jogo = jogo; this.t = 180; }
  eventos(evs) { for (const ev of evs) if (ev.toque) TOQUE.evento(ev); TOQUE.pedidos = []; }
  atualizar() {
    if (this.t % 60 === 0) AUDIO.tocar("menu");
    if (--this.t <= 0) { TOQUE.delta = [0, 0]; desempilhar(); }
  }
  desenhar(c) {
    this.jogo.p.desenhar(c);
    c.fillStyle = "rgba(0,0,0,0.45)"; c.fillRect(0, 0, LARGURA, ALTURA);
    texto(c, "CONTINUANDO A MISSÃO", 24, COR_DESTAQUE, LARGURA / 2, ALTURA / 2 - 90, "center");
    texto(c, String(Math.max(1, Math.ceil(this.t / 60))), 110, AMARELO, LARGURA / 2, ALTURA / 2, "center");
  }
}
function partidaAberta() { const t = PILHA.find((x) => x instanceof TelaJogo); return t ? t.p : null; }

class TelaPausa {
  constructor(jogo, snap) { this.jogo = jogo; this.snap = snap; this.sel = 0; this.confirmar = false; AUDIO.tocar("menu"); }
  posY(i) { return ALTURA / 2 - 78 + i * 52; }
  salvarSair() { guardarPartida(this.jogo.p); AUDIO.tocar("ok"); irPara(new TelaMenu()); }
  encerrar() { if (this.confirmar) irPara(new TelaResultado(this.jogo.p)); else { this.confirmar = true; AUDIO.tocar("erro"); } }
  volume(i, d) { ajustarVolume(i === 2 ? "vol_musica" : "vol_sfx", d); }
  usar(i) { if (i === 0) desempilhar(); else if (i === 1) this.salvarSair(); else if (i === 4) this.encerrar(); }
  eventos(evs) {
    for (const ev of evs) {
      const p = cliqueMenu(ev);
      if (p) for (let i = 0; i < 5; i++) if (dentro(p, LARGURA / 2 - 230, this.posY(i) - 22, 460, 44)) {
        this.sel = i;
        if (i !== 4) this.confirmar = false;
        if (i === 2 || i === 3) this.volume(i, p[0] < LARGURA / 2 ? -0.1 : 0.1); else { this.usar(i); return; }
      }
      if (ev.tipo === "tecla") {
        if (ev.code === "Escape" || ev.code === "KeyP") { desempilhar(); return; }
        if (tem(K_CIMA, ev.code) || tem(K_BAIXO, ev.code)) { this.sel = (this.sel + (tem(K_CIMA, ev.code) ? 4 : 1)) % 5; this.confirmar = false; AUDIO.tocar("menu"); }
        else if ((tem(K_ESQ, ev.code) || tem(K_DIR, ev.code)) && (this.sel === 2 || this.sel === 3)) this.volume(this.sel, tem(K_DIR, ev.code) ? 0.1 : -0.1);
        else if (ev.code === "KeyR") { this.salvarSair(); return; }
        else if (tem(K_OK, ev.code)) { this.usar(this.sel); return; }
      }
    }
  }
  atualizar() {}
  desenhar(c) {
    fundoEscuro(c, this.snap);
    painel(c, LARGURA / 2 - 260, ALTURA / 2 - 200, 520, 400, AMARELO, 215);
    tituloBrilhante(c, "PAUSA", 48, AMARELO, LARGURA / 2, ALTURA / 2 - 148, false);
    TelaPausa.OPCOES.forEach((op, i) => {
      const y = this.posY(i);
      let cor = i === this.sel ? COR_DESTAQUE : BRANCO, t = op;
      if (i === 2) t += `   < ${Math.round(SAVE.config.vol_musica * 100)}% >`;
      if (i === 3) t += `   < ${Math.round(SAVE.config.vol_sfx * 100)}% >`;
      if (i === 4 && this.confirmar) { t = dica("ENTER DE NOVO PARA ENCERRAR", "TOQUE DE NOVO PARA ENCERRAR"); cor = VERMELHO; }
      if (i === this.sel) { retArred(c, LARGURA / 2 - 230, y - 18, 460, 36, 8); c.fillStyle = "rgb(0,60,60)"; c.fill(); }
      texto(c, t, 20, cor, LARGURA / 2, y, "center");
    });
    texto(c, dica("ESC continua  ·  R salva e volta ao menu", "Volume: toque à esquerda ou à direita"), 13, COR_SUAVE, LARGURA / 2, ALTURA / 2 + 178, "center");
  }
}

TelaPausa.OPCOES = ["CONTINUAR", "SALVAR E SAIR", "VOLUME DA MÚSICA", "VOLUME DOS EFEITOS", "ENCERRAR PARTIDA"];

function desenharIconePerk(c, pid, x, y, r = 30) {
  const [, , , , cor, letra] = PERK_POR_ID[pid];
  desenharGlow(c, x, y, r * 1.8, escurecer(cor, 0.5));
  circulo(c, x, y, r, escurecer(cor, 0.2)); circulo(c, x, y, r, cor, 3);
  texto(c, letra, r * 1.1, cor, x, y, "center");
}
const BOTAO_CONFIRMAR = [LARGURA / 2 - 130, ALTURA - 112, 260, 50];

class TelaPerks {
  constructor(p, snap, fim) {
    this.p = p; this.snap = snap; this.fim = fim; this.sel = 0; this.t = 0;
    const disp = PERKS.filter((k) => (p.jog.perks[k[0]] || 0) < k[3]);
    this.opcoes = amostra(disp, Math.min(3, disp.length));
    if (!this.opcoes.length) this.pular = true;
  }
  escolher() {
    const j = this.p.jog;
    j.aplicarPerk(this.opcoes[this.sel][0]); maxStat("perks_max", j.totalPerks()); AUDIO.tocar("powerup"); this.fim();
  }
  eventos(evs) {
    const cw = 330, n = this.opcoes.length, x0 = LARGURA / 2 - (n * cw + (n - 1) * 30) / 2;
    for (const ev of evs) {
      if (this.t <= 20) continue;
      const p = cliqueMenu(ev);
      if (p) {
        for (let i = 0; i < n; i++) if (dentro(p, x0 + i * (cw + 30), 188, cw, 342)) { if (this.sel === i) { this.escolher(); return; } this.sel = i; AUDIO.tocar("menu"); }
        if (dentro(p, ...BOTAO_CONFIRMAR)) { this.escolher(); return; }
      }
      if (ev.tipo === "tecla") {
        if (tem(K_ESQ, ev.code)) { this.sel = (this.sel - 1 + n) % n; AUDIO.tocar("menu"); }
        else if (tem(K_DIR, ev.code)) { this.sel = (this.sel + 1) % n; AUDIO.tocar("menu"); }
        else if (/^Digit[1-3]$/.test(ev.code) && +ev.code[5] <= n) this.sel = +ev.code[5] - 1;
        else if (tem(K_OK, ev.code)) { this.escolher(); return; }
      }
    }
  }
  atualizar() { this.t++; if (this.pular) { this.pular = false; this.fim(); } }
  desenhar(c) {
    const j = this.p.jog, cw = 330, ch = 330, n = this.opcoes.length, x0 = LARGURA / 2 - (n * cw + (n - 1) * 30) / 2;
    fundoEscuro(c, this.snap, 185);
    tituloBrilhante(c, "ESCOLHA UM APRIMORAMENTO", 40, AMARELO, LARGURA / 2, 110, false);
    texto(c, "Os aprimoramentos duram até o fim da partida", 16, COR_SUAVE, LARGURA / 2, 150, "center");
    this.opcoes.forEach(([pid, nome, desc, mx, cor], i) => {
      const x = x0 + i * (cw + 30), k = Math.min(1, this.t / (12 + i * 6)), y = 200 - (i === this.sel ? 12 : 0) + (1 - k) * 60, at = i === this.sel;
      painel(c, x, y, cw, ch, at ? cor : [90, 100, 130], at ? 225 : 190);
      if (at) { retArred(c, x, y, cw, ch, 10); c.strokeStyle = css(cor); c.lineWidth = 2; c.stroke(); }
      desenharIconePerk(c, pid, x + cw / 2, y + 80, 36);
      texto(c, nome, 22, at ? cor : BRANCO, x + cw / 2, y + 150, "center");
      quebrarTexto(desc, 16, cw - 40).forEach((l, li) => texto(c, l, 16, COR_TEXTO, x + cw / 2, y + 190 + li * 22, "center"));
      const atual = j.perks[pid] || 0;
      texto(c, `NÍVEL ${atual} > ${atual + 1}  (máx ${mx})`, 13, COR_SUAVE, x + cw / 2, y + ch - 40, "center");
      texto(c, `[${i + 1}]`, 14, COR_SUAVE, x + 22, y + 16);
    });
    desenharBotao(c, ...BOTAO_CONFIRMAR, "CONFIRMAR", true);
    texto(c, dica("SETAS para escolher  ·  ENTER para confirmar", "Toque num card para escolher e em CONFIRMAR"), 15, AZUL_CLARO, LARGURA / 2, ALTURA - 34, "center");
  }
}

class TelaLoja {
  constructor(p, snap, fim) { this.p = p; this.snap = snap; this.fim = fim; this.sel = 0; this.msg = ""; this.msgT = 0; }
  itens() {
    const j = this.p.jog, s = this.p.setor;
    return [["reparo", "Reparo do Casco", "+1 vida", 55 + 10 * s, j.vidas < j.vidasMax], ["reator", "Recarga do Reator", "Energia a 100%", 35 + 5 * s, j.energia < 99],
      ["arma", "Upgrade de Arma", "+1 nível de arma", 60 + 10 * s, j.nivelArma < 6], ["escudo", "Escudo de Energia", "Absorve 1 impacto", 40 + 5 * s, !j.escudo],
      ["bomba", "Bomba Extra", "+1 bomba", 45 + 5 * s, j.bombas < 9], ["especial", "Carga do Especial", "Especial pronto", 70 + 10 * s, j.especial < 100],
      ["sair", "CONTINUAR VIAGEM", "Créditos que sobrarem vão para o hangar", 0, true]];
  }
  comprar() {
    const [iid, nome, , preco, disp] = this.itens()[this.sel], j = this.p.jog;
    if (iid === "sair") { AUDIO.tocar("ok"); this.fim(); return; }
    if (!disp) { this.msg = "Não é necessário agora."; this.msgT = 90; AUDIO.tocar("erro"); return; }
    if (this.p.creditos < preco) { this.msg = "Créditos insuficientes!"; this.msgT = 90; AUDIO.tocar("erro"); return; }
    this.p.creditos -= preco;
    ({ reparo: () => j.vidas++, reator: () => (j.energia = 100), arma: () => j.nivelArma++, escudo: () => (j.escudo = true), bomba: () => j.bombas++, especial: () => (j.especial = 100) })[iid]();
    this.msg = `${nome} adquirido!`; this.msgT = 90; AUDIO.tocar("powerup");
  }
  eventos(evs) {
    const px = LARGURA / 2 - 420, py = 70, pw = 840;
    for (const ev of evs) {
      const p = cliqueMenu(ev);
      if (p) for (let i = 0; i < 7; i++) if (dentro(p, px + 30, py + 146 + i * 54, pw - 60, 46)) { if (this.sel === i) { this.comprar(); if (i === 6) return; } else { this.sel = i; AUDIO.tocar("menu"); } }
      if (ev.tipo === "tecla") {
        if (tem(K_CIMA, ev.code)) { this.sel = (this.sel + 6) % 7; AUDIO.tocar("menu"); }
        else if (tem(K_BAIXO, ev.code)) { this.sel = (this.sel + 1) % 7; AUDIO.tocar("menu"); }
        else if (ev.code === "Escape") { this.fim(); return; }
        else if (tem(K_OK, ev.code)) { const s = this.sel; this.comprar(); if (s === 6) return; }
      }
    }
  }
  atualizar() { if (this.msgT > 0) this.msgT--; }
  desenhar(c) {
    const j = this.p.jog, px = LARGURA / 2 - 420, py = 70, pw = 840, ph = 580;
    fundoEscuro(c, this.snap, 190);
    painel(c, px, py, pw, ph, AMARELO, 225);
    tituloBrilhante(c, "ESTAÇÃO DE SUPRIMENTOS", 36, AMARELO, LARGURA / 2, py + 42, false);
    diamante(c, LARGURA / 2 - 70, py + 88, 10, [80, 230, 255]);
    texto(c, `${formatar(this.p.creditos)} créditos`, 20, [150, 240, 255], LARGURA / 2 - 52, py + 76);
    texto(c, `VIDAS ${j.vidas}/${j.vidasMax}   ·   REATOR ${j.energia | 0}%   ·   ARMA NV ${j.nivelArma}   ·   BOMBAS ${j.bombas}   ·   ESPECIAL ${j.especial | 0}%`, 14, COR_SUAVE, LARGURA / 2, py + 116, "center");
    this.itens().forEach(([iid, nome, desc, preco, disp], i) => {
      const y = py + 150 + i * 54, at = i === this.sel;
      if (at) { retArred(c, px + 30, y - 4, pw - 60, 46, 8); c.fillStyle = "rgb(40,40,10)"; c.fill(); c.strokeStyle = css(AMARELO); c.lineWidth = 1; c.stroke(); }
      texto(c, nome, 19, disp ? (at ? COR_DESTAQUE : BRANCO) : CINZA, px + 56, y + 1);
      texto(c, desc, 13, disp ? COR_SUAVE : [80, 85, 100], px + 56, y + 24);
      if (iid !== "sair") { const cor = this.p.creditos >= preco && disp ? [150, 240, 255] : [150, 80, 90]; diamante(c, px + pw - 150, y + 19, 8, cor); texto(c, String(preco), 20, cor, px + pw - 134, y + 8); }
    });
    if (this.msgT > 0) texto(c, this.msg, 16, AMARELO, LARGURA / 2, py + ph - 26, "center");
    else texto(c, dica("SETAS para escolher  ·  ENTER para comprar", "Toque para escolher  ·  toque de novo para comprar"), 14, AZUL_CLARO, LARGURA / 2, py + ph - 26, "center");
  }
}

class TelaResultado {
  constructor(p) {
    this.p = p; this.t = 0; this.sel = 0; apagarPartida(p.modo);
    this.bonusPontos = (p.pontos | 0) / 40 | 0; this.bonusSetor = (p.setor - 1) * 40 + p.chefes * 60;
    this.total = p.creditos + this.bonusPontos + this.bonusSetor;
    SAVE.creditos = (SAVE.creditos | 0) + this.total; somarStat("creditos_total", this.total);
    if (p.pontos > SAVE.recorde) SAVE.recorde = p.pontos | 0;
    this.novoRecorde = (p.pontos | 0) > (p.recordeAntigo | 0) && p.pontos > 0;
    maxStat("setor_max", p.setor); verificarConquistas(); gravarSave(); AUDIO.tocarMusica("menu");
    NUVEM.registrarPontuacao(p.pontos, p.modo, p.setor, p.jog.idx | 0);
  }
  acao(i) { AUDIO.tocar("ok"); irPara(i === 0 ? new TelaJogo(this.p.modo) : new TelaMenu()); }
  eventos(evs) {
    for (const ev of evs) {
      if (this.t <= 30) continue;
      const p = cliqueMenu(ev);
      if (p) for (let i = 0; i < 2; i++) if (dentro(p, LARGURA / 2 - 250 + i * 270, 590, 230, 46)) { this.acao(i); return; }
      if (ev.tipo === "tecla") {
        if ([...K_ESQ, ...K_DIR, ...K_CIMA, ...K_BAIXO].includes(ev.code)) { this.sel = 1 - this.sel; AUDIO.tocar("menu"); }
        else if (ev.code === "KeyR") { this.acao(0); return; }
        else if (tem(K_OK, ev.code)) { this.acao(this.sel); return; }
        else if (ev.code === "Escape") { this.acao(1); return; }
      }
    }
  }
  atualizar() { this.t++; FUNDO.atualizar(); }
  desenhar(c) {
    const p = this.p, j = p.jog, px = LARGURA / 2 - 440, py = 50, pw = 880, ph = 620, k = Math.min(1, this.t / 60);
    FUNDO.desenhar(c);
    painel(c, px, py, pw, ph, VERMELHO, 220);
    tituloBrilhante(c, "FIM DE MISSÃO", 52, VERMELHO, LARGURA / 2, py + 55, false);
    texto(c, "PONTUAÇÃO", 14, COR_SUAVE, LARGURA / 2, py + 105, "center");
    texto(c, formatar(p.pontos * k), 46, AMARELO, LARGURA / 2, py + 140, "center");
    if (this.novoRecorde && this.t > 60) { if (this.t % 40 < 28) tituloBrilhante(c, "NOVO RECORDE!", 24, COR_DESTAQUE, LARGURA / 2, py + 185, false); }
    else texto(c, `Recorde: ${formatar(SAVE.recorde)}`, 15, COR_SUAVE, LARGURA / 2, py + 185, "center");
    [["Nave", j.cfg.nome], ["Setor alcançado", p.setor], ["Chefes derrotados", p.chefes], ["Naves inimigas", p.abates], ["Asteroides", p.asteroidesDest],
      ["Maior combo", p.comboMax], ["Raspões", p.raspoes], ["Especiais usados", p.especiaisUsados]].forEach(([a, b], i) => {
      const y = py + 222 + i * 32; texto(c, a, 16, COR_SUAVE, px + 60, y); texto(c, String(b), 16, BRANCO, px + 400, y, "topright");
    });
    const x2 = px + 470;
    texto(c, "CRÉDITOS GANHOS", 16, [150, 240, 255], x2, py + 230);
    [["Cristais coletados (restantes)", p.creditos], ["Bônus de pontuação", this.bonusPontos], ["Bônus de setores e chefes", this.bonusSetor]].forEach(([a, b], i) => {
      const y = py + 266 + i * 32; texto(c, a, 15, COR_SUAVE, x2, y); texto(c, `+${b}`, 15, BRANCO, px + pw - 60, y, "topright");
    });
    linha(c, x2, py + 368, px + pw - 60, py + 368, [80, 100, 140]);
    diamante(c, x2 + 10, py + 392, 10, [80, 230, 255]);
    texto(c, "TOTAL", 18, [150, 240, 255], x2 + 30, py + 380);
    texto(c, `+${formatar(this.total * k)}`, 24, [150, 240, 255], px + pw - 60, py + 376, "topright");
    texto(c, `Saldo no hangar: ${formatar(SAVE.creditos)}`, 14, COR_SUAVE, px + pw - 60, py + 414, "topright");
    if (p.conquistasPartida.length) texto(c, `${p.conquistasPartida.length} conquista(s) desbloqueada(s) nesta partida!`, 14, AMARELO, x2, py + 446);
    if (NUVEM.configurada() && p.pontos > 0) texto(c, NUVEM.logado() ? "Pontuação enviada ao ranking!" : "Entre numa conta (menu) para colocar essa pontuação no ranking.",
      14, NUVEM.logado() ? COR_DESTAQUE : AMARELO, LARGURA / 2, py + ph - 108, "center");
    ["JOGAR NOVAMENTE", "MENU PRINCIPAL"].forEach((t, i) => desenharBotao(c, LARGURA / 2 - 250 + i * 270, py + ph - 80, 230, 46, t, i === this.sel));
  }
}

// ---------------------------------------------------------------- conta de piloto
class TelaConta {
  constructor() {
    this.t = 0; this.confirmarSair = 0;
    if (NUVEM.configurada() && !NUVEM.logado()) FORM_CONTA.abrir("entrar", () => { if (!NUVEM.logado() && topo() === this) desempilhar(); });
  }
  botoes() { return [["SINCRONIZAR", LARGURA / 2 - 355, 500], [this.confirmarSair > 0 ? "TOQUE DE NOVO" : "SAIR DA CONTA", LARGURA / 2 - 115, 500], ["EXCLUIR CONTA", LARGURA / 2 + 125, 500]]; }
  eventos(evs) {
    for (const ev of evs) {
      const p = cliqueMenu(ev);
      if ((p && dentro(p, ...BOTAO_VOLTAR)) || (ev.tipo === "tecla" && tem(K_VOLTAR, ev.code))) { AUDIO.tocar("menu"); desempilhar(); return; }
      if (!p || !NUVEM.logado()) continue;
      this.botoes().forEach(([txt, x, y], i) => {
        if (!dentro(p, x, y, 230, 50)) return;
        if (i === 0) { AUDIO.tocar("ok"); NUVEM.sincronizar(); }
        else if (i === 2) { AUDIO.tocar("erro"); FORM_CONTA.abrir("excluir", () => { if (!NUVEM.logado() && topo() === this) desempilhar(); }); }
        else if (this.confirmarSair > 0) { AUDIO.tocar("ok"); NUVEM.sair(); desempilhar(); }
        else { AUDIO.tocar("erro"); this.confirmarSair = 180; }
      });
    }
  }
  atualizar() { this.t++; FUNDO.atualizar(); if (this.confirmarSair > 0) this.confirmarSair--; }
  desenhar(c) {
    FUNDO.desenhar(c);
    desenharBotaoVoltar(c);
    tituloBrilhante(c, "CONTA DE PILOTO", 42, AMARELO, LARGURA / 2, 70, false);
    const px = LARGURA / 2 - 380, py = 140, pw = 760, ph = 430;
    painel(c, px, py, pw, ph, CIANO, 215);
    if (!NUVEM.configurada()) {
      texto(c, "O modo online ainda não foi ativado nesta versão do jogo.", 20, COR_TEXTO, LARGURA / 2, py + 180, "center");
      texto(c, "Seu progresso continua salvo neste aparelho.", 16, COR_SUAVE, LARGURA / 2, py + 220, "center");
      return;
    }
    if (!NUVEM.logado()) { texto(c, "Entre ou crie sua conta no formulário.", 20, COR_TEXTO, LARGURA / 2, py + 200, "center"); return; }
    texto(c, "APELIDO NO RANKING", 14, COR_SUAVE, px + 50, py + 40);
    texto(c, NUVEM.apelido || "...", 34, COR_DESTAQUE, px + 50, py + 62);
    texto(c, "E-MAIL", 14, COR_SUAVE, px + 50, py + 130);
    texto(c, NUVEM.sessao.user.email || "", 20, BRANCO, px + 50, py + 152);
    texto(c, "PROGRESSO", 14, COR_SUAVE, px + 420, py + 40);
    [[`${SAVE.naves.length}/${NAVES.length} naves`, BRANCO], [`${UPGRADES.filter((u) => nivelUpg(u[0]) >= u[3].length).length}/${UPGRADES.length} melhorias no máximo`, BRANCO],
      [`${SAVE.conquistas.length}/${CONQUISTAS.length} conquistas`, BRANCO], [`${formatar(SAVE.creditos)} créditos`, [150, 240, 255]], [`Recorde ${formatar(SAVE.recorde)}`, AMARELO]]
      .forEach(([t, cor], i) => texto(c, t, 18, cor, px + 420, py + 64 + i * 30));
    const est = NUVEM.ocupado ? "Sincronizando..." : NUVEM.estado || "Conectado";
    const ok = /salvo|Conectado/i.test(est);
    diamante(c, px + 60, py + 262, 9, ok ? VERDE : NUVEM.ocupado ? AMARELO : VERMELHO);
    texto(c, est, 17, ok ? VERDE : NUVEM.ocupado ? AMARELO : VERMELHO, px + 80, py + 262, "midleft");
    if (NUVEM.ultimoSync) { const d = new Date(NUVEM.ultimoSync); texto(c, `Último envio: ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`, 14, COR_SUAVE, px + 80, py + 290); }
    texto(c, "Seu progresso é salvo na nuvem sozinho. Entre com o mesmo e-mail em outro aparelho para continuar de onde parou.", 13, COR_SUAVE, LARGURA / 2, py + 330, "center");
    this.botoes().forEach(([txt, x, y], i) => desenharBotao(c, x, y, 230, 50, txt, true, i === 1 ? (this.confirmarSair > 0 ? VERMELHO : [255, 200, 120]) : i === 2 ? [255, 110, 125] : COR_DESTAQUE));
  }
}

// ---------------------------------------------------------------- ranking online
class TelaRanking {
  constructor(modo = 0) { this.modo = modo; this.lista = null; this.erro = ""; this.scroll = 0; this.alvo = 0; this.t = 0; this.carregar(); }
  async carregar() {
    this.lista = null; this.erro = ""; this.scroll = this.alvo = 0;
    const modo = this.modo;
    if (!NUVEM.configurada()) { this.erro = "O ranking online ainda não foi ativado."; return; }
    try { await NUVEM.enviarPendentes(); const l = await NUVEM.ranking(modo); if (modo === this.modo) this.lista = l || []; }
    catch (e) { if (modo === this.modo) this.erro = e.message; }
  }
  trocarModo() { this.modo = 1 - this.modo; AUDIO.tocar("menu"); this.carregar(); }
  eventos(evs) {
    const maxS = Math.max(0, (this.lista ? this.lista.length : 0) - 8);
    for (const ev of evs) {
      const p = cliqueMenu(ev);
      if (p && dentro(p, ...BOTAO_VOLTAR)) { desempilhar(); return; }
      if (p && dentro(p, LARGURA / 2 - 230, 92, 460, 40)) this.trocarModo();
      if (p && !NUVEM.logado() && NUVEM.configurada() && dentro(p, LARGURA / 2 - 160, ALTURA - 76, 320, 44)) { AUDIO.tocar("ok"); empilhar(new TelaConta()); }
      if (ev.tipo === "move" && (ev.toque || ev.botoes & 1) && ev.dy) { this.alvo = clamp(this.alvo - ev.dy / 52, 0, maxS); this.scroll = this.alvo; }
      if (ev.tipo === "roda") this.alvo = clamp(Math.round(this.alvo) + ev.dy, 0, maxS);
      if (ev.tipo === "tecla") {
        if (tem(K_VOLTAR, ev.code)) { desempilhar(); return; }
        if (tem(K_ESQ, ev.code) || tem(K_DIR, ev.code)) this.trocarModo();
        else if (tem(K_CIMA, ev.code)) this.alvo = Math.max(0, Math.round(this.alvo) - 1);
        else if (tem(K_BAIXO, ev.code)) this.alvo = Math.min(maxS, Math.round(this.alvo) + 1);
        else if (ev.code === "KeyR") this.carregar();
      }
    }
  }
  atualizar() { this.t++; FUNDO.atualizar(); this.scroll += (this.alvo - this.scroll) * 0.25; }
  desenhar(c) {
    FUNDO.desenhar(c);
    desenharBotaoVoltar(c);
    tituloBrilhante(c, "RANKING DOS PILOTOS", 40, AMARELO, LARGURA / 2, 46, false);
    retArred(c, LARGURA / 2 - 230, 92, 460, 40, 10); c.fillStyle = "rgb(0,40,45)"; c.fill(); c.strokeStyle = css(COR_DESTAQUE); c.lineWidth = 2; c.stroke();
    texto(c, `<   ${["CAMPANHA", "BOSS RUSH"][this.modo]}   >`, 20, COR_DESTAQUE, LARGURA / 2, 112, "center");
    const px = LARGURA / 2 - 480, pw = 960, alt = 52, y0 = 176, vis = 8;
    [["#", px + 40, "center"], ["PILOTO", px + 90, "midleft"], ["NAVE", px + 470, "midleft"], ["SETOR", px + 740, "center"], ["PONTOS", px + pw - 30, "midright"]]
      .forEach(([t, x, a]) => texto(c, t, 13, COR_SUAVE, x, y0 - 16, a));
    if (this.erro) { texto(c, this.erro, 18, VERMELHO, LARGURA / 2, 330, "center"); texto(c, dica("R para tentar de novo", "Volte e abra o ranking de novo"), 14, COR_SUAVE, LARGURA / 2, 366, "center"); }
    else if (!this.lista) texto(c, "Carregando ranking" + ".".repeat(1 + (this.t / 15 | 0) % 3), 18, COR_TEXTO, LARGURA / 2, 330, "center");
    else if (!this.lista.length) texto(c, "Ninguém pontuou neste modo ainda. Seja o primeiro!", 18, AMARELO, LARGURA / 2, 330, "center");
    else {
      c.save(); c.beginPath(); c.rect(px, y0, pw, vis * alt); c.clip();
      this.lista.forEach((r, i) => {
        const y = y0 + (i - this.scroll) * alt;
        if (y < y0 - alt || y > y0 + vis * alt) return;
        const pos = r.posicao | 0, medalha = [AMARELO, [200, 210, 230], [220, 140, 70]][pos - 1];
        const cor = r.eh_voce ? COR_DESTAQUE : medalha || [70, 90, 130];
        painel(c, px, y + 3, pw, alt - 6, cor, r.eh_voce ? 220 : 170, !!medalha || r.eh_voce);
        texto(c, `${pos}º`, 20, medalha || (r.eh_voce ? COR_DESTAQUE : BRANCO), px + 40, y + alt / 2, "center");
        texto(c, r.apelido + (r.eh_voce ? "  (você)" : ""), 20, r.eh_voce ? COR_DESTAQUE : BRANCO, px + 90, y + alt / 2, "midleft");
        const nv = NAVES[r.nave] || NAVES[0];
        texto(c, nv.nome, 15, nv.cor, px + 470, y + alt / 2, "midleft");
        texto(c, String(r.setor), 18, COR_TEXTO, px + 740, y + alt / 2, "center");
        texto(c, formatar(r.pontos), 22, AMARELO, px + pw - 30, y + alt / 2, "midright");
      });
      c.restore();
    }
    if (NUVEM.configurada() && !NUVEM.logado()) desenharBotao(c, LARGURA / 2 - 160, ALTURA - 76, 320, 44, "ENTRAR PARA PARTICIPAR", true, AMARELO);
    else texto(c, dica("ESQ/DIR trocar modo  ·  CIMA/BAIXO rolar  ·  ESC voltar", "Toque no modo para trocar  ·  arraste para rolar"), 14, AZUL_CLARO, LARGURA / 2, ALTURA - 50, "center");
  }
}

// ---------------------------------------------------------------- laço principal
let ultimo = 0, acum = 0, fpsMed = 60, dtMed = PASSO_MS;
// Se o aparelho não aguenta, baixa um pouco a resolução do jogo. Se isso não ajudar (tela limitada a 30 Hz, por exemplo), desfaz.
const RITMO = { n: 0, soma: 0, lentas: 0, antes: 0, desligado: false,
  medir(dt) {
    if (this.desligado || document.hidden || dt > 120) return;
    this.soma += dt;
    if (++this.n < 90) return;
    const media = this.soma / this.n; this.n = 0; this.soma = 0;
    if (this.antes) {
      if (media > this.antes * 0.94) { ESCALA_AUTO = Math.min(1, ESCALA_AUTO / 0.85); this.desligado = true; ajustarResolucao(); }
      this.antes = 0; this.lentas = 0; return;
    }
    this.lentas = media > 20.5 ? this.lentas + 1 : 0;
    if (this.lentas >= 2 && ESCALA_AUTO > 0.62) { this.antes = media; ESCALA_AUTO *= 0.85; ajustarResolucao(); }
  } };
function quadro(agora) {
  requestAnimationFrame(quadro);
  let dt = agora - ultimo; ultimo = agora;
  if (dt > 250) dt = PASSO_MS;
  fpsMed += (1000 / Math.max(1, dt) - fpsMed) * 0.05;
  const evs = ENTRADA.eventos.splice(0);
  if (FORM_CONTA.aberto()) evs.length = 0;
  const t = topo();
  if (!t) return;
  t.eventos(evs);
  if (dt < 60) dtMed += (dt - dtMed) * 0.05;
  if (t instanceof TelaJogo) RITMO.medir(dt);
  let passos = 0;
  let alfa = 1;
  if (Math.abs(dtMed - PASSO_MS) < 1.3) { // tela de 60 Hz: um passo por quadro, sem acumular sobras
    passos = clamp(Math.round(dt / PASSO_MS), 1, 3); acum = 0;
    for (let i = 0; i < passos; i++) { const a = topo(); if (a) a.atualizar(); }
  } else { // 90, 120, 144 Hz ou aparelho lento: passos fixos com movimento interpolado
    acum = Math.min(acum + dt, PASSO_MS * 4);
    while (acum >= PASSO_MS) { acum -= PASSO_MS; const a = topo(); if (a) a.atualizar(); }
    alfa = acum / PASSO_MS;
  }
  AUDIO.verificar();
  // desenho (com tremor de tela)
  let ox = 0, oy = 0;
  if (TREMOR.v > 0.4) { ox = rand(-TREMOR.v, TREMOR.v); oy = rand(-TREMOR.v, TREMOR.v); TREMOR.v *= 0.87; } else TREMOR.v = 0;
  const E = ESCALA_RENDER;
  if (ox || oy) { ctx.setTransform(E, 0, 0, E, 0, 0); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, LARGURA, ALTURA); }
  ctx.setTransform(E, 0, 0, E, ox * E, oy * E);
  topo().desenhar(ctx, alfa);
  ctx.setTransform(E, 0, 0, E, 0, 0);
  NOTIF.desenhar(ctx);
  if (SAVE.config.fps) texto(ctx, `FPS ${Math.round(fpsMed)}`, 13, fpsMed >= 55 ? [100, 255, 100] : fpsMed > 35 ? [255, 200, 80] : [255, 60, 60], LARGURA / 2, ALTURA - 18, "center");
}

function ajustarTela() {
  const w = innerWidth, h = innerHeight;
  const e = Math.min(w / LARGURA, h / ALTURA);
  tela.style.width = Math.floor(LARGURA * e) + "px";
  tela.style.height = Math.floor(ALTURA * e) + "px";
  document.getElementById("girar").style.display = CELULAR && h > w * 1.05 ? "flex" : "none";
}

async function iniciar() {
  ajustarResolucao(); ajustarTela();
  addEventListener("resize", ajustarTela);
  addEventListener("orientationchange", () => setTimeout(ajustarTela, 200));
  instalarEntrada();
  if (CELULAR) document.addEventListener("pointerup", () => { if (!EH_APP) telaCheia(); }, { once: true });
  const carreg = new TelaCarregamento();
  irPara(carreg);
  requestAnimationFrame((t) => { ultimo = t; quadro(t); });
  try { const f = new FontFace("AsterTitulo", "url(audiowide.woff2)"); await f.load(); document.fonts.add(f); FONTE_TITULO_OK = true; _brilho.clear(); } catch (e) {}
  let fi = 0, fs = 0;
  const atual = () => { carreg.frac = fi * 0.6 + fs * 0.4; };
  carreg.txt = "Preparando hangar e nebulosas...";
  const pImg = carregarRecursos((f) => { fi = f; atual(); });
  const pSom = AUDIO.carregarTudo((f) => { fs = f; atual(); });
  await pImg;
  FUNDO = new Fundo();
  carreg.txt = "Sintetizando trilha sonora...";
  await pSom;
  carreg.pronto = true;
  verificarConquistas(); gravarLocal();
  // fechou, trocou de app ou recebeu ligação: guarda a partida antes de tudo
  const guardar = () => { const p = partidaAberta(); if (p) guardarPartida(p); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) { guardar(); if (AUDIO.ok) AUDIO.ac.suspend().catch(() => {}); } else AUDIO.destravar(); });
  addEventListener("pagehide", guardar);
  // chamadas do aplicativo Android
  window.ASTER_PAUSAR = () => { guardar(); ENTRADA.eventos.push({ tipo: "foco" }); if (AUDIO.ok) AUDIO.ac.suspend().catch(() => {}); };
  window.ASTER_VOLTAR_APP = () => AUDIO.destravar();
  window.ASTER_ESC = () => {
    if (FORM_CONTA.aberto()) { FORM_CONTA.fechar(); return "ok"; }
    if (topo() instanceof TelaMenu || topo() instanceof TelaCarregamento) return "sair";
    ENTRADA.eventos.push({ tipo: "tecla", code: "Escape" }); return "ok";
  };
  NUVEM.iniciar();
  addEventListener("online", () => ATUALIZACAO.verificar());
  if (!NATIVO && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch((e) => console.warn("sw", e));
}
iniciar();
