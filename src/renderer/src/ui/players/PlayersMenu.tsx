import { MatchHistory } from './MatchHistory';
import { Button, Menu } from '@mantine/core';
import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SelectedSetState } from '@shared/models';
import { IdentificationCardIcon, OperatorIcon, PlusIcon, UsersIcon } from '../icons';
import { useTutorialActive } from '../tutorials/tutorialActivity';
import { PlayerLibraryLauncherContext } from './PlayerLibraryLauncherContext';
import { PlayerLibraryDialog } from './PlayerLibraryModal';
import { QuickAddPlayer } from './QuickAddPlayer';

export function PlayersMenu({ activeSet }: { activeSet?: SelectedSetState }) {
  const { t } = useTranslation('operator');
  const [history, setHistory] = useState(false);
  const [databaseOpened, setDatabaseOpened] = useState(false);
  const [quickAddOpened, setQuickAddOpened] = useState(false);
  const openPlayers = useContext(PlayerLibraryLauncherContext);
  const tutorialActive = useTutorialActive();
  return (
    <div className="workspace-maintenance-group">
      <Menu
        position="bottom-start"
        shadow="md"
        width={240}
        trapFocus={!tutorialActive}
        closeOnClickOutside={!tutorialActive}
      >
        <Menu.Target>
          <Button
            size="compact-xs"
            variant="default"
            data-tutorial="players-menu"
            leftSection={<OperatorIcon icon={UsersIcon} size={14} />}
            rightSection={<span aria-hidden="true">▾</span>}
          >
            {t('players.title')}
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            data-tutorial="players"
            aria-keyshortcuts="F5"
            onClick={() => (openPlayers ? openPlayers() : setDatabaseOpened(true))}
            leftSection={<OperatorIcon icon={IdentificationCardIcon} />}
          >
            {t('players.database')}
          </Menu.Item>
          <Menu.Item onClick={() => setHistory(true)} leftSection={<OperatorIcon icon={UsersIcon} />}>
            {t('matches.title')}
          </Menu.Item>
          <Menu.Item onClick={() => setQuickAddOpened(true)} leftSection={<OperatorIcon icon={PlusIcon} />}>
            {t('players.quickAdd')}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
      {history && <MatchHistory active={activeSet} onClose={() => setHistory(false)} />}
      {databaseOpened && (
        <PlayerLibraryDialog selectedSet={activeSet} opened onClose={() => setDatabaseOpened(false)} />
      )}
      {quickAddOpened && <QuickAddPlayer onClose={() => setQuickAddOpened(false)} />}
    </div>
  );
}
