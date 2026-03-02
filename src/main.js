/* src/main.js */
import { Game, DiffConfigs } from './game.js';
import { Shop, Sprite } from './core.js';
import { Assets, loadAssets } from './assets.js';
import { Enemy, Boss } from './world.js'; 
import { SoundEngine, audio } from './utils.js';

let deferredPrompt;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    const installBtn = document.getElementById('install-btn');
    if (installBtn) {
        installBtn.style.display = 'block';
    }
});

let game = null;
let selectedStage = 0;
let selectedDifficulty = 0;

// ==========================================================
// [신규] 캐릭터 선택 슬라이드 & 탭용 변수 및 데이터 확장
// ==========================================================
let currentCharIndex = 0;
let selectedChar = 'short';
let selectedCharName = '단궁';
let charSelectAnimFrame = null;
let charPreviewSprite = null;

const charData = [
    { 
        id: 'short', name: '단궁', 
        desc: '가장 기본적인 활입니다.\n빠른 공격 속도와 균형잡힌 능력치를 제공합니다.', 
        imgSrc: 'img/short.png',
        tags: ['#기본_무기', '#밸런스_형', '#빠른_공속'],
        passive: { icon: '⚡', title: '날렵한 몸놀림', desc: '기본 공격 속도와 이동 속도에 보너스가 있습니다. 딜레이 없는 쾌적한 플레이가 가능합니다.' },
        recCards: '✨ 추천/진화 조건: ⚡속사 + 🧵활시위 강화',
        evo: [
            { icon: '🏹', title: '환영궁 (Phantom Bow)', desc: '다중 발사 시 관통하는 환영 화살을 생성하여 다수의 적을 순식간에 제압합니다.' },
            { icon: '🗡️', title: '진화: 전광석화', desc: '공격속도가 두 배 증가하여 시공을 가르는 연사를 퍼붓습니다.' },
            { icon: '🗡️', title: '진화: 극악무도', desc: '공속 +50%, 공격력 +75%가 증가하여 자비 없는 사격을 가합니다.' }
        ]
    },
    { 
        id: 'long', name: '장궁', 
        desc: '느리지만 강력한 한방과 긴 사거리를 가진 활입니다.\n공격력과 사거리가 크게 증가하지만, 기동성이 감소합니다.', 
        imgSrc: 'img/long.png',
        tags: ['#단일_극딜', '#긴_사거리', '#저격수'],
        passive: { icon: '🎯', title: '치명적인 일격', desc: '기본 공격력이 2배, 사거리가 2배 증가합니다. 단, 공격 속도와 이동 속도가 감소합니다.' },
        recCards: '✨ 추천/진화 조건: 🏹멀티샷 + 🧵활시위 강화',
        evo: [
            { icon: '☄️', title: '타이탄 보우 (Titan Bow)', desc: '거대한 관통형 화살을 발사하여 일직선상의 모든 적을 분쇄합니다.' },
            { icon: '🗡️', title: '진화: 다중사격', desc: '멀티샷 화살 갯수 +2, 공격력이 추가로 20% 증가합니다.' },
            { icon: '🗡️', title: '진화: 일격필살', desc: '클래스의 기본 공격력 계수가 3배로 대폭 증가합니다.' }
        ]
    },
    { 
        id: 'cross', name: '석궁', 
        desc: '치명타와 도탄에 특화된 정밀한 석궁입니다.\n치명타 피해량이 크게 증가하며 다수의 적을 상대하기 좋습니다.', 
        imgSrc: 'img/cross.png',
        tags: ['#치명타_특화', '#도탄_마스터', '#광역_학살'],
        passive: { icon: '🩸', title: '정밀 타격', desc: '치명타 발생 확률과 치명타 피해량이 대폭 증가합니다.' },
        recCards: '✨ 추천/진화 조건: 🎯정밀 타격 + 🎱도탄',
        evo: [
            { icon: '⚡', title: '뇌전 석궁 (Lightning Crossbow)', desc: '치명타 적중 시 연쇄 번개가 발생하여 주변 적들에게 강력한 전이 피해를 입힙니다.' },
            { icon: '🗡️', title: '진화: 무아지경', desc: '도탄 횟수 +1, 치명타 피해가 0.75 추가로 증가합니다.' },
            { icon: '🗡️', title: '진화: 도탄지경', desc: '도탄 횟수 +2, 도탄 시 발생하는 데미지 감소 패널티가 -15%로 고정됩니다.' }
        ]
    },
    { 
        id: 'ballista', name: '발리스타', 
        desc: '압도적인 파괴력과 단단함을 갖춘 중화기입니다.\n체력이 대폭 증가하고 피해 감소가 생기지만, 이동이 매우 둔해집니다.', 
        imgSrc: 'img/ballista.png',
        tags: ['#탱커', '#묵직한_한방', '#생존_특화'],
        passive: { icon: '🛡️', title: '중장갑 프레임', desc: '최대 체력이 2.5배 증가하고 기본 15%의 피해 감소율을 얻습니다.' },
        recCards: '✨ 추천/진화 조건: 🎯정밀 타격 + 🩸치명적 일격',
        evo: [
            { icon: '🔥', title: '메테오 런처 (Meteor Launcher)', desc: '폭발하는 운석을 쏘아 올려 광범위한 폭발 피해와 화상 상태 이상을 부여합니다.' },
            { icon: '🗡️', title: '진화: 풍림화산', desc: '공격속도 +20% 및 치명타 파괴력이 극대화(계수 +2.5)됩니다.' },
            { icon: '🗡️', title: '진화: 난공불락', desc: '공격력 +50%, 뎀감 +5%, 체력 +100이 모두 증가하는 요새형 진화입니다.' }
        ]
    }
];

// --- 던전 배경 애니메이션 변수 ---
let dungeonBgAnimFrame = null;
let dungeonParticles = [];
let currentBgStage = -1;

// --- 도감 데이터 및 변수 ---
let bestiaryAnimFrame = null;
let bestiaryDetailAnimFrame = null; 
let activeBestiarySprites = [];
let currentBestiaryTab = 'normal'; 

