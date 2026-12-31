export const TIER_VERIFIED_AT = '2026-12-31';
export const TIER_ORDER = ['S', 'A', 'B'];
export const TIER_LABELS = { S:'最有力', A:'有力候補', B:'編成・条件次第' };
export const TIER_SOURCES = {
  kyotoLab:{name:'ルネ｜ウマ娘ラボ（過去開催）',courseId:'2026-11-loh',platform:'blog',publishedAt:'2026-10-14',contentAsOf:'2026-10-14',title:'11月LoH・京都3000m',url:'https://umamusumelabo.com/event/loh/loh-kyoto3000-202611',scope:'過去開催の資料',note:'11月ページの終了に伴い現在のTier判定には使わない。'},
  decemberLab:{name:'ルネ｜ウマ娘ラボ',courseId:'2026-12-cm',platform:'blog',publishedAt:'2026-11-14',contentAsOf:'2026-11-14',title:'12月チャンミLONG・中山芝2500m',url:'https://umamusumelabo.com/event/champions-meeting/chanmilong-202612',scope:'中山芝2500mチャンミ（日程変更前の記事）',note:'8衣装のコース評価と、逃げ牽引・先行差しの条件を参照。'},
  decemberKami:{name:'神ゲー攻略｜中山2500mチャンミ',courseId:'2026-12-cm',platform:'site',publishedAt:'2026-10-24',contentAsOf:'2026-12-29',title:'中山芝2500mチャンミ攻略とキャラTier',url:'https://kamigame.jp/umamusume/page/445903465747611299.html',scope:'中山芝2500mチャンミ（1月26日〜に変更）',note:'初公開10月24日、12月29日更新。最上位3衣装と正月ウインバリアシオンは12月29日版、その他は11月26日版の記載を参照。'},
  decemberKeale:{name:'KealeSmith｜note',courseId:'2026-12-cm',platform:'note',publishedAt:'2026-11-04',contentAsOf:'2026-11-04',title:'12月チャンミ構想・エース候補',url:'https://note.com/y3_127_uma/n/n48e1e15fba15',scope:'中山2500mの採用候補（日程変更前の記事）',note:'ルドルフ、シュヴァル、クロノ、通常マックの比較。手持ちに基づく考察として扱う。'},
  decemberTrainerK:{name:'トレーナーK｜note',courseId:'2026-12-cm',platform:'note',publishedAt:'2026-11-19',contentAsOf:'2026-11-19',title:'12月チャンミ、花嫁カフェの親完成。',url:'https://note.com/uma_tore/n/n7e6b337074eb',scope:'花嫁カフェ・ルドルフの育成（日程変更前の記事）',note:'花嫁カフェとルドルフをエースにする実際の因子準備を参照。'},
  januaryLab:{name:'ルネ｜ウマ娘ラボ',courseId:'2027-01-cm',platform:'blog',publishedAt:'2026-11-16',contentAsOf:'2026-11-16',title:'デアリングタクトの性能解説',url:'https://umamusumelabo.com/chara_support/daringtact',scope:'実装後・1月チャンミを含む中距離',note:'差し最上位の評価、アーモンドアイとの比較と1月への言及を参照。'},
  januaryKami:{name:'神ゲー攻略｜東京2400mチャンミ',courseId:'2027-01-cm',platform:'site',publishedAt:null,contentAsOf:'2026-12-29',title:'東京芝2400mチャンミのキャラTier',url:'https://kamigame.jp/umamusume/page/450724822557709512.html',scope:'2027年1月・東京芝2400m',note:'12月29日更新。UG・SS+・SS・Sと、12月追加衣装の段階・推奨脚質を参照。'},
  januaryGameWith:{name:'GameWith｜東京2400mチャンミ',courseId:'2027-01-cm',platform:'site',publishedAt:null,contentAsOf:'2026-12-30',title:'東京芝2400mチャンミのおすすめキャラ',url:'https://gamewith.jp/uma-musume/article/show/586061',scope:'2027年1月・東京芝2400m',note:'12月30日更新。星5〜星3の評価を参照。'},
  januaryShionLab:{name:'ルネ｜ウマ娘ラボ（正月シオン）',courseId:'2027-01-cm',platform:'blog',publishedAt:'2026-12-27',contentAsOf:'2026-12-27',title:'正月ウインバリアシオンの性能解説',url:'https://umamusumelabo.com/chara_support/newyear-winvariaton',scope:'中長距離の追込としての性能',note:'固有・進化の評価と結論を参照。コース別の評価は書かれていない。'},
  lateJanuaryShionLab:{name:'ルネ｜ウマ娘ラボ（正月シオン）',courseId:'2026-12-cm',platform:'blog',publishedAt:'2026-12-27',contentAsOf:'2026-12-27',title:'正月ウインバリアシオンの性能解説',url:'https://umamusumelabo.com/chara_support/newyear-winvariaton',scope:'中長距離の追込としての性能',note:'固有・進化の評価と結論を参照。コース別の評価は書かれていない。'},
  januaryRei:{name:'れい｜note',courseId:'2027-01-cm',platform:'note',publishedAt:'2026-11-18',contentAsOf:'2026-11-18',title:'デアリングタクトの実装後評価',url:'https://note.com/umamusume_sui/n/n5f9038876a4d',scope:'中距離差し・今後のチャンミ候補',note:'雪中の松柏を評価し、アーモンドアイも比較対象に挙げる公開部分を参照。'}
};
const evidence = (source, note) => ({ source, note });
const entry = (characterId, costume, tier, styles, reason, caution, opinions, options={}) =>
  ({ characterId, costume, tier, styles, reason, caution, opinions, ...options });

