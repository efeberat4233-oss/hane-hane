// Başvuruyu e-postaya çevirip info@ adresine gönderen dosya
const ADRES = 'https://xn--aksehirhaberportal-v0c.com/aile-basvuru.php';
const EN_AZ_UYE = 2, EN_COK_UYE = 5;   // başvuran hariç: takım 3-6 kişi. Sayı kesinleşince yalnız burası ve sayfa metni değişir.

const $ = s => document.querySelector(s);
const form = $('#form'), tabela = $('.tabela'), uyeler = $('#uyeler'), kalip = $('#uye-kalip');

function tabelayaYaz(ad) {
  const t = ad.trim().toLocaleUpperCase('tr') || 'SOYADINIZ';
  $('.t-ad').textContent = t;
  tabela.style.setProperty('--boy', Math.min(1, 9.5 / t.length));   // uzun soyadı da tek satıra sığsın
}
// Açılıştaki kutu ile formdaki soyadı aynı bilgi: biri yazılınca öteki de dolar
const denemeKutusu = $('#deneme-soyad'), soyad = form.elements.soyad;
for (const [a, b] of [[denemeKutusu, soyad], [soyad, denemeKutusu]])
  a.addEventListener('input', () => { b.value = a.value; tabelayaYaz(a.value); });
tabelayaYaz(soyad.value || denemeKutusu.value);
denemeKutusu.value = soyad.value = soyad.value || denemeKutusu.value;
tabela.classList.add('yandi');

function uyeEkle(odakla) {
  uyeler.append(kalip.content.cloneNode(true));
  uyeSayisi();
  if (odakla) uyeler.lastElementChild.querySelector('input').focus();
}
function uyeSayisi() {
  const n = uyeler.children.length;
  $('#uye-ekle').hidden = n >= EN_COK_UYE;
  uyeler.querySelectorAll('.sil').forEach(b => b.hidden = n <= EN_AZ_UYE);
}
for (let i = 0; i < EN_AZ_UYE; i++) uyeEkle();
$('#uye-ekle').addEventListener('click', () => uyeEkle(true));
uyeler.addEventListener('click', e => {
  if (!e.target.closest('.sil')) return;
  e.target.closest('.uye').remove(); uyeSayisi(); $('#uye-ekle').focus();
});

const anlat = form.elements.anlat;
anlat.addEventListener('input', () => $('#kalan').textContent = anlat.maxLength - anlat.value.length);

function hataYaz(alan, mesaj) {
  const kutu = alan.closest('label');
  kutu.querySelector('.hata')?.remove();
  alan.removeAttribute('aria-invalid');
  if (!mesaj) return;
  alan.setAttribute('aria-invalid', 'true');
  const s = document.createElement('span'); s.className = 'hata'; s.textContent = mesaj;
  (alan.type === 'checkbox' ? kutu.lastElementChild : kutu).append(s);
}
function sorun(alan) {
  const v = alan.value.trim();
  if (alan.type === 'checkbox') return alan.required && !alan.checked ? 'Devam etmek için bu kutuyu işaretleyin.' : '';
  if (alan.required && !v) return alan.tagName === 'SELECT' ? 'Bir seçenek seçin.' : 'Bu alanı doldurun.';
  if (alan.name === 'telefon' && !/^(\+?90|0)?5\d{9}$/.test(v.replace(/[\s()-]/g, ''))) return 'Cep telefonunu 05xx xxx xx xx biçiminde yazın.';
  if (alan.type === 'email' && v && !alan.validity.valid) return 'E-posta adresini kontrol edin.';
  return '';
}
form.addEventListener('input', e => { if (e.target.hasAttribute('aria-invalid')) hataYaz(e.target, sorun(e.target)); });

const dugme = $('.son .dugme'), durum = $('#durum');
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (dugme.disabled) return;
  let ilk = null;
  for (const alan of form.querySelectorAll('input,select')) {   // isteğe bağlı metin kutusunun denetlenecek kuralı yok
    const m = sorun(alan); hataYaz(alan, m); if (m && !ilk) ilk = alan;
  }
  durum.textContent = '';
  if (ilk) { ilk.focus(); return; }

  const veri = new FormData(form);
  veri.append('surum', form.dataset.surum);
  dugme.disabled = true; dugme.textContent = 'Gönderiliyor…';
  let sonuc;
  try {
    const y = await fetch(ADRES, { method: 'POST', body: veri, credentials: 'omit', signal: AbortSignal.timeout(45000) });
    sonuc = await y.json();
  } catch {
    sonuc = { ok: false, mesaj: 'Bağlantı kurulamadı. İnternetinizi kontrol edip yeniden deneyin.' };
  }
  dugme.disabled = false; dugme.textContent = 'Başvuruyu gönder';
  if (!sonuc.ok) { durum.textContent = sonuc.mesaj + ' Yazdıklarınız duruyor.'; return; }
  $('#aile-adi').textContent = form.elements.soyad.value.trim();
  form.hidden = true; $('#hazir').hidden = false; $('#hazir').focus();
  $('#hazir').scrollIntoView({ block: 'center' });
  form.reset();
});
