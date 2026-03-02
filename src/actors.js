/* src/actors.js */
import { Sprite } from './core.js';
import { Assets } from './assets.js';
import { audio } from './utils.js';

function createTintedCanvas(image, color) {
    if (!image || !image.width || image.width === 0) return image;
    const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(image, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, c.width, c.height);
    return c;
}

export class Player {
    constructor(x, y, stats) {
        this.x = x; this.y = y; this.radius = 8; 
        this.stats = stats || {};
        
        this.stats.damageFlat = this.stats.damageFlat || 0;
        this.stats.hpAdd = this.stats.hpAdd || 0;
        this.stats.hpRegen = this.stats.hpRegen || 0;
        this.stats.critChance = this.stats.critChance || 0;
        this.stats.critDamage = this.stats.critDamage || 1.25;
        this.stats.dashLevel = this.stats.dashLevel || 0;
        this.stats.dashCooldown = this.stats.dashCooldown || 6; 
        this.stats.rangeShopAdd = this.stats.rangeShopAdd || 0; 
        this.stats.rangeCardAdd = 0; 
        this.stats.magnetMult = this.stats.magnetMult || 1;
        
        this.stats.damageReduction = this.stats.damageReduction || 0;

        this.stats.classDamageMult = this.stats.classDamageMult || 1;
        this.stats.classAsMult = this.stats.classAsMult || 1;
        this.stats.classCritMult = this.stats.classCritMult || 1;
        this.stats.classCritDmgMult = this.stats.classCritDmgMult || 1; 
        this.stats.hpMult = this.stats.hpMult || 1;
        this.stats.classRangeMult = this.stats.classRangeMult || 1; 

        this.speed = 220 * (1 + (this.stats.speedBonus || 0));
        this.sprite = new Sprite(Assets.playerShort, 32, 32, 0.2); 
        this.isFlipped = false; this.facingVector = { x: 1, y: 0 }; 
        
        this.level = 1; 
        this.exp = 0; 
        this.maxExp = 3; 
        
        this.maxHp = (100 + this.stats.hpAdd) * this.stats.hpMult; 
        this.hp = this.maxHp; 
        this.regenTimer = 0; 

        this.invincibleTimer = 0;
        this.isAttacking = false; this.attackTimer = 0;
        this.isEvolved = false;

        this.awaken1 = false; // 1차 각성 플래그
        this.awaken2 = false; // 2차 각성 플래그

        this.dashMaxCharges = 1 + this.stats.dashLevel; 
        this.dashCurrentCharges = this.dashMaxCharges;
        this.dashChargeTimer = 0;
        this.dashChargeCooldown = this.stats.dashCooldown; 

        this.slowTimer = 0;
        this.slowAmount = 0;
    }
    
    setCharacter(type) {
        if (type === 'long') this.sprite = new Sprite(Assets.playerLong, 32, 32, 0.2);
        else if (type === 'cross') this.sprite = new Sprite(Assets.playerCross, 32, 32, 0.2);
        else if (type === 'ballista') this.sprite = new Sprite(Assets.playerBallista, 32, 32, 0.2);
        else this.sprite = new Sprite(Assets.playerShort, 32, 32, 0.2);
    }

