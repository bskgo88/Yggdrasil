/* src/system.js */
import { Assets } from './assets.js';
import { Shop } from './core.js'; 

export class Upgrades {
    constructor(game, rerollCount = 0, banishCount = 0) {
        this.game = game; 
        this.rerollCount = rerollCount; 
        this.banishCount = banishCount; 
        this.banishedIds = []; 
        this.acquired = {};
        
        this.list = [
            { 
                id: 'multishot', category: 'combat', icon: Assets.iconMultishot, title: '멀티샷', maxLv: 10,
                description: '화살 발사 수 증가', 
                subText: '레벨에 따라 발사 수와 추가 화살의 데미지가 증가합니다.',
                bonusDesc: (lv) => {
                    const count = this.getMultishotCount(lv);
                    const dmg = Math.round(this.getMultishotDmg(lv) * 100);
                    return `추가 발사 +${count} / 추가 화살 데미지 ${dmg}%`;
                },
                lore: "고대 엘프들은 바람을 갈라 동시에 여러 표적을 꿰뚫었다고 전해집니다.",
                apply: (g) => {
                    const lv = this.acquired['multishot'] || 0;
                    g.bow.updateMultishot(lv);
                }
            },
            { 
                id: 'bounce', category: 'utility', icon: Assets.iconBounce, title: '도탄', maxLv: 10,
                description: '화살이 적을 맞춘 후 튕깁니다', 
                subText: '레벨에 따라 튕기는 횟수가 늘어나고 데미지 감소율이 줄어듭니다.',
                bonusDesc: (lv) => {
                    const count = this.getBounceCount(lv);
                    const reduction = 100 - Math.round(this.getBounceFactor(lv) * 100);
                    return `도탄 +${count}회 / 튕길 때 데미지 -${reduction}%`;
                },
                lore: "마법이 깃든 화살은 스스로 다음 목표를 찾아 날아갑니다.",
                apply: (g) => {
                    const lv = this.acquired['bounce'] || 0;
                    g.bow.updateBounce(lv);
                }
            },
            { 
                id: 'rapidfire', category: 'combat', icon: Assets.iconRapid, title: '속사', maxLv: 20,
                description: '공격 속도 +10%', 
                subText: null,
                bonusDesc: (lv) => `공격 속도 +${Math.round(lv * 10)}%`,
                lore: "바람의 정령 실피드가 당신의 손끝에 깃들어 활시위를 당기는 속도를 잊게 만듭니다.",
                apply: (g) => { 
                    g.player.stats.attackSpeedBonus = (g.player.stats.attackSpeedBonus || 0) + 0.1; 
                    g.bow.updateStats(g.player.stats); 
                } 
            },
            { 
                id: 'damage', category: 'combat', icon: Assets.iconStrength, title: '근력 강화', maxLv: 10,
                description: '공격력 +10%', 
                subText: null,
                bonusDesc: (lv) => `공격력 +${Math.round(lv * 10)}%`, 
                lore: "숲의 곰 정령이 당신의 팔에 야생의 힘을 불어넣어, 화살 하나하나가 묵직한 타격이 됩니다.",
                apply: (g) => { 
                    g.player.stats.damageBonus = (g.player.stats.damageBonus || 0) + 0.10; 
                    g.bow.updateStats(g.player.stats); 
                } 
            },
            { 
                id: 'damage_flat', category: 'combat', icon: Assets.iconString, title: '활시위 강화', maxLv: 20,
                description: '기본 공격력 +1', 
                subText: null,
                bonusDesc: (lv) => `기본 공격력 +${lv}`, 
                lore: "장인의 손길로 다듬어진 활시위는 팽팽한 긴장감 속에 치명적인 위력을 품고 있습니다.",
                apply: (g) => { 
                    g.player.stats.damageFlat = (g.player.stats.damageFlat || 0) + 1; 
                    g.bow.updateStats(g.player.stats); 
                } 
            },
            { 
                id: 'crit_rate', category: 'combat', icon: Assets.iconCritRate, title: '정밀 타격', maxLv: 15,
                description: '치명타 확률 +3%', 
                subText: null,
                bonusDesc: (lv) => `치명타 확률 +${Math.round(lv * 3)}%`, 
                lore: "매의 눈으로 적의 빈틈을 포착합니다. 아주 작은 틈새라도 놓치지 않습니다.",
                apply: (g) => g.player.stats.critChance = (g.player.stats.critChance || 0) + 0.03 
            },
            { 
                id: 'crit_dmg', category: 'combat', icon: Assets.iconCritDmg, title: '치명적 일격', maxLv: 20,
                description: '치명타 피해 +10%', 
                subText: null,
                bonusDesc: (lv) => `치명타 피해 +${Math.round(lv * 10)}%`, 
                lore: "급소를 꿰뚫는 일격은 맹수의 송곳니처럼 깊고 치명적인 상처를 남깁니다.",
                apply: (g) => g.player.stats.critDamage = (g.player.stats.critDamage || 1.25) + 0.10
            },
            { 
                id: 'range_up', category: 'combat', icon: Assets.iconRange, title: '정밀 조준', maxLv: 10,
                description: '사거리 +10', 
                subText: null,
                bonusDesc: (lv) => `사거리 +${lv * 10}`, 
                lore: "더 멀리, 더 정확하게. 숲의 파수꾼은 시야가 닿는 모든 곳을 지배합니다.",
                apply: (g) => { 
                    g.player.stats.rangeCardAdd = (g.player.stats.rangeCardAdd || 0) + 10; 
                    g.bow.updateStats(g.player.stats); 
                } 
            },
            { 
                id: 'speed', category: 'utility', icon: Assets.iconSpeed, title: '신속', maxLv: 10,
                description: '이동 속도 +10%', 
                subText: null,
                bonusDesc: (lv) => `이동 속도 +${Math.round(lv * 10)}%`, 
                lore: "숲의 그림자보다 빠르게, 바람보다 가볍게. 당신의 발걸음은 누구도 쫓을 수 없습니다.",
                apply: (g) => {
                    g.player.stats.speedBonus = (g.player.stats.speedBonus || 0) + 0.10;
                    g.player.speed = 220 * (1 + g.player.stats.speedBonus);
                } 
            },
            {
                id: 'meditation', category: 'survival', icon: Assets.iconMeditation, title: '명상', maxLv: 10,
                description: '초당 체력 회복 +0.2',
                subText: null,
                bonusDesc: (lv) => `초당 회복 +${(lv * 0.2).toFixed(1)}`,
                lore: "세계수의 뿌리 곁에서 잠시 눈을 감으면, 잊혀진 생명력이 대지로부터 차오릅니다.",
                apply: (g) => g.player.stats.hpRegen = (g.player.stats.hpRegen || 0) + 0.2
            },
            {
                id: 'magnet', category: 'utility', icon: Assets.iconMagnet, title: '흡수', maxLv: 10,
                description: '아이템 획득 범위 +10%',
                subText: null,
                bonusDesc: (lv) => `획득 범위 +${Math.round(lv * 10)}%`,
                lore: "자연의 모든 것이 당신에게 끌립니다. 떨어진 씨앗들이 마치 살아있는 듯 당신을 향해 굴러옵니다.",
                apply: (g) => g.player.stats.magnetMult = (g.player.stats.magnetMult || 1) + 0.1
            },
            {
                id: 'max_hp', category: 'survival', icon: Assets.iconLife, title: '생명', maxLv: 10,
                description: '최대 체력 +10',
                subText: '증가한 체력은 즉시 회복됩니다.',
                bonusDesc: (lv) => `최대 체력 +${lv * 10}`,
                lore: "이그드라실의 수액을 머금은 당신의 육체는 거목처럼 단단하고 끈질긴 생명력을 얻습니다.",
                apply: (g) => {
                    g.player.stats.hpAdd = (g.player.stats.hpAdd || 0) + 10;
                    const oldMax = g.player.maxHp;
                    g.player.maxHp = (100 + g.player.stats.hpAdd) * g.player.stats.hpMult;
                    g.player.hp += (g.player.maxHp - oldMax); 
                    g.player.updateHpUi();
                }
            },
            {
                id: 'reduce_dmg', category: 'survival', icon: Assets.iconShield, title: '강철 육체', maxLv: 10,
                description: '피해 감소 +3%',
                subText: '적의 공격을 더 효율적으로 방어합니다.',
                bonusDesc: (lv) => `피해 감소 +${lv * 3}%`,
                lore: "수많은 상처가 아물며 피부는 강철처럼 단단해졌습니다. 이제 어떤 공격도 두렵지 않습니다.",
                apply: (g) => {
                    g.player.stats.damageReduction = (g.player.stats.damageReduction || 0) + 0.03;
                }
            },
            {
                id: 'trans_weapon', category: 'combat', icon: Assets.iconStrength,
                title: '초월 무기', maxLv: 9999, isInfinite: true,
                description: '공격력 +1% (무한 성장)',
                bonusDesc: (lv) => `공격력 +${lv}%`,
                subText: '한계를 돌파하여 공격력을 강화합니다.',
                lore: "신화 속 영웅들은 끝없는 수련으로 신의 경지에 도달했습니다.",
                apply: (g) => {
                    g.player.stats.damageBonus = (g.player.stats.damageBonus || 0) + 0.01;
                    g.bow.updateStats(g.player.stats);
                }
            },
            {
                id: 'trans_life', category: 'survival', icon: Assets.iconLife,
                title: '초월 생명', maxLv: 9999, isInfinite: true,
                description: '최대 체력 +2 (무한 성장)',
                bonusDesc: (lv) => `최대 체력 +${lv * 2}`,
                subText: '생명의 그릇을 영구적으로 넓힙니다.',
                lore: "육체의 한계를 넘어선 생명력이 당신을 감쌉니다.",
                apply: (g) => {
                    g.player.stats.hpAdd = (g.player.stats.hpAdd || 0) + 2;
                    const oldMax = g.player.maxHp;
                    g.player.maxHp = (100 + g.player.stats.hpAdd) * g.player.stats.hpMult;
                    g.player.hp += (g.player.maxHp - oldMax);
                    g.player.updateHpUi();
                }
            },
            {
                id: 'heal_reward', category: 'survival', icon: Assets.potionMedium, 
                title: '체력 회복', maxLv: 9999, isInfinite: true,
                description: `즉시 최대 HP의 35% 회복`, 
                bonusDesc: () => `HP 35% 회복`,
                subText: '지친 몸을 달래줍니다.',
                lore: "달콤한 휴식은 내일을 위한 준비입니다.",
                apply: (g) => {
                    const healAmount = Math.floor(g.player.maxHp * 0.35);
                    g.player.hp = Math.min(g.player.maxHp, g.player.hp + healAmount);
                    g.player.updateHpUi();
                    g.textPool.get().reset(g.player.x, g.player.y - 30, `+${healAmount} HP`, '#ff5555', 1.0);
                }
            }, 

            // [신규] 히카리 바람살 / 폭풍바람살 트리
            {
                id: 'wind_arrow', category: 'combat', icon: Assets.iconWindArrow, title: '바람살', maxLv: 20,
                description: '전방으로 관통하는 거대 돌풍 발사',
                subText: '사거리(기본+100) 안에 있는 적을 관통하는 바람살을 날립니다.',
                bonusDesc: (lv) => `피해량 ${100 + lv * 15}%`,
                lore: "강력한 돌풍이 적진을 무자비하게 가르고 지나갑니다.",
                apply: (g) => { g.player.stats.windArrowLv = (g.player.stats.windArrowLv || 0) + 1; }
            },
            {
                id: 'storm_arrow', category: 'combat', icon: Assets.iconStormArrow, title: '폭풍바람살', maxLv: 20,
                description: '바람살 3회마다 4방향 폭풍 발사',
                subText: '바람살이 2번 발사된 후, 사방으로 강력한 폭풍을 발사합니다.',
                bonusDesc: (lv) => `폭풍 피해량 ${400 + lv * 10}%`,
                lore: "태풍의 눈에서 뻗어나오는 파괴적인 바람이 모든 것을 집어삼킵니다.",
                apply: (g) => { g.player.stats.stormArrowLv = (g.player.stats.stormArrowLv || 0) + 1; }
            },

            // ==========================================
            // [신규] 1차 각성 (축복/생존 탭)
            { id: 'awk1_1', category: 'survival', icon: Assets.iconStarYellow, title: '1차 각성: 균형', maxLv: 1, isSpecial: true, description: '공격력 +5, 치확 +3%, 치피 +0.2', bonusDesc: () => '공격력/치확/치피 증가', lore: "새로운 힘이 눈을 뜹니다.", apply: (g) => { g.player.awaken1 = true; g.player.stats.damageFlat = (g.player.stats.damageFlat || 0) + 5; g.player.stats.critChance = (g.player.stats.critChance || 0) + 0.03; g.player.stats.critDamage = (g.player.stats.critDamage || 1.25) + 0.2; g.bow.updateStats(g.player.stats); this.playAwakenEffect(1); } },
            { id: 'awk1_2', category: 'survival', icon: Assets.iconStarYellow, title: '1차 각성: 맹공', maxLv: 1, isSpecial: true, description: '공속 +20%, 치확 +3%, 치피 +0.2', bonusDesc: () => '공속/치확/치피 증가', lore: "빠르고 치명적인 일격.", apply: (g) => { g.player.awaken1 = true; g.player.stats.attackSpeedBonus = (g.player.stats.attackSpeedBonus || 0) + 0.2; g.player.stats.critChance = (g.player.stats.critChance || 0) + 0.03; g.player.stats.critDamage = (g.player.stats.critDamage || 1.25) + 0.2; g.bow.updateStats(g.player.stats); this.playAwakenEffect(1); } },
            { id: 'awk1_3', category: 'survival', icon: Assets.iconStarYellow, title: '1차 각성: 질풍', maxLv: 1, isSpecial: true, description: '공격력 +5, 공속 +20%, 이속 +20%', bonusDesc: () => '공격/공속/이속 증가', lore: "바람과 완전히 동화됩니다.", apply: (g) => { g.player.awaken1 = true; g.player.stats.damageFlat = (g.player.stats.damageFlat || 0) + 5; g.player.stats.attackSpeedBonus = (g.player.stats.attackSpeedBonus || 0) + 0.2; g.player.stats.speedBonus = (g.player.stats.speedBonus || 0) + 0.2; g.player.speed = 220 * (1 + g.player.stats.speedBonus); g.bow.updateStats(g.player.stats); this.playAwakenEffect(1); } },
            { id: 'awk1_4', category: 'survival', icon: Assets.iconStarYellow, title: '1차 각성: 철벽', maxLv: 1, isSpecial: true, description: '공격력 +5, 체력 +50, 뎀감 +5%', bonusDesc: () => '공격/체력/방어 증가', lore: "견고한 숲의 의지가 깃듭니다.", apply: (g) => { g.player.awaken1 = true; g.player.stats.damageFlat = (g.player.stats.damageFlat || 0) + 5; g.player.stats.hpAdd = (g.player.stats.hpAdd || 0) + 50; g.player.stats.damageReduction = (g.player.stats.damageReduction || 0) + 0.05; const oldMax = g.player.maxHp; g.player.maxHp = (100 + g.player.stats.hpAdd) * g.player.stats.hpMult; g.player.hp += (g.player.maxHp - oldMax); g.player.updateHpUi(); g.bow.updateStats(g.player.stats); this.playAwakenEffect(1); } },

            // [신규] 2차 각성 (축복/생존 탭)
            { id: 'awk2_1', category: 'survival', icon: Assets.iconStarBlue, title: '2차 각성: 파멸', maxLv: 1, isSpecial: true, description: '공격력 +20%, 치피 +0.35, 이속 +20%', bonusDesc: () => '공격%/치피/이속 증가', lore: "적을 섬멸할 시간입니다.", apply: (g) => { g.player.awaken2 = true; g.player.stats.damageBonus = (g.player.stats.damageBonus || 0) + 0.2; g.player.stats.critDamage = (g.player.stats.critDamage || 1.25) + 0.35; g.player.stats.speedBonus = (g.player.stats.speedBonus || 0) + 0.2; g.player.speed = 220 * (1 + g.player.stats.speedBonus); g.bow.updateStats(g.player.stats); this.playAwakenEffect(2); } },
            { id: 'awk2_2', category: 'survival', icon: Assets.iconStarBlue, title: '2차 각성: 광란', maxLv: 1, isSpecial: true, description: '공격력 +20%, 공속 +20%, 이속 +20%', bonusDesc: () => '공격%/공속/이속 광폭화', lore: "멈출 수 없는 폭풍의 분노.", apply: (g) => { g.player.awaken2 = true; g.player.stats.damageBonus = (g.player.stats.damageBonus || 0) + 0.2; g.player.stats.attackSpeedBonus = (g.player.stats.attackSpeedBonus || 0) + 0.2; g.player.stats.speedBonus = (g.player.stats.speedBonus || 0) + 0.2; g.player.speed = 220 * (1 + g.player.stats.speedBonus); g.bow.updateStats(g.player.stats); this.playAwakenEffect(2); } },
            { id: 'awk2_3', category: 'survival', icon: Assets.iconStarBlue, title: '2차 각성: 필살', maxLv: 1, isSpecial: true, description: '치확 +10%, 치피 +0.4 증가', bonusDesc: () => '치확/치피 특화', lore: "단 한 발로 모든 것을 끝냅니다.", apply: (g) => { g.player.awaken2 = true; g.player.stats.critChance = (g.player.stats.critChance || 0) + 0.1; g.player.stats.critDamage = (g.player.stats.critDamage || 1.25) + 0.4; g.bow.updateStats(g.player.stats); this.playAwakenEffect(2); } },
            { id: 'awk2_4', category: 'survival', icon: Assets.iconStarBlue, title: '2차 각성: 거성', maxLv: 1, isSpecial: true, description: '공격력 +40%, 뎀감 +3%, 초당회복 +1', bonusDesc: () => '공격%/방어/회복 생존 특화', lore: "이그드라실 그 자체가 됩니다.", apply: (g) => { g.player.awaken2 = true; g.player.stats.damageBonus = (g.player.stats.damageBonus || 0) + 0.4; g.player.stats.damageReduction = (g.player.stats.damageReduction || 0) + 0.03; g.player.stats.hpRegen = (g.player.stats.hpRegen || 0) + 1.0; g.bow.updateStats(g.player.stats); this.playAwakenEffect(2); } },
            
            // [신규] 무기 진화 (축복/생존 탭)
            { id: 'evo_short_1', category: 'survival', icon: Assets.iconStarRed, title: '진화: 전광석화', maxLv: 1, isSpecial: true, description: '공격속도 두 배 증가', bonusDesc: () => '쿨타임 0.5배 적용', lore: "시공을 가르는 연사.", apply: (g) => { g.player.isEvolved = true; g.bow.evolve('short'); g.player.stats.cooldownMult = 0.5; g.bow.updateStats(g.player.stats); this.playEvoEffect(g); } },
            { id: 'evo_short_2', category: 'survival', icon: Assets.iconStarRed, title: '진화: 극악무도', maxLv: 1, isSpecial: true, description: '공속 +50%, 공격력 +75%', bonusDesc: () => '공속/공격 폭발적 증가', lore: "자비 없는 무차별 사격.", apply: (g) => { g.player.isEvolved = true; g.bow.evolve('short'); g.player.stats.attackSpeedBonus = (g.player.stats.attackSpeedBonus || 0) + 0.5; g.player.stats.damageBonus = (g.player.stats.damageBonus || 0) + 0.75; g.bow.updateStats(g.player.stats); this.playEvoEffect(g); } },
            { id: 'evo_long_1', category: 'survival', icon: Assets.iconStarRed, title: '진화: 다중사격', maxLv: 1, isSpecial: true, description: '멀티샷 화살 갯수 +2, 공격력 +20%', bonusDesc: () => '다중발사 및 화력 강화', lore: "하늘을 새까맣게 덮는 화살비.", apply: (g) => { g.player.isEvolved = true; g.bow.evolve('long'); g.player.stats.bonusMultishotCount = (g.player.stats.bonusMultishotCount || 0) + 2; g.player.stats.damageBonus = (g.player.stats.damageBonus || 0) + 0.2; g.bow.updateStats(g.player.stats); this.playEvoEffect(g); } },
            { id: 'evo_long_2', category: 'survival', icon: Assets.iconStarRed, title: '진화: 일격필살', maxLv: 1, isSpecial: true, description: '공격력 계수 3배로 증가', bonusDesc: () => '기존 계수 2배 -> 3배로 교체', lore: "산맥조차 꿰뚫어버릴 단 한 발.", apply: (g) => { g.player.isEvolved = true; g.bow.evolve('long'); g.player.stats.classDamageMult = 3.0; g.bow.updateStats(g.player.stats); this.playEvoEffect(g); } },
            { id: 'evo_cross_1', category: 'survival', icon: Assets.iconStarRed, title: '진화: 무아지경', maxLv: 1, isSpecial: true, description: '도탄 횟수 +1, 치명타 피해 +0.75', bonusDesc: () => '튕길 때마다 치명적 타격', lore: "끝없이 이어지는 죽음의 춤.", apply: (g) => { g.player.isEvolved = true; g.bow.evolve('cross'); g.player.stats.bonusBounceCount = (g.player.stats.bonusBounceCount || 0) + 1; g.player.stats.critDamage = (g.player.stats.critDamage || 1.25) + 0.75; g.bow.updateStats(g.player.stats); this.playEvoEffect(g); } },
            { id: 'evo_cross_2', category: 'survival', icon: Assets.iconStarRed, title: '진화: 도탄지경', maxLv: 1, isSpecial: true, description: '도탄 횟수 +2, 패널티 -15% 고정', bonusDesc: () => '튕길 때 위력 85% 고정 유지', lore: "모든 적의 심장을 추적하는 궤적.", apply: (g) => { g.player.isEvolved = true; g.bow.evolve('cross'); g.player.stats.bonusBounceCount = (g.player.stats.bonusBounceCount || 0) + 2; g.player.stats.fixedBounceFactor = 0.85; g.bow.updateStats(g.player.stats); this.playEvoEffect(g); } },
            { id: 'evo_bal_1', category: 'survival', icon: Assets.iconStarRed, title: '진화: 풍림화산', maxLv: 1, isSpecial: true, description: '공격속도 +20%, 치명타 보정 +2.5', bonusDesc: () => '치명타 파괴력 극대화', lore: "불을 내뿜는 파괴 전차.", apply: (g) => { g.player.isEvolved = true; g.bow.evolve('ballista'); g.player.stats.attackSpeedBonus = (g.player.stats.attackSpeedBonus || 0) + 0.2; g.player.stats.classCritDmgAdd = 2.5; g.bow.updateStats(g.player.stats); this.playEvoEffect(g); } },
            { id: 'evo_bal_2', category: 'survival', icon: Assets.iconStarRed, title: '진화: 난공불락', maxLv: 1, isSpecial: true, description: '공격력 +50%, 뎀감 +5%, 체력 +100', bonusDesc: () => '체력/방어/공격력 밸런스 융합', lore: "절대 무너지지 않는 이동 요새.", apply: (g) => { g.player.isEvolved = true; g.bow.evolve('ballista'); g.player.stats.damageBonus = (g.player.stats.damageBonus || 0) + 0.5; g.player.stats.damageReduction = (g.player.stats.damageReduction || 0) + 0.05; g.player.stats.hpAdd = (g.player.stats.hpAdd || 0) + 100; const oldMax = g.player.maxHp; g.player.maxHp = (100 + g.player.stats.hpAdd) * g.player.stats.hpMult; g.player.hp += (g.player.maxHp - oldMax); g.player.updateHpUi(); g.bow.updateStats(g.player.stats); this.playEvoEffect(g); } }
        ];
    }
    
