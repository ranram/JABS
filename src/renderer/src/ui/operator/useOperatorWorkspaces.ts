import { useTranslation } from 'react-i18next';
import {
  TreeStructureIcon,
  SquaresFourIcon,
  UsersFourIcon,
  PencilSimpleIcon,
  StackIcon,
  TrophyIcon,
  YoutubeLogoIcon
} from '../icons';

export function useOperatorWorkspaces() {
  const { t } = useTranslation('operator');
  // Keep the English navigation order in every language, with brackets first.
  return [
    { id: 'bracket', label: t('workspaces.bracket'), icon: TreeStructureIcon },
    { id: 'team-battle', label: t('live.overlayNames.team-battle'), icon: UsersFourIcon },
    { id: 'multistream', label: t('live.overlayNames.multistream'), icon: SquaresFourIcon },
    { id: 'custom-scoreboard', label: t('workspaces.customScoreboard'), icon: PencilSimpleIcon },
    { id: 'overlays', label: t('workspaces.otherOverlays'), icon: StackIcon },
    { id: 'top-eight', label: t('workspaces.topEight'), icon: TrophyIcon },
    { id: 'thumbnail', label: t('workspaces.thumbnail'), icon: YoutubeLogoIcon }
  ];
}
