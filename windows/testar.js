// Abre o ASTER instalado, joga alguns segundos, fecha, abre de novo e confere se a partida foi salva.
const pp = require("puppeteer-core"), { spawn } = require("child_process");
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const exe = process.argv[2], extras = process.argv.slice(3);
async function abrir() {
  const proc = spawn(exe, [...extras, "--remote-debugging-port=9333"], { stdio: "ignore" });
  const saiu = new Promise((r) => proc.once("exit", r));
  let nav = null, pag = null;
  for (let i = 0; i < 90 && !nav; i++) { await espera(1000); nav = await pp.connect({ browserURL: "http://127.0.0.1:9333", defaultViewport: null }).catch(() => null); }
  if (!nav) throw new Error("o programa não abriu");
  for (let i = 0; i < 60 && !pag; i++) { pag = (await nav.pages()).find((x) => x.url().startsWith("aster://")); if (!pag) await espera(500); }
  if (!pag) throw new Error("a janela do jogo não apareceu");
  const erros = []; pag.on("pageerror", (e) => erros.push(e.message));
  await pag.waitForFunction("typeof topo === 'function' && topo() && topo().pronto", { timeout: 180000 });
  await pag.keyboard.press("Enter"); await espera(1500);
  return { pag, saiu, erros };
}
const exigir = (nome, ok) => { console.log(ok ? "OK    " : "FALHA ", nome); if (!ok) throw new Error(nome); };
(async () => {
  let j = await abrir();
  exigir("menu da versão " + await j.pag.evaluate(() => VERSAO), await j.pag.evaluate(() => topo() instanceof TelaMenu));
  await j.pag.keyboard.press("Enter"); await espera(5000);
  exigir("partida em andamento", await j.pag.evaluate(() => !!partidaAberta() && partidaAberta().frame > 20));
  await j.pag.evaluate(() => { partidaAberta().pontos = 777; });
  exigir("sem erros no jogo " + j.erros.join(" | "), j.erros.length === 0);
  await j.pag.evaluate(() => { setTimeout(() => window.close(), 50); });
  exigir("fechou sozinho", await Promise.race([j.saiu.then(() => true), espera(30000).then(() => false)]));
  await espera(2000);
  j = await abrir();
  const s = await j.pag.evaluate(() => [topo().itens()[0], topo().salva() && Math.floor(topo().salva().p.pontos)]);
  exigir("continuou de onde parou " + JSON.stringify(s), s[0] === "CONTINUAR" && s[1] >= 777);
  await j.pag.evaluate(() => { setTimeout(() => window.close(), 50); });
  await Promise.race([j.saiu, espera(15000)]);
  process.exit(0);
})().catch((e) => { console.error("FALHA:", e.message); process.exit(1); });
