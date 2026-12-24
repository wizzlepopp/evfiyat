"""MetreDeğer: metrekareye göre ev fiyatı hesaplayan web uygulaması."""
import os
import re
from decimal import Decimal, ROUND_HALF_UP

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Fiyatlar ödev için örnek değerlerdir, piyasa verisi değildir.
# 5 yaşındaki 1+1 evin m² fiyatı: (satılık TL, aylık kira TL)
# Örnek: Erenler'de 50 m² → 1.500.000 TL satılık, 13.000 TL kira.
MAHALLELER = {
    "erenler": ("Erenler", 30000, 260),
    "cumhuriyet": ("Cumhuriyet", 36000, 312),
    "dumlupinar": ("Dumlupınar", 46500, 403),
}
ODALAR = {"1+1": 100, "2+1": 103, "3+1": 106, "4+1": 109}  # yüzde
REFERANS_YAS = 5
EN_BUYUK_YAS = 30
KUCUK_EV = 40  # m²; bunun altında fiyat çok yavaş düşer
YUVARLAMA = {"satilik": 50000, "kiralik": 500}  # TL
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


@app.get("/")
def anasayfa():
    return render_template("index.html", mahalleler=MAHALLELER, odalar=ODALAR)


@app.post("/api/hesapla")
def hesapla():
    veri = request.get_json(silent=True)
    if not isinstance(veri, dict):
        return jsonify(hata="Geçersiz istek."), 400

    def reddet(mesaj, alan):
        return jsonify(hata=mesaj, alan=alan), 400

    metrekare, hata = metrekare_dogrula(veri.get("metrekare"))
    if hata:
        return reddet(hata, "metrekare")
    tur = str(veri.get("tur"))
    if tur not in ("satilik", "kiralik"):
        return reddet("Satılık veya kiralık seçin.", "tur")
    oda = str(veri.get("oda"))
    if oda not in ODALAR:
        return reddet("Oda sayısını seçin.", "oda")
    mahalle = str(veri.get("mahalle"))
    if mahalle not in MAHALLELER:
        return reddet("Mahalle seçin.", "mahalle")
    yas = str(veri.get("yas", "")).strip()
    if not re.fullmatch(r"[0-9]{1,3}", yas):
        return reddet("Bina yaşını tam sayı olarak girin (0-30).", "yas")
    if int(yas) > EN_BUYUK_YAS:
        return reddet(
            "30 yaşından büyük binalarda tahmin yapmıyoruz. Bu binalarda fiyatı "
            "deprem dayanımı belirliyor, yerinde inceleme gerekiyor.", "yas")

    _, satis, kira = MAHALLELER[mahalle]
    m2_fiyati = satis if tur == "satilik" else kira
    # Her yaş yaklaşık %1 düşürür; 5 yaşındaki ev referanstır.
    # 40 m² altında eksilen her metrekarenin yalnızca beşte biri düşülür.
    alan = metrekare
    if alan < KUCUK_EV:
        alan = KUCUK_EV - (KUCUK_EV - alan) / 5
    fiyat = (alan * m2_fiyati * ODALAR[oda] * (100 - int(yas))
             / (100 * (100 - REFERANS_YAS)))
    adim = YUVARLAMA[tur]
    yuvarlak = int((fiyat / adim).quantize(Decimal("1"), ROUND_HALF_UP)) * adim
    return jsonify(
        tur=tur, metrekare=float(metrekare),
        fiyat=yuvarlak,
    )


@app.get("/saglik")
def saglik():
    return jsonify(durum="ok")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8000")))
