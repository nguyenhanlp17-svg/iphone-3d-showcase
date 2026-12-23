'use client';

import { create } from 'zustand';
import { tactileAudio } from '@/audio/tactileAudio';
import { getHeroColor, getModelById, IPHONE_CATALOG } from '@/data/iphones';
import { buildUrlQueryFromState, type ShowcaseUrlPatch } from '@/lib/urlSync';
import type { TeardownComponentCategory } from '@/types/iphone';
import type {
  CompareSlotState,
  DetailTab,
  Locale,
  ShowcaseView,
  ViewportPreset,
} from '@/types/showcase';

export const DEFAULT_DUO_LINEUP_ANGLE = 118;

/**
 * Mutable transient values read directly inside Three.js useFrame loops
 * to avoid React/Zustand re-renders during 60fps gestures & sliders.
 */
export const transient3DState = {
  explodeProgress: 0,
  duoFoldAngle: DEFAULT_DUO_LINEUP_ANGLE,
  compareDuoFoldAngles: [180, DEFAULT_DUO_LINEUP_ANGLE] as [number, number],
  wheelProgress: 0,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getInitialModel() {
  return IPHONE_CATALOG[0] ?? getModelById('iphone-6');
}

function getDefaultColorIdForModel(modelId: string): string {
  const model = getModelById(modelId);
  if (!model) return 'space-gray';
  return getHeroColor(model).id;
}

function syncBrowserUrl(state: {
  view: ShowcaseView;
  activeIndex: number;
  detailTab: DetailTab;
  detailColorId: string;
  compareSlots: [CompareSlotState, CompareSlotState];
  locale: Locale;
}): void {
  if (typeof window === 'undefined') return;
  try {
    const activeModel = IPHONE_CATALOG[state.activeIndex] ?? getInitialModel();
    const query = buildUrlQueryFromState({
      view: state.view,
      modelId: activeModel?.id ?? 'iphone-6',
      colorId: state.detailColorId,
      tab: state.detailTab,
      leftModelId: state.compareSlots[0].modelId,
      rightModelId: state.compareSlots[1].modelId,
      locale: state.locale,
    });
    const nextUrl = `${window.location.pathname}${query}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  } catch {
    // Ignore history API errors in restricted environments
  }
}

export interface ShowcaseStoreState {
  view: ShowcaseView;
  activeIndex: number;
  hoveredLineupIndex: number | null;
  detailTab: DetailTab;
  detailColorId: string;
  detailResetNonce: number;
  detailDuoFoldAngle: number;
  prevExteriorDuoFoldAngle: number;
  explodeProgress: number;
  selectedComponentId: TeardownComponentCategory | null;
  hoveredComponentId: TeardownComponentCategory | null;
  compareSlots: [CompareSlotState, CompareSlotState];
  compareResetNonce: number;
  hasInteractedLineup: boolean;
  showDiffOnly: boolean;
  viewportPreset: ViewportPreset;
  isFullscreen: boolean;
  locale: Locale;
  isAudioEnabled: boolean;

  setActiveIndex: (index: number) => void;
  setHoveredLineupIndex: (index: number | null) => void;
  jumpToModelId: (modelId: string, openDetail?: boolean) => void;
  openDetailForModel: (modelId: string) => void;
  returnToLineup: () => void;
  setDetailTab: (tab: DetailTab) => void;
  setDetailColorId: (colorId: string) => void;
  triggerResetDetailAngle: () => void;
  setDetailDuoFoldAngle: (angleDeg: number) => void;
  setExplodeProgress: (progress: number) => void;
  selectTeardownComponent: (componentId: TeardownComponentCategory | null) => void;
  setHoveredComponentId: (componentId: TeardownComponentCategory | null) => void;
  openCompareWithSeed: (primaryModelId?: string) => void;
  updateCompareSlot: (slotIndex: 0 | 1, patch: Partial<CompareSlotState>) => void;
  triggerResetCompareAngles: () => void;
  swapCompareSlots: () => void;
  markLineupInteracted: () => void;
  toggleShowDiffOnly: () => void;
  setViewportPreset: (preset: ViewportPreset) => void;
  toggleFullscreen: () => void;
  setLocale: (locale: Locale) => void;
  toggleAudio: () => void;
  hydrateFromUrl: (patch: Partial<ShowcaseUrlPatch>) => void;
}

const initialModel = getInitialModel();
const initialHeroColorId = initialModel ? getHeroColor(initialModel).id : 'space-gray';

export const useShowcaseStore = create<ShowcaseStoreState>((set, get) => ({
  view: 'lineup',
  activeIndex: 0,
  hoveredLineupIndex: null,
  detailTab: 'exterior',
  detailColorId: initialHeroColorId,
  detailResetNonce: 0,
  detailDuoFoldAngle: DEFAULT_DUO_LINEUP_ANGLE,
  prevExteriorDuoFoldAngle: DEFAULT_DUO_LINEUP_ANGLE,
  explodeProgress: 0,
  selectedComponentId: null,
  hoveredComponentId: null,
  compareSlots: [
    { modelId: 'iphone-6', colorId: 'space-gray', duoFoldAngle: 180 },
    { modelId: 'iphone-duo', colorId: 'night-sky', duoFoldAngle: DEFAULT_DUO_LINEUP_ANGLE },
  ],
  compareResetNonce: 0,
  hasInteractedLineup: false,
  showDiffOnly: false,
  viewportPreset: 'desktop',
  isFullscreen: false,
  locale: 'en',
  isAudioEnabled: true,

  setActiveIndex: (index) => {
    const maxIndex = Math.max(0, IPHONE_CATALOG.length - 1);
    const nextIndex = clamp(Math.round(index), 0, maxIndex);
    transient3DState.wheelProgress = nextIndex;
    const nextModel = IPHONE_CATALOG[nextIndex];
    const nextColorId = nextModel ? getHeroColor(nextModel).id : get().detailColorId;
    set((state) => {
      const next = {
        ...state,
        activeIndex: nextIndex,
        hoveredLineupIndex: null,
        detailColorId: state.view === 'lineup' ? nextColorId : state.detailColorId,
      };
      syncBrowserUrl(next);
      return next;
    });
  },

  setHoveredLineupIndex: (index) => {
    set({ hoveredLineupIndex: index });
  },

  jumpToModelId: (modelId, openDetail = false) => {
    const foundIndex = IPHONE_CATALOG.findIndex((m) => m.id === modelId);
    if (foundIndex < 0) return;
    if (openDetail) {
      get().openDetailForModel(modelId);
      return;
    }
    get().setActiveIndex(foundIndex);
  },

  openDetailForModel: (modelId) => {
    const foundIndex = IPHONE_CATALOG.findIndex((m) => m.id === modelId);
    const targetIndex = foundIndex >= 0 ? foundIndex : get().activeIndex;
    const model = IPHONE_CATALOG[targetIndex];
    if (!model) return;
    const heroColorId = getHeroColor(model).id;

    transient3DState.wheelProgress = targetIndex;
    transient3DState.explodeProgress = 0;
    transient3DState.duoFoldAngle = DEFAULT_DUO_LINEUP_ANGLE;

    set((state) => {
      const next = {
        ...state,
        view: 'detail' as ShowcaseView,
        activeIndex: targetIndex,
        hoveredLineupIndex: null,
        detailTab: 'exterior' as DetailTab,
        detailColorId: heroColorId,
        detailDuoFoldAngle: DEFAULT_DUO_LINEUP_ANGLE,
        prevExteriorDuoFoldAngle: DEFAULT_DUO_LINEUP_ANGLE,
        explodeProgress: 0,
        selectedComponentId: null,
        hoveredComponentId: null,
      };
      syncBrowserUrl(next);
      return next;
    });
  },

  returnToLineup: () => {
    transient3DState.explodeProgress = 0;
    set((state) => {
      const next = {
        ...state,
        view: 'lineup' as ShowcaseView,
        hoveredLineupIndex: null,
        hoveredComponentId: null,
        selectedComponentId: null,
        explodeProgress: 0,
        detailTab: 'exterior' as DetailTab,
      };
      syncBrowserUrl(next);
      return next;
    });
  },

  setDetailTab: (tab) => {
    set((state) => {
      if (state.detailTab === tab) return state;
      const activeModel = IPHONE_CATALOG[state.activeIndex];
      const isFoldable = Boolean(activeModel?.isFoldable);

      if (tab === 'teardown') {
        const nextFoldAngle = isFoldable ? 180 : state.detailDuoFoldAngle;
        transient3DState.duoFoldAngle = nextFoldAngle;
        transient3DState.explodeProgress = 0.65;
        const next = {
          ...state,
          detailTab: 'teardown' as DetailTab,
          prevExteriorDuoFoldAngle: state.detailDuoFoldAngle,
          detailDuoFoldAngle: nextFoldAngle,
          explodeProgress: 0.65,
          selectedComponentId: null,
          hoveredComponentId: null,
        };
        syncBrowserUrl(next);
        return next;
      }

      const restoredAngle = state.prevExteriorDuoFoldAngle;
      transient3DState.duoFoldAngle = restoredAngle;
      transient3DState.explodeProgress = 0;
      const next = {
        ...state,
        detailTab: 'exterior' as DetailTab,
        detailDuoFoldAngle: restoredAngle,
        explodeProgress: 0,
        selectedComponentId: null,
        hoveredComponentId: null,
      };
      syncBrowserUrl(next);
      return next;
    });
  },

  setDetailColorId: (colorId) => {
    set((state) => {
      const activeModel = IPHONE_CATALOG[state.activeIndex];
      if (!activeModel) return state;
      const exists = activeModel.colors.some((c) => c.id === colorId);
      const validColorId = exists ? colorId : getHeroColor(activeModel).id;
      const next = {
        ...state,
        detailColorId: validColorId,
      };
      syncBrowserUrl(next);
      return next;
    });
  },

  triggerResetDetailAngle: () => {
    set((state) => ({ detailResetNonce: state.detailResetNonce + 1 }));
  },

  setDetailDuoFoldAngle: (angleDeg) => {
    set((state) => {
      const minAngle = state.detailTab === 'teardown' ? 175 : 0;
      const clamped = clamp(angleDeg, minAngle, 180);
      transient3DState.duoFoldAngle = clamped;
      return {
        detailDuoFoldAngle: clamped,
        prevExteriorDuoFoldAngle:
          state.detailTab === 'exterior' ? clamped : state.prevExteriorDuoFoldAngle,
      };
    });
  },

  setExplodeProgress: (progress) => {
    const clamped = clamp(progress, 0, 1);
    transient3DState.explodeProgress = clamped;
    set({ explodeProgress: clamped });
  },

  selectTeardownComponent: (componentId) => {
    set({ selectedComponentId: componentId });
  },

  setHoveredComponentId: (componentId) => {
    set({ hoveredComponentId: componentId });
  },

  openCompareWithSeed: (primaryModelId) => {
    set((state) => {
      const seedModel =
        (primaryModelId ? getModelById(primaryModelId) : undefined) ??
        IPHONE_CATALOG[state.activeIndex] ??
        getInitialModel();
      const seedId = seedModel?.id ?? 'iphone-6';
      const seedColorId = seedModel ? getHeroColor(seedModel).id : 'space-gray';

      const currentRight = state.compareSlots[1];
      const nextRightId =
        currentRight.modelId === seedId
          ? seedId === 'iphone-duo'
            ? 'iphone-6'
            : 'iphone-duo'
          : currentRight.modelId;
      const nextRightModel = getModelById(nextRightId);
      const nextRightColorId = nextRightModel
        ? nextRightModel.colors.some((c) => c.id === currentRight.colorId)
          ? currentRight.colorId
          : getHeroColor(nextRightModel).id
        : currentRight.colorId;

      const leftFold = seedModel?.isFoldable ? DEFAULT_DUO_LINEUP_ANGLE : 180;
      const rightFold = nextRightModel?.isFoldable ? DEFAULT_DUO_LINEUP_ANGLE : 180;
      transient3DState.compareDuoFoldAngles = [leftFold, rightFold];

      const nextSlots: [CompareSlotState, CompareSlotState] = [
        { modelId: seedId, colorId: seedColorId, duoFoldAngle: leftFold },
        { modelId: nextRightId, colorId: nextRightColorId, duoFoldAngle: rightFold },
      ];

      const next = {
        ...state,
        view: 'compare' as ShowcaseView,
        compareSlots: nextSlots,
        hoveredLineupIndex: null,
        hoveredComponentId: null,
      };
      syncBrowserUrl(next);
      return next;
    });
  },

  updateCompareSlot: (slotIndex, patch) => {
    set((state) => {
      const prevSlot = state.compareSlots[slotIndex];
      const nextModelId = patch.modelId ?? prevSlot.modelId;
      const targetModel = getModelById(nextModelId);
      let nextColorId = patch.colorId ?? prevSlot.colorId;
      let nextFoldAngle = patch.duoFoldAngle ?? prevSlot.duoFoldAngle;

      if (targetModel) {
        if (patch.modelId && !patch.colorId) {
          nextColorId = getHeroColor(targetModel).id;
        } else if (!targetModel.colors.some((c) => c.id === nextColorId)) {
          nextColorId = getHeroColor(targetModel).id;
        }
        if (patch.modelId && patch.duoFoldAngle === undefined) {
          nextFoldAngle = targetModel.isFoldable ? DEFAULT_DUO_LINEUP_ANGLE : 180;
        }
      }
      nextFoldAngle = clamp(nextFoldAngle, 0, 180);

      const nextSlot: CompareSlotState = {
        modelId: nextModelId,
        colorId: nextColorId,
        duoFoldAngle: nextFoldAngle,
      };

      const nextSlots: [CompareSlotState, CompareSlotState] = [
        slotIndex === 0 ? nextSlot : state.compareSlots[0],
        slotIndex === 1 ? nextSlot : state.compareSlots[1],
      ];

      transient3DState.compareDuoFoldAngles[slotIndex] = nextFoldAngle;

      const next = {
        ...state,
        compareSlots: nextSlots,
      };
      syncBrowserUrl(next);
      return next;
    });
  },

  triggerResetCompareAngles: () => {
    set((state) => ({ compareResetNonce: state.compareResetNonce + 1 }));
  },

  swapCompareSlots: () => {
    set((state) => {
      const nextSlots: [CompareSlotState, CompareSlotState] = [
        state.compareSlots[1],
        state.compareSlots[0],
      ];
      transient3DState.compareDuoFoldAngles = [
        transient3DState.compareDuoFoldAngles[1],
        transient3DState.compareDuoFoldAngles[0],
      ];
      const next = {
        ...state,
        compareSlots: nextSlots,
      };
      syncBrowserUrl(next);
      return next;
    });
  },

  markLineupInteracted: () => {
    if (get().hasInteractedLineup) return;
    set({ hasInteractedLineup: true });
  },

  toggleShowDiffOnly: () => {
    set((state) => ({ showDiffOnly: !state.showDiffOnly }));
  },

  setViewportPreset: (preset) => {
    set({ viewportPreset: preset });
  },

  toggleFullscreen: () => {
    set((state) => {
      const nextFullscreen = !state.isFullscreen;
      if (typeof document !== 'undefined') {
        try {
          if (nextFullscreen && !document.fullscreenElement) {
            void document.documentElement.requestFullscreen?.().catch(() => {});
          } else if (!nextFullscreen && document.fullscreenElement) {
            void document.exitFullscreen?.().catch(() => {});
          }
        } catch {
          // Fallback to pure state toggle
        }
      }
      return { isFullscreen: nextFullscreen };
    });
  },

  setLocale: (locale) => {
    set((state) => {
      const next = { ...state, locale };
      syncBrowserUrl(next);
      return next;
    });
  },

  toggleAudio: () => {
    set((state) => {
      const nextEnabled = !state.isAudioEnabled;
      tactileAudio.setEnabled(nextEnabled);
      return { isAudioEnabled: nextEnabled };
    });
  },

  hydrateFromUrl: (patch) => {
    set((state) => {
      let nextActiveIndex = state.activeIndex;
      if (patch.modelId) {
        const idx = IPHONE_CATALOG.findIndex((m) => m.id === patch.modelId);
        if (idx >= 0) nextActiveIndex = idx;
      }

      const activeModel = IPHONE_CATALOG[nextActiveIndex] ?? getInitialModel();
      const nextView: ShowcaseView = patch.view ?? state.view;
      const nextLocale: Locale = patch.locale ?? state.locale;
      const nextTab: DetailTab = nextView === 'detail' ? (patch.tab ?? 'exterior') : 'exterior';

      let nextColorId = activeModel ? getHeroColor(activeModel).id : state.detailColorId;
      if (patch.colorId && activeModel?.colors.some((c) => c.id === patch.colorId)) {
        nextColorId = patch.colorId;
      }

      const leftId =
        patch.leftModelId && getModelById(patch.leftModelId)
          ? patch.leftModelId
          : state.compareSlots[0].modelId;
      const rightId =
        patch.rightModelId && getModelById(patch.rightModelId)
          ? patch.rightModelId
          : state.compareSlots[1].modelId;
      const leftModel = getModelById(leftId);
      const rightModel = getModelById(rightId);

      const leftFold = leftModel?.isFoldable ? DEFAULT_DUO_LINEUP_ANGLE : 180;
      const rightFold = rightModel?.isFoldable ? DEFAULT_DUO_LINEUP_ANGLE : 180;
      const nextExplode = nextTab === 'teardown' ? 0.65 : 0;
      const nextFold =
        nextTab === 'teardown' && activeModel?.isFoldable
          ? 180
          : DEFAULT_DUO_LINEUP_ANGLE;

      transient3DState.wheelProgress = nextActiveIndex;
      transient3DState.explodeProgress = nextExplode;
      transient3DState.duoFoldAngle = nextFold;
      transient3DState.compareDuoFoldAngles = [leftFold, rightFold];

      return {
        ...state,
        view: nextView,
        activeIndex: nextActiveIndex,
        locale: nextLocale,
        detailTab: nextTab,
        detailColorId: nextColorId,
        detailDuoFoldAngle: nextFold,
        prevExteriorDuoFoldAngle: DEFAULT_DUO_LINEUP_ANGLE,
        explodeProgress: nextExplode,
        selectedComponentId: null,
        hoveredComponentId: null,
        compareSlots: [
          {
            modelId: leftId,
            colorId: getDefaultColorIdForModel(leftId),
            duoFoldAngle: leftFold,
          },
          {
            modelId: rightId,
            colorId: getDefaultColorIdForModel(rightId),
            duoFoldAngle: rightFold,
          },
        ],
      };
    });
  },
}));
