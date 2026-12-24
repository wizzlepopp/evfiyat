const form = document.getElementById("form");
const girdi = document.getElementById("metrekare");
const hata = document.getElementById("hata");
const fiyat = document.getElementById("fiyat");
const okunan = document.getElementById("okunan");
const baslik = document.getElementById("sonuc-baslik");
const cizim = document.getElementById("cizim");
const dugme = form.querySelector("button");
const bicim = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

let gosterilen = 120; // planda o an çizili alan
let kare;             // animasyon kimliği
let istekNo = 0;      // geç gelen eski yanıtları yok saymak için
let sayacKare;        // fiyat sayacı
let ekrandaki = 0;    // o an görünen fiyat

function planCiz(alan) {
  // Kenarlar 4:3 oranında. Çizim büyüklüğü alanla artar, ekrana sığacak şekilde sınırlanır.
  const en = Math.sqrt(alan * 4 / 3), boy = alan / en;
  const oran = Math.min(1, Math.max(0, Math.log(alan / 10) / Math.log(1000)));
  const g = 300 + 170 * oran, y = g * 0.75;
  const x = (600 - g) / 2, u = (600 - y) / 2;
  const k1 = u + y * 0.42, k2 = u + y * 0.59; // koridorun üst ve alt duvarı
  const k = Math.min(30, g * 0.08); // kapı genişliği
  const metre = (m) => bicim.format(Math.round(m * 10) / 10) + " m";

  // "3+1" → 3 oda + salon. Odalar üst ve alt sıraya paylaştırılır.
  const sayi = parseInt(form.elements.oda.value, 10);
  const ustOda = Math.ceil(sayi / 2), altOda = sayi - ustOda;
  const ust = [["Salon", 1.6], ...Array(ustOda).fill(["Oda", 1])];
  const alt = [["Banyo", 0.85], ["Mutfak", 1.1], ...Array(altOda).fill(["Oda", 1])];

  let duvar = "", kapi = "", yazi = "";
  // Bir sıradaki odaları çizer; her odanın kapısı koridora bakar.
  // yon: kapının açıldığı taraf (-1 yukarı, 1 aşağı).
  const sira = (odalar, duvarY, disY, yaziY, yon) => {
    const toplam = odalar.reduce((t, [, a]) => t + a, 0);
    let sol = x;
    odalar.forEach(([ad, agirlik], i) => {
      const w = g * agirlik / toplam, bas = sol + 8;
      duvar += `M${sol} ${duvarY}H${bas}M${bas + k} ${duvarY}H${sol + w}`;
      if (i > 0) duvar += `M${sol} ${duvarY}V${disY}`;
      if (ad !== "Mutfak") {
        kapi += `M${bas} ${duvarY}v${yon * k}a${k} ${k} 0 0 ${yon > 0 ? 0 : 1} ${k} ${-yon * k}`;
      }
      yazi += `<text class="oda" text-anchor="middle" x="${sol + w / 2}" y="${yaziY}">${ad}</text>`;
      sol += w;
    });
  };
  sira(ust, k1, u, u + y * 0.2, -1);
  sira(alt, k2, u + y, u + y * 0.85, 1);
  yazi += `<text class="oda" text-anchor="middle" x="300" y="${(k1 + k2) / 2 + 5}">Koridor</text>`;
  // Giriş kapısı: koridorun sol ucunda dış duvarda boşluk açılır.
  const giris = Math.min(k, (k2 - k1) - 8), gy = (k1 + k2 - giris) / 2;

  cizim.innerHTML = `
    <rect class="duvar" x="${x}" y="${u}" width="${g}" height="${y}"/>
    <path class="giris" d="M${x} ${gy}v${giris}"/>
    <path class="bolme" d="${duvar}"/>
    <path class="kapi" d="${kapi}M${x} ${gy}h${giris}a${giris} ${giris} 0 0 1 ${-giris} ${giris}"/>
    ${yazi}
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

// Önceki fiyattan yenisine her zaman 1 saniyede sayar.
function say(hedef, tur) {
  cancelAnimationFrame(sayacKare);
  const ilk = ekrandaki, basla = performance.now();
  const basamak = tur === "kiralik" ? 500 : 50000; // ara değerler de yuvarlak görünsün
  baslik.textContent = tur === "kiralik" ? "Tahmini aylık kira" : "Tahmini satış fiyatı";
  sayacKare = requestAnimationFrame(function adim(an) {
    const t = Math.min(1, Math.max(0, (an - basla) / 1000));
    const ara = ilk + (hedef - ilk) * (1 - (1 - t) ** 3);
    ekrandaki = t < 1 ? Math.round(ara / basamak) * basamak : hedef;
    fiyat.textContent = tl(ekrandaki, tur);
    if (t < 1) sayacKare = requestAnimationFrame(adim);
  });
}

// Yalnızca hata olduğunda eski sonuç silinir.
function sonucuSifirla() {
  cancelAnimationFrame(sayacKare);
  ekrandaki = 0;
  fiyat.textContent = "—";
  okunan.textContent = "";
}

function hataGoster(mesaj, alan) {
  hata.textContent = mesaj;
  for (const ad of ["metrekare", "mahalle", "yas"]) {
    form.elements[ad].setAttribute("aria-invalid", ad === alan);
  }
}

form.addEventListener("input", (olay) => {
  istekNo++;
  hataGoster("");
  if (olay.target.name === "oda") return planCiz(gosterilen);
  if (olay.target !== girdi) return;
  const n = Number(girdi.value.trim().replace(",", "."));
  if (n >= 10 && n <= 10000) planaGec(n);
});

form.addEventListener("submit", async (olay) => {
  olay.preventDefault();
  const no = ++istekNo;
  hataGoster("");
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
      sonucuSifirla();
      hataGoster(veri.hata, veri.alan);
      form.elements[veri.alan]?.focus?.();
      return;
    }
    say(veri.fiyat, veri.tur);
    okunan.textContent = tl(veri.fiyat, veri.tur);
    planaGec(veri.metrekare);
  } catch {
    if (no === istekNo) {
      sonucuSifirla();
      hataGoster("Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.");
    }
  } finally {
    dugme.disabled = false;
  }
});

planCiz(gosterilen);