const BestiaryCatalog = [
    { id: 'slime', type: 'slime', name: '슬라임', stage: 0, isBoss: false },
    { id: 'bat', type: 'bat', name: '박쥐', stage: 0, isBoss: false },
    { id: 'spider', type: 'spider', name: '거미', stage: 0, isBoss: false },
    { id: 'skeleton', type: 'skeleton', name: '스켈레톤', stage: 0, isBoss: false },
    { id: 'zombie', type: 'zombie', name: '좀비', stage: 0, isBoss: false },
    { id: 'ghost', type: 'ghost', name: '유령', stage: 0, isBoss: false },
    { id: 'corrupted', type: 'corrupted', name: '비홀더', stage: 0, isBoss: false },
    { id: 'wyvern', type: 'wyvern', name: '와이번', stage: 0, isBoss: false },
    { id: 'dragon', type: 'dragon', name: '드래곤', stage: 0, isBoss: false },
    
    { id: 'boss_slime', type: 'slime', name: '거대 슬라임', stage: 0, isBoss: true },
    { id: 'boss_bat', type: 'bat', name: '거대 박쥐', stage: 0, isBoss: true },
    { id: 'boss_skeleton', type: 'skeleton', name: '거대 스켈레톤', stage: 0, isBoss: true },
    { id: 'boss_zombie', type: 'zombie', name: '거대 좀비', stage: 0, isBoss: true },
    { id: 'boss_golem', type: 'golem', name: '강철 골렘', stage: 0, isBoss: true },
    { id: 'boss_wyvern', type: 'wyvern', name: '거대 와이번', stage: 0, isBoss: true },
    { id: 'boss_final', type: 'final', name: '에이션트 드래곤', stage: 0, isBoss: true },

    { id: 'infected_beholder', type: 'infected_beholder', name: '감염된 비홀더', stage: 1, isBoss: false }, 
    { id: 'mushroom', type: 'mushroom', name: '버섯', stage: 1, isBoss: false },
    { id: 'stump', type: 'stump', name: '그루터기', stage: 1, isBoss: false },
    { id: 'c_stump', type: 'c_stump', name: '타락 그루터기', stage: 1, isBoss: false },
    { id: 'balrog', type: 'balrog', name: '발록', stage: 1, isBoss: false },
    { id: 'hatchling', type: 'hatchling', name: '해츨링', stage: 1, isBoss: false },
    { id: 'ghoul', type: 'ghoul', name: '구울', stage: 1, isBoss: false },
    { id: 'v_stump', type: 'v_stump', name: '덩쿨 그루터기', stage: 1, isBoss: false },
    { id: 'root_dragon', type: 'root_dragon', name: '뿌리 드래곤', stage: 1, isBoss: false },
    
    { id: 'boss_mushroom', type: 'mushroom', name: '거대 버섯', stage: 1, isBoss: true },
    { id: 'boss_stump', type: 'stump', name: '거대 그루터기', stage: 1, isBoss: true },
    { id: 'boss_c_spirit', type: 'c_spirit', name: '거대 감염된 비홀더', stage: 1, isBoss: true },
    { id: 'boss_balrog', type: 'balrog', name: '거대 발록', stage: 1, isBoss: true },
    { id: 'boss_ghoul', type: 'ghoul', name: '거대 구울', stage: 1, isBoss: true },
    { id: 'boss_v_stump', type: 'v_stump', name: '거대 덩쿨그루터기', stage: 1, isBoss: true },
    { id: 'boss_final_root', type: 'final_root', name: '에이션트 뿌리 드래곤', stage: 1, isBoss: true },

    { id: 'skeleton_soldier', type: 'skeleton_soldier', name: '병사 스켈레톤', stage: 2, isBoss: false },
    { id: 'zombie_soldier', type: 'zombie_soldier', name: '병사 좀비', stage: 2, isBoss: false },
    { id: 'fallen_warrior', type: 'fallen_warrior', name: '타락한 왕국 전사', stage: 2, isBoss: false },
    { id: 'fallen_knight', type: 'fallen_knight', name: '타락한 왕국 기사', stage: 2, isBoss: false },
    { id: 'c_stump_enhanced', type: 'c_stump_enhanced', name: '타락 그루터기(강화)', stage: 2, isBoss: false },
    { id: 'infected_hatchling', type: 'infected_hatchling', name: '감염된 해츨링', stage: 2, isBoss: false },
    { id: 'imperial_warrior', type: 'imperial_warrior', name: '타락한 제국 전사', stage: 2, isBoss: false },
    { id: 'imperial_knight', type: 'imperial_knight', name: '타락한 제국 기사', stage: 2, isBoss: false },
    { id: 'elite_knight', type: 'elite_knight', name: '타락한 정예 기사', stage: 2, isBoss: false },

    { id: 'boss_skeleton_soldier', type: 'boss_skeleton_soldier', name: '거대 병사 스켈레톤', stage: 2, isBoss: true },
    { id: 'boss_zombie_soldier', type: 'boss_zombie_soldier', name: '거대 병사 좀비', stage: 2, isBoss: true },
    { id: 'boss_c_stump_enhanced', type: 'boss_c_stump_enhanced', name: '거대 타락 그루터기(강화)', stage: 2, isBoss: true },
    { id: 'boss_imperial_knight', type: 'boss_imperial_knight', name: '거대 제국 기사', stage: 2, isBoss: true },
    { id: 'boss_imperial_wraith', type: 'boss_imperial_wraith', name: '타락한 제국 망령', stage: 2, isBoss: true },
    { id: 'boss_imperial_wraith_enhanced', type: 'boss_imperial_wraith_enhanced', name: '타락한 제국 망령(강화)', stage: 2, isBoss: true },
    { id: 'boss_fallen_king', type: 'fallen_king', name: '타락한 왕', stage: 2, isBoss: true },

    // [신규] 상층 (Stage 3) 일반 몬스터
    { id: 'black_dragon', type: 'black_dragon', name: '블랙 드래곤', stage: 3, isBoss: false },
    { id: 'corr_guard', type: 'corr_guard', name: '타락한 가디언 엘프', stage: 3, isBoss: false },
    { id: 'corr_archer', type: 'corr_archer', name: '타락한 궁병 엘프', stage: 3, isBoss: false },
    { id: 'corr_rogue', type: 'corr_rogue', name: '타락한 도적 엘프', stage: 3, isBoss: false },
    { id: 'corr_warrior', type: 'corr_warrior', name: '타락한 전사 엘프', stage: 3, isBoss: false },
    { id: 'corr_mage', type: 'corr_mage', name: '타락한 마법사 엘프', stage: 3, isBoss: false },
    { id: 'corr_elite_archer', type: 'corr_elite_archer', name: '타락한 정예 궁병', stage: 3, isBoss: false },
    { id: 'corr_elite_warrior', type: 'corr_elite_warrior', name: '타락한 정예 전사', stage: 3, isBoss: false },
    { id: 'corr_elite_knight', type: 'corr_elite_knight', name: '타락한 정예 기사', stage: 3, isBoss: false },

    // [신규] 상층 (Stage 3) 보스 몬스터
    { id: 'boss_giant_black_dragon', type: 'boss_giant_black_dragon', name: '거대 블랙 드래곤', stage: 3, isBoss: true },
    { id: 'boss_nimble_guard', type: 'boss_nimble_guard', name: '날렵한 가디언 엘프', stage: 3, isBoss: true },
    { id: 'boss_nimble_elite_archer', type: 'boss_nimble_elite_archer', name: '날렵한 정예 궁병', stage: 3, isBoss: true },
    { id: 'boss_nimble_elite_warrior', type: 'boss_nimble_elite_warrior', name: '날렵한 정예 전사', stage: 3, isBoss: true },
    { id: 'boss_nimble_elite_knight', type: 'boss_nimble_elite_knight', name: '날렵한 정예 기사', stage: 3, isBoss: true },
    { id: 'boss_corr_lord', type: 'boss_corr_lord', name: '타락한 엘프 로드', stage: 3, isBoss: true },
    { id: 'boss_corr_king', type: 'boss_corr_king', name: '타락한 엘프 왕', stage: 3, isBoss: true }
];

function getMonsterBaseStats(type, isBoss) {
    let baseHp = 10, baseSpeed = 40, baseAtk = 10;
    
    if (isBoss) {
        baseAtk = 15;
        switch(type) {
            case 'slime': baseHp=250; break;
            case 'bat': baseHp=500; break;
            case 'skeleton': baseHp=1000; break;
            case 'zombie': baseHp=2000; break;
            case 'golem': baseHp=3500; break;
            case 'wyvern': baseHp=5000; break;
            case 'final': baseHp=15000; break;
            case 'mushroom': baseHp=800; break;
            case 'stump': baseHp=1500; break;
            case 'c_spirit': baseHp=3500; break;
            case 'balrog': baseHp=5500; break;
            case 'ghoul': baseHp=8000; break;
            case 'v_stump': baseHp=15000; break;
            case 'final_root': baseHp=35000; break;
            case 'boss_skeleton_soldier': baseHp=1500; break;
            case 'boss_zombie_soldier': baseHp=2500; break;
            case 'boss_c_stump_enhanced': baseHp=4500; break;
            case 'boss_imperial_knight': baseHp=9000; break;
            case 'boss_imperial_wraith': baseHp=15000; break;
            case 'boss_imperial_wraith_enhanced': baseHp=25000; break;
            case 'fallen_king': baseHp=40000; break;
            // [추가] 상층 보스 도감 체력 설정
            case 'boss_giant_black_dragon': baseHp=3000; break;
            case 'boss_nimble_guard': baseHp=4500; break;
            case 'boss_nimble_elite_archer': baseHp=7500; break;
            case 'boss_nimble_elite_warrior': baseHp=14000; break;
            case 'boss_nimble_elite_knight': baseHp=23000; break;
            case 'boss_corr_lord': baseHp=38000; break;
            case 'boss_corr_king': baseHp=75000; break;
        }
        
        const dummyBoss = new Boss(null);
        dummyBoss.reset(0, 0, type, baseHp, 1.0, 'none');
        baseSpeed = dummyBoss.speed;
        
    } else {
        baseAtk = 10;
        const dummyEnemy = new Enemy();
        dummyEnemy.reset(0, 0, { type: type }, 1.0, 'none');
        baseHp = dummyEnemy.maxHp;
        baseSpeed = dummyEnemy.speed;
    }
    
    return { hp: baseHp, atk: baseAtk, speed: baseSpeed };
}

function showMonsterDetail(m) {
    document.getElementById('monster-detail-modal').classList.remove('hidden');
    document.getElementById('md-name').innerText = m.name;
    
    let dummyObj;
    if (m.isBoss) {
        dummyObj = new Boss(null); dummyObj.reset(0, 0, m.type, 100, 1.0, 'none');
    } else {
        dummyObj = new Enemy(); dummyObj.reset(0, 0, { type: m.type }, 1.0, 'none');
    }

    let filter = dummyObj.filter || 'none';
    if (m.isBoss && m.type === 'final') filter = 'hue-rotate(180deg)';

    let drawScale = m.isBoss ? 0.6 : 1.2;
    if (m.type === 'final_root' || m.type === 'final') drawScale = 0.45; 
    if (m.type === 'root_dragon') drawScale = 0.75;

    const container = document.getElementById('md-stats-container');
    container.innerHTML = '';
    const base = getMonsterBaseStats(m.type, m.isBoss);
    
    const diffNames = ['NORMAL', 'HARD', 'NIGHTMARE', 'HELL'];
    const diffKor = ['노말', '하드', '나이트메어', '헬'];
    const diffColors = ['#88cc88', '#ffaa44', '#ff4444', '#aa44ff'];

    for(let i=0; i<4; i++) {
        const diff = DiffConfigs[i];
        const unlockedData = Shop.data.unlockedMonsters[m.id];
        const unlocked = Array.isArray(unlockedData) ? unlockedData.includes(i) : (i===0 && unlockedData===true);
        
        const div = document.createElement('div');
        div.className = 'md-diff-block';
        
        const title = document.createElement('h4');
        title.innerText = diffNames[i];
        title.style.color = diffColors[i];
        div.appendChild(title);

        const statDiv = document.createElement('div');
        statDiv.className = 'md-stats';
        
        if (unlocked) {
            const hp = Math.floor(base.hp * diff.hpMult);
            const atk = Math.floor(base.atk * diff.dmgMult);
            const spd = Math.floor(base.speed * diff.spdMult);
            statDiv.innerText = `체력: ${hp} / 공격력: ${atk} / 이동속도: ${spd}`;
        } else {
            div.classList.add('locked');
            statDiv.innerHTML = `🔒 ${diffKor[i]} 난이도에서 조우시 해금`;
            statDiv.style.color = '#777';
        }
        div.appendChild(statDiv);
        container.appendChild(div);
    }

    const canvas = document.getElementById('md-canvas');
    const ctx = canvas.getContext('2d');
    
    cancelAnimationFrame(bestiaryDetailAnimFrame);
    let lastTime = performance.now();
    const loop = (time) => {
        const dt = (time - lastTime) / 1000;
        lastTime = time;
        
        dummyObj.sprite.update(dt);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        if (m.isBoss) { ctx.shadowColor = '#ff3333'; ctx.shadowBlur = 20; }
        if (filter !== 'none') ctx.filter = filter;
        
        dummyObj.sprite.draw(ctx, canvas.width/2, canvas.height/2 + (m.isBoss?20:10), dummyObj.drawSize * drawScale, dummyObj.drawSize * drawScale, false);
        ctx.restore();
        
        bestiaryDetailAnimFrame = requestAnimationFrame(loop);
    };
    bestiaryDetailAnimFrame = requestAnimationFrame(loop);
}