    getMultishotCount(lv) {
        if (lv <= 0) return 0;
        if (lv <= 2) return 1; 
        if (lv <= 4) return 2; 
        if (lv <= 6) return 3; 
        if (lv <= 8) return 4; 
        return 5;              
    }
    getMultishotDmg(lv) {
        if (lv <= 0) return 0;
        if (lv === 1) return 0.30;
        if (lv <= 3) return 0.35; 
        if (lv <= 5) return 0.40; 
        if (lv <= 7) return 0.45; 
        if (lv <= 9) return 0.50; 
        return 0.60;              
    }

    getBounceCount(lv) {
        if (lv <= 0) return 0;
        if (lv === 1) return 1;
        if (lv <= 4) return 2; 
        if (lv <= 7) return 3; 
        if (lv <= 9) return 4; 
        return 5;              
    }
    getBounceFactor(lv) {
        if (lv <= 0) return 0;
        if (lv <= 2) return 0.50; 
        if (lv === 3) return 0.55; 
        if (lv <= 5) return 0.60; 
        if (lv === 6) return 0.65; 
        if (lv <= 8) return 0.70; 
        return 0.75;              
    }

    reset(reroll, banish) { 
        this.rerollCount = reroll; 
        this.banishCount = banish; 
        this.banishedIds = []; 
        this.acquired = {}; 
        
        this.game.bow.updateMultishot(0);
        this.game.bow.updateBounce(0);
        
        this.updateHUD(); 
    }
    
