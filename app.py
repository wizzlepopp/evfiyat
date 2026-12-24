"""MetreDeğer: metrekareye göre ev fiyatı hesaplayan web uygulaması."""
import os
import re
from decimal import Decimal, ROUND_HALF_UP

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Tüm fiyatlar ve katsayılar ödev için örnek değerlerdir, piyasa verisi değildir.
M2_FIYATI = {
    "satilik": Decimal(os.environ.get("SATIS_M2", "40000")),  # TL / m²
    "kiralik": Decimal(os.environ.get("KIRA_M2", "150")),     # TL / m² / ay
}
MAHALLELER = {
    "erenler": ("Erenler", Decimal("0.85")),
    "cumhuriyet": ("Cumhuriyet", Decimal("1.00")),
    "dumlupinar": ("Dumlupınar", Decimal("1.35")),
}
EN_AZ = Decimal("10")
EN_COK = Decimal("10000")

# Yalnızca düz sayı: 120 veya 120,5 veya 120.5
SAYI = re.compile(r"-?\d{1,9}([.,]\d{1,2})?")


def metrekare_dogrula(deger):
    """(metrekare, None) ya da (None, hata mesajı) döndürür."""
    metin = str(deger if deger is not None else "").strip()
    if not metin:
        return None, "Metrekare bilgisini girin."
    if not SAYI.fullmatch(metin):
        return None, "Yalnızca sayı girin, örneğin 120 veya 85,5."
    sayi = Decimal(metin.replace(",", "."))
    if sayi <= 0:
        return None, "Metrekare sıfır veya negatif olamaz."
    if sayi < EN_AZ:
        return None, f"En az {EN_AZ} m² girin."
    if sayi > EN_COK:
        return None, "En fazla 10.000 m² girebilirsiniz."
    return sayi, None


def yuvarla(tutar):
    return int(tutar.quantize(Decimal("1"), ROUND_HALF_UP))


@app.get("/")
def anasayfa():
    return render_template("index.html", mahalleler=MAHALLELER)


@app.post("/api/hesapla")
def hesapla():
    veri = request.get_json(silent=True)
    if not isinstance(veri, dict):
        return jsonify(hata="Geçersiz istek."), 400

    metrekare, hata = metrekare_dogrula(veri.get("metrekare"))
    if hata:
        return jsonify(hata=hata, alan="metrekare"), 400
    tur = str(veri.get("tur"))
    if tur not in M2_FIYATI:
        return jsonify(hata="Satılık veya kiralık seçin.", alan="tur"), 400
    mahalle = str(veri.get("mahalle"))
    if mahalle not in MAHALLELER:
        return jsonify(hata="Mahalle seçin.", alan="mahalle"), 400
    yas = str(veri.get("yas", "")).strip()
    if not re.fullmatch(r"[0-9]{1,3}", yas) or int(yas) > 100:
        return jsonify(hata="Bina yaşı 0 ile 100 arasında tam sayı olmalı.", alan="yas"), 400

    ad, katsayi = MAHALLELER[mahalle]
    indirim = min(int(yas), 30)  # her yıl %1, en fazla %30
    temel = metrekare * M2_FIYATI[tur]
    konumlu = temel * katsayi
    fiyat = konumlu * (100 - indirim) / 100
    # Döküm satırları toplandığında sonuç kuruşu kuruşuna tutsun.
    t, k, f = yuvarla(temel), yuvarla(konumlu), yuvarla(fiyat)
    return jsonify(
        tur=tur, metrekare=float(metrekare), mahalle=ad, yas=int(yas),
        temel=t, mahalle_farki=k - t, yas_farki=f - k, fiyat=f,
    )


@app.get("/saglik")
def saglik():
    return jsonify(durum="ok")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8000")))
