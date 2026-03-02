/* src/game.js */
import { Player, Bow, Summon } from './actors.js';
import { Enemy, Boss, Obstacle, Gem, Projectile, Destructible } from './world.js';
import { Upgrades } from './system.js'; 
import { Sprite, FloatingText, Particle, Shop } from './core.js';
import { Input, ObjectPool, Quadtree, Camera } from './utils.js';
import { Assets } from './assets.js';
import { audio } from './utils.js'; // [수정] 순환 참조 해결을 위해 utils에서 직접 가져옴

export const DiffConfigs = [
    { id:0, key:'normal', name:'NORMAL', hpMult:1, dmgMult:1, spdMult:1, seedMult:1, scale: 1.0, filter: 'none' },
    { id:1, key:'hard', name:'HARD', hpMult:1.5, dmgMult:1.5, spdMult:1, seedMult:1.5, scale: 1.1, filter: 'sepia(0.5) hue-rotate(-30deg)' },
    { id:2, key:'nightmare', name:'NIGHTMARE', hpMult:2, dmgMult:2, spdMult:1.25, seedMult:2, scale: 1.2, filter: 'sepia(1) hue-rotate(-50deg) saturate(2)' },
    { id:3, key:'hell', name:'HELL', hpMult:4, dmgMult:5, spdMult:1.5, seedMult:3, scale: 1.3, filter: 'grayscale(1) brightness(0.7) sepia(0.5) hue-rotate(240deg)' }
];

export class Game {
    constructor(callbacks) {
        this.canvas = document.getElementById('gameCanvas'); 
        this.ctx = this.canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false; 
        
        this.callbacks = callbacks || {
            onGameOver: () => {},
            onLevelUp: () => {},
            onPauseChange: () => {},
            onStageUnlock: () => {}, 
            onUnlockDifficulty: () => {} 
        };

        this.diffConfigs = DiffConfigs;

        this.input = new Input();
        this.width = window.innerWidth; 
        this.height = window.innerHeight;
        this.camera = new Camera(this.width, this.height);
        
        const shopStats = Shop.getStats();
        this.player = new Player(0, 0, shopStats);
        this.upgrades = new Upgrades(this, shopStats.rerollCount, shopStats.banishCount);
        
        this.isPlaying = false; 
        this.isPaused = false; 
        this.isGameOver = false;
        this.stopTimer = false; 
        
        this.maxTime = 20 * 60; 
        this.currentTime = this.maxTime; 
        this.collectedSouls = 0;
        
        this.enemyPool = new ObjectPool(() => new Enemy(), 200); 
        this.projectilePool = new ObjectPool(() => new Projectile(), 100); 
        this.bossProjectilePool = new ObjectPool(() => new Projectile(), 50); 
        this.gemPool = new ObjectPool(() => new Gem(), 50);
        this.textPool = new ObjectPool(() => new FloatingText(), 50);
        this.particlePool = new ObjectPool(() => new Particle(), 50);
        this.quadtree = new Quadtree({ x:0, y:0, w:0, h:0 }, 4);
        
        this.bow = null; 
        this.summons = []; 
        this.bosses = []; 
        this.spawnedBosses = [];
        this.obstacles = [];
        this.destructibles = [];
        this.decorations = []; 
        
        this.lastTime = 0; 
        this.enemySpawnTimer = 0;
        
        this.selectedChar = 'short';
        this.selectedCharName = '단궁'; 
        this.selectedStage = 0;
        this.selectedDifficulty = 0;
        
        this.stageUnlockTriggered = false;
        this.hardUnlockTriggered = false;

        this.wasDashPressed = false;
        this.barrelTimer = 0;
        this.chestTimer = 0;
        this.towerTimer = 0; 

        const starContainer = document.getElementById('awaken-stars-container');
        if (starContainer) starContainer.innerHTML = '';
        
        this.resize(); 
        window.addEventListener('resize', () => this.resize()); 
    }

    resize() { 
        this.width = this.canvas.width = window.innerWidth; 
        this.height = this.canvas.height = window.innerHeight; 
        this.ctx.imageSmoothingEnabled = false; 
        if(this.camera) this.camera.resize(this.width, this.height); 
    }

    start(stageId, difficultyId, charId, charName) {
        this.selectedStage = stageId;
        this.selectedDifficulty = difficultyId;
        this.selectedChar = charId;
        this.selectedCharName = charName;
        
        this.isPlaying = true; 
        this.restartGameLogic(); 
        
        // [신규] 스테이지 진입 시 해당 스테이지에 맞는 BGM 재생
        if (typeof audio !== 'undefined' && audio) {
            audio.playBGM(stageId);
        }

        this.lastTime = performance.now(); 
        requestAnimationFrame(t => this.loop(t)); 
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        this.callbacks.onPauseChange(this.isPaused);
    }
    
