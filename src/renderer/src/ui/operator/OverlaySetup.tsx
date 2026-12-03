import { Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { MonitorIcon } from '../icons';
import { OperatorDisclosure } from './OperatorDisclosure';
import { OverlaySourceField } from './OverlaySourceField';

export function OverlaySetup({
  source,
  localBaseUrl,
  hint
}: {
  source: 'team-battle' | 'multistream';
  localBaseUrl?: string;
  hint?: string;
}) {
  const { t } = useTranslation('operator');
  return (
    <OperatorDisclosure title={t('ux.obsSetup')} icon={MonitorIcon}>
      {hint && (
        <Text size="sm" mb="xs">
          {hint}
        </Text>
      )}
      {localBaseUrl ? (
        <OverlaySourceField source={source} localBaseUrl={localBaseUrl} />
      ) : (
        <Text size="sm">{t('workspaces.resolvingObs')}</Text>
      )}
    </OperatorDisclosure>
  );
}