    reset(stats) {
        this.stats = stats;
        
        if (this.stats.damageFlat === undefined) this.stats.damageFlat = 0;
        if (this.stats.hpAdd === undefined) this.stats.hpAdd = 0; 
        if (this.stats.hpRegen === undefined) this.stats.hpRegen = 0;
        if (this.stats.classDamageMult === undefined) this.stats.classDamageMult = 1;
        if (this.stats.classAsMult === undefined) this.stats.classAsMult = 1;
        if (this.stats.classCritMult === undefined) this.stats.classCritMult = 1;
        if (this.stats.classCritDmgMult === undefined) this.stats.classCritDmgMult = 1; 
        if (this.stats.hpMult === undefined) this.stats.hpMult = 1; 
        if (this.stats.dashLevel === undefined) this.stats.dashLevel = 0;
        if (this.stats.rangeShopAdd === undefined) this.stats.rangeShopAdd = 0; 
        this.stats.rangeCardAdd = this.stats.rangeCardAdd || 0; 
        this.stats.classRangeMult = this.stats.classRangeMult || 1;
        this.stats.magnetMult = this.stats.magnetMult || 1;
        
        if (this.stats.damageReduction === undefined) this.stats.damageReduction = 0;

        if (!this.stats.dashCooldown) this.stats.dashCooldown = 6;

        this.speed = 220 * (1 + (this.stats.speedBonus || 0));
        
        this.maxHp = (100 + this.stats.hpAdd) * this.stats.hpMult; 
        
        this.level = 1; 
        this.exp = 0; 
        this.maxExp = 3; 
        
        this.hp = this.maxHp; 
        this.regenTimer = 0;
        this.invincibleTimer = 0; this.x = 0; this.y = 0; 
        this.isEvolved = false; 
        this.awaken1 = false; // [수정] 1차 각성 초기화
        this.awaken2 = false; // [수정] 2차 각성 초기화

        this.dashMaxCharges = 1 + this.stats.dashLevel;
        this.dashCurrentCharges = this.dashMaxCharges;
        this.dashChargeTimer = 0;
        this.dashChargeCooldown = this.stats.dashCooldown;

        this.slowTimer = 0;
        this.slowAmount = 0;

        this.updateUi(); this.updateHpUi();
    }

    applySlow(duration, amount) {
        this.slowTimer = duration;
        this.slowAmount = amount;
    }

    update(dt, input) {
        if (this.invincibleTimer > 0) this.invincibleTimer -= dt;
        if (this.attackTimer > 0) { this.attackTimer -= dt; this.isAttacking = true; } else { this.isAttacking = false; }
        
        if (this.slowTimer > 0) {
            this.slowTimer -= dt;
        }

        if (this.stats.hpRegen > 0 && this.hp < this.maxHp && this.hp > 0) {
            this.regenTimer += dt;
            if (this.regenTimer >= 1.0) {
                this.hp = Math.min(this.maxHp, this.hp + this.stats.hpRegen);
                this.regenTimer = 0;
                this.updateHpUi();
            }
        }

        if (this.dashMaxCharges > 0 && this.dashCurrentCharges < this.dashMaxCharges) {
            this.dashChargeTimer -= dt;
            if (this.dashChargeTimer <= 0) {
                this.dashCurrentCharges++;
                this.dashChargeTimer = this.dashCurrentCharges < this.dashMaxCharges ? this.dashChargeCooldown : 0;
            }
        }

        if (input.x !== 0 || input.y !== 0) {
            this.facingVector = input; this.isFlipped = input.x < 0;
            this.sprite.update(dt);
        } else { this.sprite.frame = 0; }
    }
    
    useDash() {
        if (this.dashCurrentCharges > 0) {
            this.dashCurrentCharges--;
            if (this.dashChargeTimer <= 0) this.dashChargeTimer = this.dashChargeCooldown;
            return true;
        }
        return false;
    }

    triggerAttackAnim() { this.attackTimer = 0.2; }
    
    gainExp(amount) {
        this.exp += amount; 
        let leveledUp = false;
        
        while (this.exp >= this.maxExp) { 
            this.exp -= this.maxExp; 
            this.level++; 
            
            let increase = 5;
            if (this.level <= 11) {
                increase = 2;
            } else {
                increase = 5;
            }
            
            this.maxExp = this.maxExp + increase; 
            leveledUp = true; 
        }
        this.updateUi(); return leveledUp;
    }

    takeDamage(amount) {
        if (this.invincibleTimer > 0) return false;
        
        const reduction = Math.min(0.95, this.stats.damageReduction || 0); 
        const finalDamage = Math.max(1, Math.ceil(amount * (1 - reduction))); 
        
        this.hp -= finalDamage; 
        this.invincibleTimer = 0.5; 
        this.updateHpUi(); 
        return this.hp <= 0;
    }
    
    updateUi() { 
        const pct = Math.min(100, (this.exp / this.maxExp) * 100); 
        const bar = document.getElementById('exp-bar');
        const txt = document.getElementById('level-display');
        if(bar) bar.style.width = `${pct}%`; 
        if(txt) txt.innerText = `LV. ${this.level}`; 
    }
    
