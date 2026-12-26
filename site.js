/* Dupla Dourada: o que se mexe na página */
{
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const raiz = document.documentElement, poucoMov = matchMedia("(prefers-reduced-motion: reduce)");
  const guarda = {le(k) { try { return localStorage.getItem(k); } catch { return null; } }, grava(k, v) { try { localStorage.setItem(k, v); } catch { /* sem armazenamento: vale só nesta visita */ } }};
  const parado = () => poucoMov.matches || raiz.classList.contains("calmo");

  /* ---------- modo calmo: sem animação e música mais baixa ---------- */
  const bCalmo = $("#b-calmo");
  const calmo = v => { raiz.classList.toggle("calmo", v); bCalmo.setAttribute("aria-pressed", String(v)); Musica.calma(v); guarda.grava("dupla-calmo", v ? "1" : "0"); if (v) raiz.style.cssText = ""; };
  bCalmo.addEventListener("click", () => calmo(!raiz.classList.contains("calmo")));
  if (guarda.le("dupla-calmo") === "1") calmo(true);

  /* ---------- camadas da capa acompanham a rolagem e o mouse ---------- */
  const capa = $(".capa"); let pend = false, mx = 0;
  const camadas = () => { pend = false; if (parado()) return; const y = scrollY; if (y > capa.offsetHeight) return; capa.style.setProperty("--p1", (y * .16).toFixed(1) + "px"); capa.style.setProperty("--p2", (y * .24).toFixed(1) + "px"); capa.style.setProperty("--x1", (-y * .1 + mx * -14).toFixed(1) + "px"); capa.style.setProperty("--x2", (y * .1 + mx * -20).toFixed(1) + "px"); };
  const pede = () => { if (!pend) { pend = true; requestAnimationFrame(camadas); } };
  addEventListener("scroll", pede, {passive: true});
  if (matchMedia("(hover: hover)").matches) capa.addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; pede(); });

  /* ---------- varal ---------- */
  const varal = $("#varal"), vAnt = $("#v-ant"), vProx = $("#v-prox");
  const passoVaral = () => $("li", varal).offsetWidth * Math.max(1, Math.floor(varal.clientWidth / $("li", varal).offsetWidth) - 1);
  const anda = d => varal.scrollBy({left: d * passoVaral(), behavior: parado() ? "auto" : "smooth"});
  const pontas = () => { vAnt.disabled = varal.scrollLeft < 8; vProx.disabled = varal.scrollLeft > varal.scrollWidth - varal.clientWidth - 8; };
  vAnt.addEventListener("click", () => anda(-1)); vProx.addEventListener("click", () => anda(1));
  varal.addEventListener("scroll", pontas, {passive: true}); addEventListener("resize", pontas); pontas();

  /* carrega o varal inteiro quando ele está chegando na tela */
  if ("IntersectionObserver" in window) { const olha = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { $$("img", varal).forEach(i => { i.loading = "eager"; }); olha.disconnect(); } }, {rootMargin: "900px 0px"}); olha.observe(varal); }

  /* ---------- estrelas da noite: nenhuma fica em cima de texto ---------- */
  const textos = $$(".noite h2, .noite p, .rodape div");
  const ceuLimpo = () => { const cx = textos.map(t => t.getBoundingClientRect()); $$(".ceu-noite i").forEach(i => { const r = i.getBoundingClientRect(); i.style.visibility = cx.some(c => r.left > c.left - 16 && r.right < c.right + 16 && r.top > c.top - 10 && r.bottom < c.bottom + 10) ? "hidden" : ""; }); };
  ceuLimpo(); addEventListener("resize", ceuLimpo); if (document.fonts) document.fonts.ready.then(ceuLimpo);

  /* ---------- foto ampliada ---------- */
  const dlg = $("#ampliada"), gImg = $("#g-img"), fotos = $$("[data-foto]"); let atual = 0;
  const mostra = i => { atual = (i + fotos.length) % fotos.length; const b = fotos[atual], im = $("img", b); gImg.src = im.getAttribute("src"); gImg.alt = im.alt; $("#g-leg").textContent = b.dataset.leg; $("#g-peq").textContent = b.dataset.peq || ""; [1, -1].forEach(d => { new Image().src = $("img", fotos[(atual + d + fotos.length) % fotos.length]).getAttribute("src"); }); };
  fotos.forEach((b, i) => b.addEventListener("click", () => { mostra(i); dlg.showModal(); }));
  $("#g-fecha").addEventListener("click", () => dlg.close());
  $("#g-ant").addEventListener("click", () => mostra(atual - 1)); $("#g-prox").addEventListener("click", () => mostra(atual + 1));
  dlg.addEventListener("keydown", e => { if (e.key === "ArrowLeft") mostra(atual - 1); if (e.key === "ArrowRight") mostra(atual + 1); });
  const quadro = $("#g-quadro"); let x0 = null;
  quadro.addEventListener("pointerdown", e => { x0 = e.clientX; });
  quadro.addEventListener("pointerup", e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 46) mostra(atual + (d < 0 ? 1 : -1)); else if (e.target === quadro) dlg.close(); });
  dlg.addEventListener("close", () => fotos[atual].focus({preventScroll: true}));

  /* ---------- xilofone de palavras ---------- */
  const xilo = $("#xilo"), barras = $$(".barra", xilo), guiaTxt = $("#guia-txt"), guiaBt = $("#guia"), dica = matchMedia("(hover: hover)").matches ? "Toque nas barras ou use as teclas de 1 a 7." : "Toque nas barras, na ordem que quiser.";
  guiaTxt.textContent = dica;
  /* "Brilha, Brilha, Estrelinha": melodia tradicional, domínio público */
  const MELODIA = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0]; let vez = -1;
  const acende = () => barras.forEach((b, i) => b.classList.toggle("vez", vez >= 0 && MELODIA[vez] === i));
  const estrelas = () => { if (parado()) return; const cor = ["#FFF3D6", "#FFC93C", "#F2609C", "#1FA39A", "#E8443A"]; for (let i = 0; i < 22; i++) { const s = document.createElement("span"); s.className = "estrela"; s.style.setProperty("--c", cor[i % 5]); xilo.append(s); const a = i / 22 * Math.PI * 2, r = 130 + Math.random() * 190; s.animate([{transform: "translate(-50%,-50%) scale(.2)", opacity: 1}, {transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r * .8}px) rotate(${Math.random() * 360}deg) scale(1.3)`, opacity: 1, offset: .7}, {transform: `translate(${Math.cos(a) * r * 1.1}px,${Math.sin(a) * r * .8 + 70}px) rotate(${Math.random() * 500}deg) scale(.4)`, opacity: 0}], {duration: 1300 + Math.random() * 500, easing: "cubic-bezier(.2,.7,.3,1)"}).onfinish = () => s.remove(); } };
  const bate = i => {
    const b = barras[i]; if (!b) return;
    Musica.nota(i); b.classList.add("bate"); setTimeout(() => b.classList.remove("bate"), 130);
    if (vez < 0) return;
    if (MELODIA[vez] !== i) { guiaTxt.textContent = `Quase! Agora é a barra ${MELODIA[vez] + 1}, ${$("span", barras[MELODIA[vez]]).textContent.toLowerCase()}.`; return; }
    vez++;
    if (vez >= MELODIA.length) { vez = -1; guiaTxt.textContent = "Você tocou a música! Quer tocar de novo?"; guiaBt.textContent = "Tocar outra vez"; estrelas(); }
    else guiaTxt.textContent = `Siga a barra acesa: ${vez + 1} de ${MELODIA.length}.`;
    acende();
  };
  barras.forEach((b, i) => { b.addEventListener("pointerdown", e => { if (e.button) return; b.dataset.toque = "1"; bate(i); }); b.addEventListener("click", () => { if (b.dataset.toque) { delete b.dataset.toque; return; } bate(i); }); });
  guiaBt.addEventListener("click", () => { if (vez >= 0) { vez = -1; guiaBt.textContent = "Tocar Brilha, Brilha, Estrelinha"; guiaTxt.textContent = dica; } else { vez = 0; guiaBt.textContent = "Parar"; guiaTxt.textContent = `Siga a barra acesa: 1 de ${MELODIA.length}.`; if (Musica.tocando()) Musica.para(); } acende(); });
  addEventListener("keydown", e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || dlg.open) return; const n = Number(e.key); if (n >= 1 && n <= 7) bate(n - 1); });

  /* ---------- a banda ---------- */
  const musicos = $$(".musico"), porParte = Object.fromEntries(musicos.map(m => [m.dataset.m, m]));
  const gesto = {
    viola: ["braco", [{transform: "rotate(0)"}, {transform: "rotate(9deg)"}, {transform: "rotate(0)"}], "61% 53%"],
    triangulo: ["braco", [{transform: "rotate(0)"}, {transform: "rotate(-8deg)"}, {transform: "rotate(0)"}], "61% 59%"],
    zabumba: ["braco", [{transform: "rotate(-15deg)"}, {transform: "rotate(2deg)"}, {transform: "rotate(0)"}], "68% 56%"],
    sanfona: ["fole", [{transform: "scaleX(1)"}, {transform: "scaleX(1.17)"}, {transform: "scaleX(1)"}], "50% 70%"],
    assobio: ["queixo", [{transform: "rotate(0)"}, {transform: "rotate(9deg)"}, {transform: "rotate(0)"}], "59% 40%"],
    papo: ["papo", [{transform: "scale(1)"}, {transform: "scale(1.2)"}, {transform: "scale(1)"}], "50% 66%"]
  };
  const anima = (el, q, ms, origem) => { if (!el || !el.animate) return; if (origem) el.style.transformOrigin = origem; el.animate(q, {duration: ms, easing: "ease-out"}); };
  Musica.escuta(parte => {
    if (parado()) return;
    const m = porParte[parte], b = $(".bicho", m), [peca, q, origem] = gesto[parte];
    anima($(".p-" + peca, b), q, 300, origem);
    anima($(".p-cabeca", b), [{transform: "none"}, {transform: `translateY(2.4%) rotate(${Math.random() < .5 ? -2 : 2}deg)`}, {transform: "none"}], 320, "50% 40%");
    if (parte === "sanfona") { anima($(".p-esq", b), [{transform: "none"}, {transform: "translateX(-4.6%)"}, {transform: "none"}], 300); anima($(".p-dir", b), [{transform: "none"}, {transform: "translateX(4.6%)"}, {transform: "none"}], 300); }
    anima(b, [{transform: "scale(1,1)"}, {transform: "scale(1.025,.965)"}, {transform: "scale(1,1)"}], 300, "50% 96%");
  }, ligadas => {
    musicos.forEach(m => m.setAttribute("aria-pressed", String(ligadas.has(m.dataset.m))));
    const on = ligadas.size > 0;
    $$("[data-musica]").forEach(b => { b.setAttribute("aria-pressed", String(on)); const s = $("span", b); if (b.id !== "b-musica") { b.dataset.texto = b.dataset.texto || s.textContent; s.textContent = on ? "Parar a música" : b.dataset.texto; } });
  });
  musicos.forEach(m => m.addEventListener("click", () => Musica.alterna(m.dataset.m)));
  $$("[data-musica]").forEach(b => b.addEventListener("click", () => Musica.tocando() ? Musica.para() : Musica.todas()));
}