export const COURSE_TIERS = {
  '2026-12-cm':{
    status:'published',
    conditions:{venue:'中山',surface:'芝',distance:2500,runners:9,type:'チャンミ',turn:'右・内',season:'冬',weather:'晴',going:'良',time:'昼'},
    sourceIds:['decemberLab','decemberKami','decemberKeale','decemberTrainerK','lateJanuaryShionLab'],
    editorial:'中山2500m向けのラボ・神ゲー攻略とnote 2名を比較した編集評価。同Tierは順不同。',
    context:'12月31日確認。開催は1月26日〜、コース条件は変更なし。最上位3衣装は12月29日更新の攻略でも同じ評価です。正月ウインバリアシオンを追加しました。',
    disagreement:'ダスカは逃げ牽引、ルドルフとカフェは脚質分布で評価が変わります。各資料の星・SS等は候補の強みと条件からS・A・Bへ整理しています。',
    entries:[
      entry(100903,'駿大祭','S',['逃げ'],'大逃げ牽引を組み合わせる有力な逃げエース。','相方・出遅れ対策・前方維持まで含めて編成。',[evidence('decemberLab','11/14：最上位の逃げ候補'),evidence('decemberKami','12/29：TierSS。出遅れ対策を重視')]),
      entry(107703,'ラーメン','S',['先行'],'自前加速と中盤・終盤の進化を両資料が高く評価。','回復3回の条件を整える。同キャラのクリスマス固有は継承不可。',[evidence('decemberLab','11/14：先行の最有力候補'),evidence('decemberKami','12/29：TierSS、安定性を評価')]),
      entry(101703,'ハロウィン','S',['先行','差し'],'自前加速が強み。noteでも採用の中心に据える候補。','緑7種を準備。神ゲーは先行の安定性を評価。',[evidence('decemberLab','11/14：先行・差しで高評価'),evidence('decemberKami','12/29：TierSS'),evidence('decemberKeale','11/4：採用確定枠'),evidence('decemberTrainerK','11/19：エース枠')]),
      entry(102503,'花嫁','A',['差し'],'回復と進化加速を持つ差しの有力候補。','逃げが多い対面では展開を確認。',[evidence('decemberLab','11/14：差しの有力候補'),evidence('decemberTrainerK','11/19：エースとして親を作成')],{mixed:true}),
      entry(114101,'通常','A',['先行'],'自前進化の回復を含めて持久力を組みやすい。','自身の継承進化は使えないため親の組合せを変更。',[evidence('decemberLab','11/14：先行の候補')],{limitedEvidence:true}),
      entry(100603,'シンデレラグレイ','A',['先行'],'有馬向けの固有性能を評価した候補。','駿大祭での仕上げやすさを含めて比較。',[evidence('decemberLab','11/14：有馬の特効候補')],{limitedEvidence:true}),
      entry(113301,'通常','A',['先行'],'有馬向けの先行候補。noteも安定枠として比較。','固有に必要な追い抜きの展開を確認。',[evidence('decemberLab','11/14：上位に次ぐ先行候補'),evidence('decemberKeale','11/4：安定した先行候補')]),
      entry(108902,'水着','A',['先行'],'進化加速を持つ先行エース候補。','シニア秋の目標が多く、育成日程にも注意。',[evidence('decemberLab','11/14：先行の2番手グループ'),evidence('decemberKeale','11/4：性能を評価、育成日程を留保')]),
      entry(101301,'通常','B',['先行'],'怪物の条件を満たした時の火力をnoteが評価。','先頭との距離に依存するため、逃げの多い対面を確認。',[evidence('decemberKeale','11/4：怪物の条件次第の候補')],{limitedEvidence:true}),
      entry(102403,'ハロウィン','B',['逃げ'],'逃げ構成の追加候補。ダスカとの組合せを検討。','本人のパワーマヤノを使えず、編成と対面に依存。',[evidence('decemberKami','11/26：逃げ候補の比較')],{limitedEvidence:true}),
      entry(111702,'正月','B',['追込'],'第3コーナーと最終コーナーで2回前に出る固有と、終盤始めに確実に前に出る進化を持つ。','自前の加速がないため、継承かサポートで用意する。固有は第3コーナーで中団以降にいることが条件。',[evidence('decemberKami','12/29：追込候補として掲載'),evidence('lateJanuaryShionLab','12/27：中長距離の追込として堅実、突出はしない')])
    ]
  },
  '2027-01-cm':{
    status:'published',
    conditions:{venue:'東京',surface:'芝',distance:2400,runners:9,type:'チャンミ',turn:'左',season:'冬',weather:'晴',going:'良',time:'昼'},
    sourceIds:['januaryKami','januaryGameWith','januaryLab','januaryRei','januaryShionLab'],
    editorial:'東京2400m向けの神ゲー攻略・GameWithと、ラボ・noteの性能評価を比較した編集評価。同Tierは順不同。',
    context:'12月31日確認。1月7日〜の9人立て・晴・良で評価。12月に追加された3衣装（正月ウインバリアシオン・正月ヴィルシーナ・クリスマスエアメサイア）を含みます。',
    disagreement:'Sは神ゲーUG・SS+かつGameWith星5。Aは神ゲーSS以上、または神ゲーSかつGameWith星5。Bは神ゲーSかつGameWith星4の衣装と、12月の追加衣装です。noteの比較はデアリングタクトとアーモンドアイが中心です。',
    entries:[
      entry(112901,'通常','S',['先行'],'中距離で強化される中盤の固有を持つ先行の最上位候補。','本人のスピードサポカを使えないため代替編成で評価。',[evidence('januaryKami','12/29：SS+'),evidence('januaryGameWith','12/30：星5'),evidence('januaryLab','11/16：デアタクとの比較対象'),evidence('januaryRei','11/18：強力な既存の中距離候補')]),
      entry(107501,'通常','S',['差し'],'雪中の松柏の自前加速と固有3回発動を評価。神ゲーでは単独の最上段。','中距離分岐を選択。本人の賢さ・根性サポカは編成不可。',[evidence('januaryKami','12/29：UG（単独の最上段）'),evidence('januaryGameWith','12/30：星5'),evidence('januaryLab','11/16：中距離差しの最上位'),evidence('januaryRei','11/18：中距離分岐を特に高評価')]),
      entry(101703,'ハロウィン','S',['先行','差し'],'終盤に加速する固有を持ち、中央の芝レースで効果が3倍になる。','終盤に中団以前にいることが固有の条件。',[evidence('januaryKami','12/29：SS+'),evidence('januaryGameWith','12/30：星5')]),
      entry(101401,'覚醒','A',['先行'],'2400mで効果が変わる固有を持つ先行候補。','固有は持久力を大きく使う。最終直線で先団かつ余力十分が条件。',[evidence('januaryKami','12/29：SS+'),evidence('januaryGameWith','12/30：星3')],{mixed:true}),
      entry(114101,'通常','A',['先行'],'固有が2000m以上でラストスパートの加速も付く。','自身の継承固有は使えないため親の組合せを変更。',[evidence('januaryKami','12/29：SS'),evidence('januaryGameWith','12/30：星5')]),
      entry(111801,'通常','A',['差し'],'芝の中距離で長く続く中盤速度の固有を持つ。','固有の強化は発動時に中団以降が条件。',[evidence('januaryKami','12/29：SS'),evidence('januaryGameWith','12/30：星5')]),
      entry(114301,'通常','A',['差し'],'中盤始めと最終直線の2回、前に出る固有を持つ差し。','中盤に入る時点で後方にいることが固有の条件。',[evidence('januaryKami','12/29：SS'),evidence('januaryGameWith','12/30：星4')]),
      entry(102003,'水着','A',['逃げ'],'中距離で終盤始めの加速が付く固有を持つ逃げ候補。','出遅れると加速が付かない。',[evidence('januaryKami','12/29：S'),evidence('januaryGameWith','12/30：星5')],{mixed:true}),
      entry(109701,'通常','A',['差し'],'中距離で「衝動」を発動させると、固有が終盤コーナーの加速に変わる。','衝動の発動が前提。',[evidence('januaryKami','12/29：S'),evidence('januaryGameWith','12/30：星5')],{mixed:true}),
      entry(111401,'通常','A',['追込'],'中距離で強化される中間地点の固有と、最終コーナー加速を持つ追込。','中間地点で中団以降にいることが固有の条件。',[evidence('januaryKami','12/29：S'),evidence('januaryGameWith','12/30：星5')],{mixed:true}),
      entry(111501,'通常','A',['追込'],'残り1000mから前に出続ける固有と、ラストスパートの加速を持つ追込。','固有の強化には全ての基礎能力が必要。',[evidence('januaryKami','12/29：S'),evidence('januaryGameWith','12/30：星5')],{mixed:true}),
      entry(100101,'通常','B',['先行','差し'],'終盤に追い抜いて中団以前につけると、速度と加速を上げ続ける固有を持つ。東京2400mで強化される進化もある。','固有は追い抜きの展開に左右される。',[evidence('januaryKami','12/29：S'),evidence('januaryGameWith','12/30：星4')]),
      entry(113301,'通常','B',['先行'],'2000〜2500mの終盤始めで加速する進化と、中距離で効果時間が2倍になる固有を持つ。','固有の強化は先行・芝が条件。',[evidence('januaryKami','12/29：S'),evidence('januaryGameWith','12/30：星4')]),
      entry(114401,'通常','B',['先行'],'序盤・中盤の競り合いで前に出る固有と、第3コーナーの速度・加速の進化を持つ。','固有と進化は前方にいることが条件。',[evidence('januaryKami','12/29：S'),evidence('januaryGameWith','12/30：星4')]),
      entry(111601,'通常','B',['先行'],'終盤始めの加速の進化と、2400mで強化される終盤前の速度の進化を持つ。','固有の終盤の速度は、最終直線で先団にいることが条件。',[evidence('januaryKami','12/29：S'),evidence('januaryGameWith','12/30：星4')]),
      entry(108802,'水着','B',['差し'],'中盤始めに追い抜くと大きく前に出る固有を持つ差し。中距離で効果が増える。','固有は中盤始めの追い抜きが条件。',[evidence('januaryKami','12/29：S'),evidence('januaryGameWith','12/30：星4')]),
      entry(113501,'通常','B',['差し'],'後半の速度に、2000m以上でラストスパートの加速が加わる固有を持つ。','自身の継承固有は使えないため親の組合せを変更。',[evidence('januaryKami','12/29：S'),evidence('januaryGameWith','12/30：星4')]),
      entry(111102,'クリスマス','B',['差し'],'順位を問わない終盤の加速の進化を持つ。12月の追加衣装。','固有は中盤に追い抜かれる展開が条件で、発動が安定しない。',[evidence('januaryKami','12/29：S')],{limitedEvidence:true}),
      entry(111702,'正月','B',['追込'],'第3コーナーと最終コーナーで2回前に出る固有を持つ。発動位置次第で終盤への接続も狙える。12月の追加衣装。','中盤の速度と自前の加速が足りないため、継承・サポートで補う。コーナーで大外に回されやすい。',[evidence('januaryKami','12/29：A'),evidence('januaryGameWith','12/30：星4'),evidence('januaryShionLab','12/27：中長距離の追込として堅実、突出はしない')]),
      entry(109002,'正月','B',['逃げ'],'中盤と最終盤に働く固有と、終盤始めの速度の進化を持つ。12月の追加衣装。','固有は詰め寄られることが条件のため、単独の逃げには向かない。',[evidence('januaryKami','12/29：A')],{limitedEvidence:true})
    ]
  }
};

export function getCourseTier(course) {
  const board=COURSE_TIERS[course?.id];
  if(!course?.confirmed||!board)return null;
  return Object.entries(board.conditions).every(([key,value])=>course[key]===value)?board:null;
}