    restartGameLogic() {
        this.isPaused = false; 
        this.isGameOver = false; 
        this.currentTime = this.maxTime; 
        this.collectedSouls = 0;
        this.stopTimer = false;
        
        this.stageUnlockTriggered = false;
        this.hardUnlockTriggered = false;

        // [수정] 게임 재시작 시 체력 바 위의 별 UI 초기화
        const starContainer = document.getElementById('awaken-stars-container');
        if (starContainer) starContainer.innerHTML = '';
        
        const shopStats = Shop.getStats(); 
        
        this.applyCharacterStats(shopStats);
        
        this.player.reset(shopStats);
        this.player.setCharacter(this.selectedChar); 
        this.revivalCount = shopStats.revivalCount;
        
        this.collectedSouls = shopStats.startSouls || 0; 
        document.getElementById('ingame-souls').innerText = `🌱 ${this.collectedSouls}`;
        document.getElementById('boss-hud').classList.add('hidden'); 

        this.enemySpawnTimer = 0; 
        this.bosses = []; 
        this.spawnedBosses = [];
        
        [this.enemyPool, this.gemPool, this.projectilePool, this.bossProjectilePool, this.textPool, this.particlePool].forEach(p => { 
            [...p.active].forEach(o => p.release(o)); 
        });
        
        this.bow = new Bow(this.player, this.projectilePool, shopStats); 
        this.bow.baseRange = 220; 
        this.bow.updateStats(shopStats);

        this.upgrades.reset(shopStats.rerollCount, shopStats.banishCount);

        this.summons = [];
        const st = shopStats;

        if (st.fox && st.fox.lv > 0) {
            const count = 1 + (st.fox.cloneLv || 0);
            for (let i = 0; i < count; i++) {
                this.summons.push(new Summon(this.player, this.projectilePool, { 
                    type: 'fox', lv: st.fox.lv, strLv: st.fox.strLv, critLv: st.fox.critLv, cloneLv: st.fox.cloneLv, index: i, total: count 
                }));
            }
        }

        if (st.wolf && st.wolf.lv > 0) {
            const count = 1 + (st.wolf.cloneLv || 0);
            for (let i = 0; i < count; i++) {
                this.summons.push(new Summon(this.player, this.projectilePool, { 
                    type: 'wolf', lv: st.wolf.lv, strLv: st.wolf.strLv, critLv: st.wolf.critLv, cloneLv: st.wolf.cloneLv, index: i, total: count 
                }));
            }
        }

        if (st.spirit && st.spirit.lv > 0) {
            const count = 1 + (st.spirit.cloneLv || 0);
            for (let i = 0; i < count; i++) {
                this.summons.push(new Summon(this.player, this.projectilePool, { 
                    type: 'spirit', lv: st.spirit.lv, strLv: st.spirit.strLv, critLv: st.spirit.critLv, cloneLv: st.spirit.cloneLv, index: i, total: count 
                }));
            }
        }

        if (st.golem && st.golem.lv > 0) {
            this.summons.push(new Summon(this.player, this.projectilePool, { 
                type: 'golem', lv: st.golem.lv, strLv: st.golem.strLv, critLv: st.golem.critLv, fistLv: st.golem.fistLv, index: 0, total: 1 
            }));
        }

        if (st.dragon && st.dragon.lv > 0) {
            this.summons.push(new Summon(this.player, this.projectilePool, { 
                type: 'dragon', lv: st.dragon.lv, strLv: st.dragon.strLv, critLv: st.dragon.critLv, evoLv: st.dragon.evoLv, index: 0, total: 1 
            }));
        }

        if (shopStats.startExp > 0) { 
            setTimeout(() => { 
                const leveledUp = this.player.gainExp(shopStats.startExp); 
                if (leveledUp) this.triggerLevelUp(); 
            }, 100); 
        }
        
        this.obstacles = [];
        this.destructibles = [];
        this.decorations = []; 
        this.barrelTimer = 0;
        this.chestTimer = 0;
        this.towerTimer = 0; 

        this.initMapObjects();

        this.activeQuests = [];
        
        // 1차 각성 퀘스트 세팅
        this.activeQuests.push({ 
            id: 'quest-awk1', type: 'level', target: 30, completed: false,
            title: '1차 각성을 위한 준비 ⭐', desc: '캐릭터 레벨 30 달성' 
        });

        // 무기 진화 퀘스트 동적 텍스트 및 진행도 span 세팅
        let evoDesc = '';
        if (this.selectedChar === 'short') evoDesc = '속사 LV(<span id="evo-req1">0</span>/10), 활시위강화 LV(<span id="evo-req2">0</span>/15) 달성';
        else if (this.selectedChar === 'long') evoDesc = '활시위강화 LV(<span id="evo-req1">0</span>/15), 멀티샷 LV(<span id="evo-req2">0</span>/10) 달성';
        else if (this.selectedChar === 'cross') evoDesc = '정밀타격 LV(<span id="evo-req1">0</span>/15), 도탄 LV(<span id="evo-req2">0</span>/10) 달성';
        else if (this.selectedChar === 'ballista') evoDesc = '정밀타격 LV(<span id="evo-req1">0</span>/10), 치명적일격 LV(<span id="evo-req2">0</span>/15) 달성';

        this.activeQuests.push({ 
            id: 'quest-evo', type: 'level', target: 999, completed: false,
            title: `무기 진화를 위하여 🗡️`, desc: evoDesc 
        });
        
        if (this.selectedStage === 0) {
            if (this.selectedDifficulty === 0 && Shop.getUnlockedDiff(0) < 1) {
                this.activeQuests.push({ id: 'quest-stg-1', type: 'time', targetTime: 15 * 60, completed: false, title: '이그드라실:심층 하드 난이도 개방 ⏳', desc: '해당 스테이지에서 15분 생존' });
            }
            if (this.selectedDifficulty === 1) {
                if (!Shop.isStageUnlocked(1)) {
                    this.activeQuests.push({ id: 'quest-stg-1', type: 'time', targetTime: 15 * 60, completed: false, title: '이그드라실:뿌리 지역 개방 ⏳', desc: '해당 스테이지에서 15분 생존' });
                }
                if (Shop.getUnlockedDiff(0) < 2) {
                    this.activeQuests.push({ id: 'quest-stg-2', type: 'clear', completed: false, title: '심층 나이트메어 난이도 개방 ☠️', desc: '20분 생존 및 최종 보스 처치' });
                }
            }
            if (this.selectedDifficulty === 2 && Shop.getUnlockedDiff(0) < 3) {
                this.activeQuests.push({ id: 'quest-stg-2', type: 'clear', completed: false, title: '심층 지옥 난이도 개방 👿', desc: '20분 생존 및 최종 보스 처치' });
            }
        } else if (this.selectedStage === 1) {
            if (this.selectedDifficulty === 0 && Shop.getUnlockedDiff(1) < 1) {
                this.activeQuests.push({ id: 'quest-stg-1', type: 'time', targetTime: 15 * 60, completed: false, title: '이그드라실:뿌리 하드 난이도 개방 ⏳', desc: '해당 스테이지에서 15분 생존' });
            }
            if (this.selectedDifficulty === 1) {
                if (!Shop.isStageUnlocked(2)) {
                    this.activeQuests.push({ id: 'quest-stg-1', type: 'time', targetTime: 15 * 60, completed: false, title: '이그드라실:중층 지역 개방 ⏳', desc: '해당 스테이지에서 15분 생존' });
                }
                if (Shop.getUnlockedDiff(1) < 2) {
                    this.activeQuests.push({ id: 'quest-stg-2', type: 'clear', completed: false, title: '뿌리 나이트메어 난이도 개방 ☠️', desc: '20분 생존 및 최종 보스 처치' });
                }
            }
            if (this.selectedDifficulty === 2 && Shop.getUnlockedDiff(1) < 3) {
                this.activeQuests.push({ id: 'quest-stg-2', type: 'clear', completed: false, title: '뿌리 지옥 난이도 개방 👿', desc: '20분 생존 및 최종 보스 처치' });
            }
        } else if (this.selectedStage === 2) {
            if (this.selectedDifficulty === 0 && Shop.getUnlockedDiff(2) < 1) {
                this.activeQuests.push({ id: 'quest-stg-1', type: 'time', targetTime: 15 * 60, completed: false, title: '이그드라실:중층 하드 난이도 개방 ⏳', desc: '해당 스테이지에서 15분 생존' });
            }
            if (this.selectedDifficulty === 1) {
                // [신규] 상층 지역 개방 퀘스트 추가
                if (!Shop.isStageUnlocked(3)) {
                    this.activeQuests.push({ id: 'quest-stg-1', type: 'time', targetTime: 15 * 60, completed: false, title: '이그드라실:상층 지역 개방 ⏳', desc: '해당 스테이지에서 15분 생존' });
                }
                if (Shop.getUnlockedDiff(2) < 2) {
                    this.activeQuests.push({ id: 'quest-stg-2', type: 'clear', completed: false, title: '중층 나이트메어 난이도 개방 ☠️', desc: '20분 생존 및 최종 보스 처치' });
                }
            }
            if (this.selectedDifficulty === 2 && Shop.getUnlockedDiff(2) < 3) {
                this.activeQuests.push({ id: 'quest-stg-2', type: 'clear', completed: false, title: '중층 지옥 난이도 개방 👿', desc: '20분 생존 및 최종 보스 처치' });
            }
        } else if (this.selectedStage === 3) {
            // [신규] 상층(Stage 3) 자체 난이도 개방 퀘스트
            // 기존 세이브 데이터에 해당 스테이지 정보가 없어 undefined가 반환될 경우를 대비해 ( || 0 ) 예외 처리 추가
            if (this.selectedDifficulty === 0 && (Shop.getUnlockedDiff(3) || 0) < 1) {
                this.activeQuests.push({ id: 'quest-stg-1', type: 'time', targetTime: 15 * 60, completed: false, title: '이그드라실:상층 하드 난이도 개방 ⏳', desc: '해당 스테이지에서 15분 생존' });
            }
            if (this.selectedDifficulty === 1 && (Shop.getUnlockedDiff(3) || 0) < 2) {
                this.activeQuests.push({ id: 'quest-stg-2', type: 'clear', completed: false, title: '상층 나이트메어 난이도 개방 ☠️', desc: '20분 생존 및 최종 보스 처치' });
            }
            if (this.selectedDifficulty === 2 && (Shop.getUnlockedDiff(3) || 0) < 3) {
                this.activeQuests.push({ id: 'quest-stg-2', type: 'clear', completed: false, title: '상층 지옥 난이도 개방 👿', desc: '20분 생존 및 최종 보스 처치' });
            }
        }

        const qHud = document.getElementById('quest-hud');
        if (qHud) {
            let questHTML = "";
            this.activeQuests.forEach(q => {
                let progText = "";
                if (q.type === 'level') {
                    // [수정] 무기 진화 퀘스트(quest-evo)가 아닐 때만 레벨 진행도를 표시합니다.
                    if (q.id !== 'quest-evo') {
                        progText = `( <span id="${q.id}-prog">1</span> / ${q.target} )`;
                    }
                } else if (q.type === 'time') {
                    const m = Math.floor(q.targetTime / 60).toString().padStart(2, '0');
                    const s = Math.floor(q.targetTime % 60).toString().padStart(2, '0');
                    progText = `( <span id="${q.id}-prog">00:00</span> / ${m}:${s} )`;
                } else if (q.type === 'clear') {
                    progText = `( <span id="${q.id}-prog">00:00 / 20:00</span> )`;
                }
                
                questHTML += `
                    <div class="quest-item" id="${q.id}">
                        <div class="quest-title">${q.title}<span id="${q.id}-check" class="hidden" style="color:#0f0;"> ✅</span></div>
                        <div class="quest-obj">${q.desc} <span style="color:#aaa;">${progText}</span> <span style="color:#fff;">▶</span></div>
                    </div>`;
            });

            qHud.innerHTML = questHTML;
            if (questHTML === "") qHud.classList.add('hidden');
            else qHud.classList.remove('hidden');
        }
    }
    
    applyCharacterStats(stats) {
        stats.classDamageMult = 1; stats.classAsMult = 1; stats.classCritMult = 1; stats.classCritDmgMult = 1;
        stats.classCritDmgAdd = 0; 
        stats.hpMult = 1; stats.classRangeMult = 1; 
        stats.classDamageReduction = 0;

        if (this.selectedChar === 'long') { 
            stats.classDamageMult = 2.0; 
            stats.classRangeMult = 2.0;
            stats.classAsMult = 0.7; 
            stats.speedBonus = (stats.speedBonus || 0) - 0.20; 
            stats.critChance = (stats.critChance || 0) - 0.10; 
        } else if (this.selectedChar === 'cross') { 
            stats.classCritMult = 1.25; 
            stats.critDamage = (stats.critDamage || 0) + 0.75; 
            stats.classRangeMult = 0.9;
            stats.classAsMult = 0.9; 
        } else if (this.selectedChar === 'ballista') { 
            stats.hpMult = 2.5;
            stats.damageReduction = (stats.damageReduction || 0) + 0.15; 
            stats.classDamageMult = 1.25;
            stats.classCritDmgAdd = 1.25; 
            stats.critChance = (stats.critChance || 0) + 0.35; 
            stats.classRangeMult = 1.35;
            stats.classAsMult = 0.7; 
            stats.speedBonus = (stats.speedBonus || 0) - 0.30;
        }
    }