    getRandomOptions(count = 3) { 
        const available = this.list.filter(item => {
            if (item.isInfinite) return false;
            if (item.isSpecial) return false; // [추가] 특수 카드는 무작위 리스트에 안 뜨게 차단

            // [신규] 폭풍바람살은 바람살이 20레벨을 달성해야만 해금됨
            if (item.id === 'storm_arrow' && (this.acquired['wind_arrow'] || 0) < 20) return false;

            const currentLv = this.acquired[item.id] || 0;
            const notBanished = !this.banishedIds.includes(item.id);
            const notMaxed = currentLv < (item.maxLv || 999);
            return notBanished && notMaxed;
        }); 
        const shuffled = [...available].sort(() => 0.5 - Math.random()); 
        return shuffled.slice(0, count); 
    }
    
    updateHUD() {
        const containers = { combat: document.getElementById('hud-row-combat'), survival: document.getElementById('hud-row-survival'), utility: document.getElementById('hud-row-utility') };
        for(let key in containers) if(containers[key]) containers[key].innerHTML = '';
        
        this.list.forEach(item => {
            const count = this.acquired[item.id] || 0;
            if (count > 0 && item.category && containers[item.category]) {
                const div = document.createElement('div'); div.className = 'hud-icon';
                
                let emoji = '❓';
                if(item.id==='multishot') emoji='🏹'; else if(item.id==='rapidfire') emoji='⚡';
                else if(item.id==='bounce') emoji='🎱'; else if(item.id==='damage') emoji='💪';
                else if(item.id==='damage_flat') emoji='🧵'; else if(item.id==='crit_rate') emoji='🎯';
                else if(item.id==='crit_dmg') emoji='🩸'; else if(item.id==='speed') emoji='👟';
                else if(item.id==='meditation') emoji='🧘'; else if(item.id==='magnet') emoji='🧲';
                else if(item.id==='max_hp') emoji='💗'; 
                else if(item.id==='range_up') emoji='🔭';
                else if(item.id==='reduce_dmg') emoji='🛡️'; 
                else if(item.id==='trans_weapon') emoji='⚔️';
                else if(item.id==='trans_life') emoji='❤️';
                else if(item.id==='wind_arrow') emoji='🌪️';
                else if(item.id==='storm_arrow') emoji='🌀';
                else if(item.id.startsWith('awk1')) emoji='⭐'; // 1차 각성 아이콘
                else if(item.id.startsWith('awk2')) emoji='🌟'; // 2차 각성 아이콘
                else if(item.id.startsWith('evo_')) emoji='🗡️'; // 무기 진화 아이콘

                div.innerHTML = `${emoji}<span class="count">${count}</span>`;
                
                const tooltip = document.getElementById('game-tooltip');
                const showTooltip = (e) => {
                    tooltip.classList.remove('hidden'); 
                    document.getElementById('g-tooltip-title').innerText = `${item.title} (Lv.${count})`; 
                    document.getElementById('g-tooltip-desc').innerText = item.bonusDesc(count);
                    let x = e.clientX + 15; let y = e.clientY + 15; if (x + 150 > window.innerWidth) x -= 160; tooltip.style.left = x + 'px'; tooltip.style.top = y + 'px';
                };
                div.onmousemove = showTooltip; div.ontouchstart = showTooltip; div.onmouseleave = () => tooltip.classList.add('hidden'); div.ontouchend = () => tooltip.classList.add('hidden');
                containers[item.category].appendChild(div);
            }
        });

        this.renderSummonHUD();
    }

