// ASTER para Windows: abre o jogo, que vai inteiro dentro do programa.
const { app, BrowserWindow, protocol, shell, session, Menu } = require("electron");
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "jogo");
const TIPOS = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg", woff2: "font/woff2" };
protocol.registerSchemesAsPrivileged([{ scheme: "aster", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
let janela = null;
if (!app.requestSingleInstanceLock()) app.quit();
app.on("second-instance", () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); } });
app.whenReady().then(() => {
  protocol.handle("aster", async (req) => {
    const nome = path.basename(decodeURIComponent(new URL(req.url).pathname)) || "index.html";
    try { return new Response(await fs.promises.readFile(path.join(RAIZ, nome)), { headers: { "content-type": TIPOS[nome.split(".").pop()] || "application/octet-stream" } }); }
    catch (e) { return new Response("", { status: 404 }); }
  });
  Menu.setApplicationMenu(null);
  janela = new BrowserWindow({ width: 1280, height: 720, minWidth: 640, minHeight: 360, useContentSize: true, backgroundColor: "#000000", title: "ASTER", icon: path.join(RAIZ, "icone512.png"), show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  janela.once("ready-to-show", () => { janela.maximize(); janela.show(); });
  janela.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith("https://")) shell.openExternal(url); return { action: "deny" }; });
  janela.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("aster://")) { e.preventDefault(); if (url.startsWith("https://")) shell.openExternal(url); } });
  janela.webContents.on("before-input-event", (e, i) => { if (i.type === "keyDown" && i.key === "F11") { janela.setFullScreen(!janela.isFullScreen()); e.preventDefault(); } });
  janela.loadURL("aster://app/index.html");
});
app.on("before-quit", () => session.defaultSession.flushStorageData());
app.on("window-all-closed", () => { session.defaultSession.flushStorageData(); app.quit(); });
