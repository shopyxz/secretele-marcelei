const cautare = document.querySelector('#cautare');
const lista = document.querySelector('#lista');
const rezultat = document.querySelector('#rezultat');
const categorii = document.querySelector('#categorii');
const indexPagini = document.querySelector('#index-pagini');
const colectii = [
  { prefix: '', titlu: 'Primul caiet', total: 47, fisier: n => 'p-' + String(n).padStart(2, '0') },
  { prefix: 'vechi-', titlu: 'Rețetar vechi', total: 44, fisier: n => 'vechi/vechi-' + String(n).padStart(2, '0') },
  { prefix: 'adiacente-', titlu: 'Rețete adiacente', total: 7, fisier: n => 'adiacente/adiacente-' + n },
];
const pagini = new Map();
const fisa = document.querySelector('#fisa');
const continut = document.querySelector('#continut-fisa');
const inchide = document.querySelector('#inchide');
let categorieActiva = 'Toate';
let sectiuneAnterioara = '';

function element(tag, text, className) {
  const nod = document.createElement(tag);
  if (text) nod.textContent = text;
  if (className) nod.className = className;
  return nod;
}

function legatura(text, href) {
  const link = element('a', text);
  link.href = href;
  return link;
}

function textCautabil(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function afiseazaRetetele() {
  const termeni = textCautabil(cautare.value.trim()).split(/\s+/).filter(Boolean);
  const afisate = retete.filter(reteta => {
    const text = textCautabil([reteta.titlu, ...reteta.ingrediente].join(' '));
    return (categorieActiva === 'Toate' || reteta.categorie === categorieActiva)
      && termeni.every(termen => text.includes(termen));
  });
  lista.replaceChildren(...afisate.map(reteta => {
    const rand = element('li');
    const link = legatura(reteta.titlu, '#reteta-' + reteta.id);
    link.append(element('span', reteta.categorie, 'categorie'));
    rand.append(link);
    return rand;
  }));
  rezultat.textContent = afisate.length
    ? afisate.length + (afisate.length === 1 ? ' rețetă transcrisă' : ' rețete transcrise')
    : 'Nicio rețetă găsită.';
}

for (const categorie of ['Toate', ...new Set(retete.map(reteta => reteta.categorie))]) {
  const buton = element('button', categorie);
  buton.type = 'button';
  buton.setAttribute('aria-pressed', String(categorie === categorieActiva));
  buton.addEventListener('click', () => {
    categorieActiva = categorie;
    categorii.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    buton.setAttribute('aria-pressed', 'true');
    afiseazaRetetele();
  });
  categorii.append(buton);
}

for (const colectie of colectii) {
  const grila = element('div', '', 'index-pagini');
  indexPagini.append(element('h3', colectie.titlu), grila);
  for (let numar = 1; numar <= colectie.total; numar++) {
    const cheie = colectie.prefix + numar;
    const titlu = colectie.titlu + ' · pagina ' + numar;
    pagini.set(cheie, { colectie, numar, titlu });
    const link = legatura(String(numar), '#pagina-' + cheie);
    link.setAttribute('aria-label', titlu);
    grila.append(link);
  }
}

function listaFisei(titlu, valori, tip) {
  const listaNoua = element(tip);
  listaNoua.append(...valori.map(valoare => element('li', valoare)));
  continut.append(element('h3', titlu), listaNoua);
}

function afiseazaFisa() {
  const hash = location.hash;
  const id = hash.startsWith('#reteta-') ? hash.slice(8) : '';
  const reteta = retete.find(intrare => intrare.id === id);
  const cheie = hash.startsWith('#pagina-') ? hash.slice(8) : '';
  const pagina = pagini.get(cheie);
  if (!reteta && !pagina) {
    if (fisa.open) fisa.close();
    sectiuneAnterioara = hash;
    return;
  }

  const titlu = element('h2', reteta ? reteta.titlu : pagina.titlu);
  titlu.id = 'fisa-titlu';
  continut.replaceChildren(titlu);
  if (reteta) {
    listaFisei('Ingrediente', reteta.ingrediente, 'ul');
    if (reteta.preparare?.length) {
      listaFisei('Cum se face', reteta.preparare, 'ol');
    } else if (!reteta.nota) {
      continut.append(element('p', 'În caiet sunt trecute doar ingredientele.'));
    }
    if (reteta.nota) continut.append(element('p', reteta.nota, 'nota'));
    const surse = element('nav', '', 'surse');
    surse.setAttribute('aria-label', 'Pagini originale');
    surse.append(element('span', 'În caiet'));
    for (const ref of reteta.pagini) {
      const sursa = pagini.get(String(ref));
      surse.append(legatura(sursa.titlu, '#pagina-' + ref));
    }
    continut.append(surse);
  } else {
    const { colectie, numar } = pagina;
    const nav = element('nav', '', 'rasfoire');
    nav.setAttribute('aria-label', 'Răsfoiește caietul');
    if (numar > 1) nav.append(legatura('Pagina precedentă', '#pagina-' + colectie.prefix + (numar - 1)));
    if (numar < colectie.total) nav.append(legatura('Pagina următoare', '#pagina-' + colectie.prefix + (numar + 1)));
    const poza = element('img', '', 'scan');
    poza.src = 'pagini/' + colectie.fisier(numar) + '.jpg';
    poza.alt = 'Fotografie din ' + pagina.titlu;
    const legate = retete.filter(intrare => intrare.pagini.some(ref => String(ref) === cheie));
    continut.append(nav, poza);
    if (legate.length) {
      const transcrieri = element('ul');
      for (const intrare of legate) {
        const rand = element('li');
        rand.append(legatura(intrare.titlu, '#reteta-' + intrare.id));
        transcrieri.append(rand);
      }
      continut.append(element('h3', 'Transcrieri de pe această pagină'), transcrieri);
    }
  }
  if (!fisa.open) fisa.showModal();
  fisa.scrollTop = 0;
  inchide.focus();
}

function inchideFisa() {
  history.replaceState(null, '', sectiuneAnterioara || '#');
  fisa.close();
}

inchide.addEventListener('click', inchideFisa);
fisa.addEventListener('cancel', eveniment => {
  eveniment.preventDefault();
  inchideFisa();
});
cautare.addEventListener('input', afiseazaRetetele);
window.addEventListener('hashchange', afiseazaFisa);
afiseazaRetetele();
afiseazaFisa();
