import { Alert, Pagination, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GameHistoryPage } from '@shared/matchHistory';
import { api } from '../../api';
import { MatchRecordTable, type RecordEntry } from './MatchRecordTable';
import type { Choice } from './MatchPlayerPicker';

type Props = {
  game: string;
  pageSize: number;
  revision: number;
  library: number;
  edit(entry: RecordEntry, remove?: boolean): void;
  compare(rival: Choice, winner?: Choice): void;
};

export function GameRecords({ game, pageSize, revision, library, compare, edit }: Props) {
  const { t } = useTranslation('operator');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<GameHistoryPage>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setFailed(false);
    setData(undefined);
    void api.gameHistory(game, page, pageSize).then(
      (result) => {
        if (current) setData(result);
      },
      () => {
        if (current) setFailed(true);
      }
    );
    return () => {
      current = false;
    };
  }, [game, page, pageSize, revision, library]);

  if (failed) return <Alert color="red">{t('matches.failed')}</Alert>;
  if (!data) return <Text>{t('matches.loading')}</Text>;
  if (!data.total) return <Text>{t('matches.empty')}</Text>;
  return (
    <>
      <Text fw={700}>{t('matches.savedSets', { total: data.total })}</Text>
      <MatchRecordTable rows={data.rows} paired={false} compare={compare} edit={edit} />
      {data.total > pageSize && (
        <Pagination mx="auto" size="sm" value={data.page} total={Math.ceil(data.total / pageSize)} onChange={setPage} />
      )}
    </>
  );
}