    renderSummonHUD() {
        const container = document.getElementById('hud-row-summons');
        if (!container) return;
        container.innerHTML = '';

        const s = this.game.player.stats;
        if (!s) return;

        const summons = [
            { key: 'fox', name: '수호 여우', icon: '🦊', config: s.fox },
            { key: 'wolf', name: '수호 늑대', icon: '🐺', config: s.wolf },
            { key: 'spirit', name: '수호 정령', icon: '👻', config: s.spirit },
            { key: 'golem', name: '수호 골렘', icon: '🗿', config: s.golem },
            { key: 'dragon', name: '수호 용', icon: '🐲', config: s.dragon }
        ];

        // 대격변 레벨별 스탯 배열
        const foxAtk = [0, 5, 8, 10, 12, 15, 20, 25, 30, 35, 40];
        const foxSpd = [0, 1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.5];
        const wolfAtk = [0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60];
        const wolfSpd = [0, 1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.5];
        const spiritAtk = [0, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120];
        const spiritSpd = [0, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.0];
        const golemAtk = [0, 50, 60, 70, 80, 100, 120, 140, 160, 180, 200];
        const golemSpd = [0, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.0];
        const dragonAtk = [0, 80, 100, 120, 140, 160, 180, 200, 220, 250, 300];
        const dragonSpd = [0, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.0];

        summons.forEach(item => {
            const c = item.config;
            if (c && c.lv > 0) {
                const div = document.createElement('div');
                div.className = 'hud-icon';
                div.style.borderColor = '#ffd700'; 
                div.innerHTML = `${item.icon}`;
                
                let baseAtk = 0; let baseCD = 1.0; let count = 1 + (c.cloneLv || 0);
                let evoLv = c.evoLv || 0; let fistLv = c.fistLv || 0;

                if (item.key === 'fox') { baseAtk = foxAtk[c.lv]; baseCD = foxSpd[c.lv]; }
                if (item.key === 'wolf') { baseAtk = wolfAtk[c.lv]; baseCD = wolfSpd[c.lv]; }
                if (item.key === 'spirit') { baseAtk = spiritAtk[c.lv]; baseCD = spiritSpd[c.lv]; }
                if (item.key === 'golem') { baseAtk = golemAtk[c.lv]; baseCD = golemSpd[c.lv]; count = 1; }
                if (item.key === 'dragon') { baseAtk = dragonAtk[c.lv]; baseCD = dragonSpd[c.lv]; count = 1; }

                let atkMult = 1 + ((c.strLv || 0) * 0.15);
                if (item.key === 'golem') atkMult += (fistLv * 0.20);
                if (item.key === 'dragon') atkMult += (evoLv * 0.20);

                const finalDmg = baseAtk * atkMult;
                const finalCD = baseCD;
                
                const critRate = 15 + ((c.critLv || 0) * 3);
                const baseCritDmg = (item.key === 'spirit' || item.key === 'dragon') ? 1.25 : 1.15;
                const critDmg = baseCritDmg + ((c.critLv || 0) * 0.15);

                let countText = item.key === 'dragon' ? `발사체: ${(evoLv>=10?5:(evoLv>=5?4:3))}발` : `개체 수: ${count}마리`;

                const tooltipText = 
                    `Lv.${c.lv} (강인함:${c.strLv||0}, 날카로움:${c.critLv||0})\n` + 
                    `공격력: ${finalDmg.toFixed(1)}\n` + 
                    `공격속도: ${finalCD.toFixed(2)}s\n` + 
                    `${countText}\n` + 
                    `치명타: ${critRate}% / ${(critDmg * 100).toFixed(0)}%`;

                const tooltip = document.getElementById('game-tooltip');
                const showTooltip = (e) => {
                    tooltip.classList.remove('hidden'); 
                    document.getElementById('g-tooltip-title').innerText = item.name; 
                    document.getElementById('g-tooltip-desc').innerText = tooltipText;
                    
                    let x = e.clientX + 15; 
                    let y = e.clientY + 15; 
                    if (x + 150 > window.innerWidth) x -= 160; 
                    tooltip.style.left = x + 'px'; 
                    tooltip.style.top = y + 'px';
                };
                
                div.onmousemove = showTooltip; 
                div.ontouchstart = showTooltip; 
                div.onmouseleave = () => tooltip.classList.add('hidden'); 
                div.ontouchend = () => tooltip.classList.add('hidden');
                
                container.appendChild(div);
            }
        });
    }

