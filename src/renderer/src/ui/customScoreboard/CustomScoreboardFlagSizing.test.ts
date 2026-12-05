// @vitest-environment happy-dom
import { act, createElement as h } from 'react';
import { beforeAll, expect, it } from 'vitest';
import { MantineProvider } from '@mantine/core';
import { clampCustomScoreboardRegion, type CustomScoreboardRegion } from '@shared/customScoreboards';
import { mountView } from '../../hooks/hookTestHarness';
import { initializeI18n } from '../../i18n';
import { CustomScoreboardRegionControls } from './CustomScoreboardRegionControls';

beforeAll(initializeI18n);

it.each([
  { flagSlant: 200, lockedWidth: 190, sliderWidth: 186 },
  { flagSlant: undefined, lockedWidth: 118, sliderWidth: 115 }
])('restores proportional sizing after independent width and height edits ($flagSlant)', async (setup) => {
  const regionId = 'playerOneFlag';
  let region: CustomScoreboardRegion = {
    x: 100,
    y: 40,
    width: setup.lockedWidth,
    height: 80,
    align: 'left',
    flagSlant: setup.flagSlant
  };
  const controls = await mountView(() =>
    h(
      MantineProvider,
      { env: 'test' },
      h(CustomScoreboardRegionControls, {
        regionId,
        region,
        onChange(patch) {
          region = clampCustomScoreboardRegion(regionId, { ...region, ...patch });
        },
        onMirror() {}
      })
    )
  );
  const [, , widthInput, heightInput] = controls.container.querySelectorAll<HTMLInputElement>('input');
  const press = async (target: HTMLElement, key: string) => {
    await act(async () => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })));
    await controls.rerender();
  };

  expect(widthInput.disabled).toBe(false);
  await press(widthInput, 'ArrowUp');
  await press(heightInput, 'ArrowDown');
  expect(region).toMatchObject({ width: setup.lockedWidth + 1, height: 79, freeformFlagSize: true });

  if (setup.flagSlant) {
    const slant = controls.container.querySelector<HTMLElement>('[role=slider][aria-label="Flag slant"]')!;
    await press(slant, 'ArrowLeft');
    expect(region).toMatchObject({ width: 191, height: 79, flagSlant: 199 });
  }

  const size = controls.container.querySelector<HTMLElement>('[role=slider][aria-label="Flag size"]')!;
  await press(size, 'ArrowDown');
  expect(region).toMatchObject({ width: setup.sliderWidth, height: 78 });
  expect(region.freeformFlagSize).toBeUndefined();
});
