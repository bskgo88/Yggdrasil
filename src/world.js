/* src/world.js */
import { Sprite } from './core.js';
import { Assets, drawWindArrowEffect } from './assets.js'; 
import { audio } from './utils.js'; // [수정] utils.js로 변경

// [신규] 대안3: 오프스크린 캔버스를 이용한 필터 캐싱 시스템
const FilterCache = {};
function getFilteredImage(image, filter) {
    // 이미지가 아직 로드되지 않았거나 필터가 없으면 원본 반환
    if (!image || !image.complete || image.width === 0) return image;
    if (!filter || filter === 'none') return image;
    
    // 동일한 이미지와 필터 조합이 이미 캐싱되어 있다면 그대로 재사용
    const key = image.src + '|' + filter;
    if (FilterCache[key]) return FilterCache[key];

    // 새로운 가상 캔버스를 만들어 필터를 한 번만 적용하여 그리기
    const c = document.createElement('canvas');
    c.width = image.width;
    c.height = image.height;
    const ctx = c.getContext('2d');
    ctx.filter = filter;
    ctx.drawImage(image, 0, 0);
    
    // 완성된 이미지를 캐시에 저장 후 반환
    FilterCache[key] = c;
    return c;
}

export class Obstacle {
    constructor(x, y, type) {
        this.x = x; this.y = y; this.type = type; 
        
        if (type === 'tree_large') {
            this.width = 80; this.height = 80;
            this.radius = 40; 
            this.image = Assets.obsTreeLarge;
            this.drawSize = 128; 
        } else if (type === 'fence') {
            this.width = 30; this.height = 30;
            this.radius = 15;
            this.image = Assets.obsFence;
            this.drawSize = 48;
        } else if (type === 'vine') { 
            this.width = 24; this.height = 24;
            this.radius = 12;
            this.image = Assets.obsVine;
            this.drawSize = 36;
        } else if (type === 'thorn_vine') { 
            this.width = 24; this.height = 24;
            this.radius = 12;
            this.image = Assets.obsThornVine;
            this.drawSize = 36;
        } else if (type === 'stump') {
            this.width = 30; this.height = 30;
            this.radius = 15;
            this.image = Assets.obsStump;
            this.drawSize = 48;
        } else if (type === 'pillar') { 
            this.width = 32; this.height = 32;
            this.radius = 16;
            this.image = Assets.obsPillar;
            this.drawSize = 48;
        } else if (type === 'elf_trap') { 
            this.width = 24; this.height = 24;
            this.radius = 12;
            this.image = Assets.obsElfTrap;
            this.drawSize = 32;
            this.solid = false; // [신규] 관통 가능
            this.isTrap = true; // [신규] 함정 속성
        } else {
            this.width = 30; this.height = 30; 
            this.radius = 15; 
            this.image = type === 'tree' ? Assets.obsTree : Assets.obsRock;
            this.drawSize = 48;
        }
    }
    draw(ctx) {
        ctx.drawImage(this.image, this.x - this.drawSize/2, this.y - this.drawSize/2, this.drawSize, this.drawSize);
    }
}

export class Destructible {
    constructor(x, y, type) {
        this.id = Math.random(); 
        this.active = true;
        this.x = x; this.y = y; this.type = type;
        this.hitTimer = 0;
        
        if (type === 'barrel') {
            this.hp = 10; this.maxHp = 10;
            this.radius = 14; 
            this.image = Assets.objBarrel;
            this.drawSize = 36;
            this.solid = true; 
        } else if (type === 'chest') {
            this.hp = 30; this.maxHp = 30;
            this.radius = 17; 
            this.image = Assets.objChest;
            this.drawSize = 36;
            this.solid = false; 
        } else if (type === 'barricade') { 
            this.hp = 30; this.maxHp = 30;
            this.radius = 24;
            this.image = Assets.destBarricade;
            this.drawSize = 48;
            this.solid = true;
        }
    }
    
    takeDamage(amount, sourceX, sourceY) {
        this.hp -= amount;
        this.hitTimer = 0.1;
        return this.hp <= 0;
    }

    update(dt) {
        if (this.hitTimer > 0) this.hitTimer -= dt;
    }

    draw(ctx) {
        if (!this.active) return;
        ctx.save();
        if (this.hitTimer > 0) {
            ctx.filter = 'brightness(200%)';
        }
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(this.x - this.radius, this.y + this.radius/2, this.radius*2, 6);
        
        ctx.drawImage(this.image, this.x - this.drawSize/2, this.y - this.drawSize/2, this.drawSize, this.drawSize);
        ctx.restore();
    }
}

export class Enemy {
    constructor() { 
        this.id = Math.random(); 
        this.active = false; 
        this.x = 0; this.y = 0; 
        this.radius = 20; 
        this.speed = 100; 
        this.maxHp = 10; 
        this.hp = 10; 
        this.knockback = { x: 0, y: 0 }; 
        this.isHit = false; 
        this.hitTimer = 0; 
        this.sprite = null; 
        this.isFlipped = false; 
        this.drawSize = 64; 
        this.filter = 'none'; 
        this.type = 'skeleton'; 
        this.attackTimer = 0; 
        this.isElite = false; // [신규] 엘리트 여부
    }
    
