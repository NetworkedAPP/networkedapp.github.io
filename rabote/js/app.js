/* RABOTE · portal oficial. Todo el contenido sale de /data/*.json */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var IMG = "assets/img/";
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };
  var getJSON = function (n) { return fetch("data/" + n + ".json").then(function (r) { if (!r.ok) throw new Error(n); return r.json(); }); };

  var JUEGO = { rana: "Rana", bolirana: "Bolirana", tejo: "Tejo", "?": "???" };
  var RZ = { comun: ["Común", "#b4bac3"], rara: ["Rara", "#4a9cf0"], epica: ["Épica", "#b866f2"], legendaria: ["Legendaria", "#ffc61a"], exclusiva: ["Exclusiva de jefe", "#ef4444"] };
  var TIPO = { tejo: "Tejos", bola: "Bolas", argolla: "Argollas" };
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var fecha = function (f) { var p = f.split("-"); return (p[2] ? +p[2] + " " : "") + MESES[+p[1] - 1] + " " + p[0]; };

  /* ---------- sistema operativo ---------- */
  var ua = navigator.userAgent || "";
  var SO = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && "ontouchend" in document) ? "ios" : /Android/i.test(ua) ? "android" : "otro";

  Promise.all([getJSON("config"), getJSON("localidades"), getJSON("personajes"), getJSON("coleccionables"), getJSON("noticias")])
    .then(function (d) { iniciar(d[0], d[1], d[2], d[3], d[4]); })
    .catch(function () { /* la página sigue siendo legible sin datos */ });

  function iniciar(cfg, locs, pjs, items, news) {
    /* temporada */
    var navidad = cfg.temporada === "navidad";
    if (navidad) {
      $$("[data-logo]").forEach(function (i) { i.src = IMG + "logo_navidad.webp"; });
      $("[data-ranon]").src = IMG + "ra_navidad.webp";
      $("[data-globo]").textContent = "¡Feliz Navidad, vecino! Pase, que hay chocolate y aguinaldos.";
    }
    $("[data-hero-bg]").style.backgroundImage = "url(" + IMG + (navidad ? "hero_navidad" : "hero") + ".webp)";

    /* tiendas */
    $$("[data-store]").forEach(function (a) { a.href = a.dataset.store === "ios" ? cfg.appStore : cfg.googlePlay; });
    if (SO !== "otro") {
      var mio = $('.btns [data-store="' + SO + '"]');
      if (mio) { mio.classList.add("recomendado"); mio.parentNode.insertBefore(mio, mio.parentNode.firstChild); }
      $$("[data-descarga]").forEach(function (a) { a.href = SO === "ios" ? cfg.appStore : cfg.googlePlay; a.target = "_blank"; a.rel = "noopener"; });
    }
    $$("[data-link]").forEach(function (a) { var k = a.dataset.link; a.href = k === "whatsapp" ? cfg.whatsapp : cfg.redes[k]; });
    $$("[data-correo]").forEach(function (e) { e.textContent = cfg.correo; });
    $("[data-meta]").textContent = cfg.metaWhatsapp.meta;

    /* QR en computador: lleva a esta misma página, que reconoce el celular */
    if (window.QRCode && $("#qr")) {
      try { new QRCode($("#qr"), { text: "https://networkedapp.github.io/rabote/#descargar", width: 96, height: 96, colorDark: "#0a0f2c", colorLight: "#ffffff" }); } catch (e) {}
    }

    /* cifras */
    $("[data-cifras]").innerHTML = cfg.cifras.map(function (c) { return '<div class="cifra"><b>' + esc(c.valor) + "</b><span>" + esc(c.texto) + "</span></div>"; }).join("");

    pintarMapa(locs);
    pintarPedia(pjs, items);
    pintarNews(news);
    iniciarQuiz();
    iniciarRanon(navidad);
    iniciarCopiar();
  }

  /* ---------- mapa ---------- */
  function pintarMapa(locs) {
    var ruta = $("[data-ruta]"), ficha = $("[data-ficha]");
    ruta.innerHTML = locs.map(function (l, i) {
      var fin = l.id === "billar";
      return '<li class="' + (fin ? "final" : "") + '" style="--c:' + l.color + '"><button role="tab" id="t-' + l.id + '" aria-selected="false" data-loc="' + i + '"><span class="n">' + (fin ? "★" : i + 1) + "</span>" + esc(l.nombre) + "</button></li>";
    }).join("");
    function ver(i) {
      var l = locs[i], fin = l.id === "billar";
      $$("[data-loc]", ruta).forEach(function (b) { b.setAttribute("aria-selected", b.dataset.loc == i ? "true" : "false"); });
      ficha.style.setProperty("--c", l.color);
      ficha.setAttribute("aria-labelledby", "t-" + l.id);
      ficha.innerHTML =
        '<div class="ficha__arte"><img src="' + IMG + l.mapa + '.webp" alt="Mapa de ' + esc(l.nombre) + ' en el juego" width="300" height="500"></div>' +
        '<div class="ficha__txt"><span class="num">' + (fin ? "La gran final" : "Parada " + (i + 1) + " de 10") + "</span><h3>" + esc(l.nombre) + "</h3><p>" + esc(l.descripcion) + "</p>" +
        '<div class="datos">' +
        (l.tiendas ? '<span class="dato">🏪 ' + l.tiendas + " tiendas</span>" : "") +
        '<span class="dato"><img src="' + IMG + 'moneda.webp" alt="">' + l.premioMonedas + " monedas</span>" +
        '<span class="dato"><img src="' + IMG + 'tapa.webp" alt="">' + l.premioTapas + " tapas</span>" +
        "</div>" +
        '<div class="jefe"><img src="' + IMG + l.jefeSilueta + '.webp" alt="Silueta del jefe de ' + esc(l.nombre) + '" width="110" height="140"><div><small style="color:var(--gris);font-weight:800;letter-spacing:.12em;text-transform:uppercase;font-size:12px">' + (fin ? "Jefe final" : "Jefe de barrio") + "</small><b>???</b>" +
        '<span style="color:var(--gris);font-size:14px">' + (fin ? "Llega hasta aquí para descubrirlo." : "Su juego fuerte: " + JUEGO[l.fuerteJefe] + ". Véncelo y te da su título exclusivo.") + "</span></div></div></div>";
    }
    ruta.addEventListener("click", function (e) { var b = e.target.closest("[data-loc]"); if (b) ver(+b.dataset.loc); });
    ruta.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var bs = $$("[data-loc]", ruta), i = bs.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault(); i = (i + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length; bs[i].focus(); ver(i);
    });
    ver(0);
  }

  /* ---------- RABOTEpedia ---------- */
  function pintarPedia(pjs, items) {
    $("[data-cast]").innerHTML = pjs.map(function (p) {
      return '<article class="pj ' + (p.revelado ? "revelado" : "oculto") + '"><div class="pj__foto"><img src="' + IMG + p.img + '.webp" alt="' + (p.revelado ? esc(p.nombre) : "Personaje en sombra") + '" loading="lazy"></div>' +
        '<div class="pj__txt"><small>' + esc(p.rol) + "</small><b>" + esc(p.nombre) + "</b><p>" + esc(p.texto) + "</p></div></article>";
    }).join("");

    var fTipo = "todos", fRz = "todas";
    var chips = function (el, obj, todos, act) {
      el.innerHTML = '<button class="chip" aria-pressed="' + (act === todos) + '" data-v="' + todos + '">Todos</button>' +
        Object.keys(obj).map(function (k) { return '<button class="chip" aria-pressed="' + (act === k) + '" data-v="' + k + '">' + (Array.isArray(obj[k]) ? obj[k][0] : obj[k]) + "</button>"; }).join("");
    };
    function render() {
      chips($("[data-filtros-tipo]"), TIPO, "todos", fTipo);
      chips($("[data-filtros-rz]"), RZ, "todas", fRz);
      var lista = items.filter(function (it) { return (fTipo === "todos" || it.tipo === fTipo) && (fRz === "todas" || it.rareza === fRz); });
      $("[data-items]").innerHTML = lista.map(function (it) {
        var r = RZ[it.rareza];
        return '<article class="item ' + it.rareza + (it.oculto ? " oculto" : "") + '" style="--rz:' + r[1] + '"><img class="art" src="' + IMG + it.img + '.webp" alt="' + (it.oculto ? "Artículo bloqueado" : esc(it.nombre)) + '" loading="lazy">' +
          "<b>" + esc(it.nombre) + '</b><span><img src="' + IMG + "rz_" + it.rareza + '.webp" alt="">' + r[0] + "</span></article>";
      }).join("") || '<p class="nota">No hay artículos con ese filtro.</p>';
    }
    $("[data-filtros-tipo]").addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (b) { fTipo = b.dataset.v; render(); } });
    $("[data-filtros-rz]").addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (b) { fRz = b.dataset.v; render(); } });
    render();

    $$(".tab").forEach(function (t) {
      t.addEventListener("click", function () {
        $$(".tab").forEach(function (x) { x.setAttribute("aria-selected", x === t ? "true" : "false"); });
        $$("[data-panel]").forEach(function (p) { p.hidden = p.dataset.panel !== t.dataset.tab; });
      });
    });
  }

  /* ---------- novedades ---------- */
  function pintarNews(news) {
    news = news.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
    $("[data-news]").innerHTML = news.map(function (n) {
      return '<button class="nw" data-n="' + n.id + '"><div class="nw__img"><img src="' + IMG + n.img + '.webp" alt="" loading="lazy"></div><div class="nw__txt"><span class="nw__meta">' + esc(n.categoria) + " · " + fecha(n.fecha) + "</span><h3>" + esc(n.titulo) + "</h3><p>" + esc(n.resumen) + "</p></div></button>";
    }).join("");
    var abrir = function (id) {
      var n = news.filter(function (x) { return x.id === id; })[0]; if (!n) return;
      var url = location.href.split("#")[0] + "#" + n.id;
      var txt = n.titulo + " · RABOTE";
      var cap = document.createElement("div");
      cap.className = "lector"; cap.setAttribute("role", "dialog"); cap.setAttribute("aria-modal", "true"); cap.setAttribute("aria-label", n.titulo);
      cap.innerHTML = '<div class="lector__caja"><button class="cerrar" aria-label="Cerrar">✕</button><img src="' + IMG + n.img + '.webp" alt=""><span class="nw__meta">' + esc(n.categoria) + " · " + fecha(n.fecha) + "</span><h3>" + esc(n.titulo) + "</h3>" +
        n.cuerpo.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
        '<div class="compartir"><b style="color:var(--gris);font-size:14px">Compartir:</b>' +
        '<a href="https://wa.me/?text=' + encodeURIComponent(txt + " " + url) + '" target="_blank" rel="noopener">WhatsApp</a>' +
        '<a href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '" target="_blank" rel="noopener">Facebook</a>' +
        '<a href="https://x.com/intent/post?text=' + encodeURIComponent(txt) + "&url=" + encodeURIComponent(url) + '" target="_blank" rel="noopener">X</a>' +
        '<button data-cp>Copiar enlace</button></div></div>';
      document.body.appendChild(cap);
      var cerrar = function () { cap.remove(); document.removeEventListener("keydown", tecla); if (location.hash === "#" + n.id) history.replaceState(null, "", "#novedades"); };
      var tecla = function (e) { if (e.key === "Escape") cerrar(); };
      document.addEventListener("keydown", tecla);
      cap.addEventListener("click", function (e) { if (e.target === cap || e.target.closest(".cerrar")) cerrar(); });
      $("[data-cp]", cap).addEventListener("click", function (e) { copiar(url, e.target); });
      $(".cerrar", cap).focus();
      try { history.replaceState(null, "", "#" + n.id); } catch (e) {}
    };
    $("[data-news]").addEventListener("click", function (e) { var b = e.target.closest("[data-n]"); if (b) abrir(b.dataset.n); });
    var h = (location.hash || "").slice(1);
    if (h && news.some(function (x) { return x.id === h; })) abrir(h);
  }

  /* ---------- quiz ---------- */
  function iniciarQuiz() {
    var P = [
      ["¿Qué haces primero al llegar a la tienda?", [["Saludo a todo el mundo y pido algo", "rana"], ["Miro quién está jugando y calculo", "bolirana"], ["Voy directo a la cancha", "tejo"]]],
      ["Tu mejor cualidad jugando es...", [["La paciencia", "rana"], ["La puntería fina", "bolirana"], ["La fuerza y la emoción", "tejo"]]],
      ["Si fallas un tiro, tú...", [["Me río y lo intento otra vez", "rana"], ["Ajusto el ángulo y sigo", "bolirana"], ["Pido revancha de una", "tejo"]]],
      ["¿Qué te emociona más?", [["Meterla en la boca de la rana", "rana"], ["Una moñona en la bolirana", "bolirana"], ["Que suene la mecha", "tejo"]]]
    ];
    var R = {
      rana: ["Eres de RANA", "Paciente, alegre y con buen pulso. En la tienda todos quieren jugar contigo.", "dr_boca_rana"],
      bolirana: ["Eres de BOLIRANA", "Calculas cada tiro y no se te escapa una moñona.", "dr_monona"],
      tejo: ["Eres de TEJO", "Puro corazón de cancha: cuando lanzas, suena la mecha.", "dr_mecha"]
    };
    var i = 0, pts = { rana: 0, bolirana: 0, tejo: 0 };
    var paso = $("[data-q-paso]"), txt = $("[data-q-texto]"), ops = $("[data-q-ops]"), img = $("[data-q-img]");
    function pregunta() {
      paso.textContent = "Pregunta " + (i + 1) + " de " + P.length;
      txt.textContent = P[i][0];
      ops.innerHTML = P[i][1].map(function (o) { return '<button data-r="' + o[1] + '">' + esc(o[0]) + "</button>"; }).join("");
    }
    function final() {
      var g = Object.keys(pts).sort(function (a, b) { return pts[b] - pts[a]; })[0], r = R[g];
      paso.textContent = "Tu resultado";
      txt.textContent = r[0] + ". " + r[1];
      img.src = IMG + r[2] + ".webp"; img.alt = "Don Ranón celebrando";
      var share = "Hice el test de RABOTE: " + r[0] + ". ¿Y tú de qué eres? https://networkedapp.github.io/rabote/";
      ops.innerHTML = '<a class="btn wa" href="https://wa.me/?text=' + encodeURIComponent(share) + '" target="_blank" rel="noopener" style="justify-content:center">Retar a un amigo por WhatsApp</a><button data-otra>Hacerlo otra vez</button>';
    }
    ops.addEventListener("click", function (e) {
      if (e.target.closest("[data-otra]")) { i = 0; pts = { rana: 0, bolirana: 0, tejo: 0 }; img.src = IMG + "ra_pensativo.webp"; pregunta(); return; }
      var b = e.target.closest("[data-r]"); if (!b) return;
      pts[b.dataset.r]++; i++; i < P.length ? pregunta() : final();
    });
    pregunta();
  }

  /* ---------- Don Ranón ---------- */
  function iniciarRanon(navidad) {
    var F = [
      "En la Rana, apunta a la boca: vale más que todos los huecos juntos.",
      "En el Tejo, si revienta la mecha, ¡suena hasta en Chapinero!",
      "Los artículos son solo para lucirse. Aquí gana la puntería, mijo.",
      "Las monedas no se compran: se ganan jugando. Así es más sabroso.",
      "¿Ya probó el Torneo Diario? Tiene 10 intentos gratis cada día.",
      "Los jefes de barrio no se dejan ver hasta que llegue a su tienda.",
      "Juegue con sus amigos: armen sala y que gane el mejor."
    ];
    if (navidad) F.unshift("¡Feliz Navidad! Pase por las misiones de aguinaldos.");
    var btn = $("[data-amigo]"), dice = $("[data-dice]"), n = 0, t;
    btn.addEventListener("click", function () {
      n++;
      if (n === 7) { secreto(); n = 0; return; }
      dice.textContent = F[(n - 1) % F.length]; dice.hidden = false;
      clearTimeout(t); t = setTimeout(function () { dice.hidden = true; }, 5000);
    });
    setTimeout(function () { if (n === 0) { dice.textContent = "Tóqueme si quiere un consejo, vecino."; dice.hidden = false; t = setTimeout(function () { dice.hidden = true; }, 4500); } }, 6000);
  }
  function secreto() {
    var c = document.createElement("div");
    c.className = "secreto"; c.setAttribute("role", "dialog"); c.setAttribute("aria-modal", "true"); c.setAttribute("aria-label", "Secreto de Don Ranón");
    c.innerHTML = '<div><img src="' + IMG + 'dr_secreto_famoso.webp" alt="Don Ranón con gafas oscuras"><h3>¡Me descubrió!</h3><p>Siete toques y ya se cree de la farándula. Este secreto es entre usted y yo.</p><button class="btn" data-x>Volver al barrio</button></div>';
    document.body.appendChild(c);
    var x = $("[data-x]", c); x.focus();
    c.addEventListener("click", function (e) { if (e.target === c || e.target.closest("[data-x]")) c.remove(); });
  }

  /* ---------- copiar ---------- */
  function copiar(texto, boton) {
    var ok = function () { var o = boton.textContent; boton.textContent = "¡Copiado!"; setTimeout(function () { boton.textContent = o; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(ok, function () { prompt0(texto); });
    else prompt0(texto);
  }
  function prompt0(t) { var a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch (e) {} a.remove(); }
  function iniciarCopiar() {
    $$("[data-copiar]").forEach(function (b) { b.addEventListener("click", function () { copiar($('[data-copia="' + b.dataset.copiar + '"]').textContent, b); }); });
  }
})();