function getCharMods(charId) {
    const mods = { dmgMult: 1, asMult: 1, critAdd: 0, critMult: 1, critDmgMult: 1, critDmgAdd: 0, speedAdd: 0, hpMult: 1, reduceAdd: 0, rangeMult: 1 };
    if (charId === 'short') { mods.rangeMult = 1.0; }
    else if (charId === 'long') { mods.dmgMult = 2.0; mods.asMult = 0.7; mods.speedAdd = -0.20; mods.critAdd = -0.10; mods.rangeMult = 2.0; } 
    else if (charId === 'cross') { mods.asMult = 0.9; mods.critMult = 1.25; mods.critDmgAdd = 0.75; mods.rangeMult = 0.9; } 
    else if (charId === 'ballista') { mods.dmgMult = 1.25; mods.asMult = 0.7; mods.speedAdd = -0.30; mods.critAdd = 0.35; mods.critDmgAdd = 1.25; mods.hpMult = 2.5; mods.reduceAdd = 0.15; mods.rangeMult = 1.35; } 
    return mods;
}

// ==========================================================
// [신규] 캐릭터 선택 UI 통합 렌더링 (스와이프 + 탭 + 레이더 차트)
// ==========================================================
function openCharSelect() {
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('dungeon-select-screen').classList.add('hidden');
    document.getElementById('char-select-screen').classList.remove('hidden');
    
    // 탭 초기화 (능력치 탭 기본 활성화)
    document.querySelectorAll('.char-tab-btn, .char-tab-content').forEach(el => el.classList.remove('active'));
    document.querySelector('.char-tab-btn[data-target="tab-stats"]').classList.add('active');
    document.getElementById('tab-stats').classList.add('active');

    updateCharSelectUI();
    startCharPreviewAnimation();
}

function updateCharSelectUI() {
    const c = charData[currentCharIndex];
    selectedChar = c.id;
    selectedCharName = c.name;

    // 1. 기본 정보 렌더링
    document.getElementById('char-large-image').src = c.imgSrc;
    document.getElementById('char-name-display').innerText = c.name;
    document.getElementById('char-desc-display').innerText = c.desc;

    // 2. 태그 렌더링
    const tagsContainer = document.getElementById('char-tags-container');
    tagsContainer.innerHTML = '';
    c.tags.forEach(tag => {
        const span = document.createElement('span');
        span.className = 'char-tag';
        span.innerText = tag;
        tagsContainer.appendChild(span);
    });

    // 3. 고유 능력(패시브) 및 진화 탭 렌더링
    document.getElementById('char-passive-display').innerHTML = `
        <div class="passive-box">
            <div class="passive-icon">${c.passive.icon}</div>
            <div class="passive-info">
                <div class="passive-title">${c.passive.title}</div>
                <div class="passive-desc">${c.passive.desc}</div>
                <div class="passive-desc" style="margin-top:8px; color:#ffd700; font-weight:bold;">${c.recCards}</div>
            </div>
        </div>
    `;
    
    document.getElementById('char-evo-display').innerHTML = c.evo.map(e => `
        <div class="evo-box">
            <div class="evo-icon">${e.icon}</div>
            <div class="evo-info">
                <div class="evo-title">${e.title}</div>
                <div class="evo-desc">${e.desc}</div>
            </div>
        </div>
    `).join('');

    // 4. 스탯 계산
    const stats = Shop.getStats();
    const mods = getCharMods(c.id);

    const baseDmg = 5 + (stats.damageFlat || 0);
    const dmgMult = (1 + (stats.damageBonus || 0)) * mods.dmgMult;
    const finalDmg = (baseDmg * dmgMult).toFixed(1);
    
    const baseHp = 100 + (stats.hpAdd || 0);
    const finalHp = Math.ceil(baseHp * mods.hpMult);
    
    const asBonusPct = Math.round(((1 + (stats.attackSpeedBonus || 0)) * mods.asMult - 1) * 100);
    const critChancePct = Math.round(((stats.critChance || 0) + mods.critAdd) * mods.critMult * 100);
    const critDmgMult = (((stats.critDamage || 1.25) + mods.critDmgAdd) * mods.critDmgMult).toFixed(2);
    const speedBonusPct = Math.round(((stats.speedBonus || 0) + mods.speedAdd) * 100);
    const rangeValue = Math.floor((220 + (stats.rangeShopAdd || 0)) * mods.rangeMult);

    // 5. 능력치 바 렌더링
    const statContainer = document.getElementById('char-stats-display');
    statContainer.innerHTML = '';
    
    const createBar = (label, valueStr, pct, color, tooltipText) => `
        <div class="stat-bar-row">
            <div class="stat-bar-label">${label}</div>
            <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width: ${Math.min(100, Math.max(0, pct))}%; background: ${color};"></div>
                <div class="stat-tooltip-text">${tooltipText}</div>
            </div>
            <div class="stat-bar-value">${valueStr}</div>
        </div>
    `;

    statContainer.innerHTML += createBar("⚔️ 공격력", finalDmg, (finalDmg / 25) * 100, "#ff6b6b", `기본(${baseDmg}) × 계수(${mods.dmgMult})`);
    statContainer.innerHTML += createBar("❤️ 최대 체력", finalHp, (finalHp / 300) * 100, "#48dbfb", `기본(${baseHp}) × 계수(${mods.hpMult})`);
    statContainer.innerHTML += createBar("⚡ 공격 속도", `${asBonusPct > 0 ? '+' : ''}${asBonusPct}%`, ((asBonusPct + 50) / 150) * 100, "#feca57", `기본공속에 비례 반영`);
    statContainer.innerHTML += createBar("👟 이동 속도", `${speedBonusPct > 0 ? '+' : ''}${speedBonusPct}%`, ((speedBonusPct + 50) / 150) * 100, "#1dd1a1", `이동속도 증가율`);
    statContainer.innerHTML += createBar("🎯 치명 확률", `${Math.max(0, critChancePct)}%`, critChancePct, "#ff9ff3", `크리티컬 발동 확률`);
    statContainer.innerHTML += createBar("🔭 사거리", rangeValue, (rangeValue / 500) * 100, "#a29bfe", `탐색 반경 한계치`);

    // 6. 레이더 차트 그리기
    // 각 스탯을 0~1 사이의 정규화된 값으로 변환 (육각형 꼭짓점용)
    const normDmg = Math.min(1, finalDmg / (baseDmg * (1 + (stats.damageBonus || 0)) * 2.2));
    const normHp = Math.min(1, finalHp / 300);
    const normAs = Math.min(1, (asBonusPct + 50) / 150);
    const normSpd = Math.min(1, (speedBonusPct + 50) / 150);
    const normCrit = Math.min(1, critChancePct / 100);
    const normRng = Math.min(1, rangeValue / 500);

    drawRadarChart('radar-chart', [normDmg, normHp, normSpd, normRng, normCrit, normAs]);

    // 7. 스프라이트 교체 (인게임 도트 렌더링용)
    let spriteImage;
    if (c.id === 'long') spriteImage = Assets.playerLong;
    else if (c.id === 'cross') spriteImage = Assets.playerCross;
    else if (c.id === 'ballista') spriteImage = Assets.playerBallista;
    else spriteImage = Assets.playerShort;
    
    charPreviewSprite = new Sprite(spriteImage, 32, 32, 0.2);
}