    updateHpUi() { 
        const pct = Math.max(0, (this.hp / this.maxHp) * 100); 
        const bar = document.getElementById('floating-hp-bar');
        const txt = document.getElementById('floating-hp-text');
        
        if(bar) bar.style.width = `${pct}%`; 
        if(txt) txt.innerText = `${Math.ceil(this.hp)} / ${Math.ceil(this.maxHp)}`; 
    }
    
    draw(ctx) {
        ctx.save(); 
        if (this.invincibleTimer > 0 && Math.floor(Date.now()/50)%2===0) ctx.globalAlpha = 0.5;
        if (this.slowTimer > 0) {
            ctx.filter = 'sepia(1) hue-rotate(-50deg) saturate(3)';
        }
        if (this.isEvolved) { ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 10; }
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(this.x - 8, this.y + 10, 16, 5);
        const frame = this.isAttacking ? 1 : -1;
        this.sprite.draw(ctx, this.x, this.y, 48, 48, this.isFlipped, frame); 
        ctx.restore();
    }
}

export class Bow {
    constructor(player, pool, stats) { 
        this.player = player; this.pool = pool; 
        this.baseDamage = 5; 
        this.damage = this.baseDamage; 
        this.baseCooldown = 1.5;
        this.cooldown = this.baseCooldown;
        this.timer = 0; 
        this.baseRange = 220; 
        this.range = this.baseRange; 
        this.speed = 600; 
        this.evoType = null;
        
        this.multishotCount = 0;
        this.multishotDmgFactor = 0.30; 
        this.bounceCount = 0;
        this.bounceDmgFactor = 0.50; 
        
        if(stats) this.updateStats(stats);
    }
    
    evolve(charType) {
        if (charType === 'short') this.evoType = 'phantom';
        else if (charType === 'long') this.evoType = 'titan';
        else if (charType === 'cross') this.evoType = 'lightning';
        else if (charType === 'ballista') this.evoType = 'meteor';
        
        this.updateStats(this.player.stats);
    }

    updateMultishot(lv) {
        if (lv <= 0) { this.multishotCount = 0; this.multishotDmgFactor = 0; return; }
        
        if (lv <= 2) this.multishotCount = 1;
        else if (lv <= 4) this.multishotCount = 2;
        else if (lv <= 6) this.multishotCount = 3;
        else if (lv <= 8) this.multishotCount = 4;
        else this.multishotCount = 5;

        if (lv === 1) this.multishotDmgFactor = 0.30;
        else if (lv <= 3) this.multishotDmgFactor = 0.35;
        else if (lv <= 5) this.multishotDmgFactor = 0.40;
        else if (lv <= 7) this.multishotDmgFactor = 0.45;
        else if (lv <= 9) this.multishotDmgFactor = 0.50;
        else this.multishotDmgFactor = 0.60;
    }

    updateBounce(lv) {
        if (lv <= 0) { this.bounceCount = 0; this.bounceDmgFactor = 0; return; }
        
        if (lv === 1) this.bounceCount = 1;
        else if (lv <= 4) this.bounceCount = 2;
        else if (lv <= 7) this.bounceCount = 3;
        else if (lv <= 9) this.bounceCount = 4;
        else this.bounceCount = 5;

        if (lv <= 2) this.bounceDmgFactor = 0.50;
        else if (lv === 3) this.bounceDmgFactor = 0.55;
        else if (lv <= 5) this.bounceDmgFactor = 0.60;
        else if (lv === 6) this.bounceDmgFactor = 0.65;
        else if (lv <= 8) this.bounceDmgFactor = 0.70;
        else this.bounceDmgFactor = 0.75;
    }

