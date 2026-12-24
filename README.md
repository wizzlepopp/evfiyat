# Osman Onur Camcı Emlakçılık: Docker tabanlı ev fiyatı hesaplama

Kullanıcı satılık/kiralık seçer, metrekare, mahalle ve bina yaşını girer, **Hesapla** butonuna basar, sistem tahmini fiyatı gösterir.

**Canlı adres:** (yayınladıktan sonra buraya yazın)

## Kullanılan teknolojiler
| Katman | Teknoloji |
|---|---|
| Arayüz | HTML, CSS, JavaScript, SVG |
| Sunucu | Python, Flask, Gunicorn |
| Paketleme | Docker |
| Bulut | Render (Cloud Hosting) |

## Nasıl çalışır?
Tarayıcı → HTTPS → Render → Docker konteyneri (Gunicorn + Flask)

Fiyat = metrekare × m² fiyatı × mahalle katsayısı × (1 − yaş indirimi)

- Satılık: 40.000 TL/m², kiralık: aylık 150 TL/m²
- Erenler 0,85, Cumhuriyet 1,00, Dumlupınar 1,35
- Yaş indirimi: yılda %1, en fazla %30

Tüm değerler örnektir, gerçek piyasa verisi değildir.

Geçerli aralık 10 – 10.000 m²'dir. Boş, harfli, sıfır, negatif veya aralık dışı girişler
sunucu tarafında reddedilir; tarayıcıdaki kontrol atlansa bile geçersiz değer hesaplanmaz.

## Bilgisayarda çalıştırma (Docker Desktop gerekir)
```bash
docker build -t osmanonurcamci .
docker run --rm -p 8000:8000 osmanonurcamci
```
Ardından http://localhost:8000 adresini açın.

## İnternette yayınlama (GitHub + Render)
1. github.com'da hesap açın ve **New repository** ile `osmanonurcamci` adlı depo oluşturun.
2. **uploading an existing file** bağlantısına tıklayın, bu klasörün *içindeki* dosya ve
   klasörleri sürükleyip bırakın, **Commit changes** deyin.
   `Dockerfile` deponun en üst düzeyinde görünmelidir.
3. render.com'a GitHub hesabınızla giriş yapın.
4. **New → Web Service** seçin ve `osmanonurcamci` deposunu bağlayın.
5. **Language: Docker**, **Instance Type: Free** seçin.
6. **Deploy** deyin. Birkaç dakika sonra `https://....onrender.com` adresi hazır olur.
7. Adresi telefonunuzdan, Wi-Fi kapalıyken açıp deneyin.

Not: Ücretsiz sunucu 15 dakika kullanılmazsa uykuya geçer; ilk açılış yaklaşık bir dakika
sürebilir. Sunumdan birkaç dakika önce siteyi bir kez açın.

## Ayarlar
| Değişken | Açıklama | Varsayılan |
|---|---|---|
| `SATIS_M2` | Satılık m² fiyatı (TL) | 40000 |
| `KIRA_M2` | Kiralık aylık m² fiyatı (TL) | 150 |

## Testler
```bash
pip install -r requirements.txt
python -m unittest test_app
```
