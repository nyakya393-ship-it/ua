import { useEffect, useState } from 'react';
import { CheckCircle2, Database, ExternalLink, HardDrive, Info, Languages, RefreshCw, ShieldCheck } from 'lucide-react';
import type { UserData } from '../../types';
import DataSources from '../../components/DataSources';

type Props = {
  settings: UserData['settings'];
  onSettings: (settings: UserData['settings']) => void;
  onManualUpdate: () => Promise<string>;
  onBackup: () => void;
  onRestore: (file?: File) => void;
};

export default function SettingsPanel({ settings, onSettings, onManualUpdate, onBackup, onRestore }: Props) {
  const [storage, setStorage] = useState<{usage:number;quota:number}|null>(null);
  const [updating, setUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');
  const [appUpdate, setAppUpdate] = useState('未確認');

  const refreshStorage = async () => {
    try {
      const estimate = await navigator.storage?.estimate();
      if (estimate?.usage !== undefined && estimate.quota !== undefined) {
        setStorage({ usage: estimate.usage, quota: estimate.quota });
      }
    } catch { setStorage(null); }
  };

  useEffect(() => {
    void refreshStorage();
    let registration: ServiceWorkerRegistration | undefined;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(value => {
        registration = value;
        setAppUpdate(value?.waiting ? '更新を適用できます' : value ? '自動更新を確認できます' : 'PWA未登録');
      }).catch(() => setAppUpdate('更新状態を確認できません'));
    }
    return () => { registration = undefined; };
  }, []);

  const formatBytes = (value: number) => value < 1024 * 1024
    ? Math.round(value / 1024) + ' KB'
    : (value / 1024 / 1024).toFixed(1) + ' MB';
  const percent = storage ? Math.min(100, storage.usage / storage.quota * 100) : 0;

  const checkAppUpdate = async () => {
    if (!('serviceWorker' in navigator)) { setAppUpdate('この環境では確認できません'); return; }
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) { setAppUpdate('PWA未登録'); return; }
      await registration.update();
      setAppUpdate(registration.waiting ? '更新を適用できます' : '最新状態を確認しました');
    } catch { setAppUpdate('更新確認に失敗しました'); }
  };

  const updateData = async () => {
    setUpdating(true); setUpdateMessage('');
    try { setUpdateMessage(await onManualUpdate()); }
    catch { setUpdateMessage('更新に失敗しました。保存済みデータはそのままです。'); }
    finally { setUpdating(false); void refreshStorage(); }
  };

  return <section className="stack settings-page">
    <section className="surface settings">
      <div className="settings-heading"><h3>表示設定</h3><span>DISPLAY</span></div>
      <label className="field">テーマ
        <select value={settings.theme} onChange={e=>onSettings({...settings,theme:e.target.value as UserData['settings']['theme']})}>
          <option value="system">端末設定に合わせる</option><option value="light">ライト</option><option value="dark">ダーク</option>
        </select>
      </label>
      <label className="field">文字サイズ
        <select value={settings.textSize} onChange={e=>onSettings({...settings,textSize:e.target.value as UserData['settings']['textSize']})}>
          <option value="small">小</option><option value="standard">標準</option><option value="large">大</option>
        </select>
      </label>
      <div className="settings-row"><div><b><Languages size={16}/>言語</b><small>現在は日本語のみ対応</small></div><strong>日本語</strong></div>
    </section>

    <section className="surface settings">
      <div className="settings-heading"><h3>データ管理</h3><span>DATA</span></div>
      <p className="settings-description">図鑑データを手動で再取得します。更新に失敗した場合は、現在の表示・保存データを維持します。</p>
      <button className="settings-action primary" onClick={updateData} disabled={updating}>
        <RefreshCw size={17} className={updating?'settings-spin':''}/>{updating?'データを更新中...':'図鑑データを手動更新'}
      </button>
      {updateMessage&&<p className="settings-feedback"><Info size={15}/>{updateMessage}</p>}
      <div className="settings-row"><div><b><HardDrive size={16}/>端末の保存容量</b><small>ブラウザが報告する使用量の目安</small></div><strong>{storage?formatBytes(storage.usage)+' / '+formatBytes(storage.quota):'取得できません'}</strong></div>
      {storage&&<><div className="settings-storage"><i style={{width:percent+'%'}}/></div><small className="settings-storage-label">{percent.toFixed(1)}% 使用中{percent>=80?' ・ 空き容量に注意してください':''}</small></>}
      <div className="settings-actions">
        <button className="settings-action" onClick={onBackup}>JSONバックアップを書き出す</button>
        <label className="settings-action">JSONバックアップから復元<input type="file" accept="application/json,.json" onChange={e=>{onRestore(e.target.files?.[0]);e.currentTarget.value=''}}/></label>
      </div>
    </section>

    <section className="surface settings">
      <div className="settings-heading"><h3>アプリ情報</h3><span>ABOUT</span></div>
      <div className="settings-row"><div><b><Info size={16}/>バージョン</b></div><strong>0.1.0</strong></div>
      <div className="settings-row"><div><b><Database size={16}/>保存方式</b><small>プロフィール・お気に入り等は端末内に保存</small></div><strong>IndexedDB</strong></div>
      <div className="settings-row"><div><b><ShieldCheck size={16}/>個人データ送信</b><small>アプリから個人データをサーバーへ送信しません</small></div><strong>なし</strong></div>
      <div className="settings-row"><div><b><RefreshCw size={16}/>アプリ更新</b><small>{appUpdate}</small></div><button className="settings-inline" onClick={checkAppUpdate}>更新を確認</button></div>
      <a className="settings-link" href="https://github.com/nyakya393-ship-it/ua" target="_blank" rel="noreferrer">GitHub リポジトリ <ExternalLink size={14}/></a>
    </section>

    <section className="surface settings">
      <div className="settings-heading"><h3>データ出典・ライセンス</h3><span>SOURCES</span></div>
      <p className="settings-description">ゲーム内データ、文章、画像はそれぞれ利用条件が異なります。出典と確認状況を個別に記録しています。</p>
      <DataSources/>
    </section>
    <p className="settings-privacy">アプリの設定とユーザーデータは端末内に保存されます。ブラウザのデータ消去や端末変更に備えて、定期的なバックアップをおすすめします。</p>
  </section>;
}
