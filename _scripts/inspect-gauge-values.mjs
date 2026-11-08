async function inspect(id) {
  const r = await fetch(`https://wuther.in/zh/monster/${id}/`, { signal: AbortSignal.timeout(30000) });
  const html = await r.text();
  const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  console.log('\n## monster', id);
  for (const key of ['WeaknessBuildUpMax', 'ToughMax', 'HardnessMax', 'ToughRecover', 'HardnessRecover', 'WeakTime', 'BreakWeaknessRatio', 'SkillToughRatio', 'ToughReduce', 'HardnessReduce']) {
    const i = un.indexOf('"' + key + '"');
    if (i >= 0) console.log(key, '=>', un.slice(i, i + 120).replace(/\s+/g, ' '));
    else console.log(key, '=> not found');
  }
}

for (const id of ['320000280', '320000040', '320000240', '330000070']) {
  await inspect(id);
}
