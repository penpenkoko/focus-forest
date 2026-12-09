import { ScreenHeader } from '../../components/ui';
import { CommunityBody } from '../community/index';
import { t } from '../../lib/i18n';

// 「みんな」タブ：みんなの投稿（タイムライン）・みんなの森・公開の設定
export default function EveryoneTab() {
  return (
    <CommunityBody
      header={<ScreenHeader title={t('みんな', 'Community')} subtitle={t('みんなの投稿や森が見られます', "See everyone's posts and forests")} />}
    />
  );
}
