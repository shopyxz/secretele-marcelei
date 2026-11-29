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
const exportDialog = document.querySelector('#export');
const exportTitlu = document.querySelector('#export-titlu');
const exportIngrediente = document.querySelector('#ingrediente-export');
const exportEticheta = document.querySelector('#eticheta-export');
const exportText = document.querySelector('#text-export');
const exportButon = document.querySelector('#copiaza-export');
const exportStatus = document.querySelector('#status-export');
const distribuireStatus = document.querySelector('#status-distribuire');
const urlDistribuire = document.querySelector('meta[property="og:url"]').content;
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

function deschideExport(titlu, eticheta, text, optiuni = [], actiune = 'Copiază mesajul') {
  exportTitlu.textContent = titlu;
  exportEticheta.textContent = eticheta;
  exportButon.textContent = optiuni.length ? 'Copiază lista' : actiune;
  exportStatus.textContent = '';
  exportText.value = text;
  exportIngrediente.replaceChildren(...optiuni);
  exportIngrediente.hidden = !optiuni.length;
  exportButon.disabled = false;
  exportDialog.showModal();
}

function exportaIngrediente(reteta) {
  const optiuni = reteta.ingrediente.map(ingredient => {
    const eticheta = element('label', '', 'ingredient-export');
    const bifa = element('input');
    bifa.type = 'checkbox';
    bifa.checked = true;
    bifa.value = ingredient;
    eticheta.append(bifa, element('span', ingredient));
    return eticheta;
  });
  deschideExport('Lista de cumpărături', 'Listă pentru ' + reteta.titlu, '', [
    element('legend', 'Bifează ce ai nevoie să cumperi'),
    ...optiuni,
  ]);
  actualizeazaLista();
}

function actualizeazaLista() {
  const selectate = Array.from(exportIngrediente.querySelectorAll('input:checked'), input => '• ' + input.value);
  exportText.value = selectate.join('\n');
  exportButon.disabled = !selectate.length;
  exportStatus.textContent = '';
}

async function copiazaText(text) {
  if (!navigator.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

document.querySelector('#distribuie').addEventListener('click', async () => {
  const mesaj = 'M-am gândit să-ți trimit Secretele Marcelei, un caiet cu rețete de familie.\n' + urlDistribuire;
  distribuireStatus.textContent = '';
  if (await copiazaText(mesaj)) {
    distribuireStatus.textContent = 'Mesaj copiat. Îl poți lipi în WhatsApp.';
  } else {
    deschideExport('Mesaj de trimis', 'Mesaj pentru cineva drag', mesaj);
  }
});

exportIngrediente.addEventListener('change', actualizeazaLista);
exportButon.addEventListener('click', async () => {
  if (await copiazaText(exportText.value)) {
    exportStatus.textContent = exportIngrediente.hidden ? 'Text copiat.' : 'Listă copiată.';
  } else {
    exportText.focus();
    exportText.select();
    exportStatus.textContent = 'Textul este selectat. Alege Copiază din meniul dispozitivului.';
  }
});

function afiseazaFisa() {
  const hash = location.hash;
  const idCerut = hash.startsWith('#reteta-') ? hash.slice(8) : '';
  const id = idCerut === 'tantarele' ? 'zarzarele' : idCerut;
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
    const exporta = element('button', 'Exportă lista de cumpărături');
    exporta.type = 'button';
    exporta.addEventListener('click', () => exportaIngrediente(reteta));
    continut.append(exporta);
    if (reteta.preparare?.length) {
      listaFisei('Cum se face', reteta.preparare, 'ol');
    } else if (!reteta.nota && !reteta.completari) {
      continut.append(element('p', 'În caiet sunt trecute doar ingredientele.'));
    }
    const titluCompletari = reteta.titluCompletari || 'Pași sugerați';
    if (reteta.completari) listaFisei(titluCompletari, reteta.completari, 'ol');
    if (reteta.nota) continut.append(element('p', reteta.nota, 'nota'));
    const copiaza = element('button', 'Copiază toată rețeta');
    copiaza.type = 'button';
    const status = element('span');
    status.setAttribute('role', 'status');
    copiaza.addEventListener('click', async () => {
      const sectiuni = [reteta.titlu, 'Ingrediente\n' + reteta.ingrediente.map(s => '• ' + s).join('\n')];
      for (const [titlu, pasi] of [['Cum se face', reteta.preparare], [titluCompletari, reteta.completari]]) {
        if (pasi?.length) sectiuni.push(titlu + '\n' + pasi.map((pas, i) => (i + 1) + '. ' + pas).join('\n'));
      }
      if (reteta.nota) sectiuni.push(reteta.nota);
      if (reteta.repere) sectiuni.push(reteta.repere.map(([nume, url]) => nume + ' — ' + url).join('\n'));
      sectiuni.push(urlDistribuire + '#reteta-' + reteta.id);
      const text = sectiuni.join('\n\n');
      if (await copiazaText(text)) status.textContent = ' Rețetă copiată.';
      else deschideExport('Copiază toată rețeta', reteta.titlu, text, [], 'Copiază rețeta');
    });
    continut.append(copiaza, status);
    if (reteta.repere) {
      const repere = element('details', '', 'original');
      const lista = element('ul');
      for (const [nume, url] of reteta.repere) {
        const rand = element('li');
        rand.append(legatura(nume, url));
        lista.append(rand);
      }
      repere.append(element('summary', 'Repere culinare'), lista);
      continut.append(repere);
    }
    if (reteta.pagini.length === 1) {
      const original = legatura('Vezi rețeta originală', '#pagina-' + reteta.pagini[0]);
      original.className = 'original pagina-unica';
      continut.append(original);
    } else if (reteta.pagini.length > 1) {
      const surse = element('nav', '', 'surse');
      surse.setAttribute('aria-label', 'Pagini originale');
      for (const ref of reteta.pagini) {
        surse.append(legatura(pagini.get(String(ref)).titlu, '#pagina-' + ref));
      }
      const original = element('details', '', 'original');
      original.append(element('summary', 'Vezi rețeta originală'), surse);
      continut.append(original);
    }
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
