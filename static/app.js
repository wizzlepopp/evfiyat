const form = document.getElementById("form");
const girdi = document.getElementById("metrekare");
const hata = document.getElementById("hata");
const fiyat = document.getElementById("fiyat");
const okunan = document.getElementById("okunan");
const baslik = document.getElementById("sonuc-baslik");
const dokum = document.getElementById("dokum");
const cizim = document.getElementById("cizim");
const dugme = form.querySelector("button");
const bicim = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

let gosterilen = 120; // planda o an çizili alan
let kare;             // animasyon kimliği
let istekNo = 0;      // geç gelen eski yanıtları yok saymak için
let sayacKare;        // fiyat sayacı

function planCiz(alan) {
  // Kenarlar 4:3 oranında. Çizim büyüklüğü alanla artar, ekrana sığacak şekilde sınırlanır.
  const en = Math.sqrt(alan * 4 / 3), boy = alan / en;
  const oran = Math.min(1, Math.max(0, Math.log(alan / 10) / Math.log(1000)));
  const g = 250 + 220 * oran, y = g * 0.75;
  const x = (600 - g) / 2, u = (600 - y) / 2;
  const vx = x + g * 0.58, hy = u + y * 0.56, bx = x + g * 0.1, pb = x + g * 0.28;
  const k = Math.min(34, g * 0.1); // kapı genişliği
  const metre = (m) => bicim.format(Math.round(m * 10) / 10) + " m";

  cizim.innerHTML = `
    <rect class="duvar" x="${x}" y="${u}" width="${g}" height="${y}"/>
    <path class="bolme" d="M${vx} ${u}V${hy - k - 12}M${vx} ${hy - 12}V${u + y}
      M${x} ${hy}H${bx}M${bx + k} ${hy}H${pb}M${vx} ${hy}H${x + g}M${pb} ${hy}V${u + y}"/>
    <path class="kapi" d="M${vx} ${hy - 12}h${-k}a${k} ${k} 0 0 1 ${k} ${-k}
      M${bx} ${hy}v${k}a${k} ${k} 0 0 0 ${k} ${-k}"/>
    <text class="oda" text-anchor="middle" x="${(x + vx) / 2}" y="${u + y * 0.28}">Salon</text>
    <text class="oda" text-anchor="middle" x="${(vx + x + g) / 2}" y="${u + y * 0.28}">Oda</text>
    <text class="oda" text-anchor="middle" x="${(vx + x + g) / 2}" y="${u + y * 0.8}">Oda</text>
    <text class="oda" text-anchor="middle" x="${(x + pb) / 2}" y="${u + y * 0.84}">Banyo</text>
    <text class="oda" text-anchor="middle" x="${(pb + vx) / 2}" y="${u + y * 0.84}">Mutfak</text>
    <path class="olcu" d="M${x} ${u - 26}H${x + g}M${x} ${u - 34}v16M${x + g} ${u - 34}v16
      M${x - 26} ${u}V${u + y}M${x - 34} ${u}h16M${x - 34} ${u + y}h16"/>
    <text class="olcu-yazi" text-anchor="middle" x="300" y="${u - 36}">${metre(en)}</text>
    <text class="olcu-yazi" text-anchor="middle" transform="translate(${x - 36} 300) rotate(-90)">${metre(boy)}</text>
    <text class="olcu-yazi" text-anchor="middle" x="300" y="${u + y + 40}">${bicim.format(Math.round(alan))} m²</text>`;
}

function planaGec(hedef) {
  cancelAnimationFrame(kare);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gosterilen = hedef;
    return planCiz(hedef);
  }
  const ilk = gosterilen, basla = performance.now();
  (function adim(an) {
    const t = Math.min(1, Math.max(0, (an - basla) / 450));
    gosterilen = ilk + (hedef - ilk) * (1 - (1 - t) ** 3);
    planCiz(gosterilen);
    if (t < 1) kare = requestAnimationFrame(adim);
  })(basla);
}

const tl = (n, tur) => bicim.format(n) + (tur === "kiralik" ? " TL / ay" : " TL");

// Her hesaplamada 0'dan sonuca 1 saniyede sayar.
function say(hedef, tur) {
  const basla = performance.now();
  fiyat.textContent = tl(0, tur);
  sayacKare = requestAnimationFrame(function adim(an) {
    const t = Math.min(1, Math.max(0, (an - basla) / 1000));
    fiyat.textContent = tl(Math.round(hedef * (1 - (1 - t) ** 3)), tur);
    if (t < 1) sayacKare = requestAnimationFrame(adim);
  });
}

function sonucuSifirla() {
  cancelAnimationFrame(sayacKare);
  fiyat.textContent = "—";
  okunan.textContent = "";
  dokum.replaceChildren();
  baslik.textContent = form.elements.tur.value === "kiralik" ? "Tahmini aylık kira" : "Tahmini satış fiyatı";
}

function hataGoster(mesaj, alan) {
  hata.textContent = mesaj;
  for (const ad of ["metrekare", "mahalle", "yas"]) {
    form.elements[ad].setAttribute("aria-invalid", ad === alan);
  }
}

function dokumYaz(v) {
  const fark = (n) => (n > 0 ? "+" : "") + bicim.format(n) + " TL";
  const satirlar = [
    [`${bicim.format(v.metrekare)} m² temel tutar`, bicim.format(v.temel) + " TL"],
    [`${v.mahalle} mahallesi`, fark(v.mahalle_farki)],
    [`Bina yaşı: ${v.yas}`, fark(v.yas_farki)],
  ];
  dokum.replaceChildren(...satirlar.map(([ad, deger]) => {
    const satir = document.createElement("div");
    satir.append(document.createElement("dt"), document.createElement("dd"));
    satir.firstChild.textContent = ad;
    satir.lastChild.textContent = deger;
    return satir;
  }));
}

form.addEventListener("input", (olay) => {
  istekNo++;
  hataGoster("");
  sonucuSifirla();
  if (olay.target !== girdi) return;
  const n = Number(girdi.value.trim().replace(",", "."));
  if (n >= 10 && n <= 10000) planaGec(n);
});

form.addEventListener("submit", async (olay) => {
  olay.preventDefault();
  const no = ++istekNo;
  hataGoster("");
  sonucuSifirla();
  dugme.disabled = true;
  try {
    const yanit = await fetch("/api/hesapla", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const veri = await yanit.json();
    if (no !== istekNo) return;
    if (!yanit.ok) {
      hataGoster(veri.hata, veri.alan);
      form.elements[veri.alan]?.focus?.();
      return;
    }
    say(veri.fiyat, veri.tur);
    okunan.textContent = tl(veri.fiyat, veri.tur);
    dokumYaz(veri);
    planaGec(veri.metrekare);
  } catch {
    if (no === istekNo) hataGoster("Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.");
  } finally {
    dugme.disabled = false;
  }
});

planCiz(gosterilen);