    initMapObjects() {
        // [신규] 상층(Stage 3, index 3) 장식물 없음, 오브젝트 별도 지정
        if (this.selectedStage === 2) {
            for(let i=0; i<40; i++) {
                const angle = Math.random() * Math.PI * 2;
                const dist = Math.random() * 1500;
                this.decorations.push({
                    x: Math.cos(angle) * dist,
                    y: Math.sin(angle) * dist,
                    image: Assets.decoWeapon,
                    rotation: Math.random() * Math.PI * 2
                });
            }
        }

        const count = 50; 
        for(let i=0; i<count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 300 + Math.random() * 1200;
            this.generateRandomMapObject(Math.cos(angle)*dist, Math.sin(angle)*dist);
        }
    }

    generateRandomMapObject(x, y) {
        if (this.selectedStage === 1) { 
            const r = Math.random();
            if (r < 0.6) { 
                const type = Math.random() < 0.7 ? 'vine' : 'thorn_vine';
                this.obstacles.push(new Obstacle(x, y, type));
            } else if (r < 0.90) { 
                this.obstacles.push(new Obstacle(x, y, 'stump'));
            } else if (r < 0.98) {
                this.obstacles.push(new Obstacle(x, y, 'rock')); 
            } else if (r < 0.995) {
                this.destructibles.push(new Destructible(x, y, 'barrel'));
            } else {
                this.destructibles.push(new Destructible(x, y, 'chest'));
            }
        } else if (this.selectedStage === 2) {
            const r = Math.random();
            if (r < 0.5) {
                this.obstacles.push(new Obstacle(x, y, 'pillar'));
            } else if (r < 0.8) {
                this.obstacles.push(new Obstacle(x, y, 'rock'));
            } else if (r < 0.95) {
                this.destructibles.push(new Destructible(x, y, 'barricade'));
            } else {
                this.destructibles.push(new Destructible(x, y, 'chest'));
            }
        } else if (this.selectedStage === 3) {
            // [신규] 이그드라실: 상층 맵 오브젝트 구성
            const r = Math.random();
            if (r < 0.2) this.obstacles.push(new Obstacle(x, y, 'tree'));
            else if (r < 0.4) this.obstacles.push(new Obstacle(x, y, 'rock'));
            else if (r < 0.6) this.obstacles.push(new Obstacle(x, y, 'fence'));
            else if (r < 0.98) this.obstacles.push(new Obstacle(x, y, 'elf_trap')); // 덫
            else if (r < 0.995) this.destructibles.push(new Destructible(x, y, 'barrel'));
            else this.destructibles.push(new Destructible(x, y, 'chest'));
        } else { 
            const r = Math.random();
            if (r < 0.1) this.obstacles.push(new Obstacle(x, y, 'tree_large'));
            else if (r < 0.2) this.obstacles.push(new Obstacle(x, y, 'fence'));
            else if (r < 0.7) this.obstacles.push(new Obstacle(x, y, 'tree'));
            else if (r < 0.98) this.obstacles.push(new Obstacle(x, y, 'rock'));
            else if (r < 0.995) this.destructibles.push(new Destructible(x, y, 'barrel'));
            else this.destructibles.push(new Destructible(x, y, 'chest'));
        }
    }

    updateMapGeneration(dt) {
        const removeDist = 1800; const spawnDistMin = 1200; const spawnDistMax = 1600; 
        const checkAndReposition = (list) => {
            for(let i=0; i<list.length; i++) {
                const obj = list[i];
                if (obj instanceof Destructible && !obj.active) {
                    list.splice(i, 1);
                    const angle = Math.random() * Math.PI * 2;
                    const dist = spawnDistMin + Math.random() * (spawnDistMax - spawnDistMin);
                    this.generateRandomMapObject(this.player.x + Math.cos(angle) * dist, this.player.y + Math.sin(angle) * dist);
                    i--; continue;
                }
                const dx = obj.x - this.player.x; const dy = obj.y - this.player.y;
                if (dx*dx + dy*dy > removeDist * removeDist) {
                    const angle = Math.random() * Math.PI * 2;
                    const dist = spawnDistMin + Math.random() * (spawnDistMax - spawnDistMin);
                    let spawnAngle = angle;
                    if (Math.abs(this.input.lastMoveX) > 0 || Math.abs(this.input.lastMoveY) > 0) {
                         const moveAngle = Math.atan2(this.input.lastMoveY, this.input.lastMoveX);
                         spawnAngle = moveAngle + (Math.random() - 0.5) * Math.PI; 
                    }
                    obj.x = this.player.x + Math.cos(spawnAngle) * dist;
                    obj.y = this.player.y + Math.sin(spawnAngle) * dist;
                    if (obj instanceof Destructible) { obj.hp = obj.maxHp; obj.active = true; } 
                    else if (obj instanceof Obstacle) { list.splice(i, 1); this.generateRandomMapObject(obj.x, obj.y); i--; }
                }
            }
        };
        checkAndReposition(this.obstacles);
        checkAndReposition(this.destructibles);
    }

    completeQuest(itemId, checkId) {
        const check = document.getElementById(checkId);
        if(check) check.classList.remove('hidden');
        
        const item = document.getElementById(itemId);
        if(item) {
            const rect = item.getBoundingClientRect();
            this.spawnUIFireworks(rect);
            if (audio) audio.playQuestClear(); // [신규] 퀘스트 완료 폭죽 소리 연출
            
            setTimeout(() => {
                item.classList.add('completed');
                setTimeout(() => item.remove(), 500);
            }, 1000);
        }
    }

    spawnUIFireworks(rect) {
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        for(let i=0; i<40; i++) {
            const p = document.createElement('div');
            p.className = 'ui-particle';
            document.body.appendChild(p);
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 150 + 50;
            const tx = Math.cos(angle) * speed;
            const ty = Math.sin(angle) * speed;
            p.style.left = centerX + 'px';
            p.style.top = centerY + 'px';
            p.style.backgroundColor = ['#ffd700', '#ffaa00', '#ffffff', '#00ffaa'][Math.floor(Math.random()*4)];
            
            p.animate([
                { transform: 'translate(0,0) scale(1)', opacity: 1 },
                { transform: `translate(${tx}px, ${ty}px) scale(0)`, opacity: 0 }
            ], { duration: 600 + Math.random()*400, easing: 'ease-out' }).onfinish = () => p.remove();
        }
    }

    triggerLevelUp() { 
        this.isPaused = true; 
        this.upgrades.showLevelUpUI(); 
        this.callbacks.onLevelUp();
    }

    triggerGameOver(isVictory) {
        this.isGameOver = true; 
        const survived = this.maxTime - this.currentTime;
        const resultData = {
            isVictory: isVictory,
            survivedTime: survived,
            collectedSouls: this.collectedSouls,
            difficulty: this.selectedDifficulty,
            stageId: this.selectedStage, 
            diffConfig: DiffConfigs[this.selectedDifficulty]
        };
        this.callbacks.onGameOver(resultData);
    }

    loop(timestamp) {
        if (!this.isPlaying) return;
        const dt = (timestamp - this.lastTime) / 1000; this.lastTime = timestamp;
        const inputVec = this.input.getVector(this.player.x, this.player.y, this.camera);
        if (inputVec.x !== 0 || inputVec.y !== 0) { this.input.lastMoveX = inputVec.x; this.input.lastMoveY = inputVec.y; }

        if (!this.isPaused && !this.isGameOver) { this.update(dt); }
        this.draw(); requestAnimationFrame(t => this.loop(t));
    }

