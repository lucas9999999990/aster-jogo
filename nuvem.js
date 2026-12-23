// ASTER (versão app) - nuvem: conta do jogador, save online e ranking (Supabase)
"use strict";

// Endereço e chave PÚBLICA do projeto Supabase do jogo (a chave publishable pode ficar no código).
const SUPA_URL = "https://iytdtzfuwilbmpihjifo.supabase.co";
const SUPA_CHAVE = "sb_publishable_DM3CfU3yIxm9SiXhE1aoGg_rlEhOqkZ";

const CHAVE_SESSAO = "aster_sessao_v1", CHAVE_PENDENTES = "aster_pontos_pendentes";

const NUVEM = {
  sessao: null, apelido: "", estado: "", ultimoSync: 0, ocupado: false, _timer: 0,

  configurada() { return !!(SUPA_URL && SUPA_CHAVE); },
  logado() { return !!(this.sessao && this.sessao.access_token); },

  async pedir(caminho, opcoes = {}, comToken = true) {
    if (!this.configurada()) throw new Error("O modo online ainda não foi configurado.");
    if (comToken && this.logado()) await this.renovarSeNecessario();
    const h = { apikey: SUPA_CHAVE, "Content-Type": "application/json", ...(opcoes.headers || {}) };
    if (comToken && this.logado()) h.Authorization = `Bearer ${this.sessao.access_token}`;
    let r;
    try { r = await fetch(SUPA_URL + caminho, { ...opcoes, headers: h }); }
    catch (e) { throw new Error("Sem conexão com a internet."); }
    const txt = await r.text();
    let corpo = null; try { corpo = txt ? JSON.parse(txt) : null; } catch (e) { corpo = txt; }
    if (!r.ok) throw new Error(traduzirErro(corpo, r.status));
    return corpo;
  },

  guardarSessao(s) {
    if (!s || !s.access_token) return;
    this.sessao = { access_token: s.access_token, refresh_token: s.refresh_token,
      expira: Date.now() + (s.expires_in || 3600) * 1000, user: { id: s.user.id, email: s.user.email } };
    try { localStorage.setItem(CHAVE_SESSAO, JSON.stringify(this.sessao)); } catch (e) {}
  },
  async renovarSeNecessario(forcar = false) {
    if (!this.sessao) return;
    if (!forcar && Date.now() < this.sessao.expira - 60000) return;
    const r = await fetch(SUPA_URL + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST", headers: { apikey: SUPA_CHAVE, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: this.sessao.refresh_token }) }).catch(() => null);
    if (!r) return; // sem internet: tenta de novo depois
    if (!r.ok) { this.sair(true); throw new Error("Sua sessão expirou. Entre de novo."); }
    this.guardarSessao(await r.json());
  },

  async criarConta(email, senha, apelido) {
    const r = await this.pedir("/auth/v1/signup", { method: "POST",
      body: JSON.stringify({ email, password: senha, data: { apelido } }) }, false);
    if (r && r.access_token) { this.guardarSessao(r); await this.aoEntrar(); return "ok"; }
    return "confirmar"; // o Supabase mandou um e-mail de confirmação
  },
  async entrar(email, senha) {
    const r = await this.pedir("/auth/v1/token?grant_type=password", { method: "POST",
      body: JSON.stringify({ email, password: senha }) }, false);
    this.guardarSessao(r);
    await this.aoEntrar();
  },
  async esqueciSenha(email) {
    await this.pedir("/auth/v1/recover", { method: "POST", body: JSON.stringify({ email }) }, false);
  },
  async excluirConta(senha) { // pede a senha de novo, apaga tudo no servidor e volta o aparelho para visitante
    const r = await this.pedir("/auth/v1/token?grant_type=password", { method: "POST",
      body: JSON.stringify({ email: this.sessao.user.email, password: senha }) }, false);
    this.guardarSessao(r);
    clearTimeout(this._timer);
    await this.pedir("/rest/v1/rpc/aster_excluir_conta", { method: "POST", body: "{}" });
    clearTimeout(this._timer);
    try { localStorage.removeItem(CHAVE_PENDENTES); } catch (e) {}
    this.sair(true);
  },
  sair(silencioso = false) {
    if (this.logado() && !silencioso) {
      this.enviarSave().catch(() => {});
      fetch(SUPA_URL + "/auth/v1/logout", { method: "POST", headers: { apikey: SUPA_CHAVE, Authorization: `Bearer ${this.sessao.access_token}` } }).catch(() => {});
    }
    this.sessao = null; this.apelido = ""; this.estado = "";
    try { localStorage.removeItem(CHAVE_SESSAO); } catch (e) {}
    // o progresso fica guardado na conta; o aparelho volta para um save de visitante
    const cfg = SAVE.config, padrao = JSON.parse(JSON.stringify(SAVE_PADRAO));
    for (const k of Object.keys(SAVE)) delete SAVE[k];
    Object.assign(SAVE, padrao, { config: cfg });
    gravarLocal();
  },

  async aoEntrar() {
    const uid = this.sessao.user.id;
    const perfil = await this.pedir(`/rest/v1/aster_perfis?select=apelido&id=eq.${uid}`).catch(() => null);
    if (perfil && perfil[0]) this.apelido = perfil[0].apelido;
    await this.sincronizar();
    this.enviarPendentes();
  },

  // junta o save do aparelho com o da nuvem sem perder progresso
  async sincronizar() {
    if (!this.logado() || this.ocupado) return;
    this.ocupado = true; this.estado = "Sincronizando...";
    try {
      const uid = this.sessao.user.id;
      const l = await this.pedir(`/rest/v1/aster_saves?select=dados&user_id=eq.${uid}`);
      const nuvem = l && l[0] ? l[0].dados : null;
      if (nuvem) {
        const antes = JSON.stringify(SAVE);
        juntarSaves(SAVE, nuvem, SAVE._conta === uid);
        if (nuvem._presente) NOTIF.adicionar("CONTA DO CRIADOR", "Frota completa e melhorias no máximo liberadas!", COR_DESTAQUE, "item_raro");
        if (JSON.stringify(SAVE) !== antes) verificarConquistas();
      }
      SAVE._conta = uid;
      delete SAVE._presente;
      gravarLocal();
      await this.enviarSave();
      this.estado = "Progresso salvo na nuvem";
    } catch (e) { this.estado = e.message; }
    finally { this.ocupado = false; }
  },
  async enviarSave() {
    if (!this.logado()) return;
    const dados = { ...SAVE }; delete dados.config;
    await this.pedir("/rest/v1/aster_saves?on_conflict=user_id", { method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ user_id: this.sessao.user.id, dados, atualizado_em: new Date().toISOString() }) });
    this.ultimoSync = Date.now();
  },
  agendarEnvio() {
    if (!this.logado()) return;
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.enviarSave().then(() => { this.estado = "Progresso salvo na nuvem"; })
      .catch((e) => { this.estado = e.message; }), 2500);
  },

  // ranking
  registrarPontuacao(pontos, modo, setor, nave) {
    if ((pontos | 0) <= 0) return;
    const l = lerPendentes(); l.push([pontos | 0, modo | 0, Math.max(1, setor | 0), nave | 0]);
    try { localStorage.setItem(CHAVE_PENDENTES, JSON.stringify(l.slice(-20))); } catch (e) {}
    this.enviarPendentes();
  },
  async enviarPendentes() {
    if (!this.logado() || !this.configurada()) return;
    const l = lerPendentes();
    while (l.length) {
      const [p, m, s, n] = l[0];
      try { await this.pedir("/rest/v1/rpc/aster_enviar_pontuacao", { method: "POST", body: JSON.stringify({ p_pontos: p, p_modo: m, p_setor: s, p_nave: n }) }); }
      catch (e) { if (/conexão|sessão|muitas/i.test(e.message)) break; }
      l.shift();
      try { localStorage.setItem(CHAVE_PENDENTES, JSON.stringify(l)); } catch (e) {}
    }
  },
  async ranking(modo) {
    return await this.pedir("/rest/v1/rpc/aster_ranking", { method: "POST", body: JSON.stringify({ p_modo: modo, p_limite: 50 }) });
  },

  async iniciar() {
    FORM_CONTA.instalar();
    try { this.sessao = JSON.parse(localStorage.getItem(CHAVE_SESSAO) || "null"); } catch (e) { this.sessao = null; }
    if (!this.configurada()) return;
    const ret = await capturarRetornoEmail();
    if (ret && ret.erro) NOTIF.adicionar("LINK DO E-MAIL", ret.erro, VERMELHO, "erro");
    if (ret && ret.tipo === "recovery") FORM_CONTA.abrir("novaSenha");
    else if (ret && ret.tipo) NOTIF.adicionar("E-MAIL CONFIRMADO", "Sua conta de piloto está ativa!", COR_DESTAQUE, "ok");
    if (this.logado()) { try { await this.aoEntrar(); } catch (e) { this.estado = e.message; } }
    document.addEventListener("visibilitychange", () => { if (document.hidden && this.logado()) this.enviarSave().catch(() => {}); });
  },
};

