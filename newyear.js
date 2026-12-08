/* ============================================================
   НОВОГОДНЕЕ ОФОРМЛЕНИЕ: снег, гирлянда, салют, поздравление
   Режим "admin" — видит только администратор (для проверки, в любые даты)
   Режим "all"   — видят все, в декабре и до 10 января включительно
   ============================================================ */
(function () {
  const MODE = "all";
  const script = document.currentScript;
  const LANG = (script && script.dataset.lang) || "ru";
  // до 1 января — «С наступающим», с 1 по 10 января — «С Новым годом»
  const AFTER = new Date().getMonth() === 0;
  const T = {
    ru: { title: AFTER ? "С НОВЫМ ГОДОМ!" : "С НАСТУПАЮЩИМ НОВЫМ ГОДОМ!", text: "Пусть новый год принесёт счастье, крепкое здоровье, любовь и благополучие, исполнение желаний и гармонию в душе. Спасибо за ваше доверие!", snowOff: "Выключить снег", snowOn: "Включить снег", close: "Закрыть" },
    kz: { title: AFTER ? "ЖАҢА ЖЫЛЫҢЫЗБЕН!" : "КЕЛЕ ЖАТҚАН ЖАҢА ЖЫЛЫҢЫЗБЕН!", text: "Жаңа жыл сізге бақыт, мықты денсаулық, махаббат пен береке, тілектердің орындалуы мен жан үйлесімін әкелсін. Сенім артқаныңызға рахмет!", snowOff: "Қарды өшіру", snowOn: "Қарды қосу", close: "Жабу" }
  }[LANG] || null;
  const KZ_TITLE = AFTER ? "ЖАҢА ЖЫЛЫҢЫЗБЕН!" : "КЕЛЕ ЖАТҚАН ЖАҢА ЖЫЛЫҢЫЗБЕН!";
  const RU_TITLE = AFTER ? "С НОВЫМ ГОДОМ!" : "С НАСТУПАЮЩИМ НОВЫМ ГОДОМ!";
  const KZ_TEXT = "Жаңа жыл сізге бақыт, мықты денсаулық, махаббат пен береке, тілектердің орындалуы мен жан үйлесімін әкелсін. Сенім артқаныңызға рахмет!";
  const RU_TEXT = "Пусть новый год принесёт счастье, крепкое здоровье, любовь и благополучие, исполнение желаний и гармонию в душе. Спасибо за ваше доверие!";

  function inSeason(d) {
    const m = d.getMonth() + 1, day = d.getDate();
    return m === 12 || (m === 1 && day <= 10);
  }
  function allowed() {
    if (MODE === "admin") return window.currentUserRole === "admin";
    return inSeason(new Date());
  }
  const store = {
    get(k) { try { return localStorage.getItem("ny_" + k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem("ny_" + k, v); } catch (e) {} }
  };
  const seasonKey = (() => { const d = new Date(); return String(d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear()); })();

  let started = false, snowCanvas = null, snowRaf = 0, fwTimer = 0;

  function css() {
    const s = document.createElement("style");
    s.textContent = `
#nySnow { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 9990; }
#nyGarland { position: fixed; top: 0; left: 0; right: 0; height: 22px; pointer-events: none; z-index: 9991; display: flex; justify-content: space-around; }
#nyGarland i { width: 8px; height: 11px; border-radius: 50% 50% 45% 45%; margin-top: 6px; animation: nyBlink 2.4s infinite ease-in-out; box-shadow: 0 0 8px currentColor; background: currentColor; }
#nyGarland::before { content: ""; position: absolute; left: 0; right: 0; top: 5px; height: 2px; background: rgba(255,255,255,.18); }
@keyframes nyBlink { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
#nyFw { position: fixed; right: 14px; bottom: 90px; width: 200px; height: 240px; border-radius: 18px; z-index: 9992; background: rgba(8,12,30,.55); border: 1px solid rgba(255,215,130,.35); box-shadow: 0 10px 30px rgba(0,0,0,.35); overflow: hidden; backdrop-filter: blur(2px); }
#nyFw canvas { width: 100%; height: 100%; display: block; }
#nyFw .ny-x, #nyCard .ny-x { position: absolute; top: 6px; right: 8px; width: 26px; height: 26px; border-radius: 50%; border: 1px solid rgba(255,255,255,.35); background: rgba(0,0,0,.35); color: #fff; font-size: 16px; line-height: 22px; cursor: pointer; padding: 0; }
#nyFw .ny-cap { position: absolute; left: 0; right: 0; bottom: 8px; text-align: center; color: #ffe3a3; font-family: "PT Serif", Georgia, serif; font-size: 13px; line-height: 1.25; padding: 0 8px; text-shadow: 0 1px 6px rgba(0,0,0,.6); pointer-events: none; }
#nyCard { box-sizing: border-box; position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 9995; width: 400px; max-height: calc(100vh - 32px); overflow-y: auto; max-width: calc(100vw - 32px); padding: 26px 22px 20px; border-radius: 20px; text-align: center; color: #fff6e0; background: linear-gradient(150deg, #1d2a5c, #0f1735); border: 1px solid rgba(255,215,130,.55); box-shadow: 0 20px 60px rgba(0,0,0,.55); animation: nyIn .5s ease; }
#nyCard h3 { margin: 6px 0 10px; font-family: "PT Serif", Georgia, serif; font-weight: 500; font-size: 23px; line-height: 1.25; letter-spacing: .5px; color: #ffd98a; }
#nyCard p { margin: 0; line-height: 1.55; font-size: 15px; }
#nyCard .ny-tree { font-size: 46px; }
#nyCard .ny-sep { width: 60%; height: 1px; margin: 14px auto; background: rgba(255,215,130,.4); }
#nyCard h3.ny-ru { font-size: 20px; }
@keyframes nyIn { from { opacity: 0; transform: translate(-50%, -46%); } to { opacity: 1; transform: translate(-50%, -50%); } }
#nyToggle { position: fixed; left: 14px; bottom: 14px; z-index: 9992; border: 1px solid rgba(255,255,255,.3); background: rgba(8,12,30,.6); color: #fff; border-radius: 999px; padding: 6px 12px; font-size: 13px; cursor: pointer; }
@media (max-width: 600px) { #nyFw { width: 150px; height: 190px; bottom: 80px; } #nyCard { padding: 20px 16px 16px; } #nyCard h3 { font-size: 19px; } #nyCard p { font-size: 14px; } }`;
    document.head.appendChild(s);
  }

  /* ---------- снег: мелкий, медленный ---------- */
  function startSnow() {
    if (snowCanvas) return;
    snowCanvas = document.createElement("canvas"); snowCanvas.id = "nySnow";
    document.body.appendChild(snowCanvas);
    const ctx = snowCanvas.getContext("2d");
    let W = 0, H = 0, flakes = [];
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = innerWidth; H = innerHeight;
      snowCanvas.width = W * dpr; snowCanvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(90, W * H / 16000));
      while (flakes.length < n) flakes.push(mk(true));
      flakes.length = n;
    };
    const mk = (anywhere) => ({ x: Math.random() * W, y: anywhere ? Math.random() * H : -5, r: 0.8 + Math.random() * 1.6, v: 0.25 + Math.random() * 0.45, a: Math.random() * Math.PI * 2, o: 0.45 + Math.random() * 0.45 });
    resize(); addEventListener("resize", resize);
    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.y += f.v; f.a += 0.01; f.x += Math.sin(f.a) * 0.25;
        if (f.y > H + 5) Object.assign(f, mk(false));
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.o})`; ctx.fill();
      }
      snowRaf = requestAnimationFrame(tick);
    };
    tick();
  }
  function stopSnow() { cancelAnimationFrame(snowRaf); if (snowCanvas) snowCanvas.remove(); snowCanvas = null; }

  /* ---------- гирлянда ---------- */
  function garland() {
    const g = document.createElement("div"); g.id = "nyGarland";
    const cols = ["#ff5a5a", "#ffd65a", "#5adc8c", "#5ab4ff", "#d78cff"];
    const n = Math.max(12, Math.round(innerWidth / 55));
    for (let i = 0; i < n; i++) { const b = document.createElement("i"); b.style.color = cols[i % cols.length]; b.style.animationDelay = (i % 5) * 0.45 + "s"; g.appendChild(b); }
    document.body.appendChild(g);
  }

  /* ---------- салют в окошке сбоку ---------- */
  function fireworks() {
    if (store.get("fw_off") === seasonKey) return;
    const box = document.createElement("div"); box.id = "nyFw";
    box.innerHTML = `<canvas></canvas><button class="ny-x" title="${T.close}">×</button><div class="ny-cap">${KZ_TITLE}<br><span style="opacity:.85">${RU_TITLE}</span></div>`;
    document.body.appendChild(box);
    const cv = box.querySelector("canvas"), ctx = cv.getContext("2d");
    const size = () => { cv.width = box.clientWidth * 2; cv.height = box.clientHeight * 2; ctx.setTransform(2, 0, 0, 2, 0, 0); };
    size();
    let parts = [], raf = 0;
    const burst = () => {
      const w = box.clientWidth, h = box.clientHeight, x = w * (0.2 + Math.random() * 0.6), y = h * (0.15 + Math.random() * 0.4);
      const hue = Math.floor(Math.random() * 360);
      for (let i = 0; i < 46; i++) { const a = Math.PI * 2 * i / 46, sp = 0.8 + Math.random() * 1.6; parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 70 + Math.random() * 30, hue: hue + Math.random() * 30 }); }
    };
    const tick = () => {
      ctx.fillStyle = "rgba(8,12,30,.22)"; ctx.fillRect(0, 0, box.clientWidth, box.clientHeight);
      parts = parts.filter(p => p.life > 0);
      for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.025; p.vx *= 0.99; p.life--; ctx.fillStyle = `hsla(${p.hue},95%,65%,${Math.min(1, p.life / 40)})`; ctx.fillRect(p.x, p.y, 2, 2); }
      raf = requestAnimationFrame(tick);
    };
    tick(); burst(); setTimeout(burst, 700);
    fwTimer = setInterval(() => { burst(); if (Math.random() < 0.5) setTimeout(burst, 500); }, 2600);
    box.querySelector(".ny-x").onclick = () => { clearInterval(fwTimer); cancelAnimationFrame(raf); box.remove(); store.set("fw_off", seasonKey); };
  }

  /* ---------- поздравление (один раз за сезон) ---------- */
  function greeting() {
    const cardKey = seasonKey + (AFTER ? "-new" : "-pre");
    if (store.get("card_seen") === cardKey) return;
    const c = document.createElement("div"); c.id = "nyCard";
    c.innerHTML = `<button class="ny-x" title="${T.close}">×</button><div class="ny-tree">🎄</div><h3>${KZ_TITLE}</h3><p>${KZ_TEXT}</p><div class="ny-sep"></div><h3 class="ny-ru">${RU_TITLE}</h3><p>${RU_TEXT}</p>`;
    document.body.appendChild(c);
    c.querySelector(".ny-x").onclick = () => { c.remove(); store.set("card_seen", cardKey); };
  }

  /* ---------- кнопка снега ---------- */
  function toggle() {
    const b = document.createElement("button"); b.id = "nyToggle";
    const upd = () => { b.textContent = "❄ " + (snowCanvas ? T.snowOff : T.snowOn); };
    b.onclick = () => { if (snowCanvas) { stopSnow(); store.set("snow_off", "1"); } else { startSnow(); store.set("snow_off", "0"); } upd(); };
    document.body.appendChild(b); upd();
  }

  function start() {
    if (started || !T) return; started = true;
    css(); garland();
    if (store.get("snow_off") !== "1") startSnow();
    toggle(); fireworks();
    setTimeout(greeting, 1200);
  }
  // ждём, пока станет известна роль пользователя (после входа)
  let tries = 0;
  const wait = setInterval(() => {
    tries++;
    if (allowed()) { clearInterval(wait); start(); }
    else if (tries > 600) clearInterval(wait);
  }, 1000);
})();
