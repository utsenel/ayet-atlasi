const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function createVerseReader({getVerse, label, surahs, researchLink, onExplore}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'verse-reader';
  dialog.setAttribute('aria-labelledby', 'reader-title');
  dialog.innerHTML = `
    <header class="reader-head">
      <h2 id="reader-title"></h2>
      <button type="button" class="reader-close" data-reader-action="close" aria-label="Ayet penceresini kapat" autofocus>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" fill="none"/></svg>
      </button>
    </header>
    <div class="reader-scroll"></div>
    <footer class="reader-actions">
      <button type="button" data-reader-action="close">Grafa dön</button>
      <button type="button" data-reader-action="explore" class="primary" disabled>Bu ayetin bağlantılarını aç</button>
    </footer>`;
  document.body.append(dialog);

  const heading = dialog.querySelector('#reader-title');
  const content = dialog.querySelector('.reader-scroll');
  const closeButton = dialog.querySelector('.reader-close');
  const exploreButton = dialog.querySelector('[data-reader-action="explore"]');
  let current, relation, token = 0, textSize = 1, returnFocus, oldOverflow;

  function adjacent(id, delta) {
    let [surah, ayah] = id.split(':').map(Number);
    ayah += delta;
    if (ayah < 1) {
      surah--;
      ayah = surahs.find(item => item.id === surah)?.verseCount;
    }
    if (ayah > surahs.find(item => item.id === surah)?.verseCount) {
      surah++;
      ayah = 1;
    }
    return surah >= 1 && surah <= surahs.length && ayah >= 1 ? `${surah}:${ayah}` : null;
  }

  function close() {
    token++;
    dialog.close();
  }

  async function open(id, edge = null, {trigger = document.activeElement, action} = {}) {
    const pending = ++token;
    current = id;
    relation = edge;
    heading.textContent = label(id);
    exploreButton.disabled = true;
    if (!dialog.open) {
      returnFocus = trigger;
      oldOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      dialog.showModal();
    }
    if (content.contains(document.activeElement)) closeButton.focus();
    content.innerHTML = '<p class="reader-loading" role="status">Ayet açılıyor…</p>';
    try {
      const verse = await getVerse(id);
      if (pending !== token || !dialog.open) return;
      if (!verse) throw Error('Ayet kaydı bulunamadı.');

      const other = edge && (edge.fromVerseId === id ? edge.toVerseId : edge.fromVerseId);
      const layer = edge?.origin === 'linguistic_annotation' ? 'Dil anotasyonu'
        : edge?.layer === 'analytical' || edge?.origin === 'editorial_analysis' ? 'Analitik bağlantı' : 'Anlam bağlantısı';
      content.innerHTML = `
        <div class="reader-tools"><span>Arapça ve Türkçe meal</span><div>
          <button data-reader-action="smaller" aria-label="A−: Yazıyı küçült">A−</button>
          <button data-reader-action="larger" aria-label="A+: Yazıyı büyüt">A+</button>
        </div></div>
        <p class="reader-arabic" lang="ar" dir="rtl">${esc(verse.arabic)}</p>
        <p class="reader-translation" lang="tr">${esc(verse.translation)}</p>
        <p class="reader-attribution">Arapça: Tanzil Uthmani · Meal: Ali Özek ve heyet / QuranEnc</p>
        ${edge ? `<section class="reader-bridge ${layer==='Anlam bağlantısı'?'meaning':'analytical'}">
          <span class="reader-layer">${layer}</span>
          <h3>${esc(edge.typeLabelTr || 'Ayetler arasındaki bağ')}</h3>
          <p>${esc(edge.bridgeTr)}</p>
          ${other && other !== id ? `<button data-reader-action="other" data-verse="${esc(other)}">${esc(label(other))} · diğer ayeti oku</button>` : ''}
        </section>` : ''}
        ${researchLink ? `<a class="reader-research-link" href="${esc(researchLink(id,edge))}">Bu ayeti araştır</a>` : ''}
        <nav class="reader-sequence" aria-label="Mushaf sırasıyla oku">
          <button data-reader-action="previous" ${adjacent(id, -1) ? '' : 'disabled'}>Önceki ayet</button>
          <button data-reader-action="next" ${adjacent(id, 1) ? '' : 'disabled'}>Sonraki ayet</button>
        </nav>`;
      content.scrollTop = 0;
      exploreButton.disabled = false;
      if (action) {
        const nextControl = content.querySelector(`[data-reader-action="${action}"]:not(:disabled)`);
        (nextControl || closeButton).focus({preventScroll: true});
      }
    } catch (error) {
      if (pending !== token || !dialog.open) return;
      content.innerHTML = `<div class="reader-error"><p role="alert">${esc(error.message)}</p>
        <button data-reader-action="retry">Tekrar dene</button></div>`;
      if (action) content.querySelector('button').focus();
    }
  }

  dialog.addEventListener('click', async event => {
    if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
      return;
    }

    const button = event.target.closest('[data-reader-action]');
    if (!button) return;
    const action = button.dataset.readerAction;
    if (action === 'close') close();
    if (action === 'other') await open(button.dataset.verse, relation, {action});
    if (action === 'retry') await open(current, relation, {action});
    if (action === 'previous' || action === 'next') {
      const id = adjacent(current, action === 'previous' ? -1 : 1);
      if (id) await open(id, null, {action});
    }
    if (action === 'larger' || action === 'smaller') {
      textSize = Math.max(.9, Math.min(1.4, textSize + (action === 'larger' ? .1 : -.1)));
      content.style.setProperty('--reader-size', textSize);
    }
    if (action === 'explore') {
      const id = current, edge = relation;
      close();
      await onExplore(id, edge);
    }
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    document.body.style.overflow = oldOverflow;
    if (returnFocus?.isConnected) returnFocus.focus({preventScroll: true});
  });
  return {open, close};
}
