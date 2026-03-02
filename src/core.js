/* src/core.js */

export class Sprite {
    constructor(image, fw, fh, speed = 0.2) {
        this.image = image; this.fw = fw; this.fh = fh; this.speed = speed;
        this.frame = 0; this.timer = 0;
        this.updateTotal();
    }
    updateTotal() {
        if (this.image && this.image.width) {
            this.total = Math.floor(this.image.width / this.fw);
        } else {
            this.total = 1;
        }
    }
    update(dt) {
        if (!this.image || !this.image.width) {
            this.updateTotal();
            return;
        }
        if (this.total <= 1) this.updateTotal();
        
        this.timer += dt;
        if (this.timer >= this.speed) {
            this.timer = 0; this.frame = (this.frame + 1) % this.total;
        }
    }
    draw(ctx, x, y, w, h, flip = false, overrideFrame = -1) {
        if (!this.image) return;
        const isCanvas = this.image instanceof HTMLCanvasElement;
        if (!isCanvas && !this.image.complete) return;

        const dx = Math.floor(x); const dy = Math.floor(y);
        const dw = Math.floor(w); const dh = Math.floor(h);
        const currentFrame = overrideFrame >= 0 ? overrideFrame : this.frame;
        const sx = currentFrame * this.fw;
        
        ctx.save(); ctx.translate(dx, dy);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(this.image, sx, 0, this.fw, this.fh, -dw/2, -dh/2, dw, dh);
        ctx.restore();
    }
}

export class FloatingText {
    constructor() { this.active = false; this.x = 0; this.y = 0; this.text = ""; this.life = 0; this.maxLife = 0.8; this.vy = 0; this.scale = 1; this.color = "#fff"; }
    
    reset(x, y, text, colorOrIsCrit, customScale = 1.0, isSummon = false) {
        this.active = true; 
        this.x = x; 
        this.y = y; 
        this.text = text; 
        this.life = this.maxLife; 
        this.vy = -50; 

        if (typeof colorOrIsCrit === 'boolean') {
            const isCrit = colorOrIsCrit;
            if (isSummon) {
                this.color = isCrit ? '#0000ff' : '#00aaff'; 
            } else {
                this.color = isCrit ? '#ff0000' : '#ffffff'; 
            }
            this.scale = isCrit ? Math.max(1.5, customScale) : customScale;
        } else {
            this.color = colorOrIsCrit || '#ffffff';
            this.scale = customScale;
        }
    }

    update(dt) {
        if (!this.active) return;
        this.life -= dt;
        if (this.life <= 0) { this.active = false; return; }
        this.y += this.vy * dt; this.scale = Math.max(0, this.scale - dt * 0.2); 
    }
    draw(ctx) {
        if (!this.active) return;
        const dx = Math.floor(this.x); const dy = Math.floor(this.y);
        ctx.save(); ctx.translate(dx, dy);
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        const size = 15; 
        ctx.font = `900 ${Math.floor(size * this.scale)}px 'Montserrat', 'Noto Sans KR', sans-serif`;
        ctx.textAlign = "center";
        
        ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * this.scale; ctx.lineJoin = 'round'; ctx.strokeText(this.text, 0, 0);
        ctx.fillStyle = this.color; ctx.fillText(this.text, 0, 0);
        ctx.restore();
    }
}

export class Particle {
    constructor() { this.active = false; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.life = 0; this.color = "#FFF"; this.size = 2; }
    reset(x, y, color) {
        this.active = true; this.x = x; this.y = y;
        this.life = 0.5 + Math.random() * 0.3; this.color = color;
        this.size = Math.random() * 4 + 2;
        const angle = Math.random() * Math.PI * 2; const speed = Math.random() * 150 + 50;
        this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed - 50; 
    }
    update(dt) {
        if (!this.active) return;
        this.life -= dt; if (this.life <= 0) { this.active = false; return; }
        this.vy += 500 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.size *= 0.95; 
    }
    draw(ctx) {
        if (!this.active) return;
        const dx = Math.floor(this.x); const dy = Math.floor(this.y); const s = Math.ceil(this.size);
        ctx.save(); ctx.translate(dx, dy); ctx.fillStyle = this.color; ctx.globalAlpha = this.life;
        ctx.fillRect(-s/2, -s/2, s, s); ctx.restore();
    }
}

export const Shop = {
    userId: null,
    userPw: null, 
    apiUrl: 'https://bskgo88.com/game/vs/api.php', 
    currentTab: 'nature', 
    data: { 
        souls: 0, upgrades: {}, unlockedDiff: { 0: 0 }, unlockedStages: [0], achievements: {}, unlockedMonsters: {} 
    },
    
    config: {
        // [자연 탭]
        nature_str:       { category: 'nature', row: 0, col: 0, name: "자연의 힘", icon: "⚔️", baseCost: 100, costMult: 1.3, maxLv: 20, desc: "근력을 단련하여 기본 공격력을 높입니다." },
        nature_wrath:     { category: 'nature', row: 0, col: 1, name: "자연의 분노", icon: "🌋", baseCost: 500, costMult: 1.5, maxLv: 10, desc: "분노를 담아 적에게 더 큰 피해를 입힙니다.", req: {key:'nature_str', lv:10} },
        
        nature_weak:      { category: 'nature', row: 1, col: 0, name: "약점 포착", icon: "👁️", baseCost: 100, costMult: 1.3, maxLv: 30, desc: "적의 약점을 노려 치명적인 일격을 가합니다." },
        nature_thorn:     { category: 'nature', row: 1, col: 1, name: "치명적 덩굴", icon: "🌹", baseCost: 300, costMult: 1.4, maxLv: 20, desc: "치명타 적중 시 피해량이 증가합니다.", req: {key:'nature_weak', lv:5} },
        
        nature_wind:      { category: 'nature', row: 2, col: 0, name: "바람의 힘", icon: "🍃", baseCost: 150, costMult: 1.4, maxLv: 20, desc: "바람을 타고 활시위를 더 빠르게 당깁니다." }, 
        nature_multishot: { category: 'nature', row: 2, col: 1, name: "멀티샷 강화", icon: "🏹", baseCost: 0, costMult: 0, maxLv: 5, desc: "기본 공격 시 추가 화살을 발사하며, 추가 화살의 피해량이 증가합니다.", costArr: [0, 5000, 7000, 9000, 13000, 20000] },
        nature_range:     { category: 'nature', row: 2, col: 2, name: "천리안", icon: "🔭", baseCost: 200, costMult: 1.5, maxLv: 10, desc: "멀리 있는 적도 놓치지 않고 포착합니다." }, 
        
        nature_dash:      { category: 'nature', row: 3, col: 0, name: "요정의 날개", icon: "🧚", baseCost: 500, costMult: 2.5, maxLv: 3, desc: "위기의 순간, 요정의 힘으로 빠르게 회피합니다." },
        nature_rev:       { category: 'nature', row: 3, col: 1, name: "윤회", icon: "♻️", baseCost: 2000, costMult: 5.0, maxLv: 2, desc: "죽음의 순간, 다시 한번 기회를 얻습니다." },

        // [생명 탭 대격변]
        // 1. 수호 여우
        life_fox:       { category: 'life', row: 0, col: 0, name: "수호 여우", icon: "🦊", costMin: 300, costMax: 10000, maxLv: 10, desc: "빠르고 날렵한 여우를 소환합니다." },
        life_fox_str:   { category: 'life', row: 0, col: 1, name: "여우: 강인함", icon: "💪", costMin: 200, costMax: 8000, maxLv: 10, desc: "여우의 공격력이 크게 증가합니다.", req: {key:'life_fox', lv:1} },
        life_fox_crit:  { category: 'life', row: 0, col: 2, name: "여우: 날카로움", icon: "🩸", costMin: 300, costMax: 10000, maxLv: 10, desc: "여우의 치명타 능력치가 증가합니다.", req: {key:'life_fox_str', lv:3} },
        life_fox_clone: { category: 'life', row: 0, col: 3, name: "여우: 증식", icon: "🦊", costArr: [0, 10000, 30000], maxLv: 2, desc: "소환되는 여우의 개체 수가 증가합니다.", req: {key:'life_fox_crit', lv:5} },

        // 2. 수호 늑대
        life_wolf:       { category: 'life', row: 1, col: 0, name: "수호 늑대", icon: "🐺", costMin: 500, costMax: 18000, maxLv: 10, desc: "강인한 늑대를 소환합니다." },
        life_wolf_str:   { category: 'life', row: 1, col: 1, name: "늑대: 강인함", icon: "💪", costMin: 300, costMax: 15000, maxLv: 10, desc: "늑대의 공격력이 크게 증가합니다.", req: {key:'life_wolf', lv:1} },
        life_wolf_crit:  { category: 'life', row: 1, col: 2, name: "늑대: 날카로움", icon: "🩸", costMin: 500, costMax: 20000, maxLv: 10, desc: "늑대의 치명타 능력치가 증가합니다.", req: {key:'life_wolf_str', lv:3} },
        life_wolf_clone: { category: 'life', row: 1, col: 3, name: "늑대: 증식", icon: "🐺", costArr: [0, 15000, 45000], maxLv: 2, desc: "소환되는 늑대의 개체 수가 증가합니다.", req: {key:'life_wolf_crit', lv:5} },

        // 3. 수호 정령
        life_spirit:       { category: 'life', row: 2, col: 0, name: "수호 정령", icon: "👻", costMin: 1000, costMax: 25000, maxLv: 10, desc: "주변을 맴도는 마법 정령을 소환합니다." },
        life_spirit_str:   { category: 'life', row: 2, col: 1, name: "정령: 강인함", icon: "💪", costMin: 500, costMax: 25000, maxLv: 10, desc: "정령의 공격력이 크게 증가합니다.", req: {key:'life_spirit', lv:1} },
        life_spirit_crit:  { category: 'life', row: 2, col: 2, name: "정령: 날카로움", icon: "🩸", costMin: 700, costMax: 35000, maxLv: 10, desc: "정령의 치명타 능력치가 증가합니다.", req: {key:'life_spirit_str', lv:3} },
        life_spirit_clone: { category: 'life', row: 2, col: 3, name: "정령: 증식", icon: "👻", costArr: [0, 20000, 60000], maxLv: 2, desc: "소환되는 정령의 개체 수가 증가합니다.", req: {key:'life_spirit_crit', lv:5} },

        // 4. 수호 골렘
        life_golem:       { category: 'life', row: 3, col: 0, name: "수호 골렘", icon: "🗿", costMin: 2000, costMax: 100000, maxLv: 10, desc: "강력한 파괴력의 골렘을 소환합니다." },
        life_golem_str:   { category: 'life', row: 3, col: 1, name: "골렘: 강인함", icon: "💪", costMin: 1000, costMax: 50000, maxLv: 10, desc: "골렘의 공격력이 크게 증가합니다.", req: {key:'life_golem', lv:1} },
        life_golem_crit:  { category: 'life', row: 3, col: 2, name: "골렘: 날카로움", icon: "🩸", costMin: 1500, costMax: 70000, maxLv: 10, desc: "골렘의 치명타 능력치가 증가합니다.", req: {key:'life_golem_str', lv:3} },
        life_golem_fist:  { category: 'life', row: 3, col: 3, name: "골렘: 강철주먹", icon: "✊", costMin: 1500, costMax: 75000, maxLv: 10, desc: "골렘의 파괴력이 극대화됩니다.", req: {key:'life_golem_crit', lv:5} },

        // 5. 수호 용
        life_dragon:       { category: 'life', row: 4, col: 0, name: "수호 용", icon: "🐲", costMin: 4000, costMax: 200000, maxLv: 10, desc: "전설 속의 용을 소환합니다." },
        life_dragon_str:   { category: 'life', row: 4, col: 1, name: "용: 강인함", icon: "💪", costMin: 2000, costMax: 100000, maxLv: 10, desc: "용의 공격력이 크게 증가합니다.", req: {key:'life_dragon', lv:1} },
        life_dragon_crit:  { category: 'life', row: 4, col: 2, name: "용: 날카로움", icon: "🩸", costMin: 3000, costMax: 150000, maxLv: 10, desc: "용의 치명타 능력치가 증가합니다.", req: {key:'life_dragon_str', lv:3} },
        life_dragon_evo:   { category: 'life', row: 4, col: 3, name: "용: 진화", icon: "🔥", costMin: 2500, costMax: 150000, maxLv: 10, desc: "용이 진화하여 투사체를 추가 발사합니다.", req: {key:'life_dragon_crit', lv:5} },

        // [축복 탭]
        bless_life:  { category: 'blessing', row: 0, col: 0, name: "생명의 기운", icon: "💗", baseCost: 100, costMult: 1.3, maxLv: 30, desc: "최대 체력을 늘려 생존력을 높입니다." },
        bless_reduce:{ category: 'blessing', row: 0, col: 1, name: "신진대사", icon: "🛡️", baseCost: 500, costMult: 1.5, maxLv: 20, desc: "받는 피해를 줄여 생존력을 극대화합니다." },
        bless_agi:   { category: 'blessing', row: 0, col: 2, name: "숲의 걸음", icon: "👢", baseCost: 100, costMult: 1.3, maxLv: 10, desc: "숲속을 거침없이 달릴 수 있게 됩니다." },
        
        bless_mag:   { category: 'blessing', row: 1, col: 0, name: "뿌리 흡수", icon: "🧲", baseCost: 150, costMult: 1.3, maxLv: 10, desc: "더 멀리 있는 아이템을 끌어당깁니다." },
        bless_reg:   { category: 'blessing', row: 1, col: 1, name: "가호", icon: "💖", baseCost: 200, costMult: 1.4, maxLv: 10, desc: "상처가 서서히 치유됩니다." },
        bless_greed: { category: 'blessing', row: 1, col: 2, name: "풍요", icon: "🍇", baseCost: 200, costMult: 1.4, maxLv: 10, desc: "더 많은 경험치를 얻어 빠르게 성장합니다." },
        
        bless_reroll:{ category: 'blessing', row: 2, col: 0, name: "운명 교체", icon: "🎲", baseCost: 300, costMult: 1.6, maxLv: 5, desc: "선택의 기로에서 운명을 바꿀 수 있습니다." },
        bless_banish:{ category: 'blessing', row: 2, col: 1, name: "봉인", icon: "🚫", baseCost: 400, costMult: 1.8, maxLv: 3, desc: "원하지 않는 운명을 거부할 수 있습니다." },
        bless_soul:  { category: 'blessing', row: 2, col: 2, name: "선조의 유산", icon: "💎", baseCost: 300, costMult: 1.4, maxLv: 10, desc: "시작부터 일정량의 씨앗을 가지고 시작합니다." },
        
        bless_exp:   { category: 'blessing', row: 3, col: 0, name: "고대의 지혜", icon: "📜", baseCost: 400, costMult: 1.5, maxLv: 10, desc: "시작부터 일정량의 경험치를 가지고 시작합니다." }
    },
    
    getEffectInfo(key, lv) {
        if (key === 'nature_str') return `공격력 +${lv}`;
        if (key === 'nature_wrath') return `공격력 +${Math.round(lv*10)}%`;
        if (key === 'nature_wind') return `공격 속도 +${Math.round(lv*5)}%`;
        if (key === 'nature_multishot') { 
            let count = lv >= 5 ? 2 : 1;
            let dmg = lv >= 4 ? 10 : (lv >= 3 ? 6 : (lv >= 2 ? 3 : 0));
            if (dmg === 0) return `추가 발사 +${count}`;
            return `추가 발사 +${count}, 추가 화살 데미지 +${dmg}%`;
        }
        if (key === 'nature_weak') return `치명타 확률 +${lv}%`;
        if (key === 'nature_thorn') return `치명타 피해 +${Math.round(lv*10)}%`;
        if (key === 'nature_range') return `사거리 +${lv*10}`;
        if (key === 'nature_dash') return `최대 충전 +${lv}, 쿨타임 -${lv}초`;
        if (key === 'nature_rev') return `부활 횟수 +${lv}회`;
        
        // [생명 탭 대격변 효과 텍스트]
        if (key === 'life_fox' || key === 'life_wolf' || key === 'life_spirit' || key === 'life_golem' || key === 'life_dragon') {
            return `기본 능력치 Lv.${lv} 적용`;
        }
        if (key.includes('_str')) return `소환수 공격력 +${lv * 15}%`;
        if (key.includes('_crit')) return `치명타 확률 +${lv * 3}%, 치명타 피해 +${(lv * 0.15).toFixed(2)}`;
        if (key.includes('_clone')) return `소환수 개체 수 +${lv}마리`;
        if (key === 'life_golem_fist') return `골렘 공격력 +${lv * 20}%`;
        if (key === 'life_dragon_evo') {
            let fireballs = 0;
            if (lv >= 10) fireballs = 2;
            else if (lv >= 5) fireballs = 1;
            return `용 공격력 +${lv * 20}%` + (fireballs > 0 ? `, 추가 투사체 +${fireballs}` : '');
        }

        if (key === 'bless_life') return `최대 체력 +${lv*10}`;
        if (key === 'bless_reduce') return `피해 감소 +${lv*2}%`;
        if (key === 'bless_agi') return `이동 속도 +${Math.round(lv*5)}%`;
        if (key === 'bless_mag') return `획득 범위 +${Math.round(lv*10)}%`;
        if (key === 'bless_reg') return `초당 회복 +${(lv*0.2).toFixed(1)}`;
        if (key === 'bless_greed') return `경험치 획득량 +${Math.round(lv*10)}%`;
        if (key === 'bless_reroll') return `리롤 횟수 +${lv}회`;
        if (key === 'bless_banish') return `봉인 횟수 +${lv}회`;
        if (key === 'bless_soul') return `시작 씨앗 +${lv*15}`;
        if (key === 'bless_exp') return `시작 경험치 +${lv*3}`;
        
        return "알 수 없음";
    },

    // [신규] 소환수의 현재 스탯을 가져와 텍스트로 가공해주는 함수
    getSummonStatText(key, lv) {
        if (lv <= 0) return "";
        
        const foxStats = {
            atk: [0, 5, 8, 10, 12, 15, 20, 25, 30, 35, 40],
            spd: [0, 1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.5],
            move: [0, 130, 135, 140, 145, 150, 155, 160, 165, 170, 175],
            crit: [0, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25],
            critDmg: [0, 1.15, 1.16, 1.17, 1.18, 1.19, 1.20, 1.25, 1.30, 1.35, 1.50]
        };
        const wolfStats = {
            atk: [0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60],
            spd: [0, 1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.5],
            move: [0, 200, 210, 220, 230, 240, 250, 260, 270, 280, 300],
            crit: [0, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25],
            critDmg: [0, 1.15, 1.16, 1.17, 1.18, 1.19, 1.20, 1.25, 1.30, 1.35, 1.50]
        };
        const spiritStats = {
            atk: [0, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120],
            spd: [0, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.0],
            crit: [0, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25],
            critDmg: [0, 1.25, 1.26, 1.27, 1.28, 1.29, 1.30, 1.35, 1.40, 1.45, 1.50]
        };
        const golemStats = {
            atk: [0, 50, 60, 70, 80, 100, 120, 140, 160, 180, 200],
            spd: [0, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.0],
            move: [0, 140, 147, 155, 162, 170, 177, 185, 192, 200, 210],
            crit: [0, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25],
            critDmg: [0, 1.15, 1.16, 1.17, 1.18, 1.19, 1.20, 1.25, 1.30, 1.35, 1.50]
        };
        const dragonStats = {
            atk: [0, 80, 100, 120, 140, 160, 180, 200, 220, 250, 300],
            spd: [0, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.0],
            crit: [0, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25],
            critDmg: [0, 1.25, 1.26, 1.27, 1.28, 1.29, 1.30, 1.35, 1.40, 1.45, 1.50]
        };

        if (key === 'life_fox') return `- 공격력: ${foxStats.atk[lv]}\n- 공격속도: ${foxStats.spd[lv]}s\n- 이동속도: ${foxStats.move[lv]}\n- 치명타 확률: ${foxStats.crit[lv]}%\n- 치명타 피해: x${foxStats.critDmg[lv]}`;
        if (key === 'life_wolf') return `- 공격력: ${wolfStats.atk[lv]}\n- 공격속도: ${wolfStats.spd[lv]}s\n- 이동속도: ${wolfStats.move[lv]}\n- 치명타 확률: ${wolfStats.crit[lv]}%\n- 치명타 피해: x${wolfStats.critDmg[lv]}`;
        if (key === 'life_spirit') return `- 공격력: ${spiritStats.atk[lv]}\n- 공격속도: ${spiritStats.spd[lv]}s\n- 치명타 확률: ${spiritStats.crit[lv]}%\n- 치명타 피해: x${spiritStats.critDmg[lv]}`;
        if (key === 'life_golem') return `- 공격력: ${golemStats.atk[lv]}\n- 공격속도: ${golemStats.spd[lv]}s\n- 이동속도: ${golemStats.move[lv]}\n- 치명타 확률: ${golemStats.crit[lv]}%\n- 치명타 피해: x${golemStats.critDmg[lv]}`;
        if (key === 'life_dragon') return `- 공격력: ${dragonStats.atk[lv]}\n- 공격속도: ${dragonStats.spd[lv]}s\n- 치명타 확률: ${dragonStats.crit[lv]}%\n- 치명타 피해: x${dragonStats.critDmg[lv]}`;

        return "";
    },

    async load(userId, userPw) {
        this.userId = userId;
        this.userPw = userPw;
        try {
            const response = await fetch(`${this.apiUrl}?action=load&user_id=${encodeURIComponent(userId)}&user_pw=${encodeURIComponent(userPw)}`);
            const result = await response.json();
            
            if (!result.success) {
                alert(result.message);
                return false; 
            }

            if (result.data) {
                const parsed = result.data;
                this.data.souls = parsed.souls || 0;
                this.data.upgrades = parsed.upgrades || {};
                
                if (typeof parsed.unlockedDiff === 'number') {
                    const oldDiff = parsed.unlockedDiff;
                    this.data.unlockedDiff = { 0: oldDiff }; 
                    this.data.unlockedStages = [0];

                    if (oldDiff >= 2) {
                        if (!this.data.unlockedStages.includes(1)) {
                            this.data.unlockedStages.push(1);
                            if (this.data.unlockedDiff[1] === undefined) this.data.unlockedDiff[1] = 0;
                        }
                    }
                } else {
                    this.data.unlockedDiff = parsed.unlockedDiff || { 0: 0 };
                    this.data.unlockedStages = parsed.unlockedStages || [0];
                }
                
                this.data.achievements = parsed.achievements || {};
                this.data.unlockedMonsters = parsed.unlockedMonsters || {};
                for (let k in this.data.unlockedMonsters) {
                    if (this.data.unlockedMonsters[k] === true) {
                        this.data.unlockedMonsters[k] = [0];
                    }
                }
            } else {
                this.resetData();
            }
            this.updateUI();
            return true; 
        } catch(e) {
            console.error("Save loaded failed, reset.", e);
            this.resetData();
            this.updateUI();
            return true; 
        }
    },

    resetData() {
        this.data = { souls: 0, upgrades: {}, unlockedDiff: { 0: 0 }, unlockedStages: [0], achievements: {}, unlockedMonsters: {} };
        Object.keys(this.config).forEach(k => this.data.upgrades[k] = 0);
    },

    async save() { 
        if (!this.userId || !this.userPw) return;
        try {
            await fetch(`${this.apiUrl}?action=save`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: this.userId,
                    user_pw: this.userPw,
                    save_data: this.data
                })
            });
        } catch(e) {
            console.error("Save failed:", e);
        }
        this.updateUI(); 
    },

    exportSave() { try { return btoa(JSON.stringify(this.data)); } catch (e) { return ""; } },
    importSave(saveStr) {
        try {
            const parsed = JSON.parse(atob(saveStr));
            if (parsed && typeof parsed === 'object') {
                this.data = { ...this.data, ...parsed }; 
                this.save();
                return true;
            }
        } catch (e) { return false; }
        return false;
    },
    
    completeAchievement(key) { this.data.achievements[key] = true; this.save(); },
    hasAchievement(key) { return !!this.data.achievements[key]; },

    unlockMonster(key, diffId = 0) {
        if (!this.data.unlockedMonsters[key]) this.data.unlockedMonsters[key] = [];
        if (!this.data.unlockedMonsters[key].includes(diffId)) {
            this.data.unlockedMonsters[key].push(diffId);
            this.save();
        }
    },

    unlockDifficulty(stageId, diffIndex) {
        if (this.data.unlockedDiff[stageId] === undefined) this.data.unlockedDiff[stageId] = 0;
        if (this.data.unlockedDiff[stageId] < diffIndex) {
            this.data.unlockedDiff[stageId] = diffIndex;
            this.save();
            return true; 
        }
        return false;
    },

    unlockStage(stageId) {
        if (!this.data.unlockedStages.includes(stageId)) {
            this.data.unlockedStages.push(stageId);
            if (this.data.unlockedDiff[stageId] === undefined) this.data.unlockedDiff[stageId] = 0;
            this.save();
            return true;
        }
        return false;
    },

    isStageUnlocked(stageId) { return this.data.unlockedStages.includes(stageId); },
    getUnlockedDiff(stageId) { return this.data.unlockedDiff[stageId] || 0; },

    addSouls(amount) { this.data.souls += amount; this.save(); },

    getCost(key) {
        const lv = this.data.upgrades[key] || 0; 
        const conf = this.config[key];
        if (lv >= conf.maxLv) return 'MAX';
        
        if (conf.costArr) return conf.costArr[lv + 1];
        
        if (conf.costMin !== undefined && conf.costMax !== undefined) {
            if (conf.maxLv === 1) return conf.costMin;
            const step = (conf.costMax - conf.costMin) / (conf.maxLv - 1);
            return Math.round((conf.costMin + step * lv) / 10) * 10;
        }

        return Math.floor(conf.baseCost * Math.pow(conf.costMult, lv));
    },

    isUnlocked(key) {
        const conf = this.config[key];
        if (!conf.req) return true;
        return (this.data.upgrades[conf.req.key] || 0) >= conf.req.lv;
    },

    buy(key) {
        if (!this.isUnlocked(key)) return;
        const cost = this.getCost(key);
        if (cost === 'MAX') return;
        if (this.data.souls >= cost) {
            this.data.souls -= cost;
            this.data.upgrades[key] = (this.data.upgrades[key] || 0) + 1;
            this.save(); this.renderShop(); this.openTooltip(key); 
        }
    },

    getStats() {
        const u = this.data.upgrades; 
        const getLv = (k) => u[k] || 0;
        
        const msLv = getLv('nature_multishot');
        const msCount = msLv >= 5 ? 2 : (msLv >= 1 ? 1 : 0);
        const msDmg = msLv >= 4 ? 0.10 : (msLv >= 3 ? 0.06 : (msLv >= 2 ? 0.03 : 0));

        return {
            damageFlat: getLv('nature_str') * 1,
            damageBonus: getLv('nature_wrath') * 0.1,
            attackSpeedBonus: getLv('nature_wind') * 0.05,
            critChance: getLv('nature_weak') * 0.01,
            critDamage: 1.25 + (getLv('nature_thorn') * 0.10), 
            rangeShopAdd: getLv('nature_range') * 10,
            
            shopMultishotCount: msCount, 
            shopMultishotDmg: msDmg,     
            
            dashLevel: getLv('nature_dash'), 
            dashCooldown: getLv('nature_dash') > 0 ? (6 - getLv('nature_dash')) : 0, 
            revivalCount: getLv('nature_rev'),
            hasDash: getLv('nature_dash') > 0, 

            fox: { lv: getLv('life_fox'), strLv: getLv('life_fox_str'), critLv: getLv('life_fox_crit'), cloneLv: getLv('life_fox_clone') },
            wolf: { lv: getLv('life_wolf'), strLv: getLv('life_wolf_str'), critLv: getLv('life_wolf_crit'), cloneLv: getLv('life_wolf_clone') },
            spirit: { lv: getLv('life_spirit'), strLv: getLv('life_spirit_str'), critLv: getLv('life_spirit_crit'), cloneLv: getLv('life_spirit_clone') },
            golem: { lv: getLv('life_golem'), strLv: getLv('life_golem_str'), critLv: getLv('life_golem_crit'), fistLv: getLv('life_golem_fist') },
            dragon: { lv: getLv('life_dragon'), strLv: getLv('life_dragon_str'), critLv: getLv('life_dragon_crit'), evoLv: getLv('life_dragon_evo') },

            hpAdd: getLv('bless_life') * 10,
            damageReduction: getLv('bless_reduce') * 0.02,
            
            speedBonus: getLv('bless_agi') * 0.05,
            magnetMult: 1 + (getLv('bless_mag') * 0.1),
            hpRegen: getLv('bless_reg') * 0.2,
            expMult: 1 + (getLv('bless_greed') * 0.1),
            rerollCount: getLv('bless_reroll'),
            banishCount: getLv('bless_banish'),
            startSouls: getLv('bless_soul') * 15,
            startExp: getLv('bless_exp') * 3
        };
    },

    updateUI() { const el = document.getElementById('total-souls-display'); if (el) el.innerText = `🌱 ${this.data.souls}`; },

    setTab(tabName) {
        this.currentTab = tabName;
        document.getElementById('shop-tooltip').classList.add('hidden');
        this.renderShop();
    },

    renderShop() {
        const soulDisplay = document.getElementById('shop-souls'); 
        if (soulDisplay) soulDisplay.innerText = `보유 씨앗: 🌱 ${this.data.souls}`;
        
        document.querySelectorAll('.shop-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === this.currentTab);
            tab.onclick = () => this.setTab(tab.dataset.tab);
        });

        const container = document.getElementById('shop-nodes-layer');
        if (!container) return;
        
        container.querySelectorAll('.shop-node').forEach(n => n.remove());

        Object.keys(this.config).forEach(key => {
            const conf = this.config[key]; 
            if (conf.category !== this.currentTab) return;

            const lv = this.data.upgrades[key] || 0; 
            const node = document.createElement('div'); 
            node.className = 'shop-node';
            node.id = `node-${key}`;
            
            node.style.gridColumn = (conf.col + 1);
            node.style.gridRow = (conf.row + 1);

            const locked = !this.isUnlocked(key);
            if (locked) {
                node.classList.add('locked');
                node.innerHTML = `🔒`;
            } else {
                node.classList.add('unlocked');
                if (lv >= conf.maxLv) node.classList.add('maxed');
                node.innerHTML = `${conf.icon}<div class="lvl-badge">${lv}/${conf.maxLv}</div>`;
            }
            node.onclick = () => this.openTooltip(key); 
            container.appendChild(node);
        });

        setTimeout(() => this.drawShopLines(), 10);
    },

    drawShopLines() {
        const svg = document.getElementById('shop-svg-layer');
        const container = document.getElementById('shop-nodes-layer');
        if (!svg || !container) return;
        
        const defs = svg.querySelector('defs');
        svg.innerHTML = '';
        if (defs) svg.appendChild(defs);

        const drawLine = (fromKey, toKey) => {
            const fromNode = document.getElementById(`node-${fromKey}`);
            const toNode = document.getElementById(`node-${toKey}`);
            if (!fromNode || !toNode) return;

            const startX = fromNode.offsetLeft + fromNode.offsetWidth;
            const startY = fromNode.offsetTop + fromNode.offsetHeight / 2;
            const endX = toNode.offsetLeft;
            const endY = toNode.offsetTop + toNode.offsetHeight / 2;

            const locked = !this.isUnlocked(toKey);
            const color = locked ? '#555' : '#ffd700';
            const marker = locked ? 'url(#arrow-locked)' : 'url(#arrow-unlocked)';

            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            const d = `M ${startX} ${startY} L ${endX} ${endY}`;
            
            path.setAttribute('d', d);
            path.setAttribute('fill', 'none');
            path.setAttribute('stroke', color);
            path.setAttribute('stroke-width', '3');
            path.setAttribute('marker-end', marker);
            
            svg.appendChild(path);
        };

        Object.keys(this.config).forEach(key => {
            const conf = this.config[key];
            if (conf.category !== this.currentTab || !conf.req) return;
            drawLine(conf.req.key, key);
        });
    },

    openTooltip(key) {
        const conf = this.config[key]; 
        const lv = this.data.upgrades[key] || 0; 
        const cost = this.getCost(key);
        const tooltip = document.getElementById('shop-tooltip');
        if (!tooltip) return;
        
        const locked = !this.isUnlocked(key);
        tooltip.classList.remove('hidden');
        
        document.getElementById('tooltip-icon').innerText = conf.icon; 
        document.getElementById('tooltip-name').innerText = conf.name;
        
        const btn = document.getElementById('tooltip-buy-btn');
        const closeBtn = document.getElementById('tooltip-close-btn');
        closeBtn.onclick = () => tooltip.classList.add('hidden');

        if (locked) {
            const reqConf = this.config[conf.req.key];
            const reqText = `${reqConf.name} Lv${conf.req.lv} 필요`;
            document.getElementById('tooltip-level').innerText = "LOCKED";
            document.getElementById('tooltip-next-effect').innerText = "해금 조건:";
            document.getElementById('tooltip-total-effect').innerText = reqText;
            document.getElementById('tooltip-desc').innerText = "조건을 만족하면 해금됩니다.";
            
            btn.innerText = "LOCKED"; 
            btn.disabled = true;
        } else {
            document.getElementById('tooltip-level').innerText = `Lv. ${lv} / ${conf.maxLv}`;
            
            let currentEffect = (lv > 0) ? this.getEffectInfo(key, lv) : "없음";
            document.getElementById('tooltip-total-effect').innerText = `현재 효과: ${currentEffect}`;

            if (lv >= conf.maxLv) {
                document.getElementById('tooltip-next-effect').innerText = "최고 레벨 도달";
                document.getElementById('tooltip-next-effect').style.color = "#888";
                btn.innerText = "MAX LEVEL"; 
                btn.disabled = true;
            } else {
                const nextEffect = this.getEffectInfo(key, lv + 1);
                document.getElementById('tooltip-next-effect').innerText = `다음 레벨: ${nextEffect}`;
                document.getElementById('tooltip-next-effect').style.color = "#ffd700";
                
                btn.innerText = `업그레이드 (🌱 ${cost})`; 
                btn.disabled = this.data.souls < cost; 
                btn.onclick = () => this.buy(key);
            }

            let descText = conf.desc; 
            
            // [수정] 수호 소환수일 경우 설명 하단에 현재 레벨에 맞는 스탯 추가 표기
            if (lv > 0 && ['life_fox', 'life_wolf', 'life_spirit', 'life_golem', 'life_dragon'].includes(key)) {
                const stats = this.getSummonStatText(key, lv);
                descText += `\n\n[현재 능력치]\n${stats}`;
                document.getElementById('tooltip-total-effect').innerText = `현재 효과: 소환수 능력치 강화`;
            }
            document.getElementById('tooltip-desc').innerText = descText; 
        }
    }
};