function lerPendentes() { try { const l = JSON.parse(localStorage.getItem(CHAVE_PENDENTES) || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }

// Progresso só aumenta: naves, conquistas e melhorias somam; créditos e escolhas vêm do save mais recente.
function juntarSaves(local, nuvem, mesmaConta) {
  const novo = (nuvem._mod || 0) > (local._mod || 0);
  local.naves = [...new Set([...(local.naves || []), ...(nuvem.naves || [])].map(Number))].filter((n) => n >= 0 && n < NAVES.length).sort((a, b) => a - b);
  local.conquistas = [...new Set([...(local.conquistas || []), ...(nuvem.conquistas || [])])];
  const up = { ...(local.upgrades || {}) };
  for (const [k, v] of Object.entries(nuvem.upgrades || {})) up[k] = Math.max(up[k] | 0, v | 0);
  local.upgrades = up;
  const st = { ...(local.stats || {}) };
  for (const [k, v] of Object.entries(nuvem.stats || {})) st[k] = Math.max(st[k] || 0, v || 0);
  local.stats = st;
  local.recorde = Math.max(local.recorde | 0, nuvem.recorde | 0);
  local.chefes_derrotados = Math.max(local.chefes_derrotados | 0, nuvem.chefes_derrotados | 0);
  // primeira vez desta conta no aparelho: soma os créditos do aparelho aos da nuvem
  if (!mesmaConta) local.creditos = (local.creditos | 0) + (nuvem.creditos | 0);
  else if (novo) local.creditos = nuvem.creditos | 0;
  if (novo) for (const k of ["nave_sel", "rastro", "modo"]) if (nuvem[k] !== undefined) local[k] = nuvem[k];
  // partida em andamento: vale a mais recente
  const lp = local.partidas || (local.partidas = {});
  for (const [m, v] of Object.entries(nuvem.partidas || {})) if (v && (v.em || 0) > ((lp[m] && lp[m].em) || 0)) lp[m] = v;
  if (!local.naves.includes(local.nave_sel)) local.nave_sel = 0;
  local._mod = Math.max(local._mod || 0, nuvem._mod || 0, Date.now());
  if (nuvem._presente) local._presente = true;
}

function traduzirErro(corpo, status) {
  const m = String((corpo && (corpo.msg || corpo.message || corpo.error_description || corpo.error)) || "");
  if (/Invalid login credentials/i.test(m)) return "E-mail ou senha incorretos.";
  if (/Email not confirmed/i.test(m)) return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
  if (/already registered|already exists/i.test(m)) return "Esse e-mail já tem conta. Use ENTRAR.";
  if (/Password should be at least/i.test(m)) return "A senha precisa ter pelo menos 6 caracteres.";
  if (/rate limit|too many/i.test(m) || status === 429) return "Muitas tentativas. Espere alguns minutos.";
  if (/invalid.*email|Unable to validate email/i.test(m)) return "E-mail inválido.";
  if (/weak/i.test(m)) return "Senha fraca demais. Use letras e números.";
  if (/muitas pontuações/i.test(m)) return "muitas pontuações";
  return m || `Erro ${status} no servidor.`;
}

// ---------------------------------------------------------------- formulário de conta (HTML por cima do jogo)
const FORM_CONTA = {
  modo: "entrar", aoFechar: null,
  el: (id) => document.getElementById(id),
  abrir(modo = "entrar", aoFechar = null) {
    this.aoFechar = aoFechar; this.trocar(modo);
    this.el("conta").style.display = "flex";
    ENTRADA.teclas.clear();
  },
  fechar() {
    this.el("conta").style.display = "none";
    if (document.activeElement) document.activeElement.blur();
    const f = this.aoFechar; this.aoFechar = null; if (f) f();
  },
  aberto() { return this.el("conta").style.display === "flex"; },
  msg(t, tipo = "erro") { const m = this.el("cMsg"); m.textContent = t; m.className = "msg " + tipo; },
  trocar(modo) {
    this.modo = modo; this.msg("", "");
    const vis = (id, v) => { this.el(id).style.display = v ? "" : "none"; };
    vis("cAbas", modo === "entrar" || modo === "criar");
    vis("cCampoApelido", modo === "criar");
    vis("cCampoEmail", modo !== "novaSenha" && modo !== "excluir");
    vis("cPrivacidade", modo === "entrar" || modo === "criar");
    this.el("cEnviar").classList.toggle("perigo", modo === "excluir");
    vis("cCampoSenha", modo !== "esqueci");
    vis("cEsqueci", modo === "entrar");
    this.el("cAbaEntrar").classList.toggle("ativa", modo === "entrar");
    this.el("cAbaCriar").classList.toggle("ativa", modo === "criar");
    this.el("cSenha").autocomplete = modo === "entrar" || modo === "excluir" ? "current-password" : "new-password";
    this.el("cRotuloSenha").textContent = modo === "novaSenha" ? "Nova senha (mínimo 6 caracteres)" : modo === "criar" ? "Crie uma senha (mínimo 6 caracteres)" : modo === "excluir" ? "Digite sua senha para confirmar" : "Senha";
    this.el("cTitulo").textContent = { entrar: "CONTA DE PILOTO", criar: "NOVO PILOTO", esqueci: "RECUPERAR SENHA", novaSenha: "NOVA SENHA", excluir: "EXCLUIR CONTA" }[modo];
    this.el("cSub").textContent = { entrar: "Salve seu progresso na nuvem e entre no ranking.", criar: "Seu progresso atual vai junto para a conta nova.",
      esqueci: "Enviaremos um link para criar uma senha nova.", novaSenha: "Digite a senha nova da sua conta.",
      excluir: "Apaga para sempre sua conta, seu progresso e suas pontuações do ranking. Não dá para desfazer." }[modo];
    this.el("cEnviar").textContent = { entrar: "ENTRAR", criar: "CRIAR CONTA", esqueci: "ENVIAR LINK", novaSenha: "SALVAR SENHA", excluir: "EXCLUIR PARA SEMPRE" }[modo];
    if (modo === "excluir") this.el("cSenha").value = "";
  },
  async enviar() {
    const email = this.el("cEmail").value.trim(), senha = this.el("cSenha").value, apelido = this.el("cApelido").value.trim();
    const bt = this.el("cEnviar");
    if (this.modo !== "novaSenha" && this.modo !== "excluir" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return this.msg("Digite um e-mail válido.");
    if (this.modo !== "esqueci" && senha.length < 6) return this.msg("A senha precisa ter pelo menos 6 caracteres.");
    if (this.modo === "criar" && !/^[A-Za-z0-9_ .-]{3,16}$/.test(apelido)) return this.msg("Apelido: de 3 a 16 letras, números, espaço, ponto, _ ou -.");
    bt.disabled = true; this.msg("Aguarde...", "ok");
    try {
      if (this.modo === "entrar") { await NUVEM.entrar(email, senha); this.sucesso(`Bem-vindo, ${NUVEM.apelido || "piloto"}!`); }
      else if (this.modo === "criar") {
        const r = await NUVEM.criarConta(email, senha, apelido);
        if (r === "ok") this.sucesso(`Conta criada! Bem-vindo, ${NUVEM.apelido || apelido}!`);
        else { this.trocar("entrar"); this.el("cEmail").value = email; this.msg("Conta criada! Abra o e-mail que enviamos e toque no link para confirmar.", "ok"); }
      } else if (this.modo === "esqueci") { await NUVEM.esqueciSenha(email); this.msg("Se esse e-mail tiver conta, o link chega em instantes.", "ok"); }
      else if (this.modo === "excluir") {
        await NUVEM.excluirConta(senha);
        this.el("cSenha").value = ""; this.el("cEmail").value = "";
        NOTIF.adicionar("CONTA EXCLUÍDA", "Todos os seus dados foram apagados.", AMARELO, "ok");
        this.fechar();
      }
      else if (this.modo === "novaSenha") {
        await NUVEM.pedir("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: senha }) });
        this.sucesso("Senha trocada! Você já está conectado.");
      }
    } catch (e) { this.msg(e.message); }
    finally { bt.disabled = false; }
  },
  sucesso(t) {
    this.el("cSenha").value = "";
    NOTIF.adicionar("CONTA CONECTADA", t, COR_DESTAQUE, "ok");
    this.fechar();
  },
  instalar() {
    this.el("cAbaEntrar").onclick = () => this.trocar("entrar");
    this.el("cAbaCriar").onclick = () => this.trocar("criar");
    this.el("cEsqueci").onclick = () => this.trocar("esqueci");
    this.el("cFechar").onclick = () => this.fechar();
    this.el("cEnviar").onclick = () => this.enviar();
    this.el("conta").addEventListener("keydown", (e) => { if (e.key === "Escape") this.fechar(); });
  },
};

// Volta do link de e-mail (confirmação ou senha nova): o Supabase manda a sessão no endereço.
async function capturarRetornoEmail() {
  if (!NUVEM.configurada() || !location.hash.includes("access_token=")) {
    if (/error_description=/.test(location.hash)) {
      const d = decodeURIComponent(new URLSearchParams(location.hash.slice(1)).get("error_description") || "").replace(/\+/g, " ");
      history.replaceState(null, "", location.pathname + location.search);
      return { erro: /expired|invalid/i.test(d) ? "Esse link expirou. Peça outro." : d };
    }
    return null;
  }
  const h = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, "", location.pathname + location.search);
  const token = h.get("access_token");
  const r = await fetch(SUPA_URL + "/auth/v1/user", { headers: { apikey: SUPA_CHAVE, Authorization: `Bearer ${token}` } }).catch(() => null);
  if (!r || !r.ok) return { erro: "Não deu para confirmar o link. Tente entrar com e-mail e senha." };
  const user = await r.json();
  NUVEM.guardarSessao({ access_token: token, refresh_token: h.get("refresh_token"), expires_in: +h.get("expires_in") || 3600, user });
  return { tipo: h.get("type") };
}
