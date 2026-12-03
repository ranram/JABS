// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { initializeI18n, i18n } from './index';
import { localizedNativeError } from './nativeErrors';
import { localizedStartggError } from './startggErrors';
import { invokeNative } from '../nativeCommand';
import { api } from '../api';
import { createTestOverlayState } from '@shared/testFixtures';

const bridge = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({ invoke: bridge.invoke }));
afterEach(async () => {
  vi.unstubAllGlobals();
  bridge.invoke.mockReset();
  await i18n.changeLanguage('en');
});

it('localizes native HTTP and desktop failures with field details and keeps English diagnostics out of Spanish controls', async () => {
  await initializeI18n();
  await i18n.changeLanguage('es-419');
  const blocked =
    'Blocked offensive text in Player one pronouns, Player two sponsor. Remove it before saving stream state.';
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify({ error: blocked }), {
          status: 422,
          headers: { 'Content-Type': 'application/json' }
        })
    )
  );
  await expect(api.updateSelectedSet(createTestOverlayState().selectedSet)).rejects.toThrow(
    'Se detectó texto ofensivo en Pronombres del jugador 1, Patrocinador del jugador 2.'
  );
  bridge.invoke.mockRejectedValueOnce('The start.gg token format is invalid.');
  await expect(invokeNative('set_startgg_token', { token: 'test-only' })).rejects.toThrow(
    'El formato del token de start.gg no es válido.'
  );
  expect(localizedNativeError('This game supports at most 3 selected characters per player.')).toBe(
    'Este juego permite seleccionar hasta 3 personajes por jugador.'
  );
  expect(localizedNativeError('topEightMatchups.invalidPlayerName')).toBe(
    i18n.t('operator:topEightMatchups.invalidPlayerName')
  );
  expect(localizedNativeError('topEightMatchups.invalidPortraitZoom')).toContain('60 % y 125 %');
  expect(localizedNativeError('This pairing request has expired or changed.')).toBe(
    'Esta solicitud de vinculación venció o cambió.'
  );
  expect(localizedNativeError('moderation.lineTooLong|7')).toContain('7');
  expect(localizedNativeError('moderation.lineTooLong|7')).not.toContain('moderation.');
  expect(localizedNativeError('moderation.protectedEntry|3')).toBe(
    'La línea 3 contiene un término protegido y no se puede permitir.'
  );
  for (const [field, translated] of [
    ['The Winners bracket name', 'el nombre del bracket de ganadores'],
    ['The Losers bracket name', 'el nombre del bracket de perdedores'],
    ['The preset name', 'el nombre del ajuste preestablecido']
  ]) {
    expect(localizedNativeError(`${field} contains blocked text. Your previous settings were kept.`)).toBe(
      `Se detectó texto bloqueado en ${translated}. Se conservaron los ajustes anteriores.`
    );
  }
  expect(localizedNativeError('unmapped operating-system detail')).toBe(i18n.t('errors:nativeFailure'));
  expect(localizedStartggError({ code: '__proto__', error: 'unknown failure' }, 'Error HTTP 422')).toBe(
    'Error HTTP 422'
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ code: 'report-outcome-uncertain', error: 'ignored' }, { status: 502 }))
  );
  await expect(
    api.reportStartggSet({ setId: '100', winnerId: '10', updatedAt: 'test-version', confirmed: true })
  ).rejects.toMatchObject({
    code: 'report-outcome-uncertain',
    message: i18n.t('errors:startgg.reportOutcomeUncertain')
  });
  // Report conflicts carry their own codes, so they must resolve to our copy
  // instead of falling back to the server's English message.
  for (const code of [
    'report-in-progress',
    'report-live-set-changed',
    'report-baseline-missing',
    'report-format-changed',
    'report-stale',
    'report-save-conflict'
  ]) {
    const message = localizedStartggError({ code }, 'Error HTTP 409');
    expect(message, code).not.toBe('Error HTTP 409');
    expect(message, code).not.toContain('errors:');
  }
  expect(localizedNativeError('These settings changed elsewhere. Reload them before saving again.')).toContain(
    'Recárgalos'
  );
  await i18n.changeLanguage('en');
  expect(localizedNativeError('moderation.protectedEntry|3')).toBe(
    'Line 3 contains a protected term and cannot be allowed.'
  );
  expect(localizedNativeError(blocked)).toBe(blocked);
});
