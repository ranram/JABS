import { Alert, Box, Button, Checkbox, Group, Modal, Paper, Stack, Text } from '@mantine/core';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { localizedNativeError } from '../../i18n/nativeErrors';
import { DeviceMobileIcon, IconLabel, OperatorIcon, QrCodeIcon } from '../icons';
import { HintedButton } from '../operator/HintedButton';
import { useOperatorNotifications } from '../operator/useOperatorNotifications';
import '../panelHeader.css';

type Permissions = { controls: boolean; reporting: boolean };
type Status = {
  available: boolean;
  address: string | null;
  pairingQr: string | null;
  pairedDevices: number;
  pending: { deviceId: string; verificationCode: string } | null;
  devices: { id: string; permissions: Permissions }[];
};

export function PairDeviceButton() {
  if (!isTauri()) return null;
  return <DesktopPairDevice />;
}

function DesktopPairDevice() {
  const { t } = useTranslation('operator', { keyPrefix: 'mobilePairing' });
  const notify = useOperatorNotifications();
  const title = t('title');
  const [available, setAvailable] = useState(false);
  const [opened, setOpened] = useState(false);
  const [status, setStatus] = useState<Status>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [permissions, setPermissions] = useState<Permissions>({ controls: true, reporting: false });
  const requestActive = useRef(false);
  const latestStatus = useRef<Status | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void invoke<Status>('mobile_link_status').then(
      (status) => {
        if (active) setAvailable(status.available);
      },
      () => undefined
    );
    return () => {
      active = false;
    };
  }, []);

  async function update(operation: () => Promise<Status | undefined>) {
    if (requestActive.current) return;
    requestActive.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const next = await operation();
      latestStatus.current = next;
      setStatus(next);
    } catch (cause) {
      setError(localizedNativeError(cause, t('failed')));
    } finally {
      requestActive.current = false;
      setBusy(false);
    }
  }

  function start() {
    void update(async () => {
      const current = await invoke<Status>('mobile_link_status');
      if (!current.address) return invoke<Status>('mobile_link_start');
      return current.pairingQr || current.pending || current.devices.length
        ? current
        : invoke<Status>('mobile_link_new_code');
    });
  }

  useEffect(() => {
    if (!opened || !status?.address) return;
    let active = true;
    let polling = false;
    const timer = window.setInterval(() => {
      if (requestActive.current || polling) return;
      polling = true;
      const previous = latestStatus.current;
      void invoke<Status>('mobile_link_status')
        .then(
          (next) => {
            if (!active || requestActive.current || latestStatus.current !== previous) return;
            latestStatus.current = next;
            setStatus(next);
          },
          () => undefined
        )
        .finally(() => {
          polling = false;
        });
    }, 2_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [opened, status?.address]);

  function decide(approve: boolean) {
    const pending = status?.pending;
    if (!pending) return;
    void update(async () => {
      const next = await invoke<Status>('mobile_link_decide', {
        deviceId: pending.deviceId,
        code: pending.verificationCode,
        permissions: approve ? permissions : null
      });
      setPermissions({ controls: true, reporting: false });
      if (approve) notify(t('connected'), 'success');
      return next;
    });
  }

  return (
    <>
      <HintedButton
        className="pair-device-button"
        size="compact-xs"
        variant="default"
        disabled={!available}
        reason={!available ? t('comingSoon') : undefined}
        leftSection={<OperatorIcon icon={QrCodeIcon} size={14} />}
        onClick={() => {
          setOpened(true);
          start();
        }}
      >
        {title}
      </HintedButton>
      {available && (
        <Modal
          opened={opened}
          onClose={() => {
            setOpened(false);
            setPermissions({ controls: true, reporting: false });
          }}
          title={
            <Text component="span" fw={800} size="lg">
              <IconLabel icon={QrCodeIcon} size={18}>
                {title}
              </IconLabel>
            </Text>
          }
          classNames={{ header: 'operator-section-header', title: 'operator-section-header-title' }}
          padding="md"
          styles={{ body: { paddingTop: 'var(--mantine-spacing-md)' } }}
        >
          <Stack gap="sm">
            <Text size="sm">{t('instruction')}</Text>
            {status?.pairingQr && opened && (
              <Box
                component="img"
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(status.pairingQr)}`}
                alt={t('qrCode')}
                maw="100%"
                mx="auto"
                w={256}
                h={256}
                display="block"
              />
            )}
            {status?.pending && (
              <Stack key={status.pending.verificationCode} gap="xs">
                <Text size="sm">{t('verifyCode')}</Text>
                <Text fw={700} size="xl">
                  {status.pending.verificationCode}
                </Text>
                <Checkbox
                  label={t('allowControls')}
                  checked={permissions.controls}
                  disabled={busy}
                  onChange={(event) => setPermissions({ ...permissions, controls: event.currentTarget.checked })}
                />
                <Checkbox
                  label={t('allowReporting')}
                  checked={permissions.reporting}
                  disabled={busy}
                  onChange={(event) => setPermissions({ ...permissions, reporting: event.currentTarget.checked })}
                />
                <Group>
                  <Button variant="default" disabled={busy} onClick={() => decide(false)}>
                    {t('reject')}
                  </Button>
                  <Button disabled={busy} onClick={() => decide(true)}>
                    {t('approve')}
                  </Button>
                </Group>
              </Stack>
            )}
            {error && <Alert color="red">{error}</Alert>}
            {status?.address ? (
              <>
                <Text size="sm" c="dimmed">
                  {t('pairedDevices', { count: status.pairedDevices })}
                </Text>
                {status.devices.map(({ id, permissions }) => {
                  const deviceName = t('device', { id: id.slice(0, 12) });
                  return (
                    <Paper
                      key={id}
                      withBorder
                      radius="sm"
                      p="sm"
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'auto minmax(0, 1fr) auto',
                        alignItems: 'center',
                        gap: '4px var(--mantine-spacing-xs)'
                      }}
                    >
                      <OperatorIcon icon={DeviceMobileIcon} size={20} />
                      <Text size="sm" fw={600} style={{ overflowWrap: 'anywhere' }}>
                        {deviceName}
                      </Text>
                      <Button
                        size="compact-sm"
                        color="red"
                        variant="subtle"
                        aria-label={`${t('revoke')} · ${deviceName}`}
                        disabled={busy}
                        onClick={() => void update(() => invoke<Status>('mobile_link_revoke', { deviceId: id }))}
                      >
                        {t('revoke')}
                      </Button>
                      <Text size="xs" c="dimmed" style={{ gridColumn: '2 / -1' }}>
                        {[
                          t('readOnly'),
                          permissions.controls && t('allowControls'),
                          permissions.reporting && t('allowReporting')
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                    </Paper>
                  );
                })}
                <Group className="modal-action-footer">
                  <Button
                    variant="default"
                    disabled={busy}
                    onClick={() => {
                      setPermissions({ controls: true, reporting: false });
                      void update(() => invoke<Status>('mobile_link_new_code'));
                    }}
                  >
                    {t('newCode')}
                  </Button>
                  <Button
                    color="red"
                    variant="light"
                    disabled={busy}
                    onClick={() =>
                      void update(async () => {
                        await invoke('mobile_link_stop');
                        return undefined;
                      })
                    }
                  >
                    {t('disconnect')}
                  </Button>
                </Group>
              </>
            ) : (
              <Button loading={busy} onClick={start}>
                {t('showCode')}
              </Button>
            )}
          </Stack>
        </Modal>
      )}
    </>
  );
}