    reset(x, y, config, scale = 1.0, filter = 'none') {
        this.id = Math.random(); 
        this.x = x; this.y = y; 
        this.active = true; 
        this.isHit = false; 
        this.knockback = { x: 0, y: 0 };
        this.filter = filter;
        this.attackTimer = 0;
        this.isElite = config.isElite || false;
        
        // [신규] 원거리 공격 몬스터용
        this.isRanged = false; 
        this.attackRange = 0; 
        this.projType = 'arrow';

        const type = config.type || 'skeleton'; 
        this.type = type;
        const mult = config.hpMult || 1;
        const hpScale = 0.75; 
        
        switch(type) {
            case 'bat': 
                this.maxHp = 7 * mult * hpScale; this.speed = 70; this.radius = 12; 
                this.sprite = new Sprite(Assets.enemyBat, 32, 32, 0.1); this.drawSize = 48; break;
            case 'ghost': 
                this.maxHp = 30 * mult * hpScale; this.speed = 80; this.radius = 20; 
                this.sprite = new Sprite(Assets.enemyGhost, 32, 32, 0.2); this.drawSize = 64; break;
            case 'corrupted': 
                this.maxHp = 45 * mult * hpScale; this.speed = 50; this.radius = 22; 
                this.sprite = new Sprite(Assets.enemyCorrupted, 32, 32, 0.15); this.drawSize = 64; break;
            case 'infected_beholder': 
                this.maxHp = 45 * mult * hpScale; this.speed = 50; this.radius = 22; 
                this.sprite = new Sprite(Assets.enemyInfectedBeholder, 32, 32, 0.15); this.drawSize = 64; break;
            case 'slime': 
                this.maxHp = 5 * mult * hpScale; this.speed = 55; this.radius = 15; 
                this.sprite = new Sprite(Assets.enemySlime, 32, 32, 0.3); this.drawSize = 48; break;
            case 'spider': 
                this.maxHp = 10 * mult * hpScale; this.speed = 80; this.radius = 12; 
                this.sprite = new Sprite(Assets.enemySpider, 32, 32, 0.1); this.drawSize = 48; break;
            case 'zombie': 
                this.maxHp = 25 * mult * hpScale; this.speed = 45; this.radius = 18; 
                this.sprite = new Sprite(Assets.enemyZombie, 32, 32, 0.25); this.drawSize = 64; break;
            case 'wyvern': 
                this.maxHp = 40 * mult * hpScale; this.speed = 100; this.radius = 25; 
                this.sprite = new Sprite(Assets.enemyWyvern, 32, 32, 0.15); this.drawSize = 80; break;
            case 'dragon': 
                this.maxHp = 150 * mult * hpScale; this.speed = 90; this.radius = 35; 
                this.sprite = new Sprite(Assets.enemyDragon, 32, 32, 0.2); this.drawSize = 100; break;
            case 'mushroom':
                this.maxHp = 12 * mult * hpScale; this.speed = 60; this.radius = 15;
                this.sprite = new Sprite(Assets.enemyMushroom, 32, 32, 0.2); this.drawSize = 48; break;
            case 'stump':
                this.maxHp = 20 * mult * hpScale; this.speed = 65; this.radius = 18;
                this.sprite = new Sprite(Assets.enemyStump, 32, 32, 0.2); this.drawSize = 48; break;
            case 'c_stump':
                this.maxHp = 30 * mult * hpScale; this.speed = 70; this.radius = 20;
                this.sprite = new Sprite(Assets.enemyCStump, 32, 32, 0.2); this.drawSize = 52; break;
            case 'balrog':
                this.maxHp = 60 * mult * hpScale; this.speed = 90; this.radius = 25;
                this.sprite = new Sprite(Assets.enemyBalrog, 32, 32, 0.2); this.drawSize = 64; break;
            case 'hatchling': 
                this.maxHp = 75 * mult * hpScale; this.speed = 100; this.radius = 15;
                this.sprite = new Sprite(Assets.enemyHatchling, 32, 32, 0.15); this.drawSize = 48; break;
            case 'ghoul':
                this.maxHp = 120 * mult * hpScale; this.speed = 110; this.radius = 20;
                this.sprite = new Sprite(Assets.enemyGhoul, 32, 32, 0.25); this.drawSize = 64; break;
            case 'v_stump':
                this.maxHp = 150 * mult * hpScale; this.speed = 85; this.radius = 28;
                this.sprite = new Sprite(Assets.enemyVStump, 32, 32, 0.2); this.drawSize = 64; break;
            case 'root_dragon':
                this.maxHp = 250 * mult * hpScale; this.speed = 100; this.radius = 40;
                this.sprite = new Sprite(Assets.enemyRootDragon, 128, 128, 0.2); 
                this.drawSize = 96; break;
            
            case 'tower':
                this.maxHp = 200 * mult * hpScale; this.speed = 0; this.radius = 24;
                this.sprite = new Sprite(Assets.enemyTower, 48, 64, 0); 
                this.drawSize = 64; break;
                
            case 'skeleton_soldier': 
                this.maxHp = 30 * mult * hpScale; this.speed = 80; this.radius = 20;
                this.sprite = new Sprite(Assets.enemySkeletonSoldier, 32, 32, 0.15); this.drawSize = 64; break;
            case 'zombie_soldier': 
                this.maxHp = 45 * mult * hpScale; this.speed = 70; this.radius = 22;
                this.sprite = new Sprite(Assets.enemyZombieSoldier, 32, 32, 0.15); this.drawSize = 64; break;
            case 'fallen_warrior': 
                this.maxHp = 60 * mult * hpScale; this.speed = 90; this.radius = 24;
                this.sprite = new Sprite(Assets.enemyFallenWarrior, 32, 32, 0.15); this.drawSize = 70; break;
            case 'fallen_knight': 
                this.maxHp = 100 * mult * hpScale; this.speed = 85; this.radius = 24;
                this.sprite = new Sprite(Assets.enemyFallenKnight, 32, 32, 0.15); this.drawSize = 70; break;
            case 'c_stump_enhanced': 
                this.maxHp = 150 * mult * hpScale; this.speed = 95; this.radius = 28; 
                this.sprite = new Sprite(Assets.enemyCStump, 32, 32, 0.15); this.drawSize = 80; break;
            case 'infected_hatchling': 
                this.maxHp = 200 * mult * hpScale; this.speed = 110; this.radius = 24;
                this.sprite = new Sprite(Assets.enemyInfectedHatchling, 32, 32, 0.15); this.drawSize = 70; break;
            case 'imperial_warrior': 
                this.maxHp = 250 * mult * hpScale; this.speed = 95; this.radius = 26; 
                this.sprite = new Sprite(Assets.enemyImperialWarrior, 32, 32, 0.15); this.drawSize = 80; break; 
            case 'imperial_knight': 
                this.maxHp = 350 * mult * hpScale; this.speed = 105; this.radius = 26;
                this.sprite = new Sprite(Assets.enemyImperialKnight, 32, 32, 0.15); this.drawSize = 80; break;
            case 'elite_knight': 
                this.maxHp = 450 * mult * hpScale; this.speed = 120; this.radius = 28;
                this.sprite = new Sprite(Assets.enemyEliteKnight, 32, 32, 0.15); this.drawSize = 84; break;

            // [신규] 이그드라실: 상층 (Stage 3) 일반 몬스터
            case 'black_dragon':
                this.maxHp = 35 * mult * hpScale; this.speed = 95; this.radius = 15;
                this.sprite = new Sprite(Assets.enemyBlackDragon, 32, 32, 0.15); this.drawSize = 48; break;
            case 'corr_guard':
                this.maxHp = 60 * mult * hpScale; this.speed = 80; this.radius = 20;
                this.sprite = new Sprite(Assets.enemyCorrGuard, 32, 32, 0.15); this.drawSize = 64; break;
            case 'corr_archer':
                this.maxHp = 80 * mult * hpScale; this.speed = 85; this.radius = 20;
                this.sprite = new Sprite(Assets.enemyCorrArcher, 32, 32, 0.15); this.drawSize = 64; 
                this.isRanged = true; this.attackRange = 180; this.projType = 'arrow'; break;
            case 'corr_rogue':
                this.maxHp = 120 * mult * hpScale; this.speed = 115; this.radius = 18;
                this.sprite = new Sprite(Assets.enemyCorrRogue, 32, 32, 0.15); this.drawSize = 60; break;
            case 'corr_warrior':
                this.maxHp = 180 * mult * hpScale; this.speed = 90; this.radius = 22;
                this.sprite = new Sprite(Assets.enemyCorrWarrior, 32, 32, 0.15); this.drawSize = 68; break;
            case 'corr_mage':
                this.maxHp = 250 * mult * hpScale; this.speed = 95; this.radius = 20;
                this.sprite = new Sprite(Assets.enemyCorrMage, 32, 32, 0.15); this.drawSize = 64;
                this.isRanged = true; this.attackRange = 200; this.projType = 'magic_blue'; break;
            case 'corr_elite_archer':
                this.maxHp = 350 * mult * hpScale; this.speed = 85; this.radius = 22;
                this.sprite = new Sprite(Assets.enemyCorrEliteArcher, 32, 32, 0.15); this.drawSize = 70;
                this.isRanged = true; this.attackRange = 210; this.projType = 'arrow'; break;
            case 'corr_elite_warrior':
                this.maxHp = 480 * mult * hpScale; this.speed = 90; this.radius = 24;
                this.sprite = new Sprite(Assets.enemyCorrEliteWarrior, 32, 32, 0.15); this.drawSize = 72; break;
            case 'corr_elite_knight':
                this.maxHp = 600 * mult * hpScale; this.speed = 120; this.radius = 26;
                this.sprite = new Sprite(Assets.enemyCorrEliteKnight, 32, 32, 0.15); this.drawSize = 76; break;

            default:
                this.maxHp = 15 * mult * hpScale; this.speed = 100; this.radius = 18; 
                this.sprite = new Sprite(Assets.enemySkeleton, 32, 32, 0.2); this.drawSize = 64; break;
        }
        
        this.drawSize *= scale;
        this.radius *= scale;

        if (this.isElite) {
            this.maxHp *= 8;     
            this.speed *= 1.1;   
            this.drawSize *= 1.25;
            this.radius *= 1.25;
        }

        // [수정] 스프라이트 생성 직후 오프스크린 캔버스로 필터 캐싱 적용
        if (this.sprite && this.sprite.image) {
            this.sprite.image = getFilteredImage(this.sprite.image, filter);
        }
        
        this.hp = this.maxHp;
    }
    
