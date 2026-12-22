import type { DetailTab, Locale, ShowcaseView } from '@/types/showcase';

export interface ShowcaseUrlPatch {
  view?: ShowcaseView;
  modelId?: string;
  colorId?: string;
  tab?: DetailTab;
  leftModelId?: string;
  rightModelId?: string;
  locale?: Locale;
}

const VALID_VIEWS = new Set<ShowcaseView>(['lineup', 'detail', 'compare']);
const VALID_TABS = new Set<DetailTab>(['exterior', 'teardown']);
const VALID_LOCALES = new Set<Locale>(['en', 'vi']);

function sanitizeSlug(raw: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(trimmed)) return undefined;
  return trimmed;
}

export function parseStateFromUrl(search: string): Partial<ShowcaseUrlPatch> {
  const normalized = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(normalized);
  const patch: Partial<ShowcaseUrlPatch> = {};

  const viewRaw = params.get('view')?.trim().toLowerCase() as ShowcaseView | undefined;
  if (viewRaw && VALID_VIEWS.has(viewRaw)) {
    patch.view = viewRaw;
  }

  const modelId = sanitizeSlug(params.get('model'));
  if (modelId) {
    patch.modelId = modelId;
  }

  const colorId = sanitizeSlug(params.get('color'));
  if (colorId) {
    patch.colorId = colorId;
  }

  const tabRaw = params.get('tab')?.trim().toLowerCase() as DetailTab | undefined;
  if (tabRaw && VALID_TABS.has(tabRaw)) {
    patch.tab = tabRaw;
  }

  const leftModelId = sanitizeSlug(params.get('left'));
  if (leftModelId) {
    patch.leftModelId = leftModelId;
  }

  const rightModelId = sanitizeSlug(params.get('right'));
  if (rightModelId) {
    patch.rightModelId = rightModelId;
  }

  const langRaw = params.get('lang')?.trim().toLowerCase() as Locale | undefined;
  if (langRaw && VALID_LOCALES.has(langRaw)) {
    patch.locale = langRaw;
  }

  return patch;
}

export function buildUrlQueryFromState(state: {
  view: ShowcaseView;
  modelId: string;
  colorId?: string;
  tab?: DetailTab;
  leftModelId?: string;
  rightModelId?: string;
  locale?: Locale;
}): string {
  const params = new URLSearchParams();
  params.set('view', state.view);

  if (state.view === 'lineup') {
    if (state.modelId) {
      params.set('model', state.modelId);
    }
  } else if (state.view === 'detail') {
    if (state.modelId) {
      params.set('model', state.modelId);
    }
    if (state.colorId) {
      params.set('color', state.colorId);
    }
    if (state.tab) {
      params.set('tab', state.tab);
    }
  } else if (state.view === 'compare') {
    if (state.leftModelId) {
      params.set('left', state.leftModelId);
    }
    if (state.rightModelId) {
      params.set('right', state.rightModelId);
    }
  }

  if (state.locale === 'vi') {
    params.set('lang', 'vi');
  }

  return `?${params.toString()}`;
}
