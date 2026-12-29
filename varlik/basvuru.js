// Başvurular bu adrese gider (aksehirhaberportalı.com'un posta programlarının tanıdığı yazılışı).
const ALICI = 'info@xn--aksehirhaberportal-v0c.com';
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

function metinYap() {
  const f = form.elements, s = [];
  s.push('HANE HANE BAŞVURUSU', '', 'Aile: ' + f.soyad.value.trim(), 'Başvuran: ' + f.ad.value.trim(), 'Telefon: ' + f.telefon.value.trim());
  if (f.eposta.value.trim()) s.push('E-posta: ' + f.eposta.value.trim());
  s.push('Oturduğu ilçe: ' + f.ilce.value.trim(), '', 'Takımın diğer üyeleri:');
  uyeler.querySelectorAll('.uye').forEach((u, i) => {
    const [ad, yakinlik, yas] = u.querySelectorAll('input,select');
    s.push(`${i + 1}. ${ad.value.trim()}, ${yakinlik.value.trim()}, ${yas.value}`);
  });
  if (anlat.value.trim()) s.push('', 'Aile hakkında:', anlat.value.trim());
  s.push('', 'Onaylar (' + new Date().toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) + '):',
    '- Aydınlatma metnini okudum.', '- Katılım koşullarını kabul ediyorum.', '- 18 yaşından büyüğüm, takımdakilerin haberi ve onayı var.',
    'Metin sürümü: ' + form.dataset.surum);
  return s.join('\n');
}
form.addEventListener('submit', e => {
  e.preventDefault();
  let ilk = null;
  for (const alan of form.querySelectorAll('input,select')) {   // isteğe bağlı metin kutusunun denetlenecek kuralı yok
    const m = sorun(alan); hataYaz(alan, m); if (m && !ilk) ilk = alan;
  }
  if (ilk) { $('#hazir').hidden = true; ilk.focus(); return; }
  const metin = metinYap(), konu = 'Hane Hane başvurusu: ' + form.elements.soyad.value.trim() + ' ailesi';
  $('#ozet').textContent = metin;
  $('#hazir').hidden = false;
  $('#yeniden').href = `mailto:${ALICI}?subject=${encodeURIComponent(konu)}&body=${encodeURIComponent(metin.replace(/\n/g, '\r\n'))}`;
  $('#hazir').focus();
  location.href = $('#yeniden').href;
});
$('#kopyala').addEventListener('click', async e => {
  try { await navigator.clipboard.writeText($('#ozet').textContent); e.target.textContent = 'Kopyalandı'; }
  catch { getSelection().selectAllChildren($('#ozet')); e.target.textContent = 'Metin seçildi, kopyalayın'; }
});
