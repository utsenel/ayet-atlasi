export function rememberFocus(root) {
  const element = document.activeElement;
  if (!root.contains(element) || element === root) return () => {};
  if (element.id) {
    return () => document.getElementById(element.id)?.focus({preventScroll: true});
  }

  const attributes = ['data-action', 'data-network-action', 'data-id', 'data-delta', 'data-verse', 'data-edge', 'href'];
  const selector = attributes.filter(name => element.hasAttribute(name))
    .map(name => `[${name}="${CSS.escape(element.getAttribute(name))}"]`).join('');
  const index = selector ? [...root.querySelectorAll(selector)].indexOf(element) : -1;
  return () => {
    if (element.isConnected) return;
    const candidates = selector ? root.querySelectorAll(selector) : [];
    const target = candidates[index] || candidates[0];
    if (target && !target.disabled) target.focus({preventScroll: true});
    else root.querySelector('.graph-center, .surah-center, .view-toggle')?.focus({preventScroll: true});
  };
}

export function showSection(element, {block = 'start'} = {}) {
  element?.focus({preventScroll: true});
  element?.scrollIntoView({block});
}

export function writeSelection(hash, trail, push) {
  const entry = {atlasTrail: [...trail]};
  if (push && location.hash !== hash) history.pushState(entry, '', hash);
  else history.replaceState(entry, '', hash);
}

export function fetchData(path, message) {
  return fetch(path).then(response => {
    if (!response.ok) throw Error(message);
    return response.json();
  });
}

export function readAtlasContext(params) {
  return {
    id: params.get('ayet'),
    layer: params.get('katman') === 'analytical' ? 'analytical' : 'meaning',
    edge: params.get('bag'),
    language: params.get('dil') === '1'
  };
}

function atlasContextParams({id, layer, edge, language}) {
  const params = new URLSearchParams();
  if (id) params.set('ayet', id);
  if (layer === 'analytical' || layer === 'meaning') params.set('katman', layer);
  if (edge) params.set('bag', edge);
  if (language) params.set('dil', '1');
  return params;
}

export function researchHash(context, view = 'atlas', extra = {}) {
  const params = atlasContextParams(context);
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  return '#' + view + (params.size ? '?' + params : '');
}

export function researchHref(context) {
  return verseGraphHref(context) + '&incele=1';
}

export function advancedResearchHref(context) {
  return '/arastirma.html' + researchHash(context);
}

export function verseGraphHref(context) {
  const params = new URLSearchParams({sure: context.id.split(':')[0]});
  for (const [key, value] of atlasContextParams(context)) params.set(key, value);
  return '/sureler.html#' + params;
}

const escapeText = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[character]);

export function verseReadingHtml(verse) {
  return `<p class="study-reading-text">${escapeText(verse.translation)}</p>
    <small>Meal: Ali Özek ve heyet / QuranEnc</small>
    <details class="inline-arabic">
      <summary>Arapça metin</summary>
      <p class="arabic" lang="ar" dir="rtl">${escapeText(verse.arabic)}</p>
      <small>Arapça: Tanzil Uthmani</small>
    </details>`;
}

export function setAtlasSelection(context) {
  for (const link of document.querySelectorAll('[data-atlas-page="verse"]')) link.href=verseGraphHref(context);
  for (const link of document.querySelectorAll('[data-atlas-page="research"]')) link.href=researchHref(context);
}