    playEvoEffect(g) {
        g.textPool.get().reset(g.player.x, g.player.y - 150, "한계를 돌파했습니다!", "#ff3333", 1.5);
        for(let i=0; i<40; i++) g.particlePool.get().reset(g.player.x, g.player.y, "#ff3333");
        g.camera.shake(1.0, 20);
    }

    playAwakenEffect(level) {
        const container = document.getElementById('awaken-stars-container');
        if (!container) return;
        
        // 1차 각성 획득 시 이전에 있던 별이 혹시 있다면 초기화
        if (level === 1) container.innerHTML = '';
        
        const starDiv = document.createElement('div');
        starDiv.className = 'awaken-star animating';
        
        const circle = document.createElement('div');
        circle.className = 'circle-shape';
        circle.style.backgroundColor = level === 1 ? '#ffd700' : '#00ffff'; 
        circle.style.boxShadow = `0 0 8px ${circle.style.backgroundColor}`;
        
        const starImg = document.createElement('div');
        starImg.className = 'star-img';
        const iconSrc = level === 1 ? Assets.iconStarYellow.src : Assets.iconStarBlue.src;
        starImg.style.backgroundImage = `url(${iconSrc})`;
        
        starDiv.appendChild(circle);
        starDiv.appendChild(starImg);
        container.appendChild(starDiv);
    }

