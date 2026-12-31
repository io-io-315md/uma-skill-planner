// 公開攻略・金スキル条件を照合した初期案。育成性能の実測順位ではない。
export const MAIN_DECK_GUIDE={
  revision:'2026-12-31.1',verifiedAt:'2026-12-31',scenario:'駿大祭',fixedSupportId:30323,
  sources:{
    januaryKamiDeck:{name:'神ゲー攻略｜東京2400mの脚質別サポカ編成',url:'https://kamigame.jp/umamusume/page/450724822557709512.html',kind:'2026年12月29日更新・当該開催の編成例'},
    januaryGameWithDeck:{name:'GameWith｜東京2400mの脚質別サポカ編成',url:'https://gamewith.jp/uma-musume/article/show/586061',kind:'2026年12月30日更新・当該開催の編成例'},
    lateJanuaryKamiDeck:{name:'神ゲー攻略｜中山2500mの脚質別サポカ編成',url:'https://kamigame.jp/umamusume/page/445903465747611299.html',kind:'2026年12月29日更新・当該開催の編成例'},
    brightData:{name:'GameTora｜賢さブライトのスキルとイベント',url:'https://gametora.com/ja/umamusume/supports/30330-mejiro-bright',kind:'2026年12月31日照合・日本版データ'},
    aceData:{name:'GameTora｜スタミナエースのスキルとイベント',url:'https://gametora.com/ja/umamusume/supports/30329-katsuragi-ace',kind:'2026年12月31日照合・日本版データ'},
    scenarioOfficial:{name:'Cygames｜駿大祭シナリオ公開',url:'https://umamusume.jp/news/detail?id=3516',kind:'2026年10月26日・公式発表'},
    shuntaisaiDecks:{name:'ルネ｜駿大祭・5種類のサポカ編成',url:'https://umamusumelabo.com/ikusei/syuntaisai-syoniti',kind:'2026年10月26日・実装後の育成例'},
    mayanoLab:{name:'ルネ｜パワーマヤノの金スキル3択と性能',url:'https://umamusumelabo.com/chara_support/ssr-mayano-power',kind:'2026年10月25日・公開性能の解説'},
    mayanoNote:{name:'れい｜パワーマヤノ・距離ごとの金スキル択',url:'https://note.com/umamusume_sui/n/ne9c02b44875e',kind:'2026年10月26日・noteの公開部分'},
    scenarioNote:{name:'Neko長明｜駿大祭の攻略・実装2日目',url:'https://note.com/neko_chomei/n/n4717cbd2f79c',kind:'2026年10月27日・noteの公開部分'},
    mayanoData:{name:'GameTora｜パワーマヤノ・スキルとイベント',url:'https://gametora.com/ja/umamusume/supports/30322-mayano-top-gun',kind:'2026年10月28日照合・日本版データ'},
    azumaData:{name:'GameTora｜SSR吾妻・スキルとイベント',url:'https://gametora.com/ja/umamusume/supports/30323-azuma',kind:'2026年11月26日照合・日本版データ'},
    decemberDeckNote:{name:'KealeSmith｜12月用の本育成と因子設計',url:'https://note.com/y3_127_uma/n/ne8ba83c96bee',kind:'2026年11月23日・noteの公開部分'},
    noReasonData:{name:'GameTora｜ノーリーズン・金2種と所持ヒント',url:'https://gametora.com/ja/umamusume/supports/30324-no-reason',kind:'2026年11月26日照合・日本版データ'},
    daringDeckNote:{name:'れい｜デアリングタクトと差し用サポート',url:'https://note.com/umamusume_sui/n/n5f9038876a4d',kind:'2026年11月18日・noteの公開部分'}
  },
  policy:'スピード2・スタミナ1・パワー1・賢さ1・友人1の5種類。1月の2開催は12月末の攻略2件の編成例を起点にする。芝の賢さ枠は芝直線・芝コーナーを持つブライト、中距離の逃げ・先行のスタミナ枠はエースを優先し、足りない主加速があれば対応するカードへ入れ替える。距離に合うイベント択だけを選ぶ。',
  defaults:{'逃げ':[30302,30298,30307,30322,30289],'先行':[30302,30311,30304,30322,30289],'差し':[30302,30317,30304,30297,30289],'追込':[30302,30312,30278,30321,30289]},
  pools:{speed:[30302,30311,30317,30312,30298,30275,30242,30282,30272,30326],stamina:[30304,30324,30329,30307,30281,30278,30279,30303],power:[30322,30297,30321,30277,30283,30256,30287],wit:[30289,30330,30319,30320,30306,30248,30288]},
  events:[
    {courseId:'2026-12-cm',distance:2500,surface:'芝',venue:'中山',sourceIds:['lateJanuaryKamiDeck','brightData','decemberDeckNote','mayanoData','azumaData','december','decemberNote'],decks:{'逃げ':[30302,30298,30307,30322,30330],'先行':[30302,30275,30304,30322,30330],'差し':[30302,30317,30304,30322,30330],'追込':[30302,30312,30304,30322,30330]}},
    {courseId:'2027-01-cm',distance:2400,surface:'芝',venue:'東京',sourceIds:['januaryKamiDeck','januaryGameWithDeck','brightData','aceData','mayanoData','azumaData','january'],decks:{'逃げ':[30282,30298,30329,30322,30330],'先行':[30282,30311,30329,30322,30330],'差し':[30282,30317,30304,30322,30330],'追込':[30282,30312,30304,30322,30330]}}
  ]
};