    takeDamage(amount, sourceX, sourceY, knockbackForce = 0) {
        this.hp -= amount; 
        this.isHit = true; 
        this.hitTimer = 0.1;
        if (knockbackForce > 0 && this.type !== 'tower') { 
            const dx = this.x - sourceX; 
            const dy = this.y - sourceY; 
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist > 0) { 
                this.knockback.x = (dx / dist) * knockbackForce; 
                this.knockback.y = (dy / dist) * knockbackForce; 
            }
        }
    }
    
    update(dt, targetInfo) {
        if (!this.active) return;
        
        let player, pool;
        if (targetInfo.player) {
            player = targetInfo.player;
            pool = targetInfo.pool;
        } else {
            player = targetInfo;
            pool = null;
        }

        this.sprite.update(dt);
        
        if (this.isHit) { 
            this.hitTimer -= dt; 
            if (this.hitTimer <= 0) this.isHit = false; 
        }
        
        if (this.type === 'tower') {
            this.attackTimer += dt;
            if (this.attackTimer >= 3.0) { 
                const dx = player.x - this.x;
                const dy = player.y - this.y;
                const distSq = dx * dx + dy * dy;
                
                if (distSq <= 400 * 400) { 
                    this.attackTimer = 0; 
                    if (pool) {
                        const angle = Math.atan2(dy, dx);
                        const speed = 180;
                        
                        const p = pool.get();
                        p.reset({
                            x: this.x, y: this.y,
                            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                            damage: 15, 
                            lifeTime: 3.0,
                            isEnemy: true,
                            isMagic: true 
                        });
                    }
                }
            }
            return; 
        }

        let dx = player.x - this.x; 
        let dy = player.y - this.y;

        // [신규] 원거리 공격 몬스터의 발사 로직
        if (this.isRanged && pool) {
            const distSq = dx * dx + dy * dy;
            if (distSq <= this.attackRange * this.attackRange) {
                this.attackTimer += dt;
                if (this.attackTimer >= 2.5) { // 2.5초마다 사격
                    this.attackTimer = 0;
                    const angle = Math.atan2(dy, dx);
                    const p = pool.get();
                    // 파란 투사체인 경우 isSpiritBlue(파란색) 플래그 사용
                    p.reset({
                        x: this.x, y: this.y,
                        vx: Math.cos(angle) * 300, vy: Math.sin(angle) * 300,
                        damage: 20, lifeTime: 2.0, isEnemy: true,
                        isMagic: this.projType !== 'arrow',
                        isSpiritBlue: this.projType === 'magic_blue'
                    });
                }
                // 거리가 가까우면 멈춰서 사격 (이동 안함)
                if (distSq < (this.attackRange - 30) * (this.attackRange - 30)) {
                    this.isFlipped = dx < 0;
                    // 공격 대기 중에도 넉백 로직은 수행되도록 조치
                    if (Math.abs(this.knockback.x) > 0.1 || Math.abs(this.knockback.y) > 0.1) {
                        this.x += this.knockback.x * dt; 
                        this.y += this.knockback.y * dt; 
                        this.knockback.x *= 0.9; 
                        this.knockback.y *= 0.9;
                    }
                    return; 
                }
            }
        }
        
        if (Math.abs(this.knockback.x) > 0.1 || Math.abs(this.knockback.y) > 0.1) {
            this.x += this.knockback.x * dt; 
            this.y += this.knockback.y * dt; 
            this.knockback.x *= 0.9; 
            this.knockback.y *= 0.9;
        } else {
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist > 0) { 
                this.x += (dx/dist) * this.speed * dt; 
                this.y += (dy/dist) * this.speed * dt; 
                this.isFlipped = dx < 0; 
            }
        }
    }
    
    draw(ctx) {
        if (!this.active) return;
        ctx.save(); 
        
        // [수정] 피격 이펙트만 남기고 매 프레임 발생하던 필터 연산 제거
        if (this.isHit) { 
            ctx.filter = 'brightness(500%)'; 
        } 
        
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; 
        ctx.fillRect(this.x - this.radius, this.y + this.radius/2, this.radius*2, 6);
        
        if (this.isElite && !this.isHit) {
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 15;
        }

        this.sprite.draw(ctx, this.x, this.y, this.drawSize, this.drawSize, this.isFlipped); 
        ctx.restore();
    }
}