    getSpecialOptions() {
        const p = this.game.player;
        const acq = this.acquired;
        
        // this.list에 등록된 원본 카드를 그대로 가져오는 헬퍼 함수
        const getCards = (ids) => ids.map(id => this.list.find(item => item.id === id));
        
        // 1. 1차 각성 체크
        if (p.level >= 30 && !p.awaken1) {
            return getCards(['awk1_1', 'awk1_2', 'awk1_3', 'awk1_4']);
        }
        
        // 2. 2차 각성 체크
        if (p.level >= 65 && !p.awaken2) {
            return getCards(['awk2_1', 'awk2_2', 'awk2_3', 'awk2_4']);
        }

        // 3. 무기 진화 조건 검사
        if (!p.isEvolved) {
            const char = this.game.selectedChar;
            if (char === 'short' && acq['rapidfire'] >= 10 && acq['damage_flat'] >= 15) return getCards(['evo_short_1', 'evo_short_2']);
            if (char === 'long' && acq['damage_flat'] >= 15 && acq['multishot'] >= 10) return getCards(['evo_long_1', 'evo_long_2']);
            if (char === 'cross' && acq['crit_rate'] >= 15 && acq['bounce'] >= 10) return getCards(['evo_cross_1', 'evo_cross_2']);
            if (char === 'ballista' && acq['crit_rate'] >= 10 && acq['crit_dmg'] >= 15) return getCards(['evo_bal_1', 'evo_bal_2']);
        }
        return null;
    }
    
