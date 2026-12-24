import unittest

from app import app


class HesaplamaTestleri(unittest.TestCase):
    def setUp(self):
        self.istemci = app.test_client()

    def iste(self, deger):
        return self.istemci.post("/api/hesapla", json={"metrekare": deger, "tur": "satilik", "mahalle": "cumhuriyet", "yas": "0"})

    def test_gecerli_giris(self):
        self.assertEqual(self.iste("120").get_json()["fiyat"], 4_800_000)
        self.assertEqual(self.iste("85,5").get_json()["fiyat"], 3_420_000)

    def test_gecersiz_girisler_reddedilir(self):
        for deger in ["", None, "abc", "-50", "0", "5", "10001", "1e5", "nan", "inf", "1.000,5", [], True]:
            with self.subTest(deger=deger):
                self.assertEqual(self.iste(deger).status_code, 400)

    def test_mahalle_yas_ve_kira(self):
        v = self.istemci.post("/api/hesapla", json={
            "metrekare": "100", "tur": "kiralik", "mahalle": "dumlupinar", "yas": "50"}).get_json()
        self.assertEqual(v["fiyat"], 14175)
        self.assertEqual(v["temel"] + v["mahalle_farki"] + v["yas_farki"], v["fiyat"])

    def test_gecersiz_secimler(self):
        iyi = {"metrekare": "100", "tur": "satilik", "mahalle": "erenler", "yas": "5"}
        for alan, deger in [("tur", "x"), ("mahalle", ""), ("yas", "-1"), ("yas", ""), ("yas", "101")]:
            with self.subTest(alan=alan, deger=deger):
                y = self.istemci.post("/api/hesapla", json={**iyi, alan: deger})
                self.assertEqual(y.status_code, 400)

    def test_sayfa_acilir(self):
        self.assertEqual(self.istemci.get("/").status_code, 200)
        self.assertEqual(self.istemci.get("/saglik").status_code, 200)


if __name__ == "__main__":
    unittest.main()
