export type WeaponWeight = 'light' | 'middle' | 'heavy';
export type GearEffect = { id: string; name: string; gp: number; lines: { label: string; value: string; detail: string }[]; note: string };

const curve = (gp: number) => {
  const value = 0.033 * Math.min(57, Math.max(0, gp)) - 0.00027 * Math.min(57, Math.max(0, gp)) ** 2;
  return Math.min(1, Math.max(0, value));
};
const fixed = (value: number, digits = 2) => value.toFixed(digits);

export function calculateGearEffects(totals: Map<string, number>, weight: WeaponWeight): GearEffect[] {
  const effects: GearEffect[] = [];
  const inkGp = totals.get('インク回復力アップ') ?? 0;
  if (inkGp > 0) {
    const t = curve(inkGp);
    const humanFrames = 600 - 380 * t;
    const swimFrames = 180 - 63 * t;
    effects.push({
      id: 'ink-recovery',
      name: 'インク回復力アップ',
      gp: inkGp,
      lines: [
        { label: 'ヒト状態の自然回復', value: fixed(humanFrames / 60, 2) + '秒', detail: fixed(humanFrames, 1) + 'フレーム（ギアなし 10.00秒）' },
        { label: 'イカセンプク中の回復', value: fixed(swimFrames / 60, 2) + '秒', detail: fixed(swimFrames, 1) + 'フレーム（ギアなし 3.00秒）' }
      ],
      note: '回復に必要な時間の参考計算値。わかばシューター系のタンク容量補正は未適用。'
    });
  }
  const runGp = totals.get('ヒト移動速度アップ') ?? 0;
  if (runGp > 0) {
    const bases: Record<WeaponWeight, { base: number; gain: number; label: string }> = {
      light: { base: 1.04, gain: 0.4, label: '軽量ブキ' },
      middle: { base: 0.96, gain: 0.48, label: '中量ブキ' },
      heavy: { base: 0.88, gain: 0.56, label: '重量ブキ' }
    };
    const selected = bases[weight];
    const speed = selected.base + selected.gain * curve(runGp);
    effects.push({
      id: 'run-speed',
      name: 'ヒト移動速度アップ',
      gp: runGp,
      lines: [
        { label: selected.label + '・非射撃中', value: fixed(speed, 3) + ' DU/F', detail: 'ギアなし ' + fixed(selected.base, 3) + ' DU/F / +' + fixed((speed / selected.base - 1) * 100, 1) + '%' }
      ],
      note: '非射撃中の移動速度。射撃中の速度はブキごとの基礎値が必要なため対象外。'
    });
  }
  const swimGp = totals.get('イカダッシュ速度アップ') ?? 0;
  if (swimGp > 0) {
    const bases: Record<WeaponWeight, { base: number; gain: number; label: string }> = {
      light: { base: 2.016, gain: 0.384, label: '軽量ブキ' },
      middle: { base: 1.92, gain: 0.48, label: '中量ブキ' },
      heavy: { base: 1.728, gain: 0.672, label: '重量ブキ' }
    };
    const selected = bases[weight];
    const speed = selected.base + selected.gain * curve(swimGp);
    effects.push({
      id: 'swim-speed',
      name: 'イカダッシュ速度アップ',
      gp: swimGp,
      lines: [
        { label: selected.label + '・通常時', value: fixed(speed, 3) + ' DU/F', detail: 'ギアなし ' + fixed(selected.base, 3) + ' DU/F / +' + fixed((speed / selected.base - 1) * 100, 1) + '%' }
      ],
      note: '通常時のイカダッシュ速度。イカニンジャ併用時の補正は未適用。'
    });
  }
  const specialDownGp = totals.get('スペシャル減少量ダウン') ?? 0;
  if (specialDownGp > 0) {
    const x = curve(specialDownGp);
    const exponent = Math.log(0.6) / Math.log(0.5);
    const remaining = Math.max(0, 50 - 50 * Math.pow(x, exponent));
    effects.push({
      id: 'special-loss',
      name: 'スペシャル減少量ダウン',
      gp: specialDownGp,
      lines: [
        { label: 'デス時のゲージ減少量', value: fixed(remaining, 1) + '%', detail: 'ギアなし 50.0% / ' + fixed(50 - remaining, 1) + 'ポイント軽減' }
      ],
      note: '通常のデス時の参考値。復活ペナルティアップによる補正は未適用。'
    });
  }
  return effects;
}
