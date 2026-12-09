// MotionLab · entrada pelo e-mail da compra e pacotes liberados (principal + order-bumps).
// Contrato da API (Supabase):
//   POST {api}/entrar  { email }          -> { token, email, nome, pacotes: ["videos","motions",...] }
//   GET  {api}/eu      header x-sessao    -> mesmo formato (401 = sessão terminou)
//   POST {api}/sair    header x-sessao
(function () {
  var OF = window.MOTIONLAB_OFERTA || { pacotes: [] };
  var K_TOKEN = "mlv-sessao", K_ACESSO = "mlv-acesso";
  var token = "", acesso = null;
  try { token = localStorage.getItem(K_TOKEN) || ""; acesso = JSON.parse(localStorage.getItem(K_ACESSO) || "null"); } catch (e) {}

  var ML = window.ML_ACESSO = {
    pronto: false, email: "", pacotes: [],
    tem: function (id) { return this.pacotes.indexOf(id) > -1; },
    get token() { return token; },
    sair: sair
  };

  function pacotesDe(j) {
    if (Array.isArray(j.pacotes)) return j.pacotes;
    var p = [];
    if (j.biblioteca || j.videos) p.push("videos");
    OF.pacotes.forEach(function (x) { if (j[x.id] === true && p.indexOf(x.id) < 0) p.push(x.id); });
    return p;
  }

  function aplicar(j) {
    ML.email = j.email || ""; ML.nome = j.nome || ""; ML.pacotes = pacotesDe(j); ML.pronto = true;
    var who = document.getElementById("mlWho");
    if (who) who.innerHTML = '<span>' + (ML.email || "") + '</span><button type="button" id="mlSair">Sair</button>';
    var b = document.getElementById("mlSair"); if (b) b.onclick = sair;
    document.dispatchEvent(new CustomEvent("ml:acesso"));
  }

  function guardar(j) {
    try {
      if (j.token) localStorage.setItem(K_TOKEN, j.token);
      localStorage.setItem(K_ACESSO, JSON.stringify({ email: j.email, nome: j.nome, pacotes: pacotesDe(j) }));
    } catch (e) {}
  }
  function limpar() { try { localStorage.removeItem(K_TOKEN); localStorage.removeItem(K_ACESSO); } catch (e) {} }

  function tela(msg) {
    var principal = OF.pacotes.filter(function (p) { return p.principal; })[0] || {};
    var ov = document.createElement("div");
    ov.className = "ml-gate"; ov.id = "mlGate";
    ov.innerHTML =
      '<form class="ml-card" id="mlForm" novalidate>' +
      '<img src="marca/icone.png" alt="" class="ml-logo">' +
      "<h1>Entre na sua biblioteca</h1>" +
      "<p>Use o mesmo e-mail da compra. O acesso é liberado assim que o pagamento é aprovado.</p>" +
      '<label for="mlEmail">E-mail da compra</label>' +
      '<input id="mlEmail" type="email" autocomplete="email" required placeholder="voce@email.com">' +
      '<div class="ml-erro" id="mlErro" role="alert"></div>' +
      '<button class="zip-btn" id="mlBt" type="submit">Entrar</button>' +
      '<div class="ml-rodape">Ainda não tem acesso? <a href="' + (OF.checkout || "#") + '" target="_blank" rel="noopener">Garanta por ' +
      (OF.brl ? OF.brl(principal.preco || 0) : "") + "</a>" +
      (OF.suporte ? ' · <a href="' + OF.suporte + '" target="_blank" rel="noopener">Suporte</a>' : "") + "</div>" +
      "</form>";
    document.body.appendChild(ov);
    document.body.classList.add("gated");
    var input = document.getElementById("mlEmail");
    var pre = new URLSearchParams(location.search).get("email");
    if (pre) input.value = pre;
    if (msg) erro(msg);
    setTimeout(function () { input.focus(); }, 50);

    document.getElementById("mlForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var bt = document.getElementById("mlBt");
      erro("");
      var email = input.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erro("Digite um e-mail válido.");
      bt.disabled = true; bt.textContent = "Conferindo…";
      fetch(OF.api + "/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.erro || "Não encontramos uma compra aprovada com esse e-mail."); return j; }); })
        .then(function (j) {
          token = j.token || ""; guardar(j);
          ov.remove(); document.body.classList.remove("gated");
          aplicar(j);
        })
        .catch(function (x) { erro(x.message || "Não foi possível entrar agora. Tente de novo."); bt.disabled = false; bt.textContent = "Entrar"; });
    });
  }
  function erro(t) { var e = document.getElementById("mlErro"); if (e) { e.textContent = t; e.classList.toggle("on", !!t); } }

  function sair() {
    if (OF.api && token) fetch(OF.api + "/sair", { method: "POST", headers: { "x-sessao": token } }).catch(function () {});
    limpar(); location.reload();
  }

  function iniciar() {
    // Sem API configurada: biblioteca aberta (modo prévia/desenvolvimento).
    if (!OF.api) { ML.pacotes = OF.pacotes.map(function (p) { return p.id; }); ML.pronto = true; return document.dispatchEvent(new CustomEvent("ml:acesso")); }
    if (!token) return tela();
    if (acesso) aplicar(acesso); // mostra na hora com o que estava guardado
    fetch(OF.api + "/eu", { headers: { "x-sessao": token } }).then(function (r) {
      if (r.status === 401) { limpar(); return tela("Sua sessão terminou. Entre de novo com o e-mail da compra."); }
      if (!r.ok) return;
      return r.json().then(function (j) { guardar(j); aplicar(j); });
    }).catch(function () {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
