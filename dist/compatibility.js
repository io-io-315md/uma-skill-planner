// 相性値＝素の相性（親子2・親同士1・子親祖4の計7項目）＋共通GⅠボーナス（5組×3）。
// 素の相性はGameToraのゲームDB（succession_relation / succession_relation_member）から、
// 全員が所属する相性グループのポイントを合計して求める。
export const ABILITY_BONUS_PER_HORSE=10;
export const DEFAULT_TARGET=500;
export const COMPATIBILITY_ITEMS=[
  {key:'p1',label:'本育成 × 親1',nodes:[0]},
  {key:'p2',label:'本育成 × 親2',nodes:[1]},
  {key:'parents',label:'親1 × 親2',nodes:[0,1],withoutChild:true},
  {key:'g1',label:'本育成 × 親1 × 祖父母1',nodes:[0,2]},
  {key:'g2',label:'本育成 × 親1 × 祖父母2',nodes:[0,3]},
  {key:'g3',label:'本育成 × 親2 × 祖父母3',nodes:[1,4]},
  {key:'g4',label:'本育成 × 親2 × 祖父母4',nodes:[1,5]}
];
export const COMPATIBILITY_SOURCES=[
  {name:'GameTora：相性グループのゲームDB',url:'https://gametora.com/data/manifests/umamusume.json'},
  {name:'U-tools：相性値とGⅠボーナスの計算',url:'https://xn--gck1f423k.xn--1bvt37a.tools/announcements/5'},
  {name:'公式：相性ボーナス詳細の表示',url:'https://umamusume.jp/news/detail/?id=3395'}
];

export function createRelationIndex(data){
  if(!data?.points||!data?.members)return null;
  const members=new Map(Object.entries(data.members).map(([id,types])=>[Number(id),new Set(types)]));
  const points=new Map(Object.entries(data.points).map(([type,point])=>[Number(type),point]));
  return {members,points,verifiedAt:data.verifiedAt,sources:data.sources};
}

// characterIds: キャラID（衣装違いは同じ）。全員が所属するグループのポイント合計。
export function relationPoints(index,...characterIds){
  if(!index||characterIds.some(id=>!id))return null;
  const sets=characterIds.map(id=>index.members.get(id));
  if(sets.some(set=>!set))return null;
  const [first,...rest]=sets;
  let total=0;
  for(const type of first)if(rest.every(set=>set.has(type)))total+=index.points.get(type)??0;
  return total;
}

export const compatibilityMark=value=>value>=151?'◎':value>=51?'○':'△';

// nodeCharacterIds: 親1・親2・祖父母1〜4のキャラID。g1: race-planner.commonG1Bonusの結果。
export function compatibilityBreakdown(index,childCharacterId,nodeCharacterIds,g1=null,{ability=true,target=DEFAULT_TARGET}={}){
  const items=COMPATIBILITY_ITEMS.map(item=>{
    const ids=item.nodes.map(i=>nodeCharacterIds[i]);
    const value=relationPoints(index,...(item.withoutChild?ids:[childCharacterId,...ids]));
    return {...item,value};
  });
  const base=items.reduce((n,item)=>n+(item.value??0),0);
  const g1Total=g1?.total??0;
  const filled=nodeCharacterIds.filter(Boolean).length;
  const abilityValue=ability?filled*ABILITY_BONUS_PER_HORSE:0;
  const beforeAbility=base+g1Total,total=beforeAbility+abilityValue;
  const goal=Number.isFinite(target)&&target>0?target:null;
  const shortfall=goal===null?null:Math.max(0,goal-total);
  return {
    available:!!index&&items.every(item=>item.value!==null),
    items,base,g1:g1Total,g1Pairs:g1?.pairs??[],ability:abilityValue,abilityEnabled:ability,
    beforeAbility,total,mark:compatibilityMark(beforeAbility),target:goal,shortfall,
    // 共通GⅠは1組につき1種類+3。6人全員で同じGⅠを1つ増やすと5組で+15。
    shortfallAllWins:shortfall===null?null:Math.ceil(shortfall/15)
  };
}

// 指定ノードを候補キャラに置き換えた場合の素の相性の増減（GⅠボーナスは除く）。
export function candidateBaseValue(index,childCharacterId,nodeCharacterIds,node,candidateCharacterId){
  const ids=[...nodeCharacterIds];ids[node]=candidateCharacterId;
  return compatibilityBreakdown(index,childCharacterId,ids,null,{ability:false,target:null}).base;
}