export class Boss {
    constructor(game) {
        this.game = game; this.active = false; this.x = 0; this.y = 0; this.radius = 40; this.speed = 80; this.maxHp = 1000; this.hp = 1000;
        this.type = 'mid'; this.sprite = null; this.drawSize = 128; this.state = 'chase'; this.patternTimer = 0; this.isHit = false; this.hitTimer = 0; this.isFlipped = false;
        this.summonTimer = 0; 
        this.filter = 'none'; 
    }
    
    reset(x, y, type, hp, scale = 1.0, filter = 'none') {
        this.x = x; this.y = y; this.type = type; this.active = true; this.maxHp = hp; this.hp = hp; this.state = 'chase'; this.patternTimer = 0;
        this.isHit = false;
        this.summonTimer = 0;
        this.filter = filter;
        
        // 보스 특수 필터 적용
        let applyFilter = filter;
        if (type === 'final') {
            applyFilter = (applyFilter === 'none') ? 'hue-rotate(180deg)' : applyFilter + ' hue-rotate(180deg)';
        }

        if (type === 'final') { 
            this.sprite = new Sprite(Assets.enemyDragon, 32, 32, 0.2); 
            this.drawSize = 312; this.radius = 100; this.speed = 125; 
        } 
        else if (type === 'final_root') { 
            this.sprite = new Sprite(Assets.enemyRootDragon, 128, 128, 0.2);
            this.drawSize = 225; this.radius = 68; this.speed = 110;
        }
        else if (type === 'golem') { 
            this.sprite = new Sprite(Assets.enemyGolem, 64, 64, 0.4);
            this.drawSize = 160; this.radius = 56; this.speed = 90; 
        } else if (type === 'wyvern') { 
            this.sprite = new Sprite(Assets.enemyWyvern, 32, 32, 0.15);
            this.drawSize = 200; this.radius = 62; this.speed = 130;
        } else if (type === 'zombie') { 
            this.sprite = new Sprite(Assets.enemyZombie, 32, 32, 0.25);
            this.drawSize = 190; this.radius = 56; this.speed = 60;
        } else if (type === 'bat') { 
            this.sprite = new Sprite(Assets.enemyBat, 32, 32, 0.1);
            this.drawSize = 125; this.radius = 44; this.speed = 130; 
        } else if (type === 'slime') { 
            this.sprite = new Sprite(Assets.enemySlime, 32, 32, 0.3);
            this.drawSize = 120; this.radius = 50; this.speed = 100;
        } 
        else if (type === 'mushroom') {
            this.sprite = new Sprite(Assets.enemyMushroom, 32, 32, 0.2);
            this.drawSize = 125; this.radius = 50; this.speed = 100;
        } else if (type === 'stump') {
            this.sprite = new Sprite(Assets.enemyStump, 32, 32, 0.2);
            this.drawSize = 140; this.radius = 56; this.speed = 90;
        } else if (type === 'c_spirit') {
            this.sprite = new Sprite(Assets.enemyInfectedBeholder, 32, 32, 0.15);
            this.drawSize = 160; this.radius = 56; this.speed = 80;
        } else if (type === 'balrog') {
            this.sprite = new Sprite(Assets.enemyBalrog, 32, 32, 0.2);
            this.drawSize = 200; this.radius = 68; this.speed = 110;
        } else if (type === 'ghoul') {
            this.sprite = new Sprite(Assets.enemyGhoul, 32, 32, 0.25);
            this.drawSize = 225; this.radius = 62; this.speed = 120;
        } else if (type === 'v_stump') { 
            this.sprite = new Sprite(Assets.enemyVStump, 32, 32, 0.2);
            this.drawSize = 250; this.radius = 75; this.speed = 90;
        }
        else if (type === 'boss_skeleton_soldier') {
            this.sprite = new Sprite(Assets.enemySkeletonSoldier, 32, 32, 0.15);
            this.drawSize = 140; this.radius = 50; this.speed = 90;
        } else if (type === 'boss_zombie_soldier') {
            this.sprite = new Sprite(Assets.enemyZombieSoldier, 32, 32, 0.15);
            this.drawSize = 150; this.radius = 55; this.speed = 80;
        } else if (type === 'boss_c_stump_enhanced') {
            this.sprite = new Sprite(Assets.enemyCStump, 32, 32, 0.15);
            this.drawSize = 180; this.radius = 65; this.speed = 95;
        } else if (type === 'boss_imperial_knight') {
            this.sprite = new Sprite(Assets.enemyImperialKnight, 32, 32, 0.15);
            this.drawSize = 180; this.radius = 60; this.speed = 110;
        } else if (type === 'boss_imperial_wraith') { 
            this.sprite = new Sprite(Assets.enemyImperialWraith, 32, 32, 0.15);
            this.drawSize = 160; this.radius = 50; this.speed = 120;
        } else if (type === 'boss_imperial_wraith_enhanced') { 
            this.sprite = new Sprite(Assets.enemyImperialWraithEnhanced, 32, 32, 0.15);
            this.drawSize = 180; this.radius = 55; this.speed = 130;
        } else if (type === 'fallen_king') { 
            this.sprite = new Sprite(Assets.bossFallenKing, 48, 48, 0.15); 
            this.drawSize = 250; this.radius = 80; this.speed = 120;
        }
        // [신규] 상층 보스
        else if (type === 'boss_giant_black_dragon') {
            this.sprite = new Sprite(Assets.bossGiantBlackDragon, 32, 32, 0.15);
            this.drawSize = 84; this.radius = 35; this.speed = 120; // 블랙드래곤(48)의 1.75배
        } else if (type === 'boss_nimble_guard') {
            this.sprite = new Sprite(Assets.bossNimbleGuard, 32, 32, 0.15);
            this.drawSize = 80; this.radius = 30; this.speed = 125; // 1.25배
        } else if (type === 'boss_nimble_elite_archer') {
            this.sprite = new Sprite(Assets.bossNimbleEliteArcher, 32, 32, 0.15);
            this.drawSize = 87; this.radius = 33; this.speed = 120; // 1.25배
        } else if (type === 'boss_nimble_elite_warrior') {
            this.sprite = new Sprite(Assets.bossNimbleEliteWarrior, 32, 32, 0.15);
            this.drawSize = 90; this.radius = 35; this.speed = 135; // 1.25배
        } else if (type === 'boss_nimble_elite_knight') {
            this.sprite = new Sprite(Assets.bossNimbleEliteKnight, 32, 32, 0.15);
            this.drawSize = 95; this.radius = 38; this.speed = 140; // 1.25배
        } else if (type === 'boss_corr_lord') {
            this.sprite = new Sprite(Assets.bossCorrLord, 32, 32, 0.15);
            this.drawSize = 100; this.radius = 42; this.speed = 145; // 1.35배
        } else if (type === 'boss_corr_king') {
            this.sprite = new Sprite(Assets.bossCorrKing, 32, 32, 0.15);
            this.drawSize = 105; this.radius = 45; this.speed = 150; // 1.35배
        }
        else { 
            this.sprite = new Sprite(Assets.enemySkeleton, 32, 32, 0.2); 
            this.drawSize = 160; this.radius = 50; this.speed = 100; 
        }

        this.drawSize *= scale;
        this.radius *= scale;

        // [수정] 스프라이트 생성 직후 오프스크린 캔버스로 필터 캐싱 적용
        if (this.sprite && this.sprite.image) {
            this.sprite.image = getFilteredImage(this.sprite.image, applyFilter);
        }
    }

