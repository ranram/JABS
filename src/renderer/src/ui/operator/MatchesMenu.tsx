import { Button, Menu } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { OperatorIcon, ListChecksIcon } from '../icons';
import { useTutorialActive } from '../tutorials/tutorialActivity';
import { QueueButton } from './MatchQueueControls';

export function MatchesMenu({
  setSelectorDisabled,
  onOpenSetSelector
}: {
  setSelectorDisabled: boolean;
  onOpenSetSelector(): void;
}) {
  const { t } = useTranslation('operator');
  const tutorialActive = useTutorialActive();
  return (
    <div className="workspace-maintenance-group workspace-maintenance-matches">
      <Menu
        position="bottom-start"
        shadow="md"
        width={280}
        trapFocus={!tutorialActive}
        closeOnClickOutside={!tutorialActive}
      >
        <Menu.Target>
          <Button
            size="compact-xs"
            variant="default"
            data-tutorial="matches-menu"
            leftSection={<OperatorIcon icon={ListChecksIcon} size={14} />}
            rightSection={<span aria-hidden="true">▾</span>}
          >
            {t('utilityGroups.matches')}
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            data-tutorial="set-selector-open"
            aria-keyshortcuts="F7 Control+Shift+E"
            disabled={setSelectorDisabled}
            onClick={onOpenSetSelector}
            leftSection={<OperatorIcon icon={ListChecksIcon} />}
          >
            {t('selector.open')}
          </Menu.Item>
          <QueueButton menuItem showStatus />
        </Menu.Dropdown>
      </Menu>
    </div>
  );
}
