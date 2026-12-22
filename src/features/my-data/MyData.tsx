import { useMemo } from 'react';
import { Archive, Calculator, Download, FileUp, Heart, History, Plus, Trash2, UserRound, Wrench } from 'lucide-react';
import type { Build, Item, UserData } from '../../types';

type Props = {
  data: UserData;
  items: Item[];
  onUpdate: (patch: Partial<UserData>) => void;
  onBackup: () => void;
  onRestore: (file?: File) => void;
};

const featureNames: Record<string, string> = {
  weapons: 'ブキ図鑑', simulator: 'ギアシミュレーター', roulette: 'ブキルーレット',
  stages: 'ステージ図鑑', gears: 'ギア図鑑', 'sub-special': 'サブ・スペシャル図鑑',
  damage: 'ダメージ計算機',
};
const buildSummary = (build: Build) => build.slots.map(slot => slot.abilities.filter(Boolean).length + '枠').join(' / ');

export default function MyData({ data, items, onUpdate, onBackup, onRestore }: Props) {
  const favorites = useMemo(() => data.favorites.map(id => ({ id, item: items.find(item => item.id === id) })), [data.favorites, items]);
  const clear = (label: string, patch: Partial<UserData>) => {
    if (confirm(label + 'を削除しますか？この操作は元に戻せません。')) onUpdate(patch);
  };
  return <section className="stack mydata-page">
    <div className="surface mydata-profile">
      <div className="avatar"><UserRound /></div>
      <div><b>{data.profile.name || 'プレイヤー'}</b><small>{data.profile.title || '二つ名未設定'}</small></div>
    </div>
    <div className="mydata-profile-fields">
      <label className="field">プレイヤー名<input maxLength={24} value={data.profile.name} onChange={e => onUpdate({ profile: { ...data.profile, name: e.target.value } })} /></label>
      <label className="field">二つ名<input maxLength={32} value={data.profile.title} onChange={e => onUpdate({ profile: { ...data.profile, title: e.target.value } })} /></label>
    </div>
    <div className="mydata-stats">
      <div><Heart/><b>{data.favorites.length}</b><small>お気に入り</small></div>
      <div><Wrench/><b>{data.builds.length}</b><small>ギア構成</small></div>
      <div><History/><b>{data.history.length}</b><small>抽選履歴</small></div>
      <div><Calculator/><b>{data.calculations.length}</b><small>計算履歴</small></div>
    </div>

    <section className="surface mydata-section">
      <div className="sectionhead"><h3>お気に入り一覧</h3><small>{favorites.length}件</small></div>
      {favorites.length ? <div className="mydata-list">{favorites.map(({ id, item }) => <div className="mydata-row" key={id}>
        <div><b>{item?.name ?? '登録済みデータ'}</b><small>{item?.category ?? id}</small></div>
        <button className="iconbtn" aria-label="お気に入り解除" onClick={() => onUpdate({ favorites: data.favorites.filter(value => value !== id) })}><Heart size={16}/></button>
      </div>)}</div> : <p className="mydata-empty">お気に入りはまだありません。図鑑から登録できます。</p>}
    </section>

    <section className="surface mydata-section">
      <div className="sectionhead"><h3>保存したギア構成</h3><small>{data.builds.length}件</small></div>
      {data.builds.length ? <div className="mydata-list">{data.builds.map(build => <div className="mydata-row" key={build.id}>
        <div><b>{build.name}</b><small>{buildSummary(build)} ・ 更新 {new Date(build.updatedAt).toLocaleDateString('ja-JP')}</small></div>
        <button className="iconbtn" aria-label="ギア構成を削除" onClick={() => clear('「' + build.name + '」', { builds: data.builds.filter(value => value.id !== build.id) })}><Trash2 size={16}/></button>
      </div>)}</div> : <p className="mydata-empty">保存したギア構成はありません。</p>}
    </section>

    <section className="surface mydata-section">
      <div className="sectionhead"><h3>最近使った機能</h3><small>最大10件</small></div>
      {data.recentFeatures?.length ? <div className="mydata-chip-list">{data.recentFeatures.map((key, index) => <span key={key + index}>{featureNames[key] ?? key}</span>)}</div> : <p className="mydata-empty">機能を使うと、ここに履歴が表示されます。</p>}
    </section>

    <section className="surface mydata-section">
      <div className="sectionhead"><h3>ブキルーレット履歴</h3><button className="textbtn" onClick={() => clear('抽選履歴', { history: [] })} disabled={!data.history.length}>すべて削除</button></div>
      {data.history.length ? <div className="mydata-list">{data.history.slice(0, 20).map(entry => <div className="mydata-row" key={entry.id}><div><b>{entry.name}</b><small>{entry.detail ?? '条件情報なし'} ・ {new Date(entry.date).toLocaleString('ja-JP')}</small></div></div>)}</div> : <p className="mydata-empty">抽選履歴はありません。</p>}
    </section>

    <section className="surface mydata-section">
      <div className="sectionhead"><h3>ダメージ計算履歴</h3><button className="textbtn" onClick={() => clear('計算履歴', { calculations: [] })} disabled={!data.calculations.length}>すべて削除</button></div>
      {data.calculations.length ? <div className="mydata-list">{data.calculations.slice(0, 20).map(entry => <div className="mydata-row" key={entry.id}><div><b>{entry.weaponName} ・ {entry.attackName}</b><small>{new Date(entry.date).toLocaleString('ja-JP')} ・ {entry.damage} × {entry.hits}回</small></div><strong>{entry.totalDamage.toFixed(1)}</strong></div>)}</div> : <p className="mydata-empty">計算履歴はありません。</p>}
    </section>

    <section className="surface mydata-section">
      <div className="sectionhead"><h3>個人メモ</h3><button className="textbtn" onClick={() => onUpdate({ memos: [...data.memos, { id: crypto.randomUUID(), text: '' }] })}><Plus size={16}/>追加</button></div>
      {data.memos.map(memo => <div className="mydata-memo" key={memo.id}><textarea maxLength={2000} value={memo.text} placeholder="メモを入力..." onChange={e => onUpdate({ memos: data.memos.map(value => value.id === memo.id ? { ...value, text: e.target.value } : value) })}/><button className="iconbtn" aria-label="メモを削除" onClick={() => clear('このメモ', { memos: data.memos.filter(value => value.id !== memo.id) })}><Trash2 size={16}/></button></div>)}
      {!data.memos.length && <p className="mydata-empty">戦術メモや使いたいギア構成などを保存できます。</p>}
    </section>

    <section className="surface mydata-section">
      <div className="sectionhead"><h3>バックアップと復元</h3><Archive size={18}/></div>
      <div className="mydata-backup-actions">
        <button onClick={onBackup}><Download size={17}/>JSONを書き出す</button>
        <label><FileUp size={17}/>JSONから復元<input type="file" accept="application/json,.json" onChange={e => { onRestore(e.target.files?.[0]); e.currentTarget.value = ''; }}/></label>
      </div>
      <p className="mydata-empty">プロフィール、お気に入り、ギア構成、履歴、メモ、設定をJSONにまとめます。復元時は現在のデータを置き換える前に確認します。</p>
    </section>

    <button className="danger" onClick={() => { if (confirm('プロフィール・お気に入り・ギア構成・履歴・メモをすべて初期化しますか？バックアップがない場合、元に戻せません。')) onUpdate({ profile: { name: 'プレイヤー', title: '二つ名未設定' }, favorites: [], builds: [], history: [], calculations: [], memos: [], recentFeatures: [] }); }}><Trash2 size={17}/>マイデータをすべて初期化</button>
  </section>;
}