    showLevelUpUI() {
        const modal = document.getElementById('level-up-modal');
        const con = document.getElementById('upgrade-options');
        con.innerHTML = '';
        
        // [신규] 특수 분기(각성/진화)를 먼저 불러오기
        let opts = this.getSpecialOptions();
        const isSpecialRound = !!opts; 
        
        // 특수 분기가 없다면 일반 카드 불러오기
        if (!opts) {
            opts = this.getRandomOptions(3);
            if (opts.length === 0) {
                const diffId = this.game.selectedDifficulty;
                const rewardTable = [
                    { hp: 10, seed: 10 }, { hp: 15, seed: 15 }, 
                    { hp: 20, seed: 20 }, { hp: 25, seed: 30 }
                ];
                const reward = rewardTable[diffId] || rewardTable[0];

                opts.push(
                    ...this.list.filter(i => i.isInfinite && i.id !== 'heal_reward' && i.id !== 'seed_reward').slice(0, 2),
                    
                    {
                        id: 'heal_reward', category: 'survival', icon: Assets.potionMedium, 
                        title: '체력 회복', maxLv: 9999, isInfinite: true,
                        description: `즉시 HP ${reward.hp} 회복`,
                        bonusDesc: () => `HP +${reward.hp}`,
                        subText: '지친 몸을 달래줍니다.',
                        lore: "달콤한 휴식은 내일을 위한 준비입니다.",
                        apply: (g) => {
                            g.player.hp = Math.min(g.player.maxHp, g.player.hp + reward.hp);
                            g.player.updateHpUi();
                            g.textPool.get().reset(g.player.x, g.player.y - 30, `+${reward.hp} HP`, '#ff5555', 1.0);
                        }
                    }
                );
                
                opts.push({
                    id: 'seed_reward', category: 'utility', icon: Assets.gem,
                    title: '씨앗 발견', maxLv: 9999, isInfinite: true,
                    description: `씨앗 ${reward.seed}개 획득`,
                    bonusDesc: () => `씨앗 +${reward.seed}`,
                    subText: '미래를 위한 투자입니다.',
                    lore: "작은 씨앗이 거대한 숲을 이룹니다.",
                    apply: (g) => {
                        g.collectedSouls += reward.seed;
                        document.getElementById('ingame-souls').innerText = `🌱 ${g.collectedSouls}`;
                        g.textPool.get().reset(g.player.x, g.player.y - 50, `+${reward.seed} 씨앗`, '#00ff00', 1.0);
                    }
                });
            }
        }

        opts.forEach((o, index) => {
            const card = document.createElement('div');
            card.className = `upgrade-card card-${o.category}`;
            card.style.animationDelay = `${index * 0.1}s`;
            
            const lv = this.acquired[o.id] || 0;
            const nextLv = lv + 1;
            
            let nextLvStr = '';
            if (o.isInfinite) nextLvStr = `<span style='color:#ffd700;'>∞ 무한</span>`;
            else if (o.isSpecial) nextLvStr = `<span style='color:#ffd700; font-weight:900;'>특수</span>`;
            else if (lv === 0) nextLvStr = `<span style='color:#ffd700; font-weight:900;'>신규☆</span>`;
            else nextLvStr = `<span style='color:#eee;'>Lv.${lv} ▶ ${nextLv}</span>`;
            
            const shortcutKey = index + 1;
            
            card.innerHTML = `
                <div class="card-icon-container"><img src="${o.icon.src}" class="card-icon"></div>
                <div class="card-header-info"><h3>${o.title}</h3><div class="card-level">${nextLvStr}</div></div>
                <div class="stat-main">${o.description}</div>
                <div class="card-divider"></div>
                <div class="card-sub-info"><div class="stat-total">${o.bonusDesc(nextLv)}</div>${o.subText ? `<div class="stat-note">※ ${o.subText}</div>` : ''}</div>
                <div class="card-divider"></div><div class="card-lore">"${o.lore}"</div>
                ${this.banishCount > 0 && !o.isInfinite && !o.isSpecial ? `<button class="banish-btn" title="이 게임에서 제외">🚫</button>` : ''}
                <div class="shortcut-icon">${shortcutKey}</div>
            `;
            
            card.onclick = (e) => {
                if(e.target.classList.contains('banish-btn')) return;
                
                if (o.id !== 'heal_reward' && o.id !== 'seed_reward') {
                    this.acquired[o.id] = (this.acquired[o.id] || 0) + 1; 
                }
                
                o.apply(this.game); 
                this.updateHUD();

                // [수정] 무기진화나 추가 각성 조건이 만족되었는지 즉시 체크 후, 만족 시 팝업을 유지한 채로 새로고침
                const specialOpts = this.getSpecialOptions();
                if (specialOpts) {
                    this.showLevelUpUI();
                    return; 
                }

                document.getElementById('level-up-modal').classList.add('hidden'); this.game.isPaused = false;
            };
            
            const banishBtn = card.querySelector('.banish-btn'); 
            if (banishBtn) { 
                banishBtn.onclick = (e) => { 
                    e.stopPropagation(); 
                    if (this.banishCount > 0) { this.banishCount--; this.banishedIds.push(o.id); this.showLevelUpUI(); } 
                }; 
            }
            con.appendChild(card);
        });
        
        let rerollBtn = document.getElementById('reroll-btn');
        if (!rerollBtn) { rerollBtn = document.createElement('button'); rerollBtn.id = 'reroll-btn'; document.getElementById('level-up-modal').appendChild(rerollBtn); }
        rerollBtn.innerText = `운명 교체 (🎲 ${this.rerollCount})`; 
        rerollBtn.disabled = this.rerollCount <= 0;
        
        if (opts.every(o => o.isInfinite) || isSpecialRound) {
            rerollBtn.style.display = 'none';
        } else {
            rerollBtn.style.display = 'block';
            rerollBtn.onclick = () => {
                if (this.rerollCount > 0) {
                    this.rerollCount--; 
                    this.showLevelUpUI();
                }
            };
        }
        
        this.game.isPaused = true;
    }
}