    update(dt, player) {
        if (!this.active) return;
        this.sprite.update(dt);
        if (this.isHit) { this.hitTimer -= dt; if (this.hitTimer <= 0) this.isHit = false; }
        this.patternTimer += dt;
        
        if (this.type === 'final' || this.type === 'final_root') {
            this.summonTimer += dt;
            if (this.summonTimer > 10.0) { 
                this.summonTimer = 0;
                this.spawnHatchlings();
            }
        }

        const dx = player.x - this.x; const dy = player.y - this.y; const dist = Math.sqrt(dx*dx + dy*dy);
        this.isFlipped = dx < 0;
        if (this.state === 'chase') {
            if (dist > 10) { this.x += (dx/dist) * this.speed * dt; this.y += (dy/dist) * this.speed * dt; }
            const cycle = (this.type === 'final' || this.type === 'final_root') ? 4 : 5;
            if (this.patternTimer > cycle) { this.patternTimer = 0; this.choosePattern(); }
        } else if (this.state === 'charge') {
            if (this.patternTimer < 1.0) {} else if (this.patternTimer < 1.5) { const speedMult = 5; this.x += (dx/dist) * this.speed * speedMult * dt; this.y += (dy/dist) * this.speed * speedMult * dt; } else { this.state = 'chase'; this.patternTimer = 0; }
        } else if (this.state === 'shoot') {
            if (this.patternTimer > 0.5) {
                const angle = Math.atan2(dy, dx);
                for(let i=-1; i<=1; i++) { const p = this.game.bossProjectilePool.get(); p.reset({ x: this.x, y: this.y, vx: Math.cos(angle + i*0.3) * 400, vy: Math.sin(angle + i*0.3) * 400, damage: 20, lifeTime: 3, isEnemy: true }); }
                this.state = 'chase'; this.patternTimer = 0;
            }
        } else if (this.state === 'magic') {
            if (this.patternTimer > 1.0) { 
                const p = this.game.bossProjectilePool.get();
                const angle = Math.atan2(player.y - this.y, player.x - this.x);
                const magicSpeed = 300; 

                p.reset({ 
                    x: this.x, 
                    y: this.y, 
                    vx: Math.cos(angle) * magicSpeed, 
                    vy: Math.sin(angle) * magicSpeed, 
                    damage: 30, 
                    lifeTime: 3.0, 
                    isEnemy: true, 
                    isMagic: true 
                }); 
                
                this.state = 'chase'; 
                this.patternTimer = 0; 
            }
        }
    }

