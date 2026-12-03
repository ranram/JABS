import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAssetRevision } from './useCatalogRevision';

export function useLogoAsset(assetId?: string, load = api.logoAssetUrl): { url?: string; ready: boolean } {
  const revision = useAssetRevision();
  const [resolved, setResolved] = useState<{ assetId: string; url?: string }>();
  useEffect(() => {
    let active = true;
    if (assetId) {
      void load(assetId).then(
        (url) => { if (active) setResolved({ assetId, url }); },
        () => { if (active) setResolved((current) => current?.assetId === assetId ? current : { assetId }); }
      );
    }
    return () => { active = false; };
  }, [assetId, revision, load]);
  return {
    url: resolved?.assetId === assetId ? resolved?.url : undefined,
    ready: !assetId || resolved?.assetId === assetId
  };
}

export function useLogoAssetUrl(assetId?: string): string | undefined {
  return useLogoAsset(assetId).url;
}