// 레이더 차트 그리기 함수 (순수 Canvas API)
function drawRadarChart(canvasId, normData) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width; const h = canvas.height;
    const cx = w / 2; const cy = h / 2;
    const radius = Math.min(cx, cy) - 20;

    ctx.clearRect(0, 0, w, h);

    // 축 개수 (6각형) 및 라벨
    const numSides = 6;
    const labels = ['공격', '체력', '기동성', '사거리', '치명', '공속'];
    const angles = [];
    
    // 꼭짓점 각도 계산 (맨 위부터 시계방향)
    for (let i = 0; i < numSides; i++) {
        angles.push((Math.PI * 2 * i) / numSides - Math.PI / 2);
    }

    // 1. 거미줄 배경 그리기
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(34, 204, 136, 0.2)';
    for (let j = 1; j <= 4; j++) {
        const r = (radius / 4) * j;
        ctx.beginPath();
        for (let i = 0; i < numSides; i++) {
            const x = cx + r * Math.cos(angles[i]);
            const y = cy + r * Math.sin(angles[i]);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
    }

    // 축 그리기
    for (let i = 0; i < numSides; i++) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + radius * Math.cos(angles[i]), cy + radius * Math.sin(angles[i]));
        ctx.stroke();
        
        // 라벨 텍스트
        ctx.fillStyle = '#88aa88';
        ctx.font = '10px "Noto Sans KR"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lx = cx + (radius + 12) * Math.cos(angles[i]);
        const ly = cy + (radius + 12) * Math.sin(angles[i]);
        ctx.fillText(labels[i], lx, ly);
    }

    // 2. 실제 데이터 폴리곤 그리기
    ctx.beginPath();
    for (let i = 0; i < numSides; i++) {
        // 최소치 보정을 위해 0.15 정도 더해줌 (너무 뾰족해지지 않게)
        const val = Math.max(0.15, normData[i]); 
        const px = cx + (radius * val) * Math.cos(angles[i]);
        const py = cy + (radius * val) * Math.sin(angles[i]);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();

    ctx.fillStyle = 'rgba(34, 204, 136, 0.4)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#22cc88';
    ctx.stroke();
}

