import { useState, useEffect } from 'react';
import { Accordion, Button, Group, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { api } from '../../api';

export function MatchNote({ game, player, opponent }: { game: string; player: string; opponent: string }) {
  const { t } = useTranslation('operator');
  const [saved, setSaved] = useState<string>();
  const [draft, setDraft] = useState('');
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let current = true;
    void api
      .matchNote(game, player, opponent)
      .then(({ note }) => {
        if (current) {
          setSaved(note);
          setDraft(note);
        }
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [game, player, opponent]);
  async function save() {
    setFailed(false);
    setSaving(true);
    try {
      const { note } = await api.matchNote(game, player, opponent, draft);
      setDraft(note);
      setSaved(note);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  return (
    <Accordion variant="separated" chevronPosition="left">
      <Accordion.Item value="note">
        <Accordion.Control>
          {t('matches.note')}
          {saved ? ' •' : ''}
        </Accordion.Control>
        <Accordion.Panel>
          <Group align="end">
            <TextInput
              flex={1}
              aria-label={t('matches.note')}
              description={t('matches.noteHelp')}
              maxLength={100}
              disabled={saved === undefined || saving}
              error={failed ? t('matches.failed') : undefined}
              value={draft}
              onChange={(e) => setDraft(e.currentTarget.value)}
            />
            <Button
              variant="default"
              loading={saving}
              disabled={saved === undefined || saved === draft}
              onClick={() => void save()}
            >
              {t('matches.saveNote')}
            </Button>
          </Group>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
