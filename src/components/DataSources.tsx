import { useEffect, useState } from 'react';
import { ExternalLink, Info } from 'lucide-react';

type Source = {
  id: string;
  name: string;
  url: string;
  type: string;
  licenseStatus: string;
  reuseStatus: string;
  checkedAt?: string;
  notes: string;
};
const labels: Record<string, string> = {
  'terms-not-reviewed': '利用規約の確認待ち',
  'text-cc-by-sa-4.0': '文章：CC BY-SA 4.0',
  'not-found': '明示的なライセンス未確認',
  'reference-only': '参照のみ・転載なし',
  'candidate-requires-attribution-and-sharealike': '帰属表示・継承条件の確認が必要',
  'not-approved': '再配布には未採用',
  'reference-only-pending-permission-review': '許諾確認まで参照のみ',
};
export default function DataSources() {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch(import.meta.env.BASE_URL + 'data/sources/sources.json')
      .then((response) => {
        if (!response.ok) throw new Error('source list unavailable');
        return response.json() as Promise<Source[]>;
      })
      .then((data) => { if (active && Array.isArray(data)) setSources(data); })
      .catch(() => { if (active) setSources([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <section className="surface settings source-panel">
    <div className="sectionhead"><h3>データ出典・ライセンス</h3><small>{sources.length} 件</small></div>
    <p className="muted">掲載データの確認元と再利用条件を表示します。参照できることと、データや画像を転載できることは別です。</p>
    {loading ? <p className="muted">出典情報を読み込み中...</p> : sources.length === 0 ? <p className="muted">出典情報を読み込めませんでした。</p> :
      sources.map((source) => <article className="source-entry" key={source.id}>
        <div className="source-title"><b>{source.name}</b><a href={source.url} target="_blank" rel="noreferrer" aria-label={source.name + 'を開く'}><ExternalLink size={15}/></a></div>
        <div className="source-tags"><span>{labels[source.licenseStatus] ?? source.licenseStatus}</span><span>{labels[source.reuseStatus] ?? source.reuseStatus}</span></div>
        <p>{source.notes}</p>
        {source.checkedAt && <small>確認日：{source.checkedAt}</small>}
      </article>)
    }
    <div className="source-foot"><Info size={15}/>利用条件が確認できないデータは、アプリへの転載・再配布を保留します。</div>
  </section>;
}