// 캐릭터 선택 화면용 도트 렌더링 루프
function startCharPreviewAnimation() {
    cancelAnimationFrame(charSelectAnimFrame);
    
    const canvas = document.getElementById('char-dot-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let lastTime = performance.now();
    const loop = (time) => {
        const dt = (time - lastTime) / 1000;
        lastTime = time;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (charPreviewSprite) {
            charPreviewSprite.update(dt);
            ctx.save();
            ctx.shadowColor = '#000'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 5;
            // 2배 크기로 가운데 정렬 렌더링
            charPreviewSprite.draw(ctx, canvas.width/2, canvas.height/2 + 5, 64, 64, false, -1);
            ctx.restore();
        }
        
        charSelectAnimFrame = requestAnimationFrame(loop);
    };
    charSelectAnimFrame = requestAnimationFrame(loop);
}


const stagesData = [
    { id: 0, name: "이그드라실 : 심층", desc: "세계수의 뿌리 깊은 곳, 오염된 정령들이 배회하는 곳입니다.", icon: "🌲", rewards: "🌱 생명의 씨앗", questBase: "하드 개방: 15분 생존" },
    { id: 1, name: "이그드라실 : 뿌리", desc: "가시 덩쿨이 뒤덮인 위험하고 거친 지역입니다.", icon: "🌿", rewards: "🌱 생명의 씨앗", questBase: "하드 개방: 15분 생존" },
    { id: 2, name: "이그드라실 : 중층", desc: "잊혀진 왕국의 폐허. 고대 병기들이 잠들어 있습니다.", icon: "🏛️", rewards: "🌱 생명의 씨앗", questBase: "하드 개방: 15분 생존" },
    { id: 3, name: "이그드라실 : 상층", desc: "구름 위로 솟아오른 미지의 영역입니다. 타락한 엘프들이 군림하고 있습니다.", icon: "☁️", rewards: "🌱 생명의 씨앗", questBase: "하드 개방: 15분 생존" },
    { id: 99, name: "이그드라실 : 최상층", desc: "하늘위의 아스가르드. 미지의 영역에 아직 아직 닿을 수 없습니다.", icon: "☁️", rewards: "???", questBase: "업데이트 예정" }
];

function drawDungeonBackground() {
    const bgCanvas = document.getElementById('dungeon-bg-canvas');
    const previewCanvas = document.getElementById('dungeon-preview-canvas');
    if (!bgCanvas || !previewCanvas) return;
    
    if (currentBgStage !== selectedStage) {
        dungeonParticles = [];
        currentBgStage = selectedStage;
    }

    const bgCtx = bgCanvas.getContext('2d');
    const previewCtx = previewCanvas.getContext('2d');

    let img = Assets.bgDungeon;
    let particleColor = '#aaddaa';
    if (selectedStage === 1) { img = Assets.bgRoot; particleColor = '#55aa55'; }
    else if (selectedStage === 2) { img = Assets.bgMid; particleColor = '#886644'; }

    let lastTime = performance.now();

    const loop = (time) => {
        const dt = (time - lastTime) / 1000;
        lastTime = time;

        if (bgCanvas.width !== window.innerWidth || bgCanvas.height !== window.innerHeight) {
            bgCanvas.width = window.innerWidth;
            bgCanvas.height = window.innerHeight;
            bgCtx.imageSmoothingEnabled = false;
        }

        const pRect = previewCanvas.parentElement.getBoundingClientRect();
        const pWidth = Math.floor(pRect.width);
        const pHeight = Math.floor(pRect.height);
        
        if (pWidth > 0 && pHeight > 0) {
            if (previewCanvas.width !== pWidth || previewCanvas.height !== pHeight) {
                previewCanvas.width = pWidth;
                previewCanvas.height = pHeight;
                previewCtx.imageSmoothingEnabled = false;
            }
        }

        bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        if (img && img.complete && img.width > 0) {
            const scale = Math.max(bgCanvas.width / img.width, bgCanvas.height / img.height);
            const w = img.width * scale;
            const h = img.height * scale;
            bgCtx.drawImage(img, (bgCanvas.width - w)/2, (bgCanvas.height - h)/2, w, h);
        }

        previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
        if (img && img.complete && img.width > 0) {
            const pScale = Math.max(previewCanvas.width / img.width, previewCanvas.height / img.height) * 1.5;
            const pw = img.width * pScale;
            const ph = img.height * pScale;
            
            const maxPanX = (pw - previewCanvas.width) / 2;
            const panX = Math.sin(time / 2000) * (maxPanX * 0.8); 

            previewCtx.drawImage(img, (previewCanvas.width - pw)/2 + panX, (previewCanvas.height - ph)/2, pw, ph);
        }

        if (dungeonParticles.length < 50 && Math.random() < 0.05) {
            dungeonParticles.push({
                x: Math.random() * bgCanvas.width,
                y: -10,
                speed: 0.5 + Math.random() * 1.5,
                size: 2 + Math.random() * 3,
                drift: (Math.random() - 0.5) * 0.5
            });
        }

        bgCtx.fillStyle = particleColor;
        previewCtx.fillStyle = particleColor;
        
        for (let i = 0; i < dungeonParticles.length; i++) {
            const p = dungeonParticles[i];
            p.y += p.speed * dt * 60;
            p.x += p.drift * dt * 60;
            
            const px = (p.x / bgCanvas.width) * previewCanvas.width;
            const py = (p.y / bgCanvas.height) * previewCanvas.height;
            
            bgCtx.globalAlpha = 0.5;
            bgCtx.beginPath();
            bgCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            bgCtx.fill();
            
            previewCtx.globalAlpha = 0.8;
            previewCtx.beginPath();
            previewCtx.arc(px, py, p.size * 1.5, 0, Math.PI * 2);
            previewCtx.fill();

            if (p.y > bgCanvas.height + 10) {
                p.y = -10;
                p.x = Math.random() * bgCanvas.width;
            }
        }
        
        bgCtx.globalAlpha = 1.0;
        previewCtx.globalAlpha = 1.0;

        dungeonBgAnimFrame = requestAnimationFrame(loop);
    };

    if (dungeonBgAnimFrame) cancelAnimationFrame(dungeonBgAnimFrame);
    dungeonBgAnimFrame = requestAnimationFrame(loop);
}

function updateDungeonLeftPanel() {
    const stage = stagesData.find(s => s.id === selectedStage);
    if (!stage) return;

    document.getElementById('dungeon-title').innerText = stage.name;
    document.getElementById('dungeon-desc').innerText = stage.desc;
    document.getElementById('dungeon-rewards').innerText = `주요 보상: ${stage.rewards}`;

    const unlocked = Shop.getUnlockedDiff(selectedStage);
    let questStr = stage.questBase;
    if (selectedStage === 0) {
        if (unlocked === 0) questStr = "목표: 심층(NORMAL) 15분 생존하여 HARD 개방";
        else if (unlocked === 1) questStr = "목표: 심층(HARD) 클리어하여 NIGHTMARE 개방";
        else if (unlocked === 2) questStr = "목표: 심층(NIGHTMARE) 클리어하여 HELL 개방";
        else questStr = "모든 난이도 개방 완료!";
    } else if (selectedStage === 1) {
        if (!Shop.isStageUnlocked(1)) questStr = "목표: 이전 지역 클리어 필요";
        else if (unlocked === 0) questStr = "목표: 뿌리(NORMAL) 15분 생존하여 HARD 개방";
        else if (unlocked === 1) questStr = "목표: 뿌리(HARD) 클리어하여 NIGHTMARE 개방";
        else if (unlocked === 2) questStr = "목표: 뿌리(NIGHTMARE) 클리어하여 HELL 개방";
        else questStr = "모든 난이도 개방 완료!";
    } else if (selectedStage === 2) {
        if (!Shop.isStageUnlocked(2)) questStr = "목표: 이전 지역 클리어 필요";
        else if (unlocked === 0) questStr = "목표: 중층(NORMAL) 15분 생존하여 HARD 개방";
        else if (unlocked === 1) questStr = "목표: 중층(HARD) 클리어하여 NIGHTMARE 개방";
        else if (unlocked === 2) questStr = "목표: 중층(NIGHTMARE) 클리어하여 HELL 개방";
        else questStr = "모든 난이도 개방 완료!";
    } else if (selectedStage === 3) {
        // [신규] 상층 텍스트 처리
        if (!Shop.isStageUnlocked(3)) questStr = "목표: 중층 HARD 클리어 필요";
        else if (unlocked === 0) questStr = "목표: 상층(NORMAL) 15분 생존하여 HARD 개방";
        else if (unlocked === 1) questStr = "목표: 상층(HARD) 클리어하여 NIGHTMARE 개방";
        else if (unlocked === 2) questStr = "목표: 상층(NIGHTMARE) 클리어하여 HELL 개방";
        else questStr = "모든 난이도 개방 완료!";
    }

    document.getElementById('dungeon-quest-status').innerText = questStr;
    
    drawDungeonBackground();
}

function updateDungeonDifficultyTabs() {
    const tabContainer = document.getElementById('dungeon-diff-tabs');
    tabContainer.innerHTML = '';
    
    const diffs = [
        { id: 0, key: 'normal', name: 'NORMAL', desc: '기본 난이도입니다. (체력/공격력 1배, 획득 1배)' },
        { id: 1, key: 'hard', name: 'HARD', desc: '체력/공격력 1.5배, 씨앗 획득 1.5배' },
        { id: 2, key: 'nightmare', name: 'NIGHTMARE', desc: '체력/공격력 2배, 속도 증가, 씨앗 획득 2배' },
        { id: 3, key: 'hell', name: 'HELL', desc: '체력 4배, 공격력 5배, 속도 대폭 증가, 씨앗 획득 3배' }
    ];

    const unlocked = Shop.getUnlockedDiff(selectedStage);
    
    if (selectedDifficulty > unlocked) selectedDifficulty = 0;

    diffs.forEach(d => {
        const btn = document.createElement('div');
        btn.className = 'diff-tab';
        btn.dataset.diff = d.key;
        btn.innerText = d.name;

        if (d.id > unlocked) {
            btn.classList.add('locked');
            btn.title = "조건 불충족";
        } else {
            if (d.id === selectedDifficulty) btn.classList.add('active');
            btn.onclick = () => {
                selectedDifficulty = d.id;
                document.getElementById('diff-desc-text').innerText = d.desc;
                updateDungeonDifficultyTabs(); 
            };
        }
        tabContainer.appendChild(btn);
    });

    const activeDiff = diffs.find(d => d.id === selectedDifficulty);
    if (activeDiff) document.getElementById('diff-desc-text').innerText = activeDiff.desc;
}

function openDungeonSelect() {
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('dungeon-select-screen').classList.remove('hidden');
    
    const listContainer = document.getElementById('dungeon-list');
    listContainer.innerHTML = '';

    stagesData.forEach(s => {
        const div = document.createElement('div');
        div.className = 'dungeon-list-item';
        
        const isUnlocked = s.id === 0 || (s.id !== 99 && Shop.isStageUnlocked(s.id));

        if (s.id === 99 || !isUnlocked) {
            div.classList.add('locked');
            div.innerHTML = `
                <div class="dungeon-list-icon" style="filter:grayscale(1);">${s.icon}</div>
                <div class="dungeon-list-name" style="color:#777;">${s.name}</div>
                <div class="dungeon-list-lock">🔒</div>
            `;
        } else {
            if (s.id === selectedStage) div.classList.add('active');
            div.innerHTML = `
                <div class="dungeon-list-icon">${s.icon}</div>
                <div class="dungeon-list-name">${s.name}</div>
            `;
            div.onclick = () => {
                selectedStage = s.id;
                
                document.querySelectorAll('.dungeon-list-item').forEach(el => el.classList.remove('active'));
                div.classList.add('active');
                
                updateDungeonLeftPanel();
                updateDungeonDifficultyTabs();
            };
        }
        listContainer.appendChild(div);
    });

    updateDungeonLeftPanel();
    updateDungeonDifficultyTabs();
}

// [수정] 일시정지창 UI를 스탯 요약과 그리드 형태로 개편
function updateStatusWindow() {
    if (!game) return;
    const statsContent = document.getElementById('status-stats-content');
    const gridContent = document.getElementById('status-grid-content');
    
    if (!statsContent || !gridContent) return;

    // 1. 상세 계산식 및 스탯 추출
    const st = game.player.stats;
    const mods = getCharMods(selectedChar); // 현재 캐릭터 무기/특성 계수

    const baseDmg = 5; const flatDmg = st.damageFlat || 0; const bonusDmgPct = st.damageBonus || 0; const classDmgMult = mods.dmgMult || 1;
    const finalDmg = Math.floor((baseDmg + flatDmg) * (1 + bonusDmgPct) * classDmgMult);
    const dmgDesc = `((기본 ${baseDmg} + 증가 ${flatDmg}) × 상승 ${(1+bonusDmgPct).toFixed(2)}) × 무기계수 ${classDmgMult}`;

    const baseHp = 100; const flatHp = st.hpAdd || 0;
    const finalHp = Math.ceil((baseHp + flatHp) * mods.hpMult);
    const hpDesc = `((기본 ${baseHp} + 증가 ${flatHp}) × 무기계수 ${mods.hpMult})`;

    const asBonusPct = Math.round(((1 + (st.attackSpeedBonus || 0)) * mods.asMult - 1) * 100);
    const asDesc = `((기본 100% + 증가 ${Math.round((st.attackSpeedBonus||0)*100)}%) × 무기계수 ${mods.asMult})`;

    const speedBonusPct = Math.round(((st.speedBonus || 0) + mods.speedAdd) * 100);
    const speedDesc = `(기본 100% + 증가 ${Math.round((st.speedBonus||0)*100)}% + 무기특성 ${Math.round(mods.speedAdd*100)}%)`;

    const critChancePct = Math.round(((st.critChance || 0) + mods.critAdd) * mods.critMult * 100);
    const critDesc = `((기본 0% + 증가 ${Math.round((st.critChance||0)*100)}% + 무기특성 ${Math.round(mods.critAdd*100)}%) × 무기계수 ${mods.critMult})`;

    const critDmgPct = Math.round(((st.critDamage || 1.25) + mods.critDmgAdd) * mods.critDmgMult * 100);
    const critDmgDesc = `((기본 125% + 무기특성 ${Math.round(mods.critDmgAdd*100)}%) × 무기계수 ${mods.critDmgMult})`;

    const rangeValue = Math.floor((220 + (st.rangeShopAdd || 0)) * mods.rangeMult);
    const rangeDesc = `((기본 220 + 증가 ${st.rangeShopAdd||0}) × 무기계수 ${mods.rangeMult})`;

    const statList = [
        { label: "공격력", val: finalDmg, pct: (finalDmg/25)*100, color: "#ff6b6b", desc: dmgDesc },
        { label: "최대 체력", val: finalHp, pct: (finalHp/300)*100, color: "#48dbfb", desc: hpDesc },
        { label: "공격 속도", val: `${asBonusPct>0?'+':''}${asBonusPct}%`, pct: ((asBonusPct+50)/150)*100, color: "#feca57", desc: asDesc },
        { label: "이동 속도", val: `${speedBonusPct>0?'+':''}${speedBonusPct}%`, pct: ((speedBonusPct+50)/150)*100, color: "#1dd1a1", desc: speedDesc },
        { label: "치명 확률", val: `${Math.max(0, critChancePct)}%`, pct: critChancePct, color: "#ff9ff3", desc: critDesc },
        { label: "사거리", val: rangeValue, pct: (rangeValue/500)*100, color: "#a29bfe", desc: rangeDesc }
    ];

    let htmlLeft = '';
    statList.forEach(s => {
        htmlLeft += `
        <div class="stat-bar-row tooltip-target">
            <div class="stat-bar-label">${s.label}</div>
            <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width: ${Math.min(100, Math.max(0, s.pct))}%; background: ${s.color};"></div>
            </div>
            <div class="stat-bar-value">${s.val}</div>
            <div class="stat-tooltip">
                <div style="color:#ffd700; margin-bottom:4px; border-bottom:1px solid #555; padding-bottom:2px;">계산 상세</div>
                ${s.desc}
            </div>
        </div>`;
    });
    statsContent.innerHTML = htmlLeft;

    // 2. 레이더 차트 갱신
    const normDmg = Math.min(1, finalDmg / (5 * 2.2));
    const normHp = Math.min(1, finalHp / 300);
    const normAs = Math.min(1, (asBonusPct + 50) / 150);
    const normSpd = Math.min(1, (speedBonusPct + 50) / 150);
    const normCrit = Math.min(1, critChancePct / 100);
    const normRng = Math.min(1, rangeValue / 500);
    drawRadarChart('status-radar-chart', [normDmg, normHp, normSpd, normRng, normCrit, normAs]);

    // 3. 우측 아이템(축복/소환수) 4배열 렌더링
    let htmlRight = ``;
    const acq = game.upgrades.acquired;
    const upgradeList = game.upgrades.list;
    let hasItem = false;

    // 1) 레벨업 창에서 획득한 모든 아이템 (각성 등 특수카드 포함) 렌더링
    for (let key in acq) {
        const lv = acq[key];
        const conf = upgradeList.find(u => u.id === key);
        if (conf && lv > 0) {
            hasItem = true;
            
            if (conf.isSpecial) {
                // 특수 카드로 분류된 경우 (황금 테두리 및 MAX 표기)
                htmlRight += `
                    <div class="grid-item special">
                        <img src="${conf.icon.src}" alt="${conf.title}">
                        <div class="item-lv" style="color:#00ffaa;">MAX</div>
                        <div class="grid-tooltip">
                            <h4>${conf.title} (특수)</h4>
                            <div style="margin-bottom:4px; font-size:11px; color:#ccc;">${conf.subText || ''}</div>
                        </div>
                    </div>`;
            } else {
                // 일반 카드
                htmlRight += `
                    <div class="grid-item">
                        <img src="${conf.icon.src}" alt="${conf.title}">
                        <div class="item-lv">Lv.${lv}</div>
                        <div class="grid-tooltip">
                            <h4>${conf.title}</h4>
                            <div style="margin-bottom:4px;">${conf.subText || ''}</div>
                            <div style="color:#00ffaa;">${conf.bonusDesc(lv)}</div>
                        </div>
                    </div>
                `;
            }
        }
    }
    
    // 2) 보물상자 등을 통해 무기 진화를 하여 acquired 딕셔너리에 기록되지 않았을 경우를 대비한 안전 장치
    if (game.bow && game.bow.evoType) {
        const evoId = 'evo_' + game.bow.evoType;
        if (!acq[evoId]) { 
            const conf = upgradeList.find(u => u.id === evoId);
            if (conf) {
                hasItem = true;
                htmlRight += `
                    <div class="grid-item special">
                        <img src="${conf.icon.src}" alt="${conf.title}">
                        <div class="item-lv" style="color:#00ffaa;">MAX</div>
                        <div class="grid-tooltip">
                            <h4>${conf.title} (무기 진화)</h4>
                        </div>
                    </div>`;
            }
        }
    }

    if (!hasItem) htmlRight += `<div style="font-size:12px; color:#aaa; grid-column:1/-1; padding:10px;">아직 획득한 능력이 없습니다.</div>`;
    gridContent.innerHTML = htmlRight;
}

function showBlessingDetail(item, count) {
    const modal = document.getElementById('blessing-detail-modal');
    const container = document.getElementById('blessing-detail-card-container');
    modal.classList.remove('hidden');
    const card = document.createElement('div');
    card.className = `upgrade-card card-${item.category}`;
    card.style.animation = 'none'; card.style.opacity = '1'; card.style.transform = 'none'; card.style.cursor = 'default';
    card.innerHTML = `
        <div class="card-icon-container"><img src="${item.icon.src}" class="card-icon"></div>
        <div class="card-header-info"><h3>${item.title}</h3><div class="card-level">현재 레벨: ${count} / ${item.maxLv}</div></div>
        <div class="stat-main">${item.description}</div><div class="card-divider"></div>
        <div class="card-sub-info"><div class="stat-total">현재 효과: ${item.bonusDesc(count)}</div>${item.subText ? `<div class="stat-note">※ ${item.subText}</div>` : ''}</div>
        <div class="card-divider"></div><div class="card-lore">"${item.lore}"</div>`;
    container.innerHTML = ''; container.appendChild(card);
}

function showStageAnnouncement(stageId, diffId) {
    const el = document.getElementById('stage-announcement');
    let stageName = "이그드라실 : 심층";
    if (stageId === 1) stageName = "이그드라실 : 뿌리";
    else if (stageId === 2) stageName = "이그드라실 : 중층";
    
    el.innerText = `- ${stageName} -`;
    el.className = 'hidden'; 
    void el.offsetWidth; 
    const diffKey = DiffConfigs[diffId].key;
    el.className = `announce-${diffKey}`; 
}

function goToTitle() {
    if(game) { game.isPlaying = false; game.isPaused = false; }
    document.getElementById('game-over-modal').classList.add('hidden'); 
    document.getElementById('status-modal').classList.add('hidden'); 
    document.getElementById('ui-layer').classList.add('hidden'); 
    document.getElementById('dungeon-select-screen').classList.add('hidden');
    document.getElementById('char-select-screen').classList.add('hidden');
    document.getElementById('shop-layer').classList.add('hidden');
    document.getElementById('bestiary-screen').classList.add('hidden');
    document.getElementById('title-screen').classList.remove('hidden'); 
    document.getElementById('boss-hud').classList.add('hidden'); 
    Shop.updateUI();
    cancelAnimationFrame(bestiaryAnimFrame);
    if(dungeonBgAnimFrame) cancelAnimationFrame(dungeonBgAnimFrame);
    if(charSelectAnimFrame) cancelAnimationFrame(charSelectAnimFrame);
}

function openBestiary() {
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('bestiary-screen').classList.remove('hidden');
    currentBestiaryTab = 'normal';
    document.getElementById('tab-normal').classList.add('active');
    document.getElementById('tab-boss').classList.remove('active');
    renderBestiary();
}

function renderBestiary() {
    cancelAnimationFrame(bestiaryAnimFrame);
    activeBestiarySprites = [];

    let totalUnlocked = 0;
    for (let k in Shop.data.unlockedMonsters) {
        if (Array.isArray(Shop.data.unlockedMonsters[k])) {
            totalUnlocked += Shop.data.unlockedMonsters[k].length;
        } else if (Shop.data.unlockedMonsters[k] === true) {
            totalUnlocked += 1;
        }
    }
    const countEl = document.getElementById('bestiary-unlocked-count');
    if (countEl) countEl.innerText = `등록된 갯수 : ${totalUnlocked} 종`;

    const container = document.getElementById('bestiary-content');
    container.innerHTML = '';

    const stages = [
        { id: 0, name: "이그드라실 : 심층" },
        { id: 1, name: "이그드라실 : 뿌리" },
        { id: 2, name: "이그드라실 : 중층" },
        { id: 3, name: "이그드라실 : 상층" } // [추가] 상층 섹션
    ];

    const isBossTab = currentBestiaryTab === 'boss';

    stages.forEach(stage => {
        const stageMonsters = BestiaryCatalog.filter(m => m.stage === stage.id && m.isBoss === isBossTab);
        if (stageMonsters.length === 0) return;

        const section = document.createElement('div');
        section.className = 'bestiary-stage-section';
        section.innerHTML = `<h3>${stage.name}</h3>`;

        const grid = document.createElement('div');
        grid.className = 'bestiary-grid';

        stageMonsters.forEach(m => {
            const card = document.createElement('div');
            card.className = 'monster-card';

            const isUnlocked = Shop.data.unlockedMonsters[m.id];

            const canvas = document.createElement('canvas');
            canvas.width = 80;
            canvas.height = 80;
            card.appendChild(canvas);

            const nameDiv = document.createElement('div');
            nameDiv.className = 'monster-name';
            nameDiv.innerText = isUnlocked ? m.name : '???';
            card.appendChild(nameDiv);

            if (!isUnlocked) {
                card.classList.add('locked');
                const q = document.createElement('div');
                q.className = 'locked-q';
                q.innerText = '?';
                card.appendChild(q);
            } else {
                let dummyObj;
                if (m.isBoss) {
                    dummyObj = new Boss(null);
                    dummyObj.reset(0, 0, m.type, 100, 1.0, 'none');
                } else {
                    dummyObj = new Enemy();
                    dummyObj.reset(0, 0, { type: m.type }, 1.0, 'none');
                }

                let filter = dummyObj.filter || 'none';
                if (m.isBoss && m.type === 'final') filter = 'hue-rotate(180deg)';

                let drawScale = m.isBoss ? 0.4 : 0.8;
                if (m.type === 'final_root' || m.type === 'final') drawScale = 0.3; 
                if (m.type === 'root_dragon') drawScale = 0.5;

                activeBestiarySprites.push({
                    canvas: canvas,
                    ctx: canvas.getContext('2d'),
                    sprite: dummyObj.sprite,
                    drawSize: dummyObj.drawSize * drawScale,
                    filter: filter,
                    isBoss: m.isBoss,
                    yOffset: m.isBoss ? 15 : 10
                });

                card.style.cursor = 'pointer';
                card.onclick = () => showMonsterDetail(m);
            }
            grid.appendChild(card);
        });
        section.appendChild(grid);
        container.appendChild(section);
    });

    let lastTime = performance.now();
    const loop = (time) => {
        const dt = (time - lastTime) / 1000;
        lastTime = time;
        
        activeBestiarySprites.forEach(item => {
            item.sprite.update(dt);
            item.ctx.clearRect(0, 0, item.canvas.width, item.canvas.height);
            item.ctx.save();
            
            if (item.isBoss) {
                item.ctx.shadowColor = '#ff3333';
                item.ctx.shadowBlur = 15;
            }
            
            item.sprite.draw(item.ctx, 40, 40 + item.yOffset, item.drawSize, item.drawSize, false);
            item.ctx.restore();
        });
        bestiaryAnimFrame = requestAnimationFrame(loop);
    };
    bestiaryAnimFrame = requestAnimationFrame(loop);
}

window.addEventListener('load', async () => {
    const installBtn = document.getElementById('install-btn');
    if (installBtn) {
        installBtn.onclick = async () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                if (outcome === 'accepted') {
                    installBtn.style.display = 'none'; 
                }
                deferredPrompt = null;
            }
        };
    }

    const startBtn = document.getElementById('start-btn');
    const shopBtn = document.getElementById('shop-btn');
    const bestiaryBtn = document.getElementById('bestiary-btn');
    const mdCloseBtn = document.getElementById('md-close-btn');
    if (mdCloseBtn) {
        mdCloseBtn.onclick = () => {
            document.getElementById('monster-detail-modal').classList.add('hidden');
            cancelAnimationFrame(bestiaryDetailAnimFrame);
        };
    }
    
    // 로딩 텍스트를 타이틀 스크린에 올바르게 부착 (수정됨)
    const loadingText = document.createElement('div');
    loadingText.id = 'loading-text';
    loadingText.innerText = '로딩 중...';
    loadingText.style.color = '#88cc44';
    loadingText.style.marginTop = '20px';
    loadingText.style.fontSize = '18px';
    loadingText.style.fontWeight = 'bold';
    document.getElementById('title-screen').appendChild(loadingText);

    try {
        console.log("Loading assets...");
        await loadAssets();
        console.log("Assets loaded.");

        loadingText.remove();
        document.getElementById('login-container').style.display = 'flex';

        const userIdInput = document.getElementById('user-id-input');
        
        userIdInput.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]/g, '');
        });

        document.getElementById('login-btn').onclick = async () => {
            const userId = document.getElementById('user-id-input').value.trim();
            const userPw = document.getElementById('user-pw-input').value.trim();
            
            if (!userId) { alert("아이디를 입력해주세요."); return; }
            if (userPw.length !== 4) { alert("비밀번호 4자리를 정확히 입력해주세요."); return; }
            
            const btn = document.getElementById('login-btn');
            btn.innerText = "데이터 처리 중...";
            btn.disabled = true;

            const loadSuccess = await Shop.load(userId, userPw);
            if (!loadSuccess) {
                btn.innerText = "접속 및 데이터 불러오기";
                btn.disabled = false;
                return; 
            }

            // [신규] 중층(Stage 2) 하드 이상 클리어 기록이 있다면 상층(Stage 3) 즉시 개방
            if (Shop.getUnlockedDiff(2) >= 2 && !Shop.isStageUnlocked(3)) {
                Shop.unlockStage(3);
                console.log("이전 중층 하드 클리어 기록 확인: 상층(Stage 3) 자동 개방 완료");
            }

            document.getElementById('login-container').style.display = 'none';
            document.getElementById('total-souls-display').classList.remove('hidden');
            document.getElementById('main-button-container').classList.remove('hidden');
            document.getElementById('main-button-container').style.display = 'flex';
        };
        
        document.getElementById('shop-btn').onclick = () => { document.getElementById('title-screen').classList.add('hidden'); document.getElementById('shop-layer').classList.remove('hidden'); Shop.renderShop(); };
        document.getElementById('close-shop-btn').onclick = () => { document.getElementById('shop-layer').classList.add('hidden'); document.getElementById('title-screen').classList.remove('hidden'); document.getElementById('shop-tooltip').classList.add('hidden'); };
        
        if (bestiaryBtn) bestiaryBtn.onclick = openBestiary;
        const closeBestiaryBtn = document.getElementById('close-bestiary-btn');
        if (closeBestiaryBtn) closeBestiaryBtn.onclick = goToTitle;
        
        document.getElementById('tab-normal').onclick = () => {
            currentBestiaryTab = 'normal';
            document.getElementById('tab-normal').classList.add('active');
            document.getElementById('tab-boss').classList.remove('active');
            renderBestiary();
        };
        document.getElementById('tab-boss').onclick = () => {
            currentBestiaryTab = 'boss';
            document.getElementById('tab-boss').classList.add('active');
            document.getElementById('tab-normal').classList.remove('active');
            renderBestiary();
        };

        document.getElementById('start-btn').onclick = () => {
            // 브라우저 자동 재생 방지 정책(Autoplay Policy) 해제
            if (audio && audio.ctx && audio.ctx.state === 'suspended') {
                audio.ctx.resume();
            }
            openDungeonSelect();
        };
        
        document.getElementById('dungeon-back-btn').onclick = () => {
            document.getElementById('dungeon-select-screen').classList.add('hidden');
            document.getElementById('title-screen').classList.remove('hidden');
            if(dungeonBgAnimFrame) cancelAnimationFrame(dungeonBgAnimFrame);
        };
        
        document.getElementById('dungeon-enter-btn').onclick = () => {
            document.getElementById('dungeon-select-screen').classList.add('hidden');
            if(dungeonBgAnimFrame) cancelAnimationFrame(dungeonBgAnimFrame);
            openCharSelect();
        };
        
        document.getElementById('back-to-diff-btn').onclick = () => { 
            document.getElementById('char-select-screen').classList.add('hidden'); 
            document.getElementById('dungeon-select-screen').classList.remove('hidden'); 
            if(charSelectAnimFrame) cancelAnimationFrame(charSelectAnimFrame);
            drawDungeonBackground();
        };

        // --- [신규] 일시정지창 설정 탭 및 사운드 연결 로직 ---
        document.querySelectorAll('.settings-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                document.querySelectorAll('.settings-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                e.target.classList.add('active');
                
                const targetId = e.target.getAttribute('data-target');
                const targetContent = document.getElementById(targetId);
                if (targetContent) targetContent.classList.add('active');
            });
        });

        const volBgm = document.getElementById('setting-vol-bgm');
        const volSfx = document.getElementById('setting-vol-sfx');
        const muteChk = document.getElementById('setting-mute');
        const speedRadios = document.getElementsByName('game-speed');

        if (volBgm) {
            volBgm.value = audio.settings.bgm * 100;
            volSfx.value = audio.settings.sfx * 100;
            muteChk.checked = audio.settings.mute;
            
            // 소수점 1자리 문자열로 강제 변환하여 HTML의 value="1.0" 등과 완벽하게 일치시킴
            const speedValStr = audio.settings.speed.toFixed(1); 
            const checkedRadio = document.querySelector(`input[name="game-speed"][value="${speedValStr}"]`);
            if (checkedRadio) checkedRadio.checked = true;

            volBgm.addEventListener('input', e => { audio.settings.bgm = e.target.value / 100; audio.saveSettings(); });
            volSfx.addEventListener('input', e => { audio.settings.sfx = e.target.value / 100; audio.saveSettings(); });
            muteChk.addEventListener('change', e => { audio.settings.mute = e.target.checked; audio.saveSettings(); });
            speedRadios.forEach(radio => {
                radio.addEventListener('change', e => { 
                    audio.settings.speed = parseFloat(e.target.value); 
                    audio.saveSettings(); 
                });
            });
        }

        // --- [신규] 툴팁 화면 이탈 방지 (자동 보정 로직) ---
        const adjustTooltip = (e) => {
            const item = e.target.closest('.grid-item, .stat-bar-row.tooltip-target');
            if (!item) return;

            const tooltip = item.querySelector('.grid-tooltip, .stat-tooltip');
            if (!tooltip) return;

            // 초기화 (재계산을 위해)
            tooltip.style.marginLeft = '0px';

            // CSS hover/active로 화면에 표출된 직후 크기와 위치 측정
            requestAnimationFrame(() => {
                const rect = tooltip.getBoundingClientRect();
                const margin = 10; // 화면 양옆 최소 여백(px)
                let shiftX = 0;

                // 오른쪽으로 화면을 벗어날 경우
                if (rect.right > window.innerWidth - margin) {
                    shiftX = (window.innerWidth - margin) - rect.right;
                }
                // 왼쪽으로 화면을 벗어날 경우
                else if (rect.left < margin) {
                    shiftX = margin - rect.left;
                }

                // 벗어난 픽셀만큼 margin-left로 안전한 방향으로 밀어줌
                if (shiftX !== 0) {
                    tooltip.style.marginLeft = `${shiftX}px`;
                }
            });
        };

        // PC 마우스와 모바일 터치 이벤트 모두에 반응하도록 리스너 등록
        window.addEventListener('mouseover', adjustTooltip);
        window.addEventListener('touchstart', adjustTooltip, { passive: true });
        // ----------------------------------------------------
        
        // ==========================================================
        // [신규] 캐릭터 선택 화면 이벤트 연결 (스와이프, 버튼, 탭)
        // ==========================================================
        const charSwipeZone = document.getElementById('char-swipe-zone');
        let touchStartX = 0;
        let touchEndX = 0;

        const handleSwipe = () => {
            const swipeDistance = touchEndX - touchStartX;
            if (swipeDistance > 50) {
                // 오른쪽으로 스와이프 -> 이전 캐릭터
                currentCharIndex = (currentCharIndex - 1 + charData.length) % charData.length;
                updateCharSelectUI();
            } else if (swipeDistance < -50) {
                // 왼쪽으로 스와이프 -> 다음 캐릭터
                currentCharIndex = (currentCharIndex + 1) % charData.length;
                updateCharSelectUI();
            }
        };

        charSwipeZone.addEventListener('touchstart', (e) => { touchStartX = e.changedTouches[0].screenX; }, {passive: true});
        charSwipeZone.addEventListener('touchend', (e) => { touchEndX = e.changedTouches[0].screenX; handleSwipe(); }, {passive: true});
        
        // PC 마우스 드래그 지원
        let isDragging = false;
        charSwipeZone.addEventListener('mousedown', (e) => { isDragging = true; touchStartX = e.screenX; });
        charSwipeZone.addEventListener('mousemove', (e) => { if(isDragging) touchEndX = e.screenX; });
        charSwipeZone.addEventListener('mouseup', (e) => { if(isDragging) { touchEndX = e.screenX; handleSwipe(); isDragging = false; }});
        charSwipeZone.addEventListener('mouseleave', () => { isDragging = false; });

        document.getElementById('char-prev-btn').onclick = () => {
            currentCharIndex = (currentCharIndex - 1 + charData.length) % charData.length;
            updateCharSelectUI();
        };
        document.getElementById('char-next-btn').onclick = () => {
            currentCharIndex = (currentCharIndex + 1) % charData.length;
            updateCharSelectUI();
        };

        // 탭 전환 이벤트
        document.querySelectorAll('.char-tab-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.char-tab-btn, .char-tab-content').forEach(el => el.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(btn.dataset.target).classList.add('active');
            };
        });
        
        document.getElementById('char-select-confirm-btn').onclick = () => {
            if (!game) {
                console.error("Game not initialized yet!");
                return;
            }
            document.getElementById('char-select-screen').classList.add('hidden'); 
            document.getElementById('ui-layer').classList.remove('hidden'); 
            if(charSelectAnimFrame) cancelAnimationFrame(charSelectAnimFrame);

            showStageAnnouncement(selectedStage, selectedDifficulty);
            
            const diff = DiffConfigs[selectedDifficulty];
            const diffDisplay = document.getElementById('difficulty-display');
            diffDisplay.innerText = diff.name;
            diffDisplay.style.color = diff.id===1?'#ffaa44':(diff.id===2?'#ff4444':(diff.id===3?'#aa44ff':'#88cc88'));

            game.start(selectedStage, selectedDifficulty, selectedChar, selectedCharName);
        };

        document.getElementById('pause-btn').onclick = () => game.togglePause();
        document.getElementById('resume-btn').onclick = () => game.togglePause();
        
        document.getElementById('quit-btn').onclick = () => {
            document.getElementById('quit-confirm-modal').classList.remove('hidden');
        };
        document.getElementById('quit-confirm-btn').onclick = () => {
            document.getElementById('quit-confirm-modal').classList.add('hidden');
            goToTitle();
        };
        document.getElementById('quit-cancel-btn').onclick = () => {
            document.getElementById('quit-confirm-modal').classList.add('hidden');
        };

        document.getElementById('restart-btn').onclick = () => goToTitle();
        document.getElementById('blessing-close-btn').onclick = () => { document.getElementById('blessing-detail-modal').classList.add('hidden'); };

        window.addEventListener('keydown', (e) => { 
            const levelUpModal = document.getElementById('level-up-modal');
            
            if (!levelUpModal.classList.contains('hidden')) {
                const cards = document.querySelectorAll('#upgrade-options .upgrade-card');
                let targetIndex = -1;
                
                if (e.code === 'Digit1' || e.code === 'Numpad1') targetIndex = 0;
                else if (e.code === 'Digit2' || e.code === 'Numpad2') targetIndex = 1;
                else if (e.code === 'Digit3' || e.code === 'Numpad3') targetIndex = 2;
                else if (e.code === 'Digit4' || e.code === 'Numpad4') targetIndex = 3;
                
                if (targetIndex !== -1 && targetIndex < cards.length) {
                    cards[targetIndex].click();
                }
            }

            if (e.code === 'Escape') { 
                if (game && game.isPlaying && !game.isGameOver) { 
                    if (levelUpModal.classList.contains('hidden')) game.togglePause(); 
                    return;
                }

                const mdModal = document.getElementById('monster-detail-modal');
                if (mdModal && !mdModal.classList.contains('hidden')) {
                    document.getElementById('md-close-btn').click();
                    return;
                }

                const shopTooltip = document.getElementById('shop-tooltip');
                if (shopTooltip && !shopTooltip.classList.contains('hidden')) {
                    document.getElementById('tooltip-close-btn').click();
                    return;
                }

                const charSelect = document.getElementById('char-select-screen');
                if (charSelect && !charSelect.classList.contains('hidden')) {
                    document.getElementById('back-to-diff-btn').click();
                    return;
                }

                const dungeonSelect = document.getElementById('dungeon-select-screen');
                if (dungeonSelect && !dungeonSelect.classList.contains('hidden')) {
                    document.getElementById('dungeon-back-btn').click();
                    return;
                }

                const bestiaryScreen = document.getElementById('bestiary-screen');
                if (bestiaryScreen && !bestiaryScreen.classList.contains('hidden')) {
                    document.getElementById('close-bestiary-btn').click();
                    return;
                }

                const shopLayer = document.getElementById('shop-layer');
                if (shopLayer && !shopLayer.classList.contains('hidden')) {
                    document.getElementById('close-shop-btn').click();
                    return;
                }
            } 
        });

        game = new Game({
            onGameOver: (result) => {
                const title = document.getElementById('game-over-title'); 
                title.innerText = result.isVictory ? "승리" : "게임 오버"; 
                title.style.color = result.isVictory ? "#ffd700" : "#cc3333";
                
                const m = Math.floor(result.survivedTime / 60); 
                const s = Math.floor(result.survivedTime % 60); 
                const timeBonus = Math.floor(result.survivedTime); 
                const victoryBonus = result.isVictory ? 500 : 0; 
                const seedMult = result.diffConfig.seedMult;
                const totalReward = Math.floor((timeBonus + victoryBonus) * seedMult) + result.collectedSouls;

                document.getElementById('survive-time').innerText = `${m}:${s.toString().padStart(2,'0')}`; 
                document.getElementById('earned-souls').innerText = result.collectedSouls; 
                document.getElementById('time-bonus').innerText = Math.floor(timeBonus * seedMult) + (result.isVictory ? ` (+${Math.floor(500*seedMult)} 승리 보너스)` : ""); 
                document.getElementById('total-earned').innerText = totalReward;
                
                const unlockMsg = document.getElementById('unlock-msg');
                unlockMsg.innerText = "";
                
                if (result.isVictory) {
                    if (result.difficulty === 1 && Shop.unlockDifficulty(result.stageId, 2)) unlockMsg.innerText = "✨ 나이트메어 난이도 해금! ✨";
                    else if (result.difficulty === 2 && Shop.unlockDifficulty(result.stageId, 3)) unlockMsg.innerText = "🔥 지옥 난이도 해금! 🔥";
                }

                Shop.addSouls(totalReward); 
                document.getElementById('game-over-modal').classList.remove('hidden');
            },
            onLevelUp: () => {
                document.getElementById('level-up-modal').classList.remove('hidden');
            },
            onPauseChange: (isPaused) => {
                const modal = document.getElementById('status-modal');
                if (isPaused) { 
                    modal.classList.remove('hidden'); 
                    updateStatusWindow(); 
                } else { 
                    modal.classList.add('hidden'); 
                    document.getElementById('blessing-detail-modal').classList.add('hidden'); 
                }
            },
            onStageUnlock: (stageId) => {
                if (Shop.unlockStage(stageId)) {
                    game.textPool.get().reset(game.player.x, game.player.y - 150, "✨ 새로운 지역 해금! ✨", "#00ffff", 1.5);
                    console.log(`Stage ${stageId} Unlocked!`);
                }
            },
            onUnlockDifficulty: (stageId, diffId) => {
                if (Shop.unlockDifficulty(stageId, diffId)) {
                    game.textPool.get().reset(game.player.x, game.player.y - 150, "✨ 새로운 난이도 해금! ✨", "#ffd700", 1.5);
                    console.log(`Stage ${stageId} - Difficulty ${diffId} Unlocked!`);
                }
            }
        });

    } catch (err) {
        console.error("Failed to load:", err);
        const loadingText = document.getElementById('loading-text');
        if (loadingText) {
            loadingText.innerText = '에셋 로딩 오류';
            loadingText.style.color = '#f55';
        }
    }
});