    updateStats(stats) {
        const totalDamagePercent = stats.damageBonus || 0;
        const flatDamage = stats.damageFlat || 0;
        const classMult = stats.classDamageMult || 1;
        
        this.damage = (this.baseDamage + flatDamage) * (1 + totalDamagePercent) * classMult;
        
        const totalSpeedPercent = stats.attackSpeedBonus || 0;
        let charCooldownFactor = stats.cooldownMult || 1; 
        const classAs = stats.classAsMult || 1;
        
        if (this.evoType === 'phantom') charCooldownFactor *= 0.5;

        const finalAsRatio = (1 + totalSpeedPercent) * classAs;
        this.cooldown = Math.max(0.1, (this.baseCooldown * charCooldownFactor) / finalAsRatio);

        const shopAdd = stats.rangeShopAdd || 0;
        const cardAdd = stats.rangeCardAdd || 0;
        const classRangeMult = stats.classRangeMult || 1;
        
        this.range = (this.baseRange + shopAdd + cardAdd) * classRangeMult;

        this.shopMultishotCount = stats.shopMultishotCount || 0;
        this.shopMultishotDmg = stats.shopMultishotDmg || 0;
    }

    update(dt, quadtree) { 
        this.timer += dt; 
        if (this.timer >= this.cooldown - 0.2 && this.timer < this.cooldown - 0.1) {
            this.player.triggerAttackAnim();
        }
        if (this.timer >= this.cooldown) { 
            const targets = this.findAllTargets(quadtree);
            if (targets.length > 0) { 
                this.shootSmart(targets); 
                this.timer = 0; 
            } 
        } 

        // [신규] 바람살 / 폭풍바람살 자동발사 로직 (레벨 및 공속 비례 쿨다운 적용)
        const wLv = this.player.stats.windArrowLv || 0;
        const sLv = this.player.stats.stormArrowLv || 0;
        if (wLv > 0 || sLv > 0) {
            this.windTimer = (this.windTimer || 0) + dt;
            
            // 1. 기본 3.5초에서 10레벨당 0.5초 감소 (최소 0.5초 제한)
            let windCooldown = Math.max(0.5, 3.5 - Math.floor(wLv / 10) * 0.5);
            
            // 2. 플레이어의 공격 속도 스탯 적용
            const speedBonus = this.player.stats.attackSpeedBonus || 0;
            const classAs = this.player.stats.classAsMult || 1;
            windCooldown = windCooldown / ((1 + speedBonus) * classAs);

            if (this.windTimer >= windCooldown) { 
                this.windTimer = 0;
                this.windFireCount = (this.windFireCount || 0) + 1;

                // 1. 가장 가까운 적(타겟) 탐색 (Quadtree 활용)
                let target = null;
                const searchRange = this.range + 100; // [수정] 캐릭터 사거리 + 100 으로 변경
                let minDistSq = searchRange * searchRange; 

                const nearEnemies = quadtree.query({ x: this.player.x, y: this.player.y, w: searchRange, h: searchRange });

                for (let i = 0; i < nearEnemies.length; i++) {
                    const e = nearEnemies[i];
                    if (e && e.hp > 0 && e.active !== false) {
                        const dx = e.x - this.player.x;
                        const dy = e.y - this.player.y;
                        const distSq = dx * dx + dy * dy;
                        if (distSq < minDistSq) {
                            minDistSq = distSq;
                            target = e;
                        }
                    }
                }

                // 2. 발사 각도 설정 (타겟이 있으면 타겟 방향, 없으면 캐릭터가 바라보는 방향)
                let baseAngle = 0;
                if (target) {
                    baseAngle = Math.atan2(target.y - this.player.y, target.x - this.player.x);
                } else {
                    let fv = this.player.facingVector;
                    if (fv.x === 0 && fv.y === 0) fv = { x: 1, y: 0 };
                    baseAngle = Math.atan2(fv.y, fv.x);
                }

                // [수정] 3회 발사마다 폭풍바람살, 그 외에는 일반 바람살 발사 판단
                const isStormTurn = (sLv > 0) && (this.windFireCount % 3 === 0);

                // [수정] 분리되어 방치되던 shootWindSkill 함수를 정상적으로 호출
                this.shootWindSkill(isStormTurn, wLv, sLv, baseAngle);
            }
        }
    }

