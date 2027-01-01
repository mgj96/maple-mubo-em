const wait=()=>new Promise(d=>setTimeout(d,250));let n=0;
async function api(path,params){await wait();n++;const r=await fetch(`https://open.api.nexon.com/maplestory/v1/${path}?${new URLSearchParams(params)}`,{headers:{'x-nxopen-api-key':process.env.NEXON_API_KEY}});return r.ok?r.json():{err:r.status+(await r.text())}}
const day=(k)=>new Date(Date.now()+(9-24*k)*3600e3).toISOString().slice(0,10);
const now={넌대체왜:2,든늑:2,머하냐진짜아:2,저거나잖아:2,차춤죽:1,곱슬죠아:0,쉐꽹:0,기린흑전사:0};
const out=(...a)=>console.log('@@',JSON.stringify(a));
const eq=(g)=>(g??[]).map(i=>[i.item_equipment_slot,i.item_name,i.starforce,Object.fromEntries(Object.entries(i.item_total_option??{}).filter(([k,v])=>+v&&!/armor$|speed|jump|max_mp|level/.test(k)||k=='ignore_monster_armor'&&+v)),[i.potential_option_1,i.potential_option_2,i.potential_option_3,i.additional_potential_option_1,i.additional_potential_option_2,i.additional_potential_option_3,i.soul_option].filter(Boolean)]);
const st=(s)=>Object.fromEntries((s.final_stat??[]).map(x=>[x.stat_name,+x.stat_value]).filter(x=>/^(STR|DEX|INT|LUK|HP|공격력|마력|데미지|보스 몬스터 데미지|방어율 무시|크리티컬 확률|크리티컬 데미지|전투력|최종 데미지|아케인포스|어센틱포스)$/.test(x[0])));
const seen={};
for(const [name,no] of Object.entries(now)){const {ocid}=await api('id',{character_name:name});
 const s=await api('character/set-effect',{ocid});
 out('set',name,(s.set_effect??[]).map(x=>[x.set_name,x.total_set_count]));
 for(const x of s.set_effect??[])if(!seen[x.set_name]){seen[x.set_name]=1;out('full',x.set_name,(x.set_option_full??[]).map(o=>[o.set_count,o.set_option]))}
 if(!no)continue;
 for(let k=1;k<=5;k++){const g=await api('character/item-equipment',{ocid,date:day(k)});
  if(g.err){out('err',name,day(k),g.err);continue}
  if(g.preset_no!==no){const a=await api('character/stat',{ocid,date:day(k)});const t=await api('character/set-effect',{ocid,date:day(k)});
   out('past',name,day(k),g.preset_no,st(a),(t.set_effect??[]).map(x=>[x.set_name,x.total_set_count]));out('pastgear',name,eq(g.item_equipment));
   for(const x of t.set_effect??[])if(!seen[x.set_name]){seen[x.set_name]=1;out('full',x.set_name,(x.set_option_full??[]).map(o=>[o.set_count,o.set_option]))}
   break}
  else out('same',name,day(k))}
 const a=await api('character/stat',{ocid});const g=await api('character/item-equipment',{ocid});
 out('now',name,g.preset_no,st(a));out('nowgear',name,eq(g.item_equipment));
}
out('calls',n);
