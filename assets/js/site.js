// FoxFlow site: burger menu, active link, reveal on scroll, calculator, form status
(function () {
  const b = document.getElementById("burger"), m = document.getElementById("menu");
  if (b && m) b.addEventListener("click", () => { const o = m.classList.toggle("open"); b.classList.toggle("open", o); b.setAttribute("aria-expanded", o); document.body.classList.toggle("menu-open", o); });
  if (m) m.querySelectorAll("a").forEach(a => a.addEventListener("click", () => { m.classList.remove("open"); b && b.classList.remove("open"); document.body.classList.remove("menu-open"); }));
  const here = location.pathname.replace(/index\.html$/, "");
  document.querySelectorAll(".menu a[data-path]").forEach(a => { const p = a.getAttribute("data-path"); if (p === here || (p !== "/" && p !== "/en/" && here.startsWith(p))) a.classList.add("active"); });

  // reveal (content stays visible without JS / reduced motion)
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    const els = document.querySelectorAll(".rv");
    els.forEach(e => e.classList.add("rv-ready"));
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("rv-in"); io.unobserve(x.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach(e => io.observe(e));
  }

  // calculator
  const c1 = document.getElementById("c1");
  if (c1) {
    const $ = id => document.getElementById(id);
    const fmt = n => Math.round(n).toLocaleString("sk-SK") + " €";
    const upd = () => {
      const p = +$("c1").value, mm = +$("c2").value, c = +$("c3").value / 100, n = +$("c4").value;
      $("cv1").textContent = p + " €"; $("cv2").textContent = mm; $("cv3").textContent = Math.round(c * 100) + " %"; $("cv4").textContent = n;
      const month = p * mm * 4.33 * c + p * n;
      $("cres").textContent = fmt(month);
      $("cyear").textContent = "To je približne " + fmt(month * 12) + " ročne. Online rezervácia a pripomienky väčšinu z toho vrátia.";
    };
    ["c1", "c2", "c3", "c4"].forEach(id => $(id).addEventListener("input", upd)); upd();
  }

  // header shadow on scroll
  const hdr = document.querySelector(".hdr");
  if (hdr) { const f = () => hdr.classList.toggle("scrolled", scrollY > 8); addEventListener("scroll", f, { passive: true }); f(); }

  // interactive booking demo
  const bk = document.getElementById("bk");
  if (bk) {
    const sel = {}, go = document.getElementById("bkGo"), feed = document.getElementById("bkFeed"), done = document.getElementById("bkDone");
    bk.querySelectorAll(".opts").forEach(g => g.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      g.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
      sel[g.dataset.k] = b.dataset.v; go.disabled = !(sel.s && sel.d && sel.t);
    }));
    go.addEventListener("click", () => {
      const items = feed.querySelectorAll(".notif");
      items[0].querySelector("small").textContent = sel.d + " " + sel.t + " · " + sel.s;
      items.forEach(n => n.classList.remove("in"));
      items.forEach((n, i) => setTimeout(() => n.classList.add("in"), 250 + i * 700));
      done.textContent = "✓ Hotovo! Termín " + sel.d + " o " + sel.t + " je rezervovaný. Presne takto to zažijú vaši klienti – a vy nemusíte zdvihnúť telefón.";
      const hint = document.getElementById("bkHint"); if (hint) hint.hidden = true; done.classList.add("in"); go.textContent = "Rezervovať znova";
    });
  }

  // demo filter
  const fbtns = document.querySelectorAll("[data-filter]");
  fbtns.forEach(btn => btn.addEventListener("click", () => {
    fbtns.forEach(x => x.classList.toggle("on", x === btn));
    const f = btn.getAttribute("data-filter");
    document.querySelectorAll("[data-niche]").forEach(card => card.hidden = !(f === "all" || card.getAttribute("data-niche") === f));
  }));

  // contact forms: send in the background (FormSubmit AJAX); if the service is down, show a one-click e-mail / Instagram fallback
  document.querySelectorAll('form[action*="web3forms.com"]').forEach(f => f.addEventListener("submit", async ev => {
    ev.preventDefault();
    const btn = f.querySelector("button[type=submit]"), old = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "Odosielam…"; }
    const data = Object.fromEntries(new FormData(f).entries());
    if (data._honey) return;
    const lines = Object.entries(data).filter(([k, v]) => !k.startsWith("_") && v && !(v instanceof File)).map(([k, v]) => k + ": " + v).join("\n");
    const timed = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej("timeout"), ms))]);
    // 1) instant lead notification (phone + FoxFlow PC log)
    const push = timed(fetch("https://ntfy.sh/ff-leads-6gt1wdehx2izyb?title=" + encodeURIComponent(data._subject || "FoxFlow: nová žiadosť") + "&tags=fox_face&priority=high",
      { method: "POST", body: lines + "\nstránka: " + location.pathname }).then(r => r.ok), 12000).catch(() => false);
    // 2) e-mail (Web3Forms -> foxflow.com@gmail.com)
    const payload = Object.fromEntries(Object.entries(data).filter(([k, v]) => !(v instanceof File) && !["_next", "_template", "_honey", "redirect"].includes(k))); payload.subject = data._subject || "FoxFlow: nová žiadosť"; delete payload._subject;
    const mail = timed(fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(payload) })
      .then(r => r.json()).then(j => j.success === true || j.success === "true"), 12000).catch(() => false);
    const [okPush, okMail] = await Promise.all([push, mail]);
    if (okPush || okMail) { location.href = data._next || "/dakujeme.html"; return; }
    const subj = data._subject || "FoxFlow: žiadosť";
    const mailto = "mailto:foxflow.com@gmail.com?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(lines);
    const box = document.createElement("div"); box.className = "form-fallback";
    box.innerHTML = '<h3>Ešte jeden klik 🙏</h3><p>Formulár sa práve nepodarilo odoslať. Pošlite nám to prosím jedným z týchto spôsobov – text je už pripravený:</p>' +
      '<a class="btn btn-fox" href="' + mailto + '">✉️ Poslať e-mailom</a>' +
      '<a class="btn" style="border-color:currentColor" href="https://ig.me/m/foxflow.sk" target="_blank" rel="noopener">📸 Napísať na Instagram</a>' +
      '<pre></pre><small>Na Instagram skopírujte text vyššie. Odpovieme do pár hodín.</small>';
    box.querySelector("pre").textContent = lines;
    f.replaceChildren(box);
    if (btn) { btn.disabled = false; btn.textContent = old; }
  }));

  // forms: copy to Make (Telegram/Sheets) in the background, then normal submit to FormSubmit
  document.querySelectorAll("form[data-hook]").forEach(f => f.addEventListener("submit", () => {
    try {
      const data = Object.fromEntries(new FormData(f).entries());
      navigator.sendBeacon && navigator.sendBeacon(f.getAttribute("data-hook"), new Blob([JSON.stringify({ type: "LEAD", page: location.pathname, ...data })], { type: "text/plain" }));
    } catch (e) {}
  }));
})();