    findAllTargets(qt) {
        const enemies = qt.query({x:this.player.x, y:this.player.y, w:this.range, h:this.range});
        return enemies
            .map(e => ({ entity: e, distSq: (e.x-this.player.x)**2 + (e.y-this.player.y)**2 }))
            .filter(item => item.distSq <= this.range**2)
            .sort((a, b) => a.distSq - b.distSq)
            .map(item => item.entity);
    }
    shootSmart(targets) {
        const totalShots = 1 + this.multishotCount + this.shopMultishotCount + (this.player.stats.bonusMultishotCount || 0);
        
        for (let i = 0; i < totalShots; i++) {
            const targetIndex = i % targets.length;
            const target = targets[targetIndex];
            
            const baseCrit = this.player.stats.critChance;
            const classCritMult = this.player.stats.classCritMult || 1;
            const finalCritChance = baseCrit * classCritMult;
            
            const isCrit = Math.random() < finalCritChance;
            
            let baseFactor = this.multishotCount > 0 ? this.multishotDmgFactor : 0.30;
            let damageMult = (i === 0) ? 1.0 : (baseFactor + this.shopMultishotDmg);
            
            const classCritDmgMult = this.player.stats.classCritDmgMult || 1;
            const classCritDmgAdd = this.player.stats.classCritDmgAdd || 0; 
            const critDmg = (this.player.stats.critDamage + classCritDmgAdd) * classCritDmgMult; 
            
            const finalDamage = this.damage * damageMult * (isCrit ? critDmg : 1);
            
            let angle = Math.atan2(target.y - this.player.y, target.x - this.player.x);
            if (targets.length < totalShots) { angle += (Math.random() - 0.5) * 0.15; }

            const p = this.pool.get();
            // 무기 진화로 얻는 추가 도탄 횟수와 고정 패널티 적용
            let bounceVal = this.bounceCount + (this.player.stats.bonusBounceCount || 0);
            let bounceFactor = this.player.stats.fixedBounceFactor || this.bounceDmgFactor;

            // 석궁 1차 진화(lightning)의 보너스 패널티 완화(+10%)를 여기서 처리 (고정값이 없을 때만)
            if (this.evoType === 'lightning' && !this.player.stats.fixedBounceFactor) {
                bounceFactor += 0.10;
            }

            const bounceRange = this.range * 0.75;

            p.reset({ 
                x: this.player.x, y: this.player.y, 
                vx: Math.cos(angle) * this.speed, vy: Math.sin(angle) * this.speed, 
                damage: finalDamage, pierce: this.pierce, 
                bounce: bounceVal, 
                bounceFactor: bounceFactor, 
                bounceRange: bounceRange,   
                lifeTime: 2.0, isCrit: isCrit,
                evoType: this.evoType 
            });
        }
    }

    // [수정] 바람살 스킬 전용 발사 메서드 로직 및 호출 규격 정상화
    shootWindSkill(isStorm, wLv, sLv, baseAngle) {
        // [신규] 바람살 스킬이 발동될 때 무조건 사운드 1회 재생 (오류 해결)
        if (typeof audio !== 'undefined' && audio) {
            audio.playWind(); 
        }

        const isCrit = Math.random() < this.player.stats.critChance;
        const classCritDmgAdd = this.player.stats.classCritDmgAdd || 0; 
        const classCritDmgMult = this.player.stats.classCritDmgMult || 1;
        const critDmg = (this.player.stats.critDamage + classCritDmgAdd) * classCritDmgMult;

        if (isStorm) {
            // 폭풍바람살: 400% + (LV * 10%)
            const dmgMult = 4.0 + (sLv * 0.10);
            const finalDamage = this.damage * dmgMult * (isCrit ? critDmg : 1);
            
            // 4방향 (상, 하, 좌, 우)
            for(let i=0; i<4; i++) {
                const stormAngle = i * (Math.PI / 2);
                this.spawnWindProj(stormAngle, finalDamage, true, isCrit);
            }
        } else {
            // 바람살: 100% + (LV * 15%)
            const dmgMult = 1.0 + (Math.max(1, wLv) * 0.15);
            const finalDamage = this.damage * dmgMult * (isCrit ? critDmg : 1);
            
            // 20레벨 달성 시 2발 부채꼴 발사, 그 외엔 1발
            const windCount = wLv >= 20 ? 2 : 1;
            const spreadAngle = Math.PI / 12; 
            const startAngle = baseAngle - (spreadAngle * (windCount - 1)) / 2;

            for (let i = 0; i < windCount; i++) {
                this.spawnWindProj(startAngle + (spreadAngle * i), finalDamage, false, isCrit);
            }
        }
    }

    spawnWindProj(angle, damage, isStorm, isCrit) {
        const p = this.pool.get();
        const speed = 700;
        p.reset({
            type: isStorm ? 'storm' : 'wind', 
            x: this.player.x, y: this.player.y, 
            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, 
            damage: damage, pierce: 999, bounce: 0, lifeTime: 3.0, 
            isMagic: true, isCrit: isCrit, isSummon: false,
            evoType: null
        });
        p.projType = isStorm ? 'storm' : 'wind'; 
    }

    draw(ctx) {} 
}

// [대격변] 수호 소환수 스탯 및 배열 관리 클래스
export class Summon {
    constructor(player, pool, config) {
        this.player = player; this.pool = pool; 
        this.type = config.type || 'wolf'; 
        this.x = player.x; this.y = player.y; this.radius = 12;
        
        const lv = Math.max(1, Math.min(10, config.lv || 1));
        const strLv = config.strLv || 0;
        const critLv = config.critLv || 0;
        const fistLv = config.fistLv || 0;
        const evoLv = config.evoLv || 0;

        // 다중 소환 배치 및 진형 관리를 위한 인덱스
        this.index = config.index || 0;
        this.totalClones = config.total || 1;
        this.angleOffset = (Math.PI * 2 / this.totalClones) * this.index;
        
        // 각 소환수 고정 레벨별 기본 스탯
        const foxStats = {
            atk: [0, 5, 8, 10, 12, 15, 20, 25, 30, 35, 40],
            spd: [0, 1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.5],
            move: [0, 130, 135, 140, 145, 150, 155, 160, 165, 170, 175],
            crit: [0, 0.15, 0.16, 0.17, 0.18, 0.19, 0.20, 0.21, 0.22, 0.23, 0.25],
            critDmg: [0, 1.15, 1.16, 1.17, 1.18, 1.19, 1.20, 1.25, 1.30, 1.35, 1.50]
        };
        const wolfStats = {
            atk: [0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60],
            spd: [0, 1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.5],
            move: [0, 200, 210, 220, 230, 240, 250, 260, 270, 280, 300],
            crit: [0, 0.15, 0.16, 0.17, 0.18, 0.19, 0.20, 0.21, 0.22, 0.23, 0.25],
            critDmg: [0, 1.15, 1.16, 1.17, 1.18, 1.19, 1.20, 1.25, 1.30, 1.35, 1.50]
        };
        const spiritStats = {
            atk: [0, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120],
            spd: [0, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.0],
            move: [0, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100], 
            crit: [0, 0.15, 0.16, 0.17, 0.18, 0.19, 0.20, 0.21, 0.22, 0.23, 0.25],
            critDmg: [0, 1.25, 1.26, 1.27, 1.28, 1.29, 1.30, 1.35, 1.40, 1.45, 1.50]
        };
        const golemStats = {
            atk: [0, 50, 60, 70, 80, 100, 120, 140, 160, 180, 200],
            spd: [0, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.0],
            move: [0, 140, 147, 155, 162, 170, 177, 185, 192, 200, 210],
            crit: [0, 0.15, 0.16, 0.17, 0.18, 0.19, 0.20, 0.21, 0.22, 0.23, 0.25],
            critDmg: [0, 1.15, 1.16, 1.17, 1.18, 1.19, 1.20, 1.25, 1.30, 1.35, 1.50]
        };
        const dragonStats = {
            atk: [0, 80, 100, 120, 140, 160, 180, 200, 220, 250, 300],
            spd: [0, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.0],
            move: [0, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100],
            crit: [0, 0.15, 0.16, 0.17, 0.18, 0.19, 0.20, 0.21, 0.22, 0.23, 0.25],
            critDmg: [0, 1.25, 1.26, 1.27, 1.28, 1.29, 1.30, 1.35, 1.40, 1.45, 1.50]
        };

        let statsObj;
        if (this.type === 'fox') statsObj = foxStats;
        else if (this.type === 'wolf') statsObj = wolfStats;
        else if (this.type === 'spirit') statsObj = spiritStats;
        else if (this.type === 'golem') statsObj = golemStats;
        else if (this.type === 'dragon') statsObj = dragonStats;

        // 배율 산출 로직 (트리 특성 반영)
        let atkMult = 1 + (strLv * 0.15);
        if (this.type === 'golem') atkMult += (fistLv * 0.20);
        if (this.type === 'dragon') atkMult += (evoLv * 0.20);
        this.evoLv = evoLv; // 수호 용 투사체 추가를 위해 별도 저장

        this.damage = statsObj.atk[lv] * atkMult;
        this.attackCooldown = statsObj.spd[lv];
        this.speed = statsObj.move[lv];
        this.baseCritChance = statsObj.crit[lv] + (critLv * 0.03);
        this.baseCritDmg = statsObj.critDmg[lv] + (critLv * 0.15);

        this.timer = 0; 

        let asset, frameW, frameH, drawSize;
        this.tintColor = null;

        if (this.type === 'fox') { 
            asset = Assets.summonFox; frameW = 32; frameH = 32; 
            drawSize = 32; 
        } 
        else if (this.type === 'wolf') { 
            asset = Assets.summonWolf; frameW = 64; frameH = 64; 
            drawSize = 36;
        } 
        else if (this.type === 'spirit') { 
            asset = Assets.summonSpirit; frameW = 32; frameH = 32; 
            drawSize = 32; 
        } 
        else if (this.type === 'golem') {
            asset = Assets.summonGolem; 
            frameW = 64; frameH = 64; 
            drawSize = 84;
            this.radius = 36;
        }
        else if (this.type === 'dragon') {
            asset = Assets.summonDragon; 
            frameW = 32; frameH = 32; 
            drawSize = 48;
            this.radius = 40;
        }
        
        if (this.tintColor && asset && asset.complete && asset.width > 0) {
            this.tintedImage = createTintedCanvas(asset, this.tintColor);
            this.sprite = new Sprite(this.tintedImage, frameW, frameH, 0.2);
        } else {
            this.sprite = new Sprite(asset, frameW, frameH, 0.2);
        }
        
        this.drawSize = drawSize; this.isFlipped = false; 
    }

    update(dt, quadtree) {
        this.timer += dt; 
        
        if (this.tintColor && (!this.tintedImage) && this.sprite.image && this.sprite.image.complete && this.sprite.image.width > 0) {
            this.tintedImage = createTintedCanvas(this.sprite.image, this.tintColor);
            this.sprite.image = this.tintedImage;
            this.sprite.updateTotal();
        }

        this.sprite.update(dt);
        
        const rangeVal = 450;
        const range = { x: this.player.x, y: this.player.y, w: rangeVal, h: rangeVal }; 
        const enemies = quadtree.query(range);
        let target = null; let minDist = Infinity;
        
        enemies.forEach(e => { const dx = e.x - this.x; const dy = e.y - this.y; const d = dx*dx + dy*dy; if (d < minDist) { minDist = d; target = e; } });
        
        const checkCrit = () => {
            const isCrit = Math.random() < this.baseCritChance;
            const dmg = this.damage * (isCrit ? this.baseCritDmg : 1.0);
            return { dmg, isCrit };
        };

        if (this.type === 'fox' || this.type === 'wolf' || this.type === 'golem') {
            const trackRangeSq = rangeVal**2;
            if (target && minDist < trackRangeSq) {
                this.moveTo(target.x, target.y, dt); 
                const dist = Math.sqrt(minDist);
                const reach = this.radius + target.radius + 15;
                if (dist < reach && this.timer >= this.attackCooldown) { 
                    const { dmg, isCrit } = checkCrit();
                    const kb = this.type === 'golem' ? 200 : 100;
                    if(target.takeDamage(dmg, this.x, this.y, kb)) { }
                    
                    target.isLastHitCrit = isCrit;
                    target.isLastHitSummon = true; 
                    this.timer = 0; 
                }
            } else { this.followPlayer(dt); }
        } 
        else {
            this.followPlayer(dt, true); 
            const atkRangeSq = rangeVal**2;
            
            if (this.timer >= this.attackCooldown) {
                if (this.type === 'dragon') {
                    // 수호 용: 진화 레벨에 따른 발사체 증가
                    let fireballs = 3;
                    if (this.evoLv >= 10) fireballs = 5;
                    else if (this.evoLv >= 5) fireballs = 4;

                    const targets = [];
                    enemies.forEach(e => {
                        const dSq = (e.x - this.x)**2 + (e.y - this.y)**2;
                        if (dSq < atkRangeSq) targets.push({ entity: e, dSq });
                    });
                    
                    targets.sort((a, b) => a.dSq - b.dSq);
                    const selectedTargets = targets.slice(0, fireballs).map(t => t.entity);
                    
                    if (selectedTargets.length > 0 && this.pool) {
                        selectedTargets.forEach(tgt => {
                            const p = this.pool.get();
                            const angle = Math.atan2(tgt.y - this.y, tgt.x - this.x);
                            const { dmg, isCrit } = checkCrit();
                            
                            p.reset({ 
                                type: 'fire', x: this.x, y: this.y, damage: dmg, 
                                vx: Math.cos(angle)*400, vy: Math.sin(angle)*400, 
                                lifeTime: 3, isMagic: true, isCrit: isCrit, isSummon: true 
                            }); 
                        });
                        this.timer = 0;
                    }
                } else {
                    // 수호 정령 1타겟 (파란색 거대 구체 플래그 전달)
                    if (target && minDist < atkRangeSq) {
                        if (this.pool) { 
                            const p = this.pool.get(); 
                            const angle = Math.atan2(target.y - this.y, target.x - this.x); 
                            const { dmg, isCrit } = checkCrit();
                            p.reset({ 
                                type: 'magic', x: this.x, y: this.y, damage: dmg, 
                                vx: Math.cos(angle)*300, vy: Math.sin(angle)*300, 
                                lifeTime: 2, isMagic: true, isCrit: isCrit, isSummon: true,
                                isSpiritBlue: (this.type === 'spirit') // 정령 구체 크기 50%업+파란색 렌더링용 플래그
                            }); 
                        }
                        this.timer = 0;
                    }
                }
            }
        }
    }
    
