async function api(path,params){await new Promise(d=>setTimeout(d,250));const r=await fetch(`https://open.api.nexon.com/maplestory/v1/${path}?${new URLSearchParams(params)}`,{headers:{'x-nxopen-api-key':process.env.NEXON_API_KEY}});return r.ok?r.json():{err:r.status}}
for(const name of ['넌대체왜','든늑','머하냐진짜아','곱슬죠아','저거나잖아','기린흑전사','차춤죽','쉐꽹']){const {ocid}=await api('id',{character_name:name});
 const h=await api('character/hyper-stat',{ocid}),a=await api('character/ability',{ocid});
 console.log('@@'+JSON.stringify([name,+h.use_preset_no,[1,2,3].map(n=>(h['hyper_stat_preset_'+n]??[]).filter(x=>x.stat_level).map(x=>x.stat_type+'|'+x.stat_increase)),a.preset_no,[1,2,3].map(n=>(a['ability_preset_'+n]?.ability_info??[]).map(x=>x.ability_value))]))}