    update(dt) {
        // [신규] 배속 시스템 적용 (플레이어는 영향받지 않도록 dt 분리)
        let speedMult = 1.0;
        if (typeof audio !== 'undefined' && audio.settings) {
            speedMult = audio.settings.speed;
        }
        const gameDt = dt * speedMult;

        this.activeQuests.forEach(q => {
            if (q.completed) return;
            
            if (q.id === 'quest-evo') {
                if (this.player.isEvolved) {
                    q.completed = true;
                    this.completeQuest(q.id, `${q.id}-check`);
                } else if (this.upgrades && this.upgrades.acquired) {
                    // 무기별 요구 카드 레벨 실시간 업데이트
                    const req1 = document.getElementById('evo-req1');
                    const req2 = document.getElementById('evo-req2');
                    const acq = this.upgrades.acquired;
                    
                    if (req1 && req2) {
                        if (this.selectedChar === 'short') {
                            req1.innerText = Math.min(10, acq['rapidfire'] || 0);
                            req2.innerText = Math.min(15, acq['damage_flat'] || 0);
                        } else if (this.selectedChar === 'long') {
                            req1.innerText = Math.min(15, acq['damage_flat'] || 0);
                            req2.innerText = Math.min(10, acq['multishot'] || 0);
                        } else if (this.selectedChar === 'cross') {
                            req1.innerText = Math.min(15, acq['crit_rate'] || 0);
                            req2.innerText = Math.min(10, acq['bounce'] || 0);
                        } else if (this.selectedChar === 'ballista') {
                            req1.innerText = Math.min(10, acq['crit_rate'] || 0);
                            req2.innerText = Math.min(15, acq['crit_dmg'] || 0);
                        }
                    }
                }
            } else if (q.type === 'level') {
                const prog = document.getElementById(`${q.id}-prog`);
                if(prog) prog.innerText = Math.min(q.target, this.player.level);
                if (this.player.level >= q.target) {
                    q.completed = true;
                    this.completeQuest(q.id, `${q.id}-check`);
                    
                    // 1차 각성 완료 시 2차 각성 퀘스트 생성 및 UI 갱신
                    if (q.id === 'quest-awk1') {
                        this.activeQuests.push({ 
                            id: 'quest-awk2', type: 'level', target: 65, completed: false,
                            title: '2차 각성을 위한 준비 🌟', desc: '캐릭터 레벨 65 달성' 
                        });
                        const qHud = document.getElementById('quest-hud');
                        if (qHud) {
                            qHud.insertAdjacentHTML('beforeend', `
                                <div class="quest-item" id="quest-awk2">
                                    <div class="quest-title">2차 각성을 위한 준비 🌟<span id="quest-awk2-check" class="hidden" style="color:#0f0;"> ✅</span></div>
                                    <div class="quest-obj">캐릭터 레벨 65 달성 <span style="color:#aaa;">( <span id="quest-awk2-prog">${this.player.level}</span> / 65 )</span> <span style="color:#fff;">▶</span></div>
                                </div>
                            `);
                        }
                    }
                }
            } else if (q.type === 'time') {
                const elapsed = this.maxTime - this.currentTime;
                const m = Math.floor(elapsed / 60).toString().padStart(2,'0');
                const s = Math.floor(elapsed % 60).toString().padStart(2,'0');
                const prog = document.getElementById(`${q.id}-prog`);
                if(prog) prog.innerText = `${m}:${s}`;
                
                if (elapsed >= q.targetTime) {
                    q.completed = true;
                    this.completeQuest(q.id, `${q.id}-check`);
                }
            } else if (q.type === 'clear') {
                const elapsed = this.maxTime - this.currentTime;
                const prog = document.getElementById(`${q.id}-prog`);
                if(prog) {
                    if (elapsed < 20 * 60) {
                        const m = Math.floor(elapsed / 60).toString().padStart(2,'0');
                        const s = Math.floor(elapsed % 60).toString().padStart(2,'0');
                        prog.innerText = `${m}:${s} / 20:00`;
                    } else {
                        prog.innerText = `보스 처치 대기중...`;
                        prog.style.color = '#ffaa00';
                    }
                }
            }
        });

        const bossHud = document.getElementById('boss-hud');
        if (this.bosses.length > 0) {
            const mainBoss = this.bosses[this.bosses.length - 1];
            bossHud.classList.remove('hidden');
            const hpPct = Math.max(0, (mainBoss.hp / mainBoss.maxHp) * 100);
            document.getElementById('boss-hp-bar').style.width = `${hpPct}%`;
            
            let bossName = "보스";
            if(mainBoss.type==='final') bossName = "☠️ 에이션트 드래곤";
            else if(mainBoss.type==='final_root') bossName = "☠️ 에이션트 루트 드래곤";
            else if(mainBoss.type==='golem') bossName = "강철 골렘";
            else if(mainBoss.type==='wyvern') bossName = "거대 와이번";
            else if(mainBoss.type==='zombie') bossName = "거대 좀비";
            else if(mainBoss.type==='skeleton') bossName = "거대 스켈레톤";
            else if(mainBoss.type==='bat') bossName = "거대 박쥐";
            else if(mainBoss.type==='slime') bossName = "거대 슬라임";
            else if(mainBoss.type==='mushroom') bossName = "거대 버섯";
            else if(mainBoss.type==='stump') bossName = "거대 그루터기";
            else if(mainBoss.type==='c_spirit') bossName = "거대 감염된 비홀더";
            else if(mainBoss.type==='balrog') bossName = "거대 발록";
            else if(mainBoss.type==='ghoul') bossName = "거대 구울";
            else if(mainBoss.type==='v_stump') bossName = "거대 덩쿨그루터기";
            else if(mainBoss.type==='boss_skeleton_soldier') bossName = "거대 병사 스켈레톤";
            else if(mainBoss.type==='boss_zombie_soldier') bossName = "거대 병사 좀비";
            else if(mainBoss.type==='boss_c_stump_enhanced') bossName = "거대 타락 그루터기(강화)";
            else if(mainBoss.type==='boss_imperial_knight') bossName = "거대 제국 기사";
            else if(mainBoss.type==='boss_imperial_wraith') bossName = "타락한 제국 망령"; 
            else if(mainBoss.type==='boss_imperial_wraith_enhanced') bossName = "타락한 제국 망령(강화)"; 
            else if(mainBoss.type==='fallen_king') bossName = "타락한 왕";
            else if(mainBoss.type==='boss_giant_black_dragon') bossName = "거대 블랙 드래곤";
            else if(mainBoss.type==='boss_nimble_guard') bossName = "날렵한 가디언 엘프";
            else if(mainBoss.type==='boss_nimble_elite_archer') bossName = "날렵한 정예 궁병 엘프";
            else if(mainBoss.type==='boss_nimble_elite_warrior') bossName = "날렵한 정예 전사 엘프";
            else if(mainBoss.type==='boss_nimble_elite_knight') bossName = "날렵한 정예 기사 엘프";
            else if(mainBoss.type==='boss_corr_lord') bossName = "타락한 엘프 로드";
            else if(mainBoss.type==='boss_corr_king') bossName = "☠️ 타락한 엘프 왕";
            document.getElementById('boss-name').innerText = bossName;
        } else {
            bossHud.classList.add('hidden');
        }

        if (!this.stopTimer) {
            this.currentTime -= gameDt;
            if (this.currentTime <= 0) { 
                this.currentTime = 0; 
                this.stopTimer = true;
                [...this.enemyPool.active].forEach(e => { e.active = false; this.enemyPool.release(e); });
                for(let i=this.bosses.length-1; i>=0; i--) { 
                    if(this.bosses[i].type !== 'final' && this.bosses[i].type !== 'final_root' && this.bosses[i].type !== 'fallen_king' && this.bosses[i].type !== 'boss_corr_king') this.bosses.splice(i, 1); 
                }
                
                if (this.selectedStage === 0 && !this.spawnedBosses.includes(0)) { 
                    this.spawnBoss('final', 15000 * DiffConfigs[this.selectedDifficulty].hpMult); 
                    this.spawnedBosses.push(0); 
                    this.textPool.get().reset(this.player.x, this.player.y - 100, "☠️ 에이션트 드래곤 강림!", true);
                }
                else if (this.selectedStage === 1 && !this.spawnedBosses.includes(0)) {
                    this.spawnBoss('final_root', 35000 * DiffConfigs[this.selectedDifficulty].hpMult); 
                    this.spawnedBosses.push(0); 
                    this.textPool.get().reset(this.player.x, this.player.y - 100, "☠️ 에이션트 뿌리 드래곤 강림!", true);
                }
                else if (this.selectedStage === 2 && !this.spawnedBosses.includes(0)) {
                    this.spawnBoss('fallen_king', 40000 * DiffConfigs[this.selectedDifficulty].hpMult); 
                    this.spawnedBosses.push(0); 
                    this.textPool.get().reset(this.player.x, this.player.y - 100, "☠️ 폐허의 주인, 타락한 왕 강림!", true);
                }
                // [신규] 상층 최종보스
                else if (this.selectedStage === 3 && !this.spawnedBosses.includes(0)) {
                    this.spawnBoss('boss_corr_king', 75000 * DiffConfigs[this.selectedDifficulty].hpMult); 
                    this.spawnedBosses.push(0); 
                    this.textPool.get().reset(this.player.x, this.player.y - 100, "☠️ 타락한 엘프 왕 강림!", true);
                }
            }
        }

        const m = Math.floor(this.currentTime / 60); const s = Math.floor(this.currentTime % 60);
        document.getElementById('timer-display').innerText = `${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
        
        const elapsed = this.maxTime - this.currentTime;
        
        if (this.selectedStage === 0 && this.selectedDifficulty === 0) {
            if (elapsed >= 15 * 60 && !this.hardUnlockTriggered) { this.hardUnlockTriggered = true; this.callbacks.onUnlockDifficulty(0, 1); }
        }
        if (this.selectedStage === 0 && this.selectedDifficulty === 1) {
            if (elapsed >= 15 * 60 && !this.stageUnlockTriggered) { this.stageUnlockTriggered = true; this.callbacks.onStageUnlock(1); }
        }
        if (this.selectedStage === 1 && this.selectedDifficulty === 0) {
            if (elapsed >= 15 * 60 && !this.hardUnlockTriggered) { this.hardUnlockTriggered = true; this.callbacks.onUnlockDifficulty(1, 1); }
        }
        if (this.selectedStage === 1 && this.selectedDifficulty === 1) {
            if (elapsed >= 15 * 60 && !this.stageUnlockTriggered) { this.stageUnlockTriggered = true; this.callbacks.onStageUnlock(2); }
        }
        if (this.selectedStage === 2 && this.selectedDifficulty === 0) {
            if (elapsed >= 15 * 60 && !this.hardUnlockTriggered) { this.hardUnlockTriggered = true; this.callbacks.onUnlockDifficulty(2, 1); }
        }
        if (this.selectedStage === 2 && this.selectedDifficulty === 1) {
            // [신규] 중층 하드에서 15분 생존 시 상층(Stage 3) 개방
            if (elapsed >= 15 * 60 && !this.stageUnlockTriggered) { this.stageUnlockTriggered = true; this.callbacks.onStageUnlock(3); }
        }
        if (this.selectedStage === 3 && this.selectedDifficulty === 0) {
            // [신규] 상층 노말에서 15분 생존 시 상층 하드 개방
            if (elapsed >= 15 * 60 && !this.hardUnlockTriggered) { this.hardUnlockTriggered = true; this.callbacks.onUnlockDifficulty(3, 1); }
        }

        this.barrelTimer += gameDt; if (this.barrelTimer >= 40) { this.barrelTimer = 0; this.spawnFixedDestructible('barrel'); }
        this.chestTimer += gameDt; if (this.chestTimer >= 90) { this.chestTimer = 0; this.spawnFixedDestructible('chest'); }

        if (this.selectedStage === 2) {
            this.towerTimer += gameDt;
            if (this.towerTimer >= 25) {
                this.towerTimer = 0;
                const towerEnemy = this.enemyPool.get();
                const angle = Math.random() * Math.PI * 2;
                const r = this.width / 2 + 100;
                const diffConfig = DiffConfigs[this.selectedDifficulty];
                towerEnemy.reset(this.player.x + Math.cos(angle)*r, this.player.y + Math.sin(angle)*r, { type: 'tower', hpMult: diffConfig.hpMult }, diffConfig.scale, diffConfig.filter);
            }
        }

        const diffMult = DiffConfigs[this.selectedDifficulty].hpMult;

        if (this.selectedStage === 0) {
            if (elapsed >= 3 * 60 && !this.spawnedBosses.includes(17)) { this.spawnBoss('slime', 250 * diffMult); this.spawnedBosses.push(17); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 슬라임 등장!", true); }
            if (elapsed >= 6 * 60 && !this.spawnedBosses.includes(14)) { this.spawnBoss('bat', 500 * diffMult); this.spawnedBosses.push(14); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 박쥐 등장!", true); }
            if (elapsed >= 9 * 60 && !this.spawnedBosses.includes(11)) { this.spawnBoss('skeleton', 1000 * diffMult); this.spawnedBosses.push(11); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 스켈레톤 등장!", true); }
            if (elapsed >= 12 * 60 && !this.spawnedBosses.includes(8)) { this.spawnBoss('zombie', 2000 * diffMult); this.spawnedBosses.push(8); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 좀비 등장!", true); }
            if (elapsed >= 15 * 60 && !this.spawnedBosses.includes(5)) { this.spawnBoss('golem', 3500 * diffMult); this.spawnedBosses.push(5); this.textPool.get().reset(this.player.x, this.player.y - 100, "강철 골렘 등장!", true); }
            if (elapsed >= 18 * 60 && !this.spawnedBosses.includes(2)) { this.spawnBoss('wyvern', 5000 * diffMult); this.spawnedBosses.push(2); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 와이번 등장!", true); }
        } else if (this.selectedStage === 1) {
            if (elapsed >= 3 * 60 && !this.spawnedBosses.includes(17)) { this.spawnBoss('mushroom', 800 * diffMult); this.spawnedBosses.push(17); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 버섯 등장!", true); }
            if (elapsed >= 6 * 60 && !this.spawnedBosses.includes(14)) { this.spawnBoss('stump', 1500 * diffMult); this.spawnedBosses.push(14); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 그루터기 등장!", true); }
            if (elapsed >= 9 * 60 && !this.spawnedBosses.includes(11)) { this.spawnBoss('c_spirit', 3500 * diffMult); this.spawnedBosses.push(11); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 감염된 비홀더 등장!", true); }
            if (elapsed >= 12 * 60 && !this.spawnedBosses.includes(8)) { this.spawnBoss('balrog', 5500 * diffMult); this.spawnedBosses.push(8); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 발록 등장!", true); }
            if (elapsed >= 15 * 60 && !this.spawnedBosses.includes(5)) { this.spawnBoss('ghoul', 8000 * diffMult); this.spawnedBosses.push(5); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 구울 등장!", true); }
            if (elapsed >= 18 * 60 && !this.spawnedBosses.includes(2)) { this.spawnBoss('v_stump', 15000 * diffMult); this.spawnedBosses.push(2); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 덩쿨그루터기 등장!", true); }
        } else if (this.selectedStage === 2) {
            if (elapsed >= 3 * 60 && !this.spawnedBosses.includes(17)) { this.spawnBoss('boss_skeleton_soldier', 1500 * diffMult); this.spawnedBosses.push(17); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 병사 스켈레톤 등장!", true); }
            if (elapsed >= 6 * 60 && !this.spawnedBosses.includes(14)) { this.spawnBoss('boss_zombie_soldier', 2500 * diffMult); this.spawnedBosses.push(14); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 병사 좀비 등장!", true); }
            if (elapsed >= 9 * 60 && !this.spawnedBosses.includes(11)) { this.spawnBoss('boss_c_stump_enhanced', 4500 * diffMult); this.spawnedBosses.push(11); this.textPool.get().reset(this.player.x, this.player.y - 100, "강화된 거대 그루터기 등장!", true); }
            if (elapsed >= 12 * 60 && !this.spawnedBosses.includes(8)) { this.spawnBoss('boss_imperial_knight', 9000 * diffMult); this.spawnedBosses.push(8); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 제국 기사 등장!", true); }
            if (elapsed >= 15 * 60 && !this.spawnedBosses.includes(5)) { this.spawnBoss('boss_imperial_wraith', 15000 * diffMult); this.spawnedBosses.push(5); this.textPool.get().reset(this.player.x, this.player.y - 100, "타락한 제국 망령 등장!", true); }
            if (elapsed >= 18 * 60 && !this.spawnedBosses.includes(2)) { this.spawnBoss('boss_imperial_wraith_enhanced', 25000 * diffMult); this.spawnedBosses.push(2); this.textPool.get().reset(this.player.x, this.player.y - 100, "강화된 제국 망령 등장!", true); }
        } else if (this.selectedStage === 3) {
            // [신규] 상층 보스 스폰 (7종)
            if (elapsed >= 2.5 * 60 && !this.spawnedBosses.includes(17)) { this.spawnBoss('boss_giant_black_dragon', 3000 * diffMult); this.spawnedBosses.push(17); this.textPool.get().reset(this.player.x, this.player.y - 100, "거대 블랙 드래곤 등장!", true); }
            if (elapsed >= 5 * 60 && !this.spawnedBosses.includes(14)) { this.spawnBoss('boss_nimble_guard', 4500 * diffMult); this.spawnedBosses.push(14); this.textPool.get().reset(this.player.x, this.player.y - 100, "날렵한 가디언 엘프 등장!", true); }
            if (elapsed >= 7.5 * 60 && !this.spawnedBosses.includes(11)) { this.spawnBoss('boss_nimble_elite_archer', 7500 * diffMult); this.spawnedBosses.push(11); this.textPool.get().reset(this.player.x, this.player.y - 100, "날렵한 정예 궁병 엘프 등장!", true); }
            if (elapsed >= 10 * 60 && !this.spawnedBosses.includes(8)) { this.spawnBoss('boss_nimble_elite_warrior', 14000 * diffMult); this.spawnedBosses.push(8); this.textPool.get().reset(this.player.x, this.player.y - 100, "날렵한 정예 전사 엘프 등장!", true); }
            if (elapsed >= 13 * 60 && !this.spawnedBosses.includes(5)) { this.spawnBoss('boss_nimble_elite_knight', 23000 * diffMult); this.spawnedBosses.push(5); this.textPool.get().reset(this.player.x, this.player.y - 100, "날렵한 정예 기사 엘프 등장!", true); }
            if (elapsed >= 16 * 60 && !this.spawnedBosses.includes(2)) { this.spawnBoss('boss_corr_lord', 38000 * diffMult); this.spawnedBosses.push(2); this.textPool.get().reset(this.player.x, this.player.y - 100, "타락한 엘프 로드 등장!", true); }
            // 최종 보스는 20분에 등장
        }

        this.camera.follow(this.player, dt);
        
        this.quadtree.clear(); this.quadtree.boundary = { x: this.player.x, y: this.player.y, w: this.width+200, h: this.height+200 };
        this.enemyPool.active.forEach(e => this.quadtree.insert(e)); 
        this.bosses.forEach(b => this.quadtree.insert(b));
        this.destructibles.forEach(d => { if(d.active) this.quadtree.insert(d); });
        
        const input = this.input.getVector(this.player.x, this.player.y, this.camera);
        let moveX = 0, moveY = 0;
        
        const isDashPressed = input.space;
        const isDashJustPressed = isDashPressed && !this.wasDashPressed; 
        this.wasDashPressed = isDashPressed; 

        if (this.player.dashMaxCharges > 0 && this.player.isDashing) {
            this.player.dashTime -= dt; 
            moveX = this.player.dashVec.x * this.player.speed * 3 * dt; 
            moveY = this.player.dashVec.y * this.player.speed * 3 * dt;
            this.player.invincibleTimer = 0.1; 
            if (Math.random() < 0.5) { this.particlePool.get().reset(this.player.x, this.player.y, '#55aaff'); }
            if (this.player.dashTime <= 0) this.player.isDashing = false;
        } else {
            if (this.player.dashMaxCharges > 0) {
                if (isDashJustPressed && (input.x !== 0 || input.y !== 0)) {
                     if (this.player.useDash()) {
                        this.player.isDashing = true; 
                        this.player.dashTime = 0.2; 
                        this.player.dashVec = { x: input.x, y: input.y }; 
                     }
                }
            }
            if (!this.player.isDashing) {
                moveX = input.x * this.player.speed * dt;
                moveY = input.y * this.player.speed * dt;
                
                if (this.player.slowTimer > 0) {
                    moveX *= (1 - this.player.slowAmount);
                    moveY *= (1 - this.player.slowAmount);
                }
            }
        }

        const nextX = this.player.x + moveX; const nextY = this.player.y + moveY;
        let collision = false;
        const checkSolid = (list) => {
            for (const obs of list) { 
                // [신규] 덫 판정 (관통 가능하므로 solid 검사 전에 처리)
                if (obs.isTrap) {
                    const dx = this.player.x - obs.x; const dy = this.player.y - obs.y;
                    if (dx*dx + dy*dy < (this.player.radius + 15)**2) { // 밟음 판정
                        this.player.takeDamage(5); // 데미지 5
                        this.player.applySlow(2.0, 0.4); // 2초간 40% 슬로우
                        this.textPool.get().reset(this.player.x, this.player.y - 30, "SLOW!", "#8888ff", 1.0);
                        obs.x = -9999; // 화면 밖으로 치워서 없앰(삭제효과)
                    }
                    continue; // 덫은 이동을 막지 않음
                }

                if (obs.solid === false) continue; 
                const dx = nextX - obs.x; const dy = nextY - obs.y; 
                if (dx*dx + dy*dy < (this.player.radius + obs.radius)**2) {
                    if (obs.type === 'thorn_vine') {
                        this.player.applySlow(5.0, 0.25);
                        this.camera.shake(0.2, 5);
                        this.handlePlayerDamage(2);
                    }
                    return true;
                }
            }
            return false;
        };

        // [수정] 대시 중(isDashing)일 때는 충돌 검사를 무시하고 통과 처리
        if (!this.player.isDashing && (checkSolid(this.obstacles) || checkSolid(this.destructibles))) {
            collision = true;
        }

        if (!collision) { this.player.x = nextX; this.player.y = nextY; } 
        else {
            let colX = false; 
            const checkX = () => {
                for(const obs of this.obstacles) { 
                    if((this.player.x+moveX - obs.x)**2 + (this.player.y - obs.y)**2 < (this.player.radius + obs.radius)**2) {
                        if (obs.type === 'thorn_vine') {
                            this.player.applySlow(5.0, 0.25);
                            this.handlePlayerDamage(2);
                        }
                        return true; 
                    }
                }
                for(const obs of this.destructibles) { if(obs.solid!==false && (this.player.x+moveX - obs.x)**2 + (this.player.y - obs.y)**2 < (this.player.radius + obs.radius)**2) return true; }
                return false;
            };
            if(!checkX()) this.player.x += moveX;

            let colY = false;
            const checkY = () => {
                for(const obs of this.obstacles) { 
                    if((this.player.x - obs.x)**2 + (this.player.y+moveY - obs.y)**2 < (this.player.radius + obs.radius)**2) {
                        if (obs.type === 'thorn_vine') {
                            this.player.applySlow(5.0, 0.25);
                            this.handlePlayerDamage(2);
                        }
                        return true; 
                    }
                }
                for(const obs of this.destructibles) { if(obs.solid!==false && (this.player.x - obs.x)**2 + (this.player.y+moveY - obs.y)**2 < (this.player.radius + obs.radius)**2) return true; }
                return false;
            };
            if(!checkY()) this.player.y += moveY;
        }

        this.player.update(gameDt, input);
        
        this.updateMapGeneration(gameDt);
        this.destructibles.forEach(d => d.update(gameDt));

        if (this.player.dashMaxCharges > 0) {
            const dashBar = document.getElementById('floating-dash-bar');
            
            const pcDashCount = document.getElementById('floating-dash-count');
            const mobileDashCount = document.getElementById('mobile-dash-count');
            
            const current = this.player.dashCurrentCharges;
            const max = this.player.dashMaxCharges;
            const countText = `x${current}`;
            
            if (pcDashCount) pcDashCount.innerText = countText;
            if (mobileDashCount) mobileDashCount.innerText = countText;

            if (dashBar) {
                if (this.player.dashCurrentCharges < this.player.dashMaxCharges) {
                     const pct = (1 - (this.player.dashChargeTimer / this.player.dashChargeCooldown)) * 100;
                     dashBar.style.width = `${pct}%`;
                } else { dashBar.style.width = `100%`; }
            }

            const mobileBtn = document.getElementById('mobile-dash-btn');
            if (mobileBtn && window.innerWidth <= 968) {
                if (this.player.dashCurrentCharges < this.player.dashMaxCharges) {
                    const pct = (1 - (this.player.dashChargeTimer / this.player.dashChargeCooldown)) * 100;
                    mobileBtn.style.background = `linear-gradient(to top, rgba(0, 136, 255, 0.8) ${pct}%, rgba(20, 20, 20, 0.6) ${pct}%)`;
                    mobileBtn.style.borderColor = "rgba(255, 255, 255, 0.5)";
                } else {
                    mobileBtn.style.background = "rgba(0, 136, 255, 0.8)";
                    mobileBtn.style.borderColor = "#fff";
                }
            }
        }

        this.enemyPool.active.forEach(e => e.prevHp = e.hp); 
        this.bosses.forEach(b => b.prevHp = b.hp);
        if (this.bow) this.bow.update(gameDt, this.quadtree);
        this.summons.forEach(s => s.update(gameDt, this.quadtree));
        
        this.enemyPool.updateAll(gameDt, { player: this.player, pool: this.bossProjectilePool }); 
        this.projectilePool.updateAll(gameDt, this.quadtree);  // 플레이어 화살은 속도 유지
        this.bossProjectilePool.updateAll(gameDt, null); // 보스 화살은 배속
        
        for (let i = this.bossProjectilePool.active.length - 1; i >= 0; i--) {
            const p = this.bossProjectilePool.active[i];
            const dx = p.x - this.player.x; const dy = p.y - this.player.y;
            if (dx*dx + dy*dy < (p.radius + this.player.radius)**2) {
                const damageMult = DiffConfigs[this.selectedDifficulty].dmgMult;
                this.handlePlayerDamage(p.damage * damageMult);
                p.active = false;
                this.bossProjectilePool.release(p);
            }
        }

        this.textPool.updateAll(dt); this.particlePool.updateAll(dt);
        
        for (let i = this.bosses.length - 1; i >= 0; i--) {
            const b = this.bosses[i]; b.update(gameDt, this.player);
            if (b.hp < b.prevHp) { 
                const dmg = Math.floor(b.prevHp - b.hp); 
                if (dmg > 0) { 
                    const isCrit = b.isLastHitCrit || false;
                    const isSummon = b.isLastHitSummon || false;
                    b.isLastHitCrit = false;
                    b.isLastHitSummon = false;
                    
                    if (isSummon) {
                        this.textPool.get().reset(b.x, b.y-40, dmg, isCrit, 1.5, true); 
                    } else if (isCrit) {
                        this.textPool.get().reset(b.x, b.y-40, dmg, true, 1.5, false); 
                    } else {
                        this.textPool.get().reset(b.x, b.y-40, dmg, "#FFD700", 1.5); 
                    }
                } 
            }
            const damageMult = DiffConfigs[this.selectedDifficulty].dmgMult;
            const dx = b.x - this.player.x, dy = b.y - this.player.y; 
            if (dx*dx + dy*dy < (b.radius + this.player.radius)**2) { this.handlePlayerDamage(15 * damageMult); }
            
            if (b.hp <= 0) { 
                const seedMult = DiffConfigs[this.selectedDifficulty].seedMult;
                // [수정] 스테이지별 보상 배율 배열 (순서대로 심층, 뿌리, 중층, 상층)
                const stageBonuses = [1.0, 1.5, 2.0, 2.5];
                const stageBonus = stageBonuses[this.selectedStage] || 1.0;
                const dropAmount = Math.floor(10 * seedMult * stageBonus);
                
                for(let k=0; k<20; k++) { const g = this.gemPool.get(); g.reset(b.x + (Math.random()-0.5)*50, b.y + (Math.random()-0.5)*50, dropAmount, 'soul'); }
                
                if (b.type === 'final' || b.type === 'final_root' || b.type === 'fallen_king' || b.type === 'boss_corr_king') {
                    this.bosses.splice(i, 1);
                    
                    this.activeQuests.forEach(q => {
                        if (q.type === 'clear' && !q.completed) {
                            q.completed = true;
                            this.completeQuest(q.id, `${q.id}-check`);
                        }
                    });

                    this.textPool.get().reset(b.x, b.y, "정화됨!", "#22cc88", 2.0); 
                    
                    this.player.invincibleTimer = 9999; 
                    setTimeout(() => {
                        this.triggerGameOver(true);
                    }, 2000);
                    
                    continue; // [수정] return 대신 continue를 사용하여 루프가 정상적으로 끝까지 돌도록 함
                } else {
                    const bigExp = this.player.maxExp * 3; 
                    for(let k=0; k<5; k++) {
                        const g = this.gemPool.get();
                        g.reset(b.x + (Math.random()-0.5)*100, b.y + (Math.random()-0.5)*100, bigExp/5, 'exp');
                    }
                }
                this.textPool.get().reset(b.x, b.y, "정화됨!", "#22cc88", 1.5); 
                this.bosses.splice(i, 1); 
            }
        }
        
        for (let i = this.gemPool.active.length - 1; i >= 0; i--) {
            const g = this.gemPool.active[i]; const collected = g.update(dt, this.player);
            if (collected) { 
                if (g.type === 'soul' || g.type === 'seed_reward') { 
                    this.collectedSouls += g.value; 
                    document.getElementById('ingame-souls').innerText = `🌱 ${this.collectedSouls}`; 
                    this.textPool.get().reset(this.player.x, this.player.y + 30, `+${g.value} 씨앗`, '#00ff00', 1.0);
                }
                else if (g.type.startsWith('potion')) {
                    let healPct = 0;
                    if (g.type === 'potion_s') healPct = 0.10;
                    if (g.type === 'potion_m') healPct = 0.15;
                    if (g.type === 'potion_l') healPct = 0.25;
                    const healAmount = Math.floor(this.player.maxHp * healPct);
                    this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmount);
                    this.player.updateHpUi();
                    this.textPool.get().reset(this.player.x, this.player.y + 30, `+${healAmount} HP`, '#ff5555', 1.0);
                } 
                else { 
                    const leveledUp = this.player.gainExp(g.value); 
                    if (leveledUp) { this.triggerLevelUp(); } 
                } 
                this.gemPool.release(g); 
            }
        }
        
        if (!this.stopTimer) { this.spawnEnemy(gameDt); }
        
        for (let i = this.enemyPool.active.length - 1; i >= 0; i--) {
            const e = this.enemyPool.active[i]; 
            e.update(dt, { player: this.player, pool: this.bossProjectilePool });
            
            if (e.hp < e.prevHp) { 
                const dmg = Math.floor(e.prevHp - e.hp); 
                if (dmg > 0) { 
                    const isCrit = e.isLastHitCrit || false; 
                    const isSummon = e.isLastHitSummon || false; 
                    e.isLastHitCrit = false; 
                    e.isLastHitSummon = false;
                    
                    this.textPool.get().reset(e.x, e.y-10, dmg, isCrit, 1.0, isSummon); 
                    
                    if (isCrit) { 
                        const pColor = isSummon ? "#0000ff" : "#FF0000";
                        for(let k=0; k<5; k++) this.particlePool.get().reset(e.x, e.y, pColor); 
                    } 
                } 
            }
            const damageMult = DiffConfigs[this.selectedDifficulty].dmgMult;
            const dx = e.x - this.player.x, dy = e.y - this.player.y; 
            if (dx*dx + dy*dy < (e.radius + this.player.radius)**2) { this.handlePlayerDamage(10 * damageMult); }
            
            if (e.hp <= 0) { 
                const isElite = e.isElite;

                if (isElite || Math.random() < 0.8) {
                    const gem = this.gemPool.get();
                    const elapsed = this.maxTime - this.currentTime; 
                    const timeFactor = Math.pow(1.075, Math.floor(elapsed / 30)); 
                    let expVal = 1 * this.player.stats.expMult * timeFactor; 
                    if (isElite) expVal *= 5;
                    gem.reset(e.x, e.y, expVal, 'exp');
                }
                
                if (isElite || Math.random() < 0.2) {
                    const seedMult = DiffConfigs[this.selectedDifficulty].seedMult;
                    // [수정] 스테이지별 보상 배율
                    const stageBonuses = [1.0, 1.5, 2.0, 2.5];
                    const stageBonus = stageBonuses[this.selectedStage] || 1.0;
                    const soulGem = this.gemPool.get();
                    let val = Math.floor(1 * seedMult * stageBonus); 
                    if (val <= 0) val = 1;
                    if (isElite) val *= 5;
                    soulGem.reset(e.x + (Math.random()-0.5)*10, e.y + (Math.random()-0.5)*10, val, 'soul');
                }
                this.enemyPool.release(e); 
            } else if (!e.active) this.enemyPool.release(e);
        }

        for (let i = this.destructibles.length - 1; i >= 0; i--) {
            const d = this.destructibles[i];
            if (d.active && d.hp <= 0) {
                d.active = false;
                this.textPool.get().reset(d.x, d.y-20, "파괴!", '#fff', 0.75);

                // [신규] 오브젝트 파괴 공통 스테이지 배율 적용
                const stageBonuses = [1.0, 1.5, 2.0, 2.5];
                const stageBonus = stageBonuses[this.selectedStage] || 1.0;
                
                if (d.type === 'barricade') {
                    const seedMult = DiffConfigs[this.selectedDifficulty].seedMult;
                    const dropAmount = Math.floor(3 * seedMult * stageBonus); // 바리케이드에도 보너스 적용
                    const g = this.gemPool.get(); 
                    g.reset(d.x, d.y, dropAmount, 'seed_reward');
                } else if (d.type === 'barrel') {
                     const g = this.gemPool.get(); g.reset(d.x, d.y, 2 * (this.player.stats.expMult || 1.0), 'exp');
                     if (Math.random() < 0.25) {
                         const potion = this.gemPool.get();
                         const r = Math.random();
                         let pType = 'potion_s'; if (r < 0.2) pType = 'potion_s'; else if (r < 0.55) pType = 'potion_m'; else pType = 'potion_l';             
                         potion.reset(d.x + 10, d.y, 0, pType);
                     }
                 } else if (d.type === 'chest') {
                     const seedMult = DiffConfigs[this.selectedDifficulty].seedMult;
                     const baseDrop = 50 + Math.floor(Math.random()*50);
                     const finalDrop = Math.floor(baseDrop * seedMult * stageBonus); // 가독성을 위해 stageBonus 연산 위치 통일
                     const s = this.gemPool.get(); s.reset(d.x, d.y, finalDrop, 'soul');
                     if (Math.random() < 0.5) { const g = this.gemPool.get(); g.reset(d.x + 10, d.y, 50 * (this.player.stats.expMult || 1.0), 'exp'); }
                 }
                 for(let k=0; k<10; k++) this.particlePool.get().reset(d.x, d.y, '#853');
            }
        }
    }

    spawnFixedDestructible(type) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 400 + Math.random() * 200; 
        
        if (this.selectedStage === 2 && Math.random() < 0.3) {
            type = 'barricade';
        }
        
        this.destructibles.push(new Destructible(this.player.x + Math.cos(angle) * dist, this.player.y + Math.sin(angle) * dist, type));
    }

    handlePlayerDamage(amount) {
        if (this.player.takeDamage(amount)) { 
            if (this.revivalCount > 0) { 
                this.revivalCount--; this.player.hp = this.player.maxHp * 0.5; this.player.invincibleTimer = 2.0; this.player.updateHpUi(); 
                this.textPool.get().reset(this.player.x, this.player.y-50, "부활!", "#00ffaa", 1.5); 
                for(let k=0; k<20; k++) this.particlePool.get().reset(this.player.x, this.player.y, "#00ffaa"); 
                this.camera.shake(0.5, 10); 
            } else { 
                this.triggerGameOver(false); 
            }
        } else { 
            this.camera.shake(0.2, 5); for(let k=0; k<3; k++) this.particlePool.get().reset(this.player.x, this.player.y, "#FFD700"); 
        }
    }
    
    spawnBoss(type, hp) { 
        try {
            const angle = Math.random() * Math.PI * 2; 
            const r = 400; 
            const boss = new Boss(this); 
            const conf = DiffConfigs[this.selectedDifficulty];
            boss.reset(this.player.x + Math.cos(angle) * r, this.player.y + Math.sin(angle) * r, type, hp, conf.scale, conf.filter); 
            this.bosses.push(boss); 
            
            const unlockId = type.startsWith('boss_') ? type : 'boss_' + type;
            Shop.unlockMonster(unlockId, this.selectedDifficulty);

            // [신규] 보스 등급에 따른 웅장한 사운드 분기 재생
            if (audio) {
                if (type.includes('final') || type === 'fallen_king' || type === 'boss_corr_king') {
                    audio.playFinalBoss(); // 최종 보스급
                } else {
                    audio.playMidBoss();   // 중간 보스급
                }
            }
            
        } catch(e) {
            console.error("보스 스폰 중 오류가 발생하여 안전하게 무시되었습니다:", e);
        }
    }
    
    spawnEnemy(dt) {
        if (this.enemyPool.active.length >= 200) return;

        this.enemySpawnTimer += dt; 
        const elapsed = this.maxTime - this.currentTime; 
        const minutes = elapsed / 60; 

        let possibleTypes = [];
        let isBurning = false;

        if (this.selectedStage === 2) {
            if (minutes < 1) possibleTypes = ['skeleton_soldier'];
            else if (minutes < 3) possibleTypes = ['skeleton_soldier', 'zombie_soldier'];
            else if (minutes < 5) possibleTypes = ['zombie_soldier', 'fallen_warrior'];
            else if (minutes < 7.5) possibleTypes = ['fallen_warrior', 'c_stump_enhanced'];
            else if (minutes < 10) possibleTypes = ['fallen_knight', 'infected_hatchling'];
            else if (minutes < 12.5) possibleTypes = ['fallen_knight', 'infected_hatchling'];
            else if (minutes < 15) possibleTypes = ['infected_hatchling', 'imperial_warrior'];
            else if (minutes < 17.5) possibleTypes = ['imperial_warrior', 'imperial_knight'];
            else if (minutes < 19) possibleTypes = ['imperial_knight', 'elite_knight'];
            else if (minutes < 20) { possibleTypes = ['elite_knight']; isBurning = true; }
        }
        else if (this.selectedStage === 3) {
            // [신규] 상층 웨이브 구성
            if (minutes < 2) possibleTypes = ['black_dragon'];
            else if (minutes < 4) possibleTypes = ['black_dragon', 'corr_guard'];
            else if (minutes < 6) possibleTypes = ['corr_guard', 'corr_archer'];
            else if (minutes < 8) possibleTypes = ['corr_archer', 'corr_rogue'];
            else if (minutes < 10) possibleTypes = ['corr_rogue', 'corr_warrior'];
            else if (minutes < 13) possibleTypes = ['corr_warrior', 'corr_mage'];
            else if (minutes < 16) possibleTypes = ['corr_mage', 'corr_elite_archer'];
            else if (minutes < 18) possibleTypes = ['corr_elite_archer', 'corr_elite_warrior'];
            else if (minutes < 19.5) possibleTypes = ['corr_elite_warrior', 'corr_elite_knight'];
            else if (minutes < 20) { possibleTypes = ['corr_elite_knight']; isBurning = true; }
        }
        else if (this.selectedStage === 0) {
            if (minutes < 1) possibleTypes = ['slime'];
            else if (minutes < 3) possibleTypes = ['slime', 'bat'];
            else if (minutes < 5) possibleTypes = ['bat', 'spider'];
            else if (minutes < 7.5) possibleTypes = ['bat', 'spider', 'skeleton'];
            else if (minutes < 10) possibleTypes = ['skeleton', 'zombie'];
            else if (minutes < 12.5) possibleTypes = ['zombie', 'ghost'];
            else if (minutes < 15) possibleTypes = ['ghost', 'corrupted'];
            else if (minutes < 17.5) possibleTypes = ['corrupted', 'wyvern'];
            else if (minutes < 19) possibleTypes = ['wyvern', 'dragon'];
            else if (minutes < 20) { possibleTypes = ['dragon']; isBurning = true; }
        } else {
            if (minutes < 1) possibleTypes = ['mushroom'];
            else if (minutes < 3) possibleTypes = ['mushroom', 'stump'];
            else if (minutes < 5) possibleTypes = ['stump', 'c_stump'];
            else if (minutes < 7.5) possibleTypes = ['c_stump', 'infected_beholder'];
            else if (minutes < 10) possibleTypes = ['infected_beholder', 'balrog'];
            else if (minutes < 12.5) possibleTypes = ['balrog', 'hatchling'];
            else if (minutes < 15) possibleTypes = ['hatchling', 'ghoul'];
            else if (minutes < 17.5) possibleTypes = ['ghoul', 'v_stump'];
            else if (minutes < 19) possibleTypes = ['v_stump', 'root_dragon'];
            else if (minutes < 20) { possibleTypes = ['root_dragon']; isBurning = true; }
        }

        const progress = elapsed / this.maxTime; // 진행도 (0.0 ~ 1.0)
        
        // 1. 베이스 스폰 간격: 시작 시 1.5초 -> 20분(1.5) 시 0.2초로 서서히 감소
        let baseInterval = 1.0 - (progress * 0.8);
        
        // 2. 진행도에 따른 가속도(밀집도) 부여 (점점 더 가파르게 간격이 줄어듦)
        // 1.0배에서 시작하여 19분(0.95) 시점에는 약 0.3배까지 감소
        let densityMult = 0.9 - (progress * 0.7); 

        let spawnInterval = baseInterval * densityMult;

        // 3. 버닝 페이즈 (19~20분)
        if (isBurning) {
            spawnInterval = 0.05; // 200마리 제한까지 순식간에 채우는 극한의 스폰
        }

        // 시스템 한계 방어선 (최소 0.05초)
        spawnInterval = Math.max(0.05, spawnInterval);
        if (this.enemySpawnTimer > spawnInterval) { 
            const enemy = this.enemyPool.get(); 
            const angle = Math.random() * Math.PI * 2; 
            const r = this.width / 2 + 100; 
            const diffConfig = DiffConfigs[this.selectedDifficulty];
            const enemyType = possibleTypes[Math.floor(Math.random() * possibleTypes.length)];
            let hpMult = 1 + progress * 5; hpMult *= diffConfig.hpMult;

            const isElite = Math.random() < 0.01;

            enemy.reset(this.player.x + Math.cos(angle)*r, this.player.y + Math.sin(angle)*r, { type: enemyType, hpMult: hpMult, isElite: isElite }, diffConfig.scale, diffConfig.filter); 
            enemy.speed *= diffConfig.spdMult; 
            this.enemySpawnTimer = 0; 
            Shop.unlockMonster(enemyType, this.selectedDifficulty);
        }
    }

    draw() {
        this.ctx.fillStyle = '#051005'; this.ctx.fillRect(0, 0, this.width, this.height); this.ctx.save(); const camX = this.camera.x; const camY = this.camera.y;
        const tileSize = 64; const offsetX = -camX % tileSize; const offsetY = -camY % tileSize;
        
        let bgImg = Assets.bgDungeon;
        if (this.selectedStage === 1) bgImg = Assets.bgRoot;
        else if (this.selectedStage === 2) bgImg = Assets.bgMid;
        else if (this.selectedStage === 3) bgImg = Assets.bgUpper; // [신규]

        for (let x = offsetX - tileSize; x < this.width + tileSize; x += tileSize) { for (let y = offsetY - tileSize; y < this.height + tileSize; y += tileSize) { this.ctx.drawImage(bgImg, Math.floor(x), Math.floor(y)); } }
        this.ctx.translate(-camX, -camY);
        
        this.decorations.forEach(deco => {
            if (deco.x > camX - 50 && deco.x < camX + this.width + 50 &&
                deco.y > camY - 50 && deco.y < camY + this.height + 50) {
                this.ctx.save();
                this.ctx.translate(deco.x, deco.y);
                this.ctx.rotate(deco.rotation || 0);
                this.ctx.drawImage(deco.image, -16, -16); 
                this.ctx.restore();
            }
        });

        this.obstacles.forEach(o => o.draw(this.ctx));
        this.destructibles.forEach(d => d.draw(this.ctx));
        
        this.gemPool.drawAll(this.ctx); this.summons.forEach(s => s.draw(this.ctx)); this.enemyPool.drawAll(this.ctx); this.bosses.forEach(b => b.draw(this.ctx)); 
        this.projectilePool.drawAll(this.ctx); this.bossProjectilePool.drawAll(this.ctx); this.player.draw(this.ctx); this.particlePool.drawAll(this.ctx); this.textPool.drawAll(this.ctx);
        this.ctx.restore(); 
        
        const hud = document.getElementById('player-floating-hud');
        if (hud) {
            const screenX = this.player.x - this.camera.x;
            const screenY = this.player.y - this.camera.y;
            hud.style.transform = `translate(${screenX}px, ${screenY - 50}px) translate(-50%, -100%)`;
        }

        if (this.isPaused) { this.ctx.fillStyle = 'rgba(0,0,0,0.5)'; this.ctx.fillRect(0,0,this.width, this.height); }
        const grad = this.ctx.createRadialGradient(this.width/2, this.height/2, this.height * 0.4, this.width/2, this.height/2, this.height * 0.9); grad.addColorStop(0, 'rgba(0,10,0,0)'); grad.addColorStop(1, 'rgba(0,10,0,0.6)'); this.ctx.fillStyle = grad; this.ctx.fillRect(0, 0, this.width, this.height);
    }
}