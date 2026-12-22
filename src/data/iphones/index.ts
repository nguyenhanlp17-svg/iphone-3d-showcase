import type { IPhoneColorVariant, IPhoneModelSpec } from '@/types/iphone';
import { ERA_DYNAMIC_ISLAND_MODELS } from './era-dynamic-island';
import { ERA_FOLDABLE_MODELS } from './era-foldable';
import { ERA_HOME_BUTTON_MODELS } from './era-home-button';
import { ERA_NOTCH_MODELS } from './era-notch';

export const IPHONE_CATALOG: IPhoneModelSpec[] = [
  ...ERA_HOME_BUTTON_MODELS,
  ...ERA_NOTCH_MODELS,
  ...ERA_DYNAMIC_ISLAND_MODELS,
  ...ERA_FOLDABLE_MODELS,
].sort((a, b) => a.order - b.order);

export const IPHONE_BY_ID: ReadonlyMap<string, IPhoneModelSpec> = new Map(
  IPHONE_CATALOG.map((model) => [model.id, model]),
);

const IPHONE_INDEX_BY_ID: ReadonlyMap<string, number> = new Map(
  IPHONE_CATALOG.map((model, index) => [model.id, index]),
);

export function getModelById(id: string): IPhoneModelSpec | undefined {
  return IPHONE_BY_ID.get(id);
}

export function getModelIndexById(id: string): number {
  return IPHONE_INDEX_BY_ID.get(id) ?? -1;
}

export function getHeroColor(model: IPhoneModelSpec): IPhoneColorVariant {
  return (
    model.colors.find((color) => color.id === model.heroColorId) ??
    model.colors[0]
  );
}

export function getColorById(
  model: IPhoneModelSpec,
  colorId: string,
): IPhoneColorVariant {
  return (
    model.colors.find((color) => color.id === colorId) ?? getHeroColor(model)
  );
}
