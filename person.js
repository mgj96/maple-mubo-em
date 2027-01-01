// 넥슨 Open API 응답을 화면에서 쓰는 모양으로 줄인다. build.mjs와 명단의 닉네임 조회가 같이 쓴다.
const trim = (equipment) => (equipment ?? []).map((i) => ({
  slot: i.item_equipment_slot,
  name: i.item_name,
  icon: i.item_icon,
  star: +i.starforce || 0,
  scroll: +i.scroll_upgrade || 0,
  total: i.item_total_option,
  add: i.item_add_option,
  base: { level: i.item_base_option.base_equipment_level, attack: +i.item_base_option.attack_power, magic: +i.item_base_option.magic_power },
  soul: i.soul_option,
  grade: i.potential_option_grade,
  pot: [i.potential_option_1, i.potential_option_2, i.potential_option_3].filter(Boolean),
  addGrade: i.additional_potential_option_grade,
  addPot: [i.additional_potential_option_1, i.additional_potential_option_2, i.additional_potential_option_3].filter(Boolean),
}));

export const toPerson = (name, { basic, stat, gear, hyper, ability }) => ({
  name,
  job: basic.character_class,
  level: basic.character_level,
  world: basic.world_name,
  guild: basic.character_guild_name,
  image: basic.character_image,
  stat: Object.fromEntries(stat.final_stat.map((s) => [s.stat_name, +s.stat_value])),
  now: trim(gear.item_equipment),
  presetNo: gear.preset_no,
  presets: [1, 2, 3].map((n) => trim(gear[`item_equipment_preset_${n}`])),
  hyper: { no: +hyper.use_preset_no, presets: [1, 2, 3].map((n) => (hyper[`hyper_stat_preset_${n}`] ?? []).map((h) => h.stat_increase).filter(Boolean)) },
  ability: { no: ability.preset_no, presets: [1, 2, 3].map((n) => (ability[`ability_preset_${n}`]?.ability_info ?? []).map((a) => a.ability_value)) },
});
