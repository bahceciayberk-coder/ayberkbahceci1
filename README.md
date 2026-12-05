# x-LAB · Cebir Laboratuvarı (v2.0)

Karanlık laboratuvar temalı (aydınlık mod da var), altı etkileşimli deneyden oluşan bir cebir sitesi.

| # | Deney | Seviye |
|---|-------|--------|
| 01 | **Harezmi'nin Karesi**: x² + 10x = 39'un 820 tarihli geometrik çözümü, adım adım animasyon | Lise |
| 02 | **Matris Dönüşüm Laboratuvarı**: 2×2 matrisler, determinant, özdeğer/özvektör, ters matris | Üniversite |
| 03 | **Karmaşık Kök Gözlemevi**: Cebirin Temel Teoremi, faz portresi, sargı sayısı | Üniversite |
| 04 | **Fonksiyon Osiloskobu**: 3 kanal grafik, otomatik parametreler, kök/ekstremum ölçümü, Newton–Raphson | Lise · Üniversite |
| 05 | **Modüler Çarpım Çemberi**: k ↦ m·k (mod n), kardioid, döngüler, Euler teoremi | Lise · Üniversite |
| 06 | **Kaos Laboratuvarı**: lojistik harita, çatallanma diyagramı, Lyapunov üssü | Üniversite |

Ayrıca: karmaşık sayılarla çalışan **Lab Terminali**, TR/EN dil seçimi, gizli **∑ Matematikçe** dili,
**13 gizli keşif** ve öğretmen için şifresiz **Keşifler ve Cevaplar** paneli.

## GitHub'daki siteyi güncelleme

Dosya adları ilk sürümle aynı olduğu için yüklediğiniz yeni dosyalar eskilerinin yerine geçer.

1. GitHub'da reponuzu açın → **Add file → Upload files**.
2. Bu klasördeki 6 dosyayı sürükleyip bırakın: `index.html`, `style.css`, `i18n.js`, `app.js`, `404.html`, `README.md`.
3. **Commit changes**'e basın. 1–2 dakika içinde site güncellenir.
4. Eski sürüm görünmeye devam ederse sayfayı **Ctrl + F5** (Mac: ⌘ + Shift + R) ile yenileyin.

GitHub Pages daha önce açılmadıysa: **Settings → Pages → Deploy from a branch → main / (root) → Save**.

## Cevap anahtarı (öğretmen için)

- Sayfanın en altındaki **🔑 Keşifler ve cevaplar (öğretmen için)** bağlantısı
- Sağ üstteki **Keşifler 0/13** düğmesi
- Ya da doğrudan: `https://KULLANICIADI.github.io/REPO-ADI/#cevaplar`

Her keşfin yanında 💡 İpucu, 👁 Cevap ve ▶ Dene düğmeleri bulunur.
Her deneyin altındaki **gözlem sorularının** yanıtları da “Yanıtı göster” ile açılır.

## Teknik notlar

- Yazı tipleri Google Fonts'tan, formüller KaTeX (jsDelivr) ile yüklenir. İnternet yoksa sistem yazı tiplerine
  ve düz metin formüllere geçilir; site yine çalışır.
- Hiçbir veri sunucuya gönderilmez; keşif ilerlemesi yalnızca tarayıcının yerel deposunda tutulur.
- 404 keşfi yalnızca site GitHub Pages'te yayındayken çalışır.
