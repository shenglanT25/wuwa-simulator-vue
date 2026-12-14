// 在原版工厂内读取当前生效的配装，词条选项直接来自原版数据。
export const echoLoadoutSource = String.raw`
    function echoOptions() {
      return {
        count: ECHO_SLOT_COUNT, maxCost: ECHO_STAR_MAX, maxSubs: 5,
        stars: STAR_OPTIONS.map(cost => ({ cost, mains: mainPoolOf(cost), second: secondMainOf(cost) })),
        subTiers: SUB_TIERS.map(({ n }, i) => ({ value: i + 1, label: n })),
        subs: ECHO_SUB.map(({ k }) => ({ key: k,
          tiers: Array.from({ length: subTierCount(k) }, (_, i) => ({ value: i + 1, label: subTierLabel(k, i + 1) })),
          inherited: SUB_TIERS.map((_, i) => subValue(k, i + 1)),
          flat: k === '攻击固定' || k === '生命固定' || k === '防御固定'
        }))
      };
    }
    function equipmentPanel(key) {
      const base = CHARS[key];
      const elem = base.elem;
      const config = echoCfg(key);
      const top = weaponResoBuffs().filter(buff => buff.owner === key && buff.id.startsWith('wp:' + key + ':top:'));
      const bonus = (zone, matches = () => true) => top.reduce((sum, buff) =>
        buff.zone === zone && matches(buff) ? sum + buff.value : sum, 0);
      const echo = echoBonus(key, elem);
      const brk = brkOf(key);
      const whiteAtk = whiteAtkOf(key);
      // echoBonus 已经含武器副属性，顶层谐振只加一次。轴内触发与队友技能另行结算。
      const types = ['普攻', '重击', '共鸣技能', '共鸣解放', '声骸', '变奏', '延奏'];
      const skill = Object.fromEntries(types.map(type => [type,
        bonus('skill', buff => !buff.skillTypes || buff.skillTypes.includes(type)) + echoBonus(key, elem, type).skill
      ]));
      const crit = base.crit + (bonus('crit') + echo.crit + brk.crit);
      const matchingElem = buff => !buff.elemType || ['ALL', '全属性', elem].includes(buff.elemType);
      return {
        atk: whiteAtk * (1 + (bonus('atk') + echo.atkPct + brk.atk)) + echo.fixAtk,
        whiteAtk, life: (base.life + echo.flatLife) * (1 + echo.lifePct + (bonus('hpPct') + brk.life)),
        fixedDef: echo.fixDef || 0,
        def: (base.def + (echo.fixDef || 0)) * (1 + echo.defPct + (bonus('defPct') + brk.def)),
        crit, effectiveCrit: Math.min(1, crit), cdm: base.cdm + (bonus('cdm') + echo.cdm + brk.cdm),
        elem, elemBonus: bonus('elem', matchingElem) + echo.elem + (elem === brk.elemType ? brk.elem : 0),
        skill, er: panelEROf(key, top), hb: Number(config.harmBoost ?? 10),
        // v586：4C 主词条「治疗加成」—— Wu 2026-12-04 21:46 裁定「做展示即可」，**不乘治疗量、不进任何乘区**；
        //   这里只把原版 'echoBonus().healPct' 透出给面板显示（原版常驻摘要同口径）。
        healBonus: echo.healPct
      };
    }
    function echoLoadoutView(input, key) {
      const config = echoCfg(key);
      const override = input.loadout?.[key];
      const card = input.cardPanels?.[key];
      return {
        slots: cfgSlots(config), subTier: config.subTier || SUB_DEFAULT_TIER,
        fixedAtk: !!config.fixedAtk, echo4c: !!config.echo4c,
        mode: modeOfChr(key), modes: CHAR_MODES[chrCN(key)] || [],
        baseSource: card?.live ? '原版实时配装' : card ? '导入轴卡' : input.presetId ? '预设配装' : '角色默认',
        customized: ['slots', 'subTier', 'fixedAtk', 'echo4c', 'mode'].some(field => Object.hasOwn(override ?? {}, field)),
        panel: equipmentPanel(key)
      };
    }
`;