    spawnHatchlings() {
        if (this.game.enemyPool.active.length >= 200) return; 
        for(let i=0; i<5; i++) {
            const hatchling = this.game.enemyPool.get();
            const angle = Math.random() * Math.PI * 2;
            const dist = 100 + Math.random() * 50;
            const hx = this.x + Math.cos(angle) * dist;
            const hy = this.y + Math.sin(angle) * dist;
            
            const diffMult = this.game.diffConfigs[this.game.selectedDifficulty].hpMult;
            hatchling.reset(hx, hy, { type: 'hatchling', hpMult: diffMult }, 1.0, this.filter);
        }
        this.game.textPool.get().reset(this.x, this.y - 120, "Hatchlings Spawned!", "#ffa500", 1.2);
    }

    choosePattern() { 
        if (this.type === 'final_root' || this.type === 'balrog' || this.type === 'v_stump') {
            const r = Math.random();
            if (r < 0.6) this.state = 'charge';
            else this.state = 'chase'; 
        }
        else if (this.type === 'mid') { this.state = 'charge'; } 
        else { 
            const r = Math.random(); 
            if (r < 0.4) this.state = 'charge'; else if (r < 0.7) this.state = 'shoot'; else this.state = 'magic'; 
        } 
    }
    
    takeDamage(amount) { 
        this.hp -= amount; this.isHit = true; this.hitTimer = 0.1; 
    }
    draw(ctx) {
        if (!this.active) return;
        ctx.save();
        
        // [수정] 피격 이펙트만 남기고 매 프레임 발생하던 필터 연산 제거
        if (this.isHit) { 
            ctx.filter = 'brightness(500%) sepia(100%) hue-rotate(-50deg) saturate(600%)'; 
        }

        if (this.state !== 'chase' && this.patternTimer < 1.0) { ctx.strokeStyle = `rgba(255, 0, 0, ${this.patternTimer})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(this.x, this.y, this.radius + 10, 0, Math.PI*2); ctx.stroke(); }
        
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; 
        if (this.type === 'final') {
            ctx.fillRect(this.x - 30, this.y + 40, 60, 10);
        } else {
            ctx.fillRect(this.x - this.radius, this.y + this.radius/2, this.radius*2, 10);
        }

        this.sprite.draw(ctx, this.x, this.y, this.drawSize, this.drawSize, this.isFlipped);
        
        const hpPct = Math.max(0, this.hp / this.maxHp); ctx.fillStyle = 'red'; ctx.fillRect(this.x - 40, this.y - 60, 80 * hpPct, 8); ctx.strokeStyle = '#fff'; ctx.strokeRect(this.x - 40, this.y - 60, 80, 8);
        ctx.restore();
    }
}

export class Gem {
    constructor() { this.active = false; this.x = 0; this.y = 0; this.value = 1; this.radius = 6; this.type = 'exp'; this.isMagnetized = false; this.speed = 0; this.floatTimer = Math.random() * Math.PI * 2; }
    reset(x, y, value = 1, type = 'exp') { this.x = x; this.y = y; this.value = value; this.type = type; this.active = true; this.isMagnetized = false; this.speed = 0; }
    update(dt, player) {
        if (!this.active) return false;
        this.floatTimer += dt * 3;
        const dx = player.x - this.x; const dy = player.y - this.y; const distSq = dx*dx + dy*dy; const magnetRange = 150 * player.stats.magnetMult;
        if (this.isMagnetized || distSq < magnetRange * magnetRange) {
            this.isMagnetized = true; this.speed += 800 * dt;
            const dist = Math.sqrt(distSq); this.x += (dx / dist) * this.speed * dt; this.y += (dy / dist) * this.speed * dt;
            if (dist < player.radius + this.radius) { this.active = false; return true; }
        }
        return false;
    }
    draw(ctx) {
        if (!this.active) return;
        ctx.save(); const floatY = Math.sin(this.floatTimer) * 3;
        
        if (this.type === 'soul' || this.type === 'seed_reward') { 
            ctx.translate(this.x, this.y + floatY); 
            ctx.shadowColor = '#00ff00'; ctx.shadowBlur = 10; 
            ctx.fillStyle = '#ccffcc'; 
            ctx.beginPath(); ctx.ellipse(0, 0, 6, 8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-2, -2, 2, 0, Math.PI * 2); ctx.fill();
        } 
        else if (this.type.startsWith('potion')) {
            let img = Assets.potionSmall;
            if (this.type === 'potion_m') img = Assets.potionMedium;
            if (this.type === 'potion_l') img = Assets.potionLarge;
            ctx.drawImage(img, this.x - 16, this.y - 16 + floatY, 32, 32);
        }
        else { 
            ctx.drawImage(Assets.gem, this.x - 16, this.y - 16 + floatY, 32, 32); 
        }
        ctx.restore();
    }
}

export class Projectile {
    constructor() { 
        this.active = false; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.radius = 5; this.damage = 10; this.lifeTime = 0; this.pierce = 0; this.bounce = 0; 
        this.isMagic = false; this.isEnemy = false; this.hitList = []; this.isCrit = false; this.evoType = null; this.bounceFactor = 0.5; this.bounceRange = 0; 
        this.projType = 'normal'; this.isSummon = false; 
        this.history = []; this.trailTimer = 0; 
    }
    
    reset(config) {
        this.active = true; this.x = config.x; this.y = config.y; this.vx = config.vx; this.vy = config.vy; this.damage = config.damage;
        this.lifeTime = config.lifeTime || 3; this.pierce = config.pierce || 0; 
        this.bounce = config.bounce || 0; 
        this.bounceFactor = config.bounceFactor || 0.5; 
        this.bounceRange = config.bounceRange || 200; 

        this.isMagic = config.isMagic || false; this.isEnemy = config.isEnemy || false; this.isCrit = config.isCrit || false;
        this.evoType = config.evoType || null; 
        
        this.projType = config.type || 'normal'; 
        this.isSummon = config.isSummon || false; 
        this.isSpiritBlue = config.isSpiritBlue || false;
        this.hitList = [];
        this.history = []; 
        this.trailTimer = 0; 
    }
    
    update(dt, target) {
        if (!this.active) return;
        this.lifeTime -= dt; if (this.lifeTime <= 0) { this.active = false; return; }
        this.x += this.vx * dt; this.y += this.vy * dt;

        if (this.isSummon) {
            this.trailTimer -= dt;
            if (this.trailTimer <= 0) {
                this.history.unshift({ x: this.x, y: this.y, life: 1.0 });
                if (this.history.length > 10) this.history.pop();
                this.trailTimer = 0.02; 
            }
            for (let i = this.history.length - 1; i >= 0; i--) {
                this.history[i].life -= dt * 3; 
                if (this.history[i].life <= 0) this.history.splice(i, 1);
            }
        }
        
        if (this.isEnemy) { 
            return; 
        } else {
            const isGiant = (this.evoType==='titan' || this.evoType==='meteor');
            
            // [수정] 투사체 종류에 따른 충돌 반경(hitRad)과 검색 범위(range) 추가 설정
            let extraRange = isGiant ? 30 : 0;
            let extraHitRad = isGiant ? 20 : 0;
            
            if (this.projType === 'wind') {
                extraRange = 25;   // 쿼드트리 탐색 범위 (화면상 크기에 맞춰 여유있게)
                extraHitRad = 20;  // 실제 타격이 인정되는 반경
            } else if (this.projType === 'storm') {
                extraRange = 45;   // 폭풍바람살은 더 거대하므로 넉넉하게
                extraHitRad = 40; 
            }

            const range = { x: this.x, y: this.y, w: 30 + extraRange, h: 30 + extraRange }; 
            
            const targets = target.query(range);
            
            for (const t of targets) {
                if (this.hitList.includes(t.id)) continue;
                
                const dx = t.x - this.x; const dy = t.y - this.y; const distSq = dx*dx + dy*dy;
                const hitRad = (this.radius + extraHitRad) + t.radius;
                
                if (distSq < hitRad**2) {
                    if (t.takeDamage) { 
                        t.isLastHitCrit = this.isCrit;
                        t.isLastHitSummon = this.isSummon; 
                        
                        const knockback = (this.evoType === 'titan' || this.evoType === 'meteor') ? 400 : 150;
                        // t.takeDamage(this.damage, this.x, this.y, knockback); // 이전
                        // 올바른 넉백을 위해, 투사체의 이동 방향(vx, vy)을 역산하여 타격 원점을 추정합니다.
                        const srcX = t.x - this.vx;
                        const srcY = t.y - this.vy;
                        t.takeDamage(this.damage, srcX, srcY, knockback);
                        
                        if (audio) {
                            audio.playHit(); // 찢어지지 않는 부드러운 타격음으로 통일
                        }
                        this.hitList.push(t.id);
                        
                        if (this.bounce > 0) {
                            this.bounce--;
                            this.lifeTime += 0.5;
                            this.damage *= this.bounceFactor; // actors.js에서 계산된 순수 bounceFactor만 적용
                            
                            const nextTarget = this.findNextTarget(target, t);
                            if (nextTarget) {
                                const angle = Math.atan2(nextTarget.y - this.y, nextTarget.x - this.x);
                                const speed = Math.sqrt(this.vx*this.vx + this.vy*this.vy);
                                this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed;
                            }
                            continue; 
                        }
                        
                        if (this.pierce > 0) { 
                            this.pierce--; 
                            continue; 
                        }
                        this.active = false; break;
                    }
                }
            }
        }
    }

    findNextTarget(qt, currentTarget) {
        const rVal = this.bounceRange || 300;
        const range = { x: this.x, y: this.y, w: rVal * 2, h: rVal * 2 }; 
        const candidates = qt.query(range); 
        let nearest = null; let minD = Infinity;
        for (const e of candidates) { 
            if (e === currentTarget || this.hitList.includes(e.id)) continue; 
            const d = (e.x - this.x)**2 + (e.y - this.y)**2; 
            if (d < minD && d <= rVal * rVal) { minD = d; nearest = e; } 
        }
        return nearest;
    }

    draw(ctx) {
        if (!this.active) return;
        
        if (this.isSummon && this.history && this.history.length > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter'; 
            
            let trailColor = '#aaffaa'; 
            if (this.isSpiritBlue) trailColor = '#00ffff'; 
            else if (this.projType === 'fire') trailColor = '#ff8800'; 

            this.history.forEach((pt) => {
                const alpha = Math.max(0, pt.life * 0.5); 
                const size = (this.projType === 'fire' ? 12 : 6) * pt.life; 
                
                ctx.globalAlpha = alpha;
                ctx.fillStyle = trailColor;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, size, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();
        }

        ctx.save(); ctx.translate(this.x, this.y);
        
        if (this.isSummon) {
            ctx.shadowBlur = 15;
            if (this.isSpiritBlue) ctx.shadowColor = '#00ffff';
            else if (this.projType === 'fire') ctx.shadowColor = '#ff5500';
            else ctx.shadowColor = '#88ff88';
        }

        // [수정] 바람살/폭풍바람살 동적 이펙트 적용
        if (this.projType === 'wind' || this.projType === 'storm') {
            // 진행 방향으로 회전
            const angle = Math.atan2(this.vy, this.vx); 
            ctx.rotate(angle); 
            
            // 크기 설정 (폭풍바람살은 더 크게)
            const scale = this.projType === 'storm' ? 2.5 : 1.8; 

            // assets.js에서 정의한 동적 렌더링 함수 호출
            // Date.now()를 사용하여 시간에 따른 회전 애니메이션 적용
            drawWindArrowEffect(ctx, Date.now() / 1000, scale);
        }
        else if (this.projType === 'fire' && this.isMagic) {
            ctx.drawImage(Assets.projFire, -16, -16, 32, 32); 
        }
        else if (this.isSpiritBlue) {
            ctx.drawImage(Assets.projBigMagic, -12, -12, 24, 24);
        }
        else if (this.isMagic) { 
            ctx.drawImage(Assets.projMagic, -8, -8, 16, 16); 
        }
        else {
            const angle = Math.atan2(this.vy, this.vx); ctx.rotate(angle); 
            let img = Assets.projArrow; 
            if (this.evoType === 'phantom') img = Assets.projPhantom;
            else if (this.evoType === 'titan') img = Assets.projTitan;
            else if (this.evoType === 'lightning') img = Assets.projLightning;
            else if (this.evoType === 'meteor') img = Assets.projMeteor; 
            else if (this.isEnemy || this.pierce > 0) img = Assets.projFire;

            if (this.evoType === 'titan' || this.evoType === 'meteor') ctx.drawImage(img, -32, -16, 64, 32);
            else if (this.evoType === 'phantom') ctx.drawImage(img, -24, -8, 48, 16);
            else if (this.evoType === 'lightning') ctx.drawImage(img, -16, -16, 32, 32);
            else ctx.drawImage(img, -16, -8, 32, 16);
        }
        ctx.restore();
    }
}