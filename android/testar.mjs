// Testa o APK num emulador: abre, joga, usa o botão voltar, fecha à força e confere o CONTINUAR.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const adb = (...a) => execFileSync("adb", a, { maxBuffer: 1 << 26 });
const sh = (c) => adb("shell", c).toString().trim();
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const PAC = "com.lfswebsystem.aster", nome = process.argv[2] || "teste", saida = process.argv[3] || "saida";
const exigir = (t, ok) => { console.log(ok ? "OK    " : "FALHA ", t); if (!ok) throw new Error(t); };
const foto = (n) => fs.writeFileSync(`${saida}/${nome}-${n}.png`, adb("exec-out", "screencap", "-p"));
let ws, id = 0; const pend = new Map(), erros = [];
async function ligar() {
  let pag;
  for (let i = 0; i < 60 && !pag; i++) {
    await espera(2000);
    try {
      const pid = sh(`pidof ${PAC}`); adb("forward", "tcp:9333", `localabstract:webview_devtools_remote_${pid}`);
      pag = (await (await fetch("http://127.0.0.1:9333/json")).json()).find((x) => x.url.includes("appassets"));
    } catch (e) {}
  }
  if (!pag) throw new Error("o jogo não abriu");
  ws = new WebSocket(pag.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) pend.get(d.id)?.(d); else if (d.method === "Runtime.exceptionThrown") erros.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
  await cdp("Runtime.enable");
  for (let i = 0; i < 90; i++) { if (await js("typeof topo==='function' && !!topo() && (topo().pronto===true || topo() instanceof TelaMenu)").catch(() => false)) return; await espera(2000); }
  throw new Error("o jogo não terminou de carregar");
}
const cdp = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
async function js(expression) { const r = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result.result.value; }
async function tocar(x, y) { // coordenadas do jogo (1280x720) viram pontos da tela
  const [a, b] = await js(`(()=>{const r=tela.getBoundingClientRect(),d=devicePixelRatio;return[(r.left+${x}/1280*r.width)*d,(r.top+${y}/720*r.height)*d]})()`);
  sh(`input tap ${Math.round(a)} ${Math.round(b)}`); await espera(1500);
}
async function fecharAviso() { // "Você está em tela cheia": o Android mostra uma vez só
  for (let i = 0; i < 3; i++) {
    try {
      sh("uiautomator dump /sdcard/t.xml");
      const m = sh("cat /sdcard/t.xml").match(/text="(?:Got it|GOT IT|Entendi|OK)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
      if (m) { sh(`input tap ${(+m[1] + +m[3]) / 2 | 0} ${(+m[2] + +m[4]) / 2 | 0}`); await espera(1500); console.log("       (aviso de tela cheia fechado)"); return; }
    } catch (e) {}
    await espera(1000);
  }
}
const telaAtual = () => js("topo().constructor.name");
const abrir = async () => { sh(`am start -W -n ${PAC}/.Principal`); await ligar(); };
try {
  adb("install", "-r", "saida/teste.apk");
  await abrir(); await espera(1500); await fecharAviso();
  console.log("Android", sh("getprop ro.build.version.release"), "| WebView", await js("navigator.userAgent.match(/Chrome.[0-9]+/)[0]"), "| tela", await js("innerWidth+'x'+innerHeight+' @'+devicePixelRatio"));
  exigir("tela deitada", await js("innerWidth>innerHeight"));
  exigir("reconhece a versão da loja, sem aviso de download", await js("NATIVO && DA_LOJA && !ATUALIZACAO.nova"));
  exigir("fonte nova e sons carregados", await js("FONTE_TITULO_OK && Object.keys(AUDIO.buf).length>=30"));
  if (!(await js("topo() instanceof TelaMenu"))) await tocar(640, 400);
  exigir("menu", (await telaAtual()) === "TelaMenu"); foto("menu");
  await tocar(200, 236); await espera(5000);
  exigir("partida começou com toque", (await telaAtual()) === "TelaJogo" && await js("partidaAberta().frame>30")); foto("jogo");
  sh("input keyevent 4"); await espera(2500);
  exigir("botão voltar pausa", (await telaAtual()) === "TelaPausa"); foto("pausa");
  sh("input keyevent 4"); await espera(2500);
  exigir("botão voltar continua", (await telaAtual()) === "TelaJogo");
  await js("void(partidaAberta().pontos=777)");
  sh("input keyevent 3"); await espera(4000);
  sh(`am force-stop ${PAC}`); await espera(2000); ws.close();
  await abrir(); await espera(1500);
  if (!(await js("topo() instanceof TelaMenu"))) await tocar(640, 400);
  exigir("CONTINUAR depois de fechar à força", (await js("topo().itens()[0]")) === "CONTINUAR" && (await js("Math.floor(topo().salva().p.pontos)")) >= 777); foto("continuar");
  sh("input keyevent 4"); await espera(2500);
  exigir("voltar no menu sai do jogo", !sh("dumpsys activity activities | grep -m1 -E 'ResumedActivity'").includes(PAC));
  exigir("sem erros no jogo " + erros.join(" | "), erros.length === 0);
  console.log("TUDO CERTO"); process.exit(0);
} catch (e) { console.log("FALHOU:", e.message, erros.join(" | ")); try { foto("falha"); } catch (x) {} process.exit(1); }
