// 記録・弱点・学習計画の検査
import { ok, done } from './load.mjs';
const S = await import('../js/core/store.js'), B = await import('../js/core/bank.js'), W = await import('../js/core/weak.js'), P = await import('../js/core/plan.js');
S.record('w-rev.t', 1, { seed: 2005, sec: 9 }); S.record('w-rev.t', 0, { seed: 3005 }); S.miss('w-rev.t', 'mix', 'a'); S.miss('w-rev.t', 'know', 'a');
ok(S.bkMark('w-rev.t', 2) === 2 && S.bkMark('w-rev.t', 3) === 1 && S.bkMark('w-rev.t', 4) === 0, '項目ごとの印');
ok(S.wrongList().join() === 'w-rev.t#3005', '解き直しの一覧'); ok(S.state().miss.length === 1 && S.state().miss[0].c === 'know', '理由の選び直し');
ok(W.ranking()[0]?.k === 'w-rev.t' && W.drill(5).every(k => k === 'w-rev.t'), '弱点');
S.record('w-rev.t', 1, { seed: 3005 }); ok(!S.wrongList().length, '正解したら一覧から消える');
const J = S.exportJSON(); S.reset(); ok(!S.state().skills['w-rev.t'], '消す'); S.importJSON(J); ok(S.state().skills['w-rev.t'].n === 3, 'バックアップから戻す');
let e = 0; try { S.importJSON(JSON.stringify({ app: 'moreira', data: { v: 1 } })); } catch { e = 1; } ok(e, 'Lemma 数学のバックアップは受けつけない');
ok(localStorage.getItem('moreira-v1') === null, 'Lemma 数学の記録にさわらない');
const set = B.makeSet(B.unitKeys(B.UNIT['j-meiji']), 10); ok(set.length === 10 && set.every(B.validItem), '10問テスト');
const now = new Date(2026, 3, 10, 9), p = { date: '2027-01-16', subs: ['w', 'g'], min: 60, essay: true, done: {} }; S.setPlan(p);
ok(P.daysLeft(p, now) === 281, `残り日数 ${P.daysLeft(p, now)}`); ok(P.planUnits(p).length === B.byLine.w.length + B.byLine.g.length && new Set(P.planUnits(p)).size === P.planUnits(p).length, '計画の単元');
ok(P.phase(p, now) === 0 && P.tasks(p, now).some(t => t.go === 'unit'), '通史の時期'); P.planUnits(p).forEach(u => { p.done['u:' + u] = 1; }); ok(P.phase(p, now) === 1 && P.tasks(p, now).some(t => t.go.startsWith('hard:')), '演習の時期'); ok(P.phase(p, new Date(2027, 0, 8)) === 2 && P.tasks(p, new Date(2027, 0, 8)).some(t => t.go.startsWith('mock:')), '仕上げの時期');
ok(P.daysLeft(p, new Date(2027, 5, 1)) === 0 && P.tasks(p, new Date(2027, 5, 1)).length > 0, '試験が終わった後も動く');
done('記録と計画');
