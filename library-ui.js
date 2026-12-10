(function () {
  var OF = window.MOTIONLAB_OFERTA || { pacotes: [], brl: function (v) { return "R$ " + v; } };
  var catalog = window.MOTIONLAB_CATALOG || {};
  var packKey = document.body.dataset.pack || "videos";
  var pack = OF.pacotes.filter(function (p) { return p.id === packKey; })[0] || {};
  var items = catalog[packKey] || [];
  var isMotions = packKey === "motions";

  var $ = function (id) { return document.getElementById(id); };
  var grid = $("grid");
  var search = $("search");
  var countLbl = $("countLbl");
  var activeFilter = "todos";

  var LEVEL_PT = { beginner: "Iniciante", intermediate: "Intermediário", advanced: "Avançado" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var LOCK_SVG = '<svg class="lk" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Z"/></svg>';

  // ---------- navegação entre pacotes (com cadeado nos que a pessoa não comprou) ----------
  function renderNav() {
    var nav = document.querySelector(".pack-nav");
    if (!nav) return;
    var ac = window.ML_ACESSO;
    nav.innerHTML = OF.pacotes.map(function (p) {
      var lock = ac && ac.pronto && !ac.tem(p.id);
      return '<a href="' + p.pagina + '" class="pack-link' + (p.id === packKey ? " active" : "") + (lock ? " locked" : "") + '">' +
        (lock ? LOCK_SVG : "") + esc(p.rotulo) + " (" + p.qtd + ")" + (lock ? '<span class="sr">, bloqueado</span>' : "") + "</a>";
    }).join("");
  }

  // ---------- prompts ----------
  function stripFrontmatter(md) {
    var trimmed = String(md || "").trim();
    if (trimmed.indexOf("---") === 0) {
      var end = trimmed.indexOf("\n---", 3);
      if (end > -1) return trimmed.slice(end + 4).trim();
    }
    return trimmed;
  }

  function buildSkillMd(item) {
    var safeName = ("motionlab-" + item.slug).toLowerCase().replace(/[^a-z0-9-]/g, "-");
    var desc = String(item.description || item.what || item.title || "").replace(/\r?\n+/g, " ").replace(/"/g, '\\"').trim();
    var bodyPrompt = stripFrontmatter(item.prompt || "");
    return (
      "---\n" + "name: " + safeName + "\n" + 'description: "' + desc + '"\n' + "---\n\n" +
      "# " + item.title + "\n\n" +
      (item.what ? "## O que faz\n\n" + item.what + "\n\n" : "") +
      (item.how ? "## Como usar\n\n" + item.how + "\n\n" : "") +
      "## Instruções & Prompt\n\n" + bodyPrompt + "\n"
    );
  }

  function baixar(nome, conteudo, tipo) {
    var blob = new Blob([conteudo], { type: tipo || "text/markdown;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function motionPrompt(m, arquivos) {
    var temCodigo = arquivos && arquivos.length;
    var pub = (m.publicos || []).map(function (a) { return "   - public/" + a; }).join("\n");
    var temImg = (m.publicos || []).length > 0;
    var cab =
      "Quero criar um motion em Remotion usando este como referência.\n\n" +
      "REFERÊNCIA: motion " + m.n + " da MotionLab (" + m.formato + ", " + m.seg + " s, " + m.w + "×" + m.h + "). Estilo: " + m.estilo + ".\n\n" +
      "MINHA VERSÃO:\n" +
      "- Marca/canal: [nome da marca ou do canal]\n" +
      "- O que vende ou sobre o que é o vídeo: [produto, serviço ou tema]\n" +
      "- Cores: [cores da marca]\n" +
      "- Chamada final: [ex.: inscreva-se, link na bio, chame no WhatsApp]\n" +
      "- Textos de cada cena: [cole o roteiro, ou escreva \"crie você e me mostre antes\"]\n" +
      "- Logo e imagens: [onde estão os arquivos, ou \"não tenho, desenhe um logo simples com o nome\"]\n\n";
    if (!temCodigo) {
      return cab +
        "COMO FAZER:\nEste motion não tem código guardado. Vou te mandar o vídeo de referência (" + m.formato + "). " +
        "Recrie o estilo em Remotion: mesma estrutura de cenas, ritmo e tipo de movimento, com os meus textos e cores. " +
        "Renderize um rascunho (npx remotion render --scale=0.5), confira alguns quadros e depois o MP4 final (" + m.w + "×" + m.h + ") em out/video.mp4.\n";
    }
    var arqs = arquivos.map(function (f) { return "===== " + f.nome + " =====\n" + f.codigo; }).join("\n\n");
    return cab +
      "COMO FAZER:\n" +
      "1. Projeto (se ainda não houver um nesta pasta):\n   npx create-video@latest --yes --blank meu-video\n   cd meu-video\n   npm i @remotion/google-fonts@$(node -p \"require('remotion/package.json').version\")\n" +
      "2. Apague src/index.ts, src/Root.tsx e src/Composition.tsx do modelo em branco. Coloque em src/ os arquivos do código abaixo; o index.tsx é a entrada. Pode renomear arquivos, componentes e o id da composição, ajustando os imports.\n" +
      "3. Imagens: " + (temImg
        ? "o código carrega estes arquivos, que NÃO vêm junto (eram do cliente original):\n" + pub + "\n   Troque cada um por uma imagem minha com a mesma função. Se eu não tiver, desenhe no próprio código (logo = forma + nome; produto = SVG), senão o render quebra com erro 404."
        : "se o código chamar staticFile(...), esses arquivos eram do cliente original e não vêm junto: troque pelos meus ou desenhe no código, senão o render quebra com erro 404.") + "\n" +
      "4. Mantenha a estrutura de cenas, o ritmo e o tipo de movimento. Troque textos, cores (inclusive rgba e hexadecimal no meio do código), ícones e nomes do cliente original. Não deixe sobrar nada dele (nome, telefone, @, produtos).\n" +
      "5. Ajuste o tamanho das fontes para nada passar das bordas, com margem de pelo menos 80 px. Se minha cor de destaque for clara, troque o texto branco em cima dela por uma cor escura.\n" +
      "6. Renderize um rascunho (npx remotion render --scale=0.5), confira quadros com npx remotion still --frame=N, corrija o que estiver cortado e renderize o MP4 final (" + m.w + "×" + m.h + ") em out/video.mp4.\n\n" +
      "CÓDIGO DA REFERÊNCIA:\n\n" + arqs;
  }

  var cacheCod = {};
  function carregarCodigo(item) {
    if (!item.codeUrl) return Promise.resolve(null);
    if (!cacheCod[item.n]) {
      // Código protegido: sai da API só para quem tem o pacote "motions".
      var ac = window.ML_ACESSO;
      var req = OF.api && ac && ac.token
        ? fetch(OF.api + "/codigo?n=" + encodeURIComponent(item.n), { headers: { "x-sessao": ac.token } })
        : fetch(item.codeUrl);
      cacheCod[item.n] = req.then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) throw new Error(j.erro || "Não foi possível carregar o código.");
          return j;
        });
      }).catch(function (e) { delete cacheCod[item.n]; throw e; });
    }
    return cacheCod[item.n];
  }

  function textoParaCopiar(item) {
    if (isMotions) return carregarCodigo(item).then(function (arqs) { return arqs && arqs.prompt ? arqs.prompt : motionPrompt(item, arqs); });
    if (item.prompt) return Promise.resolve(item.prompt);
    if (item.installCommand) return Promise.resolve("Instale e use esta skill:\n" + item.installCommand + (item.sourceUrl ? "\nReferência: " + item.sourceUrl : ""));
    return Promise.resolve(item.description || item.title);
  }

  function copyWithFeedback(btn, textPromise) {
    var prev = btn.textContent;
    btn.textContent = "Preparando…";
    Promise.resolve(textPromise).then(function (text) {
      return navigator.clipboard.writeText(text).catch(function () {
        var t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
      });
    }).then(function () {
      btn.textContent = "Copiado ✓"; btn.classList.add("copied");
      setTimeout(function () { btn.textContent = prev; btn.classList.remove("copied"); }, 1500);
    }).catch(function (e) {
      btn.textContent = (e && e.message) || "Erro ao copiar";
      setTimeout(function () { btn.textContent = prev; }, 2200);
    });
  }

  // ---------- modal ----------
  var modal = $("detailModal");
  var mTitle = $("mTitle"), mMedia = $("mMedia"), mWhat = $("mWhat"), mHow = $("mHow");
  var mCode = $("mCode"), mCopy = $("mCopy"), mExternal = $("mExternal");

  function fechar() { modal.close(); mMedia.innerHTML = ""; }
  $("mClose").addEventListener("click", fechar);
  modal.addEventListener("click", function (e) { if (e.target === modal) fechar(); });

  function openModal(item) {
    if (bloqueado()) return mostrarTrava();
    mTitle.textContent = item.title;
    mWhat.textContent = item.what || item.description || "";
    mHow.textContent = item.how || "";
    mCopy.textContent = isMotions ? "Copiar prompt + código" : "Copiar para a IA";
    mCopy.onclick = function () { copyWithFeedback(mCopy, textoParaCopiar(item)); };

    if (isMotions) {
      mCode.textContent = item.codeUrl ? "Carregando código…" : motionPrompt(item, null);
      if (item.codeUrl) carregarCodigo(item).then(function (arqs) {
        mCode.textContent = arqs && arqs.prompt ? arqs.prompt : arqs.map(function (f) { return "// ===== " + f.nome + " =====\n" + f.codigo; }).join("\n\n");
      }).catch(function (e) { mCode.textContent = e.message; });
    } else {
      textoParaCopiar(item).then(function (t) { mCode.textContent = t; });
    }

    var vert = item.h && item.w && item.h > item.w;
    mMedia.className = "m-media" + (vert ? " vert" : "");
    if (item.filmUrl || item.clipUrl) {
      mMedia.innerHTML = '<video src="' + esc(item.filmUrl || item.clipUrl) + '" poster="' + esc(item.coverUrl || "") + '" controls autoplay loop playsinline></video>';
    } else if (item.demoUrl) {
      mMedia.innerHTML = '<iframe src="' + esc(item.demoUrl) + '" title="' + esc(item.title) + '"></iframe>';
    } else if (item.coverUrl) {
      mMedia.innerHTML = '<img src="' + esc(item.coverUrl) + '" alt="' + esc(item.title) + '" style="width:100%;border-radius:12px">';
    } else mMedia.innerHTML = "";

    var extUrl = isMotions ? item.filmUrl : (item.demoUrl || item.sourceUrl);
    if (extUrl) {
      mExternal.href = extUrl;
      if (isMotions) mExternal.setAttribute("download", "motionlab-" + item.n + ".mp4"); else mExternal.removeAttribute("download");
      mExternal.textContent = isMotions ? "Baixar vídeo de referência ↓" : item.demoUrl ? "Abrir demo interativa ↗" : "Abrir referência ↗";
      mExternal.style.display = "inline-block";
    } else mExternal.style.display = "none";
    modal.showModal();
  }

  // ---------- trava de pacote não comprado ----------
  function bloqueado() {
    var ac = window.ML_ACESSO;
    return !!(ac && ac.pronto && !ac.tem(packKey));
  }

  function mostrarTrava() {
    var box = $("packLock");
    if (!box) return;
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    box.classList.remove("pulse"); void box.offsetWidth; box.classList.add("pulse");
  }

  function renderTrava() {
    var old = $("packLock"); if (old) old.remove();
    document.body.classList.toggle("is-locked", bloqueado());
    if (!bloqueado()) return;
    var link = pack.checkout || OF.checkout;
    var div = document.createElement("section");
    div.id = "packLock"; div.className = "pack-lock";
    div.innerHTML =
      '<div class="pl-tag">Order-bump · não incluído no seu acesso</div>' +
      "<h2>Libere " + esc(pack.titulo || pack.rotulo) + "</h2>" +
      "<p>" + esc(pack.resumo || "") + "</p>" +
      '<div class="pl-price">' + (pack.de ? "<s>" + OF.brl(pack.de) + "</s>" : "") + "<b>" + OF.brl(pack.preco) + "</b><span>pagamento único</span></div>" +
      '<a class="zip-btn" href="' + esc(link) + '" target="_blank" rel="noopener">Liberar agora →</a>' +
      '<p class="pl-note">Compre com o mesmo e-mail da sua conta: o pacote aparece aqui assim que o pagamento for aprovado.</p>';
    var tb = document.querySelector(".toolbar");
    tb.parentNode.insertBefore(div, tb);
  }

  // ---------- filtros ----------
  function montarFiltros() {
    var wrap = $("filters");
    if (!wrap || !isMotions) return;
    var formatos = {};
    items.forEach(function (i) { formatos[i.formato] = (formatos[i.formato] || 0) + 1; });
    wrap.innerHTML = '<button class="pill active" data-filter="todos">Todos (' + items.length + ")</button>" +
      Object.keys(formatos).sort(function (a, b) { return formatos[b] - formatos[a]; }).map(function (f) {
        return '<button class="pill" data-filter="fmt:' + esc(f) + '">' + esc(f) + " (" + formatos[f] + ")</button>";
      }).join("") +
      '<button class="pill" data-filter="codigo">Com código</button>';
  }

  function render() {
    var q = (search.value || "").trim().toLowerCase();
    var filtered = items.filter(function (i) {
      var mf =
        activeFilter === "todos" ||
        (activeFilter === "codigo" && !!i.codeUrl) ||
        (activeFilter.indexOf("fmt:") === 0 && i.formato === activeFilter.slice(4)) ||
        i.level === activeFilter;
      var hay = (i.title + " " + (i.description || "") + " " + (i.slug || "") + " " + (i.nicho || "")).toLowerCase();
      return mf && (!q || hay.indexOf(q) > -1);
    });

    if (countLbl) countLbl.textContent = filtered.length + " de " + items.length + " itens";
    if (!filtered.length) { grid.innerHTML = '<div class="empty">Nenhum item encontrado para essa busca.</div>'; return; }

    var lock = bloqueado();
    grid.innerHTML = filtered.map(function (item, idx) {
      var videoSrc = item.clipUrl || item.filmUrl || "";
      var tag = isMotions ? (item.formato.split(" ").pop() + " · " + item.seg + "s") : (item.level ? (LEVEL_PT[item.level] || item.level) : "");
      var mediaHtml =
        '<div class="media' + (isMotions ? " tall" : "") + '">' +
        (item.coverUrl ? '<img src="' + esc(item.coverUrl) + '" alt="' + esc(item.title) + '" loading="lazy">' : "") +
        (videoSrc && !lock ? '<video data-src="' + esc(videoSrc) + '" muted loop playsinline preload="none"></video>' : "") +
        (tag ? '<span class="lvl">' + esc(tag) + "</span>" : "") +
        (lock ? '<span class="lock-badge">' + LOCK_SVG + "Bloqueado</span>" : "") +
        "</div>";

      var modeLabel = isMotions ? (item.codeUrl ? "Código" : "Referência") : item.mode === "full_text" ? "Prompt" : item.installCommand ? "Comando" : "Skill";
      var copyLabel = lock ? "Liberar " + OF.brl(pack.preco) : isMotions ? "Copiar prompt + código" : item.mode === "full_text" ? "Copiar prompt" : "Copiar para IA";
      var dl = isMotions ? "" : '<button class="btn btn-sec btn-dl" type="button" title="Baixar arquivo SKILL.md para Claude Code">SKILL.md</button>';

      return '<article class="card' + (lock ? " is-lock" : "") + '" data-idx="' + idx + '">' + mediaHtml +
        '<div class="card-body">' +
        '<div class="card-top"><h2>' + (isMotions ? '<small class="num">' + item.n + "</small> " : "") + esc(item.title) + '</h2><span class="mode-tag">' + modeLabel + "</span></div>" +
        (isMotions ? '<p class="nicho">' + esc(item.nicho) + "</p>" : "") +
        '<p class="desc">' + esc(item.description || "") + "</p>" +
        '<div class="actions"><button class="btn btn-copy" type="button">' + copyLabel + "</button>" + dl +
        '<button class="btn btn-sec btn-det" type="button">Detalhes</button></div>' +
        "</div></article>";
    }).join("");

    grid.querySelectorAll(".card").forEach(function (card, idx) {
      var item = filtered[idx];
      var vid = card.querySelector("video");
      if (vid) {
        card.addEventListener("mouseenter", function () { if (!vid.src) vid.src = vid.dataset.src; vid.play().catch(function () {}); });
        card.addEventListener("mouseleave", function () { vid.pause(); });
      }
      card.querySelector(".btn-copy").addEventListener("click", function (e) {
        if (lock) return window.open(pack.checkout || OF.checkout, "_blank", "noopener");
        copyWithFeedback(e.currentTarget, textoParaCopiar(item));
      });
      var dlb = card.querySelector(".btn-dl");
      if (dlb) dlb.addEventListener("click", function () {
        if (lock) return mostrarTrava();
        baixar("motionlab-" + item.slug + "-SKILL.md", buildSkillMd(item));
      });
      card.querySelector(".btn-det").addEventListener("click", function () { openModal(item); });
    });
  }

  var filterWrap = $("filters");
  if (filterWrap) {
    filterWrap.addEventListener("click", function (e) {
      if (!e.target.classList.contains("pill")) return;
      filterWrap.querySelectorAll(".pill").forEach(function (p) { p.classList.remove("active"); });
      e.target.classList.add("active");
      activeFilter = e.target.dataset.filter;
      render();
    });
  }

  function renderZip() {
    var hero = document.querySelector(".hero"); if (!hero) return;
    var old = hero.querySelector(".hero-actions"); if (old) old.remove();
    var ac = window.ML_ACESSO;
    if (!pack.zip || !ac || !ac.pronto || !ac.tem(packKey)) return;
    var d = document.createElement("div"); d.className = "hero-actions";
    d.innerHTML = '<a class="zip-btn" href="' + esc(pack.zip) + '" download>Baixar pacote completo (.zip)</a>' +
      '<span class="zip-hint">Todas as skills prontas para o Claude Code, com instalador para Windows e Mac.</span>';
    hero.appendChild(d);
  }

  function tudo() { renderNav(); renderTrava(); renderZip(); render(); }
  search.addEventListener("input", render);
  montarFiltros();
  tudo();
  document.addEventListener("ml:acesso", tudo);
})();
