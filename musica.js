/* Dupla Dourada: música feita na hora pelo navegador, sem nenhum arquivo de áudio.
   A melodia é original. São 8 compassos de baião que se repetem; cada bicho é uma parte. */
(function (raiz) {
  "use strict";

  const BPM = 100, PASSO = 60 / BPM / 4, PASSOS = 128;
  const SEMI = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
  const hz = n => 440 * Math.pow(2, (SEMI[n[0]] + 12 * (Number(n[1]) + 1) - 69) / 12);

  /* acordes por compasso */
  const ACORDES = {
    C: {baixo: ["C3", "G3"], notas: ["E4", "G4", "C5"], corda: ["C4", "E4", "G4", "C5"]},
    Am: {baixo: ["A2", "E3"], notas: ["E4", "A4", "C5"], corda: ["A3", "E4", "A4", "C5"]},
    F: {baixo: ["F3", "C3"], notas: ["F4", "A4", "C5"], corda: ["F3", "C4", "F4", "A4"]},
    G: {baixo: ["G3", "D3"], notas: ["D4", "G4", "B4"], corda: ["G3", "D4", "G4", "B4"]}
  };
  /* dois acordes por compasso (um a cada 8 passos) */
  const HARMONIA = ["C", "C", "Am", "Am", "F", "F", "G", "G", "C", "C", "Am", "Am", "F", "G", "C", "C"];

  /* melodia do tucano: compasso -> [passo, duração, nota] */
  const MELODIA = [
    [[0, 3, "E5"], [3, 3, "G5"], [6, 2, "E5"], [8, 2, "D5"], [10, 2, "E5"], [12, 4, "C5"]],
    [[0, 3, "A4"], [3, 3, "C5"], [6, 2, "E5"], [8, 4, "D5"], [12, 4, "C5"]],
    [[0, 3, "A4"], [3, 3, "C5"], [6, 2, "F5"], [8, 2, "E5"], [10, 2, "D5"], [12, 4, "C5"]],
    [[0, 3, "D5"], [3, 5, "G5"], [8, 2, "F5"], [10, 2, "E5"], [12, 4, "D5"]],
    [[0, 3, "E5"], [3, 3, "G5"], [6, 2, "E5"], [8, 2, "D5"], [10, 2, "E5"], [12, 4, "C5"]],
    [[0, 3, "A4"], [3, 3, "C5"], [6, 2, "E5"], [8, 4, "G5"], [12, 4, "E5"]],
    [[0, 3, "F5"], [3, 3, "A5"], [6, 2, "F5"], [8, 3, "D5"], [11, 3, "G5"], [14, 2, "F5"]],
    [[0, 3, "E5"], [3, 3, "D5"], [6, 6, "C5"]]
  ];

  const PARTES = ["viola", "triangulo", "zabumba", "sanfona", "assobio", "papo"];
  const NOTAS = ["C5", "D5", "E5", "F5", "G5", "A5", "B5"];

  function criar(ctx) {
    const saida = ctx.createGain(), comp = ctx.createDynamicsCompressor(), sala = ctx.createConvolver(), molhado = ctx.createGain();
    saida.gain.value = .62;
    comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .16;
    molhado.gain.value = .16;
    /* ambiente curto, como uma clareira */
    const n = Math.floor(ctx.sampleRate * .9), eco = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = eco.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * .5; }
    sala.buffer = eco;
    saida.connect(comp); saida.connect(sala); sala.connect(molhado); molhado.connect(comp); comp.connect(ctx.destination);

    const ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

    const canal = {};
    [["viola", .62, -.35], ["triangulo", .5, .45], ["zabumba", .95, 0], ["sanfona", .34, .25], ["assobio", .4, -.1], ["papo", .55, .1], ["xilo", .9, 0]].forEach(([k, v, lado]) => {
      const g = ctx.createGain(); g.gain.value = v;
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = lado; g.connect(p); p.connect(saida); } else g.connect(saida);
      canal[k] = g;
    });

    const env = (t, sobe, topo, dura, dest) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(topo, t + sobe);
      g.gain.exponentialRampToValueAtTime(.0001, t + dura);
      g.connect(dest); return g;
    };
    const osc = (tipo, f, t, dura, dest) => { const o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.connect(dest); o.start(t); o.stop(t + dura + .03); return o; };
    const sopro = (t, dura, tipo, f, q, dest) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = ruido; b.type = tipo; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(dest); s.start(t, Math.random() * .5); s.stop(t + dura + .02); };

    /* corda dedilhada (Karplus-Strong), calculada uma vez por nota */
    const cordas = {};
    const corda = nota => {
      if (cordas[nota]) return cordas[nota];
      const sr = ctx.sampleRate, per = Math.round(sr / hz(nota)), tam = Math.floor(sr * 1.3), b = ctx.createBuffer(1, tam, sr), d = b.getChannelData(0), linha = new Float32Array(per);
      let ant = 0; for (let i = 0; i < per; i++) { const r = Math.random() * 2 - 1; ant = ant * .45 + r * .55; linha[i] = ant; }
      for (let i = 0, j = 0; i < tam; i++) { const k = (j + 1) % per, v = linha[j]; d[i] = v; linha[j] = (linha[j] + linha[k]) * .4982; j = k; }
      for (let i = 0; i < 220; i++) d[tam - 1 - i] *= i / 220;
      return (cordas[nota] = b);
    };

    const som = {
      viola(nota, t, forca) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = corda(nota); g.gain.value = forca; s.connect(g); g.connect(canal.viola); s.start(t); },
      triangulo(aberto, t, forca) { const d = aberto ? .42 : .055; [4180, 6270, 8850].forEach((f, i) => osc("sine", f, t, d, env(t, .002, forca * [.3, .2, .12][i], d, canal.triangulo))); sopro(t, .02, "highpass", 7000, .7, env(t, .001, forca * .16, .02, canal.triangulo)); },
      grave(t, forca) { const o = osc("sine", 150, t, .36, env(t, .004, forca, .36, canal.zabumba)); o.frequency.exponentialRampToValueAtTime(62, t + .13); const o2 = osc("triangle", 230, t, .11, env(t, .002, forca * .34, .11, canal.zabumba)); o2.frequency.exponentialRampToValueAtTime(120, t + .08); },
      tapa(t, forca) { sopro(t, .07, "bandpass", 1900, .9, env(t, .001, forca * .75, .07, canal.zabumba)); osc("triangle", 340, t, .05, env(t, .001, forca * .3, .05, canal.zabumba)); },
      sanfona(notas, t, dura) {
        const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "lowpass"; f.frequency.value = 1900; f.Q.value = .6;
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.3, t + .03); g.gain.setValueAtTime(.3, t + dura - .04); g.gain.linearRampToValueAtTime(.0001, t + dura + .05);
        f.connect(g); g.connect(canal.sanfona);
        notas.forEach(n => [-7, 7].forEach(c => { const o = osc("sawtooth", hz(n), t, dura + .05, f); o.detune.value = c; }));
      },
      assobio(nota, t, dura) {
        const g = ctx.createGain(), f = hz(nota), o = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain();
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.5, t + .035); g.gain.setValueAtTime(.46, t + Math.max(.05, dura - .07)); g.gain.linearRampToValueAtTime(.0001, t + dura);
        o.type = "sine"; o.frequency.setValueAtTime(f * .97, t); o.frequency.exponentialRampToValueAtTime(f, t + .045);
        v.frequency.value = 5.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .008, t + Math.min(.25, dura)); v.connect(vg); vg.connect(o.frequency);
        o.connect(g); g.connect(canal.assobio); o.start(t); v.start(t); o.stop(t + dura + .03); v.stop(t + dura + .03);
        sopro(t, dura, "bandpass", f * 2, 5, env(t, .03, .05, dura, canal.assobio));
      },
      papo(nota, t, dura) {
        const f = ctx.createBiquadFilter(), g = env(t, .012, .8, dura, canal.papo), base = hz(nota); f.type = "lowpass"; f.Q.value = 7;
        f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(980, t + dura * .28); f.frequency.exponentialRampToValueAtTime(240, t + dura); f.connect(g);
        const o = osc("sawtooth", base * .94, t, dura, f); o.frequency.exponentialRampToValueAtTime(base, t + .05); osc("sine", base, t, dura, g);
      },
      xilo(nota, t, forca = 1) { const f = hz(nota); osc("sine", f, t, .95, env(t, .003, .62 * forca, .95, canal.xilo)); osc("sine", f * 3.93, t, .22, env(t, .002, .2 * forca, .22, canal.xilo)); osc("triangle", f * 2, t, .1, env(t, .002, .08 * forca, .1, canal.xilo)); sopro(t, .015, "bandpass", 2600, .8, env(t, .001, .22 * forca, .015, canal.xilo)); }
    };

    /* o que cada parte toca em cada passo; devolve true quando o bicho deve se mexer */
    function passo(parte, p, t) {
      const no = p % 16, comp8 = p % 8, ac = ACORDES[HARMONIA[Math.floor(p / 8) % 16]], cp = Math.floor(p / 16) % 8;
      if (parte === "viola") { if (p % 2 === 0) { const ordem = [0, 2, 1, 3], n = ac.corda[ordem[(comp8 / 2) % 4]]; som.viola(n, t, comp8 === 0 ? .95 : .7); } return p % 4 === 0; }
      if (parte === "triangulo") { const q = p % 4; som.triangulo(q === 2, t, [.5, .24, .95, .3][q]); return p % 4 === 2; }
      if (parte === "zabumba") { if (comp8 === 0) som.grave(t, 1); if (comp8 === 3) som.grave(t, .72); if (comp8 === 6) som.tapa(t, .8); return comp8 === 0 || comp8 === 3 || comp8 === 6; }
      if (parte === "sanfona") { if (comp8 === 2) som.sanfona(ac.notas, t, PASSO * 2.6); if (comp8 === 6) som.sanfona(ac.notas, t, PASSO * 1.5); return comp8 === 2 || comp8 === 6; }
      if (parte === "assobio") { const m = MELODIA[cp].find(k => k[0] === no); if (m) som.assobio(m[2], t, m[1] * PASSO * .94); return !!m; }
      if (parte === "papo") { if (comp8 === 0) som.papo(ac.baixo[0], t, PASSO * 2.7); if (comp8 === 3) som.papo(ac.baixo[0], t, PASSO * 2.4); if (comp8 === 6) som.papo(ac.baixo[1], t, PASSO * 1.8); return comp8 === 0 || comp8 === 3 || comp8 === 6; }
      return false;
    }
    return {saida, som, passo, corda};
  }

  /* ---------- controle ao vivo ---------- */
  let ctx = null, m = null, timer = 0, atual = 0, proximo = 0, calmo = false, aoBater = () => {}, aoMudar = () => {};
  const ligadas = new Set();
  const acorda = () => {
    if (!ctx) { const AC = raiz.AudioContext || raiz.webkitAudioContext; if (!AC) return false; ctx = new AC({latencyHint: "interactive"}); m = criar(ctx); volume(); }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    return true;
  };
  const volume = () => { if (m) m.saida.gain.setTargetAtTime(calmo ? .3 : .62, ctx.currentTime, .08); };
  const gira = () => {
    if (!ctx || ctx.state !== "running") return;
    if (proximo < ctx.currentTime) proximo = ctx.currentTime + .05;
    while (proximo < ctx.currentTime + .14) {
      for (const parte of ligadas) if (m.passo(parte, atual, proximo)) { const falta = Math.max(0, (proximo - ctx.currentTime) * 1000); setTimeout(() => { if (ligadas.has(parte)) aoBater(parte); }, falta); }
      atual = (atual + 1) % PASSOS; proximo += PASSO;
    }
  };
  const confere = () => {
    if (ligadas.size && !timer) { atual = 0; proximo = 0; timer = setInterval(gira, 25); }
    if (!ligadas.size && timer) { clearInterval(timer); timer = 0; }
    aoMudar(new Set(ligadas));
  };
  raiz.Musica = {
    PARTES, NOTAS, PASSO, PASSOS, criar,
    nota(i, forca) { if (acorda()) m.som.xilo(NOTAS[i], ctx.currentTime + .005, forca); },
    alterna(parte) { if (!acorda()) return; ligadas.has(parte) ? ligadas.delete(parte) : ligadas.add(parte); confere(); },
    todas() { if (!acorda()) return; PARTES.forEach(p => ligadas.add(p)); confere(); },
    para() { ligadas.clear(); confere(); },
    tocando: () => ligadas.size > 0,
    calma(v) { calmo = v; if (ctx) volume(); },
    escuta(bate, muda) { aoBater = bate; aoMudar = muda; }
  };
  if (raiz.document) raiz.document.addEventListener("visibilitychange", () => { if (!ctx) return; if (raiz.document.hidden) ctx.suspend(); else if (ligadas.size) ctx.resume(); });
})(typeof window !== "undefined" ? window : globalThis);