    moveTo(tx, ty, dt) { 
        const dx = tx - this.x; const dy = ty - this.y; const dist = Math.sqrt(dx*dx + dy*dy); 
        if (dist > 5) { 
            this.x += (dx/dist) * this.speed * dt; 
            this.y += (dy/dist) * this.speed * dt; 
            this.isFlipped = dx < 0; 
        } 
    }
    
    followPlayer(dt, isOrbit = false) {
        let tx, ty; 
        const time = Date.now() / 1000;
        if (isOrbit) { 
            // 궤도 회전형 (정령, 용)
            const radius = this.type === 'dragon' ? 100 : (this.type === 'spirit' ? 60 : 40);
            tx = this.player.x + Math.cos(time + this.angleOffset) * radius; 
            ty = this.player.y + Math.sin(time + this.angleOffset) * radius; 
        }
        else { 
            // 타겟 추적형 (여우, 늑대, 골렘) 대기 진형
            tx = this.player.x + Math.cos(this.angleOffset) * 50; 
            ty = this.player.y + Math.sin(this.angleOffset) * 50;
            // 여우일 경우 겹치지 않도록 우측으로 15px 추가 이동
            if (this.type === 'fox') {
                tx += 32;
                ty += 12;
            } else if (this.type === 'golem') {
                tx += 55;
                ty += 24;
            }
        }
        this.x += (tx - this.x) * 2 * dt; 
        this.y += (ty - this.y) * 2 * dt; 
        this.isFlipped = this.player.x < this.x;
    }
    
    draw(ctx) { 
        ctx.save(); 
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; 
        ctx.fillRect(this.x - 10, this.y + this.radius, 20, 5); 
        this.sprite.draw(ctx, this.x, this.y, this.drawSize, this.drawSize, this.isFlipped); 
        ctx.restore(); 
    }
}