/* src/assets.js */

export const Assets = {
    iconStarYellow: new Image(), iconStarBlue: new Image(), iconStarRed: new Image(), // 신규 각성 및 진화 아이콘
    playerShort: new Image(), playerLong: new Image(), playerCross: new Image(), playerBallista: new Image(),
    enemySkeleton: new Image(), enemyBat: new Image(), enemyGhost: new Image(),
    enemySlime: new Image(), enemySpider: new Image(), enemyZombie: new Image(), enemyWyvern: new Image(), enemyDragon: new Image(),
    enemyGolem: new Image(),
    enemyCorrupted: new Image(), 
    enemyInfectedBeholder: new Image(), // [신규] 감염된 비홀더 
    enemyHatchling: new Image(),
    
    // [신규] 중층 몬스터
    enemyTower: new Image(), 

    // 뿌리 몬스터 에셋
    enemyMushroom: new Image(), enemyStump: new Image(), enemyCStump: new Image(),
    enemyBalrog: new Image(), enemyGhoul: new Image(), enemyVStump: new Image(),
    enemyRootDragon: new Image(),

    summonWolf: new Image(), summonSpirit: new Image(), summonFox: new Image(),
    summonGolem: new Image(), summonDragon: new Image(),
    gem: new Image(), 
    potionSmall: new Image(), potionMedium: new Image(), potionLarge: new Image(),
    projArrow: new Image(), projMagic: new Image(), projFire: new Image(), projBigMagic: new Image(),
    projPhantom: new Image(), projTitan: new Image(), projLightning: new Image(), projMeteor: new Image(),
    obsTree: new Image(), obsTreeLarge: new Image(), obsRock: new Image(), obsFence: new Image(), 
    
    obsVine: new Image(), obsThornVine: new Image(),
    obsStump: new Image(), 
    
    // [신규] 중층 오브젝트
    obsPillar: new Image(),
    destBarricade: new Image(),
    decoWeapon: new Image(),

    objBarrel: new Image(), objChest: new Image(), 
    bgDungeon: new Image(), 
    bgRoot: new Image(), 
    bgMid: new Image(), // [신규] 중층 배경
    
    iconMultishot: new Image(), iconRapid: new Image(), iconBounce: new Image(),
    iconStrength: new Image(), iconString: new Image(),
    iconCritRate: new Image(), iconCritDmg: new Image(),
    iconSpeed: new Image(), iconMeditation: new Image(), iconMagnet: new Image(), iconLife: new Image(),
    iconRange: new Image(),
    
    iconShield: new Image(),
    
    // [신규] 바람살 / 폭풍바람살 에셋
    iconWindArrow: new Image(), iconStormArrow: new Image(),
    projWindArrow: new Image(),

    // [신규] 중층(Stage 2) 몬스터 및 보스 에셋
    enemySkeletonSoldier: new Image(), enemyZombieSoldier: new Image(),
    enemyFallenWarrior: new Image(), enemyFallenKnight: new Image(),
    enemyInfectedHatchling: new Image(), enemyImperialWarrior: new Image(),
    enemyImperialKnight: new Image(), enemyEliteKnight: new Image(),
    enemyImperialWraith: new Image(), enemyImperialWraithEnhanced: new Image(),
    bossFallenKing: new Image(),

    // [신규] 이그드라실: 상층 (Stage 3) 에셋
    enemyBlackDragon: new Image(), enemyCorrGuard: new Image(), enemyCorrArcher: new Image(),
    enemyCorrRogue: new Image(), enemyCorrWarrior: new Image(), enemyCorrMage: new Image(),
    enemyCorrEliteArcher: new Image(), enemyCorrEliteWarrior: new Image(), enemyCorrEliteKnight: new Image(),
    bossGiantBlackDragon: new Image(), bossNimbleGuard: new Image(), bossNimbleEliteArcher: new Image(),
    bossNimbleEliteWarrior: new Image(), bossNimbleEliteKnight: new Image(), bossCorrLord: new Image(), bossCorrKing: new Image(),
    obsElfTrap: new Image(), bgUpper: new Image()
};

// --- Helper Functions ---

function createPixelAsset(width, height, drawFn) {
    const c = document.createElement('canvas'); c.width = width; c.height = height; const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false; 
    drawFn(ctx, width, height); return c.toDataURL();
}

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

function loadImage(img, src) { 
    return new Promise((resolve, reject) => { 
        img.onload = () => resolve(img); 
        img.onerror = (e) => reject(e); 
        img.src = src; 
    }); 
}

// === 공통 팔레트 정의 ===
const C = {
    skin: '#ffe0cc', hairBlack: '#222', hairSilver: '#ddd', hairBlonde: '#fd0',
    woodDark: '#3a2410', woodMid: '#6b4423', woodLight: '#9c6b38', // 나무 무기 통일 색상
    violaDress: '#2d1b38', violaPoint: '#7a4b9c',
    hikariRed: '#c02020', hikariWhite: '#eee',
    atalanteTunic: '#f4f4f4', atalanteGreen: '#4CAF50',
    sigrunaGreen: '#2e4c23', sigrunaCape: '#4a3020'
};

// 플레이어 그리기 (팔 추가, 자연스러운 걷기 모션 적용)

function drawViolaShortBow(ctx) {
    [0, 32].forEach((ox, i) => {
        ctx.save(); ctx.translate(ox - 2, 0); 
        const walk = i === 1; const by = walk ? 1 : 0;
        
        // 1. 머리 (석궁보단 짧고 단발보단 긴 중간 길이, 다크 톤)
        ctx.fillStyle = '#111111'; ctx.fillRect(9, 4+by, 16, 20); 
        ctx.fillStyle = '#ffe0cc'; ctx.fillRect(11, 8+by, 12, 10); // 통일된 피부톤
        ctx.fillStyle = '#111'; ctx.fillRect(13, 12+by, 2, 3); ctx.fillRect(19, 12+by, 2, 3); 
        ctx.fillStyle = '#222222'; ctx.fillRect(10, 5+by, 14, 4); ctx.fillRect(10, 9+by, 2, 4); ctx.fillRect(22, 9+by, 2, 4); 
        
        // 2. 뒤쪽 팔 & 몸통
        ctx.fillStyle = '#2a2a2a'; ctx.fillRect(15, 18+by, 4, 5); 
        ctx.fillStyle = '#454545'; ctx.fillRect(12, 18+by, 10, 8); 
        ctx.fillStyle = '#111'; ctx.fillRect(13, 19+by, 8, 4); 
        
        // 3. 다리
        ctx.fillStyle = '#e0c0ff';
        if (walk) { 
            ctx.fillRect(12, 26+by, 3, 3); 
            ctx.fillRect(19, 26+by, 3, 4); 
        } else { 
            ctx.fillRect(14, 26+by, 2, 4); 
            ctx.fillRect(18, 26+by, 2, 4); 
        }
        
        // 4. 앞쪽 팔
        let armDx = walk ? 1 : 0; 
        ctx.fillStyle = '#454545'; ctx.fillRect(15 + armDx, 19+by, 5, 3); 
        ctx.fillStyle = '#ffe0cc'; ctx.fillRect(20 + armDx, 19+by, 3, 3); // 통일된 피부톤
        
        // 5. 무기
        ctx.save(); ctx.translate(24, 18+by); if(walk) ctx.translate(1,0);
        ctx.fillStyle = '#6b4423'; ctx.fillRect(0, -6, 2, 12); 
        ctx.fillStyle = '#4a2f1d'; ctx.fillRect(0, -8, 2, 2); ctx.fillRect(0, 6, 2, 2); 
        ctx.fillStyle = '#2b1d0e'; ctx.fillRect(-1, -2, 3, 4); 
        ctx.fillStyle = '#ddd'; ctx.fillRect(1, -6, 1, 12); 
        ctx.restore();
        
        ctx.restore();
    });
}

function drawHikariLongBow(ctx) {
    [0, 32].forEach((ox, i) => {
        ctx.save(); ctx.translate(ox - 2, 0); 
        const walk = i === 1; const by = walk ? 1 : 0;
        
        // 1. 머리
        ctx.fillStyle = '#111'; ctx.fillRect(5, 10+by, 6, 12); 
        ctx.fillStyle = '#000'; ctx.fillRect(9, 4+by, 16, 16); 
        ctx.fillStyle = '#ffe0cc'; ctx.fillRect(11, 8+by, 12, 10); 
        ctx.fillStyle = '#111'; ctx.fillRect(13, 12+by, 2, 3); ctx.fillRect(19, 12+by, 2, 3); 
        ctx.fillStyle = '#111'; ctx.fillRect(10, 5+by, 14, 4); ctx.fillRect(10, 9+by, 2, 5); 
        
        // 2. 뒤쪽 팔 & 몸통
        ctx.fillStyle = '#d0d0d0'; ctx.fillRect(15, 18+by, 4, 5); // 뒤쪽 팔
        ctx.fillStyle = '#fff'; ctx.fillRect(12, 18+by, 10, 4); 
        ctx.fillStyle = '#c02020'; ctx.fillRect(11, 22+by, 12, 4); 
        
        // 3. 다리
        ctx.fillStyle = '#ffe0cc';
        if (walk) { 
            ctx.fillRect(12, 26+by, 3, 3); 
            ctx.fillRect(19, 26+by, 3, 4); 
        } else { 
            ctx.fillRect(14, 26+by, 2, 4); 
            ctx.fillRect(18, 26+by, 2, 4); 
        }
        
        // 4. 앞쪽 팔
        let armDx = walk ? 1 : 0; 
        ctx.fillStyle = '#fff'; ctx.fillRect(15 + armDx, 19+by, 5, 3); // 무녀복 소매
        ctx.fillStyle = '#ffe0cc'; ctx.fillRect(20 + armDx, 19+by, 3, 3); // 손
        
        // 5. 무기
        ctx.save(); ctx.translate(24, 18+by); if(walk) ctx.translate(1,0);
        ctx.fillStyle = '#f50'; ctx.fillRect(0, -10, 2, 20); 
        ctx.fillStyle = '#fa0'; ctx.fillRect(1, -6, 2, 12); 
        ctx.fillStyle = '#ff0'; ctx.fillRect(2, -2, 2, 4); 
        ctx.fillStyle = '#f88'; ctx.fillRect(-1, -10, 1, 20); 
        ctx.restore();
        
        ctx.restore();
    });
}

function drawAtalanteCrossbow(ctx) {
    [0, 32].forEach((ox, i) => {
        ctx.save(); ctx.translate(ox - 4, 0); 
        const walk = i === 1; const by = walk ? 1 : 0;
        
        // 1. 머리
        ctx.fillStyle = '#b34700'; ctx.fillRect(9, 4+by, 16, 24); 
        ctx.fillStyle = '#ffe0cc'; ctx.fillRect(11, 8+by, 12, 10); 
        ctx.fillStyle = '#111'; ctx.fillRect(13, 12+by, 2, 3); ctx.fillRect(19, 12+by, 2, 3); 
        ctx.fillStyle = '#ff8c00'; ctx.fillRect(10, 5+by, 14, 4); ctx.fillRect(10, 9+by, 2, 4); ctx.fillRect(22, 9+by, 2, 4); 
        
        // 2. 뒤쪽 팔 & 몸통
        ctx.fillStyle = '#5c2e0b'; ctx.fillRect(15, 18+by, 4, 5); // 뒤쪽 팔
        ctx.fillStyle = '#8b4513'; ctx.fillRect(12, 18+by, 10, 8); 
        ctx.fillStyle = '#5c2e0b'; ctx.fillRect(13, 19+by, 8, 4); 
        
        // 3. 다리
        ctx.fillStyle = '#ffe0cc';
        if (walk) { 
            ctx.fillRect(12, 26+by, 3, 3); 
            ctx.fillRect(19, 26+by, 3, 4); 
        } else { 
            ctx.fillRect(14, 26+by, 2, 4); 
            ctx.fillRect(18, 26+by, 2, 4); 
        }
        
        // 4. 앞쪽 팔
        let armDx = walk ? 1 : 0; 
        ctx.fillStyle = '#8b4513'; ctx.fillRect(15 + armDx, 19+by, 5, 3); // 가죽 소매
        ctx.fillStyle = '#ffe0cc'; ctx.fillRect(20 + armDx, 19+by, 3, 3); // 손
        
        // 5. 무기
        ctx.save(); ctx.translate(24, 19+by); if(walk) ctx.translate(1,0);
        ctx.fillStyle = '#6b4423'; ctx.fillRect(0, -2, 9, 4); 
        ctx.fillStyle = '#4a2f1d'; ctx.fillRect(7, -6, 2, 12); 
        ctx.fillStyle = '#2b1d0e'; ctx.fillRect(2, 2, 3, 3); 
        ctx.fillStyle = '#ccc'; ctx.fillRect(0, -6, 7, 1); ctx.fillRect(0, 5, 7, 1); 
        ctx.restore();
        
        ctx.restore();
    });
}

function drawSigrunaBallista(ctx) {
    [0, 32].forEach((ox, i) => {
        ctx.save(); ctx.translate(ox - 4, 0); 
        const walk = i === 1; const by = walk ? 1 : 0;
        
        // 1. 망토
        ctx.fillStyle = '#4a3020'; ctx.fillRect(8, 16+by, 18, 10);
        
        // 2. 머리
        ctx.fillStyle = '#888'; ctx.fillRect(9, 4+by, 16, 16); 
        ctx.fillStyle = '#ffe0cc'; ctx.fillRect(11, 8+by, 12, 10); 
        ctx.fillStyle = '#111'; ctx.fillRect(13, 12+by, 2, 3); ctx.fillRect(19, 12+by, 2, 3); 
        ctx.fillStyle = '#ccc'; ctx.fillRect(10, 5+by, 14, 4); ctx.fillRect(10, 9+by, 2, 6); 
        
        // 3. 뒤쪽 팔 & 몸통
        ctx.fillStyle = '#1e3317'; ctx.fillRect(15, 18+by, 4, 5); // 뒤쪽 팔 (어두운 녹색)
        ctx.fillStyle = '#2e4c23'; ctx.fillRect(12, 18+by, 10, 8); 
        ctx.fillStyle = '#daa520'; ctx.fillRect(16, 18+by, 2, 8); 
        
        // 4. 다리
        ctx.fillStyle = '#111';
        if (walk) { 
            ctx.fillRect(12, 26+by, 3, 3); 
            ctx.fillRect(19, 26+by, 3, 4); 
        } else { 
            ctx.fillRect(14, 26+by, 2, 4); 
            ctx.fillRect(18, 26+by, 2, 4); 
        }
        
        // 5. 앞쪽 팔
        let armDx = walk ? 1 : 0; 
        ctx.fillStyle = '#2e4c23'; ctx.fillRect(15 + armDx, 19+by, 5, 3); // 갑옷 소매
        ctx.fillStyle = '#ffe0cc'; ctx.fillRect(20 + armDx, 19+by, 3, 3); // 손
        
        // 6. 무기
        ctx.save(); ctx.translate(24, 19+by); if(walk) ctx.translate(1,0);
        ctx.fillStyle = '#888'; ctx.fillRect(0, -3, 10, 5); 
        ctx.fillStyle = '#eee'; ctx.fillRect(0, -3, 8, 2); 
        ctx.fillStyle = '#222'; ctx.fillRect(3, 2, 3, 4); 
        ctx.fillStyle = '#444'; ctx.fillRect(8, -8, 3, 16); 
        ctx.fillStyle = '#aaa'; ctx.fillRect(0, -8, 8, 1); ctx.fillRect(0, 7, 8, 1); 
        ctx.restore();
        
        ctx.restore();
    });
}

function createDungeonTexture() { 
    const w = 64; const h = 64; 
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
    ctx.fillStyle = '#111'; ctx.fillRect(0,0,w,h); 
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(2,2,w-4,h-4); 
    ctx.fillStyle = '#222'; ctx.fillRect(10,10,4,4); 
    ctx.fillStyle = '#0d0d0d'; ctx.fillRect(40,30,8,8); 
    return c.toDataURL(); 
}

function createRootTexture() {
    const w = 64; const h = 64;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
    ctx.fillStyle = '#051005'; ctx.fillRect(0,0,w,h);
    ctx.fillStyle = '#112211'; ctx.fillRect(2,2,w-4,h-4);
    ctx.fillStyle = '#1a331a'; ctx.fillRect(10,10,4,4);
    ctx.fillStyle = '#0a150a'; ctx.fillRect(40,30,8,8);
    return c.toDataURL();
}

function createMidTexture() {
    const w = 64; const h = 64;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(0,0,w,h); // 어두운 회색 바닥
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2;
    // 보도블럭 격자
    ctx.strokeRect(0,0,32,32); ctx.strokeRect(32,0,32,32);
    ctx.strokeRect(0,32,32,32); ctx.strokeRect(32,32,32,32);
    // 균열
    ctx.beginPath(); ctx.moveTo(5,5); ctx.lineTo(12,12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40,40); ctx.lineTo(35,50); ctx.stroke();
    ctx.fillStyle = '#1f1f1f'; ctx.fillRect(10,10,5,5); // 패인 자국
    return c.toDataURL();
}

// [신규] 상층 배경 텍스처 (뿌리보다 밝은 색상)
function createUpperTexture() {
    const w = 64; const h = 64;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
    ctx.fillStyle = '#1a3a1a'; ctx.fillRect(0,0,w,h); // 밝은 숲 바닥
    ctx.fillStyle = '#224a22'; ctx.fillRect(2,2,w-4,h-4);
    ctx.fillStyle = '#2d5a2d'; ctx.fillRect(10,10,6,6);
    ctx.fillStyle = '#152515'; ctx.fillRect(45,35,8,8);
    return c.toDataURL();
}

// --- Main Loader ---

export async function loadAssets() {
    const promises = [
        // --- Players ---
        loadImage(Assets.playerShort, createPixelAsset(64, 32, drawViolaShortBow)),
        loadImage(Assets.playerLong, createPixelAsset(64, 32, drawHikariLongBow)),
        loadImage(Assets.playerCross, createPixelAsset(64, 32, drawAtalanteCrossbow)),
        loadImage(Assets.playerBallista, createPixelAsset(64, 32, drawSigrunaBallista)),

        // --- Projectiles ---
        loadImage(Assets.projPhantom, createPixelAsset(48, 16, (ctx) => { ctx.fillStyle = 'rgba(150, 50, 255, 0.5)'; ctx.fillRect(0, 4, 30, 8); ctx.fillStyle = '#b0f'; ctx.fillRect(30, 6, 18, 4); ctx.fillStyle = '#fff'; ctx.fillRect(44, 6, 4, 4); })),
        loadImage(Assets.projTitan, createPixelAsset(64, 32, (ctx) => { ctx.fillStyle = '#500'; ctx.fillRect(0, 8, 60, 16); ctx.fillStyle = '#f00'; ctx.fillRect(10, 12, 50, 8); ctx.fillStyle = '#faa'; ctx.fillRect(40, 14, 20, 4); })),
        loadImage(Assets.projMeteor, createPixelAsset(64, 32, (ctx) => { ctx.fillStyle = '#222'; ctx.fillRect(0, 6, 50, 20); ctx.fillStyle = '#555'; ctx.fillRect(50, 4, 14, 24); ctx.fillStyle = '#f50'; ctx.fillRect(20, 10, 30, 12); })),
        loadImage(Assets.projLightning, createPixelAsset(32, 32, (ctx) => { ctx.fillStyle = '#aa0'; ctx.beginPath(); ctx.arc(16, 16, 14, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#ff0'; ctx.beginPath(); ctx.arc(16, 16, 8, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(14, 4, 4, 24); ctx.fillRect(4, 14, 24, 4); })),
        loadImage(Assets.projArrow, createPixelAsset(32, 16, (ctx) => { ctx.fillStyle = '#ccc'; ctx.fillRect(0, 7, 28, 2); ctx.fillStyle = '#fff'; ctx.fillRect(28, 6, 4, 4); ctx.fillStyle = '#a33'; ctx.fillRect(0, 6, 6, 4); })),
        loadImage(Assets.projMagic, createPixelAsset(16, 16, (ctx) => { ctx.fillStyle = '#0ff'; ctx.fillRect(4,4,8,8); })),
        loadImage(Assets.projFire, createPixelAsset(16, 16, (ctx) => { ctx.fillStyle = '#fa0'; ctx.fillRect(4,4,8,8); })),
        loadImage(Assets.projBigMagic, createPixelAsset(16, 16, (ctx) => { ctx.fillStyle = 'rgb(111, 44, 218)'; ctx.fillRect(4,4,8,8); })),

        // [신규] 바람살 아이콘 렌더링 (기존 유지)
        loadImage(Assets.iconWindArrow, createPixelAsset(64, 64, (ctx) => { ctx.fillStyle='#8f8'; ctx.beginPath(); ctx.moveTo(32,10); ctx.lineTo(10,40); ctx.lineTo(32,30); ctx.lineTo(54,40); ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=3; ctx.stroke(); })),
        loadImage(Assets.iconStormArrow, createPixelAsset(64, 64, (ctx) => { ctx.fillStyle='#5f5'; ctx.beginPath(); ctx.moveTo(32,5); ctx.lineTo(5,32); ctx.lineTo(32,59); ctx.lineTo(59,32); ctx.fill(); ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(32,32,10,0,Math.PI*2); ctx.fill(); })),
        

        // [신규] 별 아이콘 렌더링
        loadImage(Assets.iconStarYellow, createPixelAsset(32, 32, (ctx) => { ctx.fillStyle = '#FFD700'; ctx.beginPath(); ctx.moveTo(16,2); ctx.lineTo(20,12); ctx.lineTo(30,12); ctx.lineTo(22,18); ctx.lineTo(25,28); ctx.lineTo(16,22); ctx.lineTo(7,28); ctx.lineTo(10,18); ctx.lineTo(2,12); ctx.lineTo(12,12); ctx.fill(); })),
        loadImage(Assets.iconStarBlue, createPixelAsset(32, 32, (ctx) => { ctx.fillStyle = '#00AAFF'; ctx.beginPath(); ctx.moveTo(16,2); ctx.lineTo(20,12); ctx.lineTo(30,12); ctx.lineTo(22,18); ctx.lineTo(25,28); ctx.lineTo(16,22); ctx.lineTo(7,28); ctx.lineTo(10,18); ctx.lineTo(2,12); ctx.lineTo(12,12); ctx.fill(); })),
        loadImage(Assets.iconStarRed, createPixelAsset(32, 32, (ctx) => { ctx.fillStyle = '#FF3333'; ctx.beginPath(); ctx.moveTo(16,2); ctx.lineTo(20,12); ctx.lineTo(30,12); ctx.lineTo(22,18); ctx.lineTo(25,28); ctx.lineTo(16,22); ctx.lineTo(7,28); ctx.lineTo(10,18); ctx.lineTo(2,12); ctx.lineTo(12,12); ctx.fill(); })),

        // --- Basic Enemies ---
        loadImage(Assets.enemySkeleton, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*1; const zl = i===0?0:2; const zr = i===0?2:0;
                ctx.fillStyle = '#eee';
                ctx.fillRect(10, 4+bob, 12, 10);
                ctx.fillStyle = '#222'; ctx.fillRect(12, 8+bob, 3, 3); ctx.fillRect(17, 8+bob, 3, 3); ctx.fillRect(15, 11+bob, 2, 2);
                ctx.fillStyle = '#eee';
                ctx.fillRect(15, 14+bob, 2, 7); 
                ctx.fillRect(12, 15+bob, 8, 2); 
                ctx.fillRect(13, 18+bob, 6, 2); 
                ctx.fillRect(9, 15+bob, 2, 7); ctx.fillRect(21, 15+bob, 2, 7);
                ctx.fillRect(12, 21+bob, 2, 9-zl); ctx.fillRect(18, 21+bob, 2, 9-zr);
                ctx.restore();
            });
        })),

        loadImage(Assets.enemyZombie, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*1; const zl = i===0?0:2; const zr = i===0?2:0;
                ctx.fillStyle = '#4CAF50'; ctx.fillRect(10, 4+bob, 12, 10);
                ctx.fillStyle = '#111'; ctx.fillRect(12, 8+bob, 3, 3); ctx.fillRect(17, 8+bob, 3, 3);
                ctx.fillStyle = '#5D4037'; ctx.fillRect(12, 14+bob, 8, 9);
                ctx.fillStyle = '#388E3C'; ctx.fillRect(8, 14+bob, 4, 4); ctx.fillRect(20, 14+bob, 4, 4);
                ctx.fillStyle = '#1e3f20'; ctx.fillRect(12, 23+bob, 3, 7-zl); ctx.fillRect(17, 23+bob, 3, 7-zr);
                ctx.restore();
            });
        })),

        loadImage(Assets.enemyGhost, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i * 2;
                ctx.fillStyle = '#f0f4f8';
                ctx.beginPath(); ctx.arc(16, 12+bob, 8, Math.PI, 0);
                ctx.lineTo(24, 24+bob);
                ctx.lineTo(20, 22+bob); ctx.lineTo(16, 24+bob); ctx.lineTo(12, 22+bob); ctx.lineTo(8, 24+bob);
                ctx.fill();
                ctx.fillStyle = '#e63946';
                ctx.fillRect(12, 10+bob, 3, 3); ctx.fillRect(17, 10+bob, 3, 3);
                ctx.restore();
            });
        })),

        loadImage(Assets.enemyCorrupted, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i === 0 ? 0 : 2;
                ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(16, 16+bob, 12, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#eee'; ctx.beginPath(); ctx.arc(16, 16+bob, 10, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#4CAF50'; ctx.beginPath(); ctx.arc(16, 16+bob, 6, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(16, 16+bob, 3, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.fillRect(13, 13+bob, 2, 2);
                ctx.restore();
            });
        })),

        // [신규] 감염된 비홀더 (눈동자가 빨간색 #E53935)
        loadImage(Assets.enemyInfectedBeholder, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i === 0 ? 0 : 2;
                ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(16, 16+bob, 12, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#eee'; ctx.beginPath(); ctx.arc(16, 16+bob, 10, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#E53935'; ctx.beginPath(); ctx.arc(16, 16+bob, 6, 0, Math.PI*2); ctx.fill(); 
                ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(16, 16+bob, 3, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.fillRect(13, 13+bob, 2, 2);
                ctx.restore();
            });
        })),

        loadImage(Assets.enemyBat, createPixelAsset(64, 32, (ctx) => { [0, 32].forEach((ox, i) => { ctx.translate(ox, 0); ctx.fillStyle = '#408'; ctx.fillRect(12, 12, 8, 8); ctx.fillStyle = '#80b'; if(i===0) { ctx.fillRect(4, 6, 8, 6); ctx.fillRect(20, 6, 8, 6); } else { ctx.fillRect(4, 14, 8, 6); ctx.fillRect(20, 14, 8, 6); } ctx.fillStyle = '#ff0'; ctx.fillRect(14, 14, 1, 1); ctx.fillRect(17, 14, 1, 1); ctx.translate(-ox, 0); }); })),
        loadImage(Assets.enemySlime, createPixelAsset(64, 32, (ctx) => { [0, 32].forEach((ox, i) => { ctx.translate(ox, 0); const sq = i === 0 ? 0 : 4; ctx.fillStyle = '#4d4'; ctx.fillRect(8-sq/2, 12+sq, 16+sq, 14-sq); ctx.fillStyle = '#050'; ctx.fillRect(12, 16+sq, 2, 2); ctx.fillRect(18, 16+sq, 2, 2); ctx.translate(-ox, 0); }); })),
        loadImage(Assets.enemySpider, createPixelAsset(64, 32, (ctx) => { [0, 32].forEach((ox, i) => { ctx.translate(ox, 0); const leg = i === 0 ? 0 : 2; ctx.fillStyle = '#111'; ctx.fillRect(10, 10, 12, 10); ctx.fillStyle = '#f00'; ctx.fillRect(12, 12, 2, 2); ctx.fillRect(18, 12, 2, 2); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, 15); ctx.lineTo(4, 10+leg); ctx.moveTo(10, 15); ctx.lineTo(4, 20-leg); ctx.moveTo(22, 15); ctx.lineTo(28, 10+leg); ctx.moveTo(22, 15); ctx.lineTo(28, 20-leg); ctx.stroke(); ctx.translate(-ox, 0); }); })),
        loadImage(Assets.enemyWyvern, createPixelAsset(64, 32, (ctx) => { [0, 32].forEach((ox, i) => { ctx.translate(ox, 0); ctx.fillStyle = '#639'; ctx.fillRect(12, 10, 8, 14); ctx.fillStyle = '#96c'; if(i===0) { ctx.fillRect(4, 6, 8, 8); ctx.fillRect(20, 6, 8, 8); } else { ctx.fillRect(4, 12, 8, 8); ctx.fillRect(20, 12, 8, 8); } ctx.fillStyle = '#f00'; ctx.fillRect(14, 12, 2, 2); ctx.translate(-ox, 0); }); })),
        
        loadImage(Assets.enemyDragon, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i===0?0:1;
                ctx.fillStyle = '#0288D1';
                if (i===0) { ctx.fillRect(2, 12+bob, 10, 8); ctx.fillRect(20, 12+bob, 10, 8); }
                else { ctx.fillRect(2, 6+bob, 10, 10); ctx.fillRect(20, 6+bob, 10, 10); }
                ctx.fillStyle = '#E65100'; ctx.fillRect(10, 12+bob, 12, 14);
                ctx.fillStyle = '#FFE082'; ctx.fillRect(12, 16+bob, 8, 10);
                ctx.fillStyle = '#E65100'; ctx.fillRect(8, 4+bob, 16, 10);
                ctx.fillRect(8, 0+bob, 3, 4); ctx.fillRect(21, 0+bob, 3, 4);
                ctx.fillStyle = '#0288D1'; ctx.fillRect(10, 8+bob, 3, 3); ctx.fillRect(19, 8+bob, 3, 3);
                ctx.fillStyle = '#FFF'; ctx.fillRect(10, 12+bob, 2, 2); ctx.fillRect(20, 12+bob, 2, 2);
                ctx.fillStyle = '#FFF'; ctx.fillRect(8, 26+bob, 4, 3); ctx.fillRect(20, 26+bob, 4, 3);
                ctx.fillStyle = '#E65100'; ctx.fillRect(9, 24+bob, 2, 2); ctx.fillRect(21, 24+bob, 2, 2);
                ctx.restore();
            });
        })),

        loadImage(Assets.enemyHatchling, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*1; const zl = i===0?0:2; const zr = i===0?2:0;
                ctx.fillStyle = '#F48FB1'; ctx.fillRect(10, 12+bob, 12, 10);
                ctx.fillStyle = '#FFC0CB'; ctx.fillRect(22, 16+bob, 6, 4); // [수정] 꼬리 색상을 옅게 변경
                ctx.fillStyle = '#F48FB1'; ctx.fillRect(8, 4+bob, 16, 10); // 다시 원래 색상으로 복구
                ctx.fillStyle = '#00BCD4';
                ctx.fillRect(6, 0+bob, 4, 8); ctx.fillRect(22, 0+bob, 4, 8);
                ctx.fillStyle = '#E1BEE7'; ctx.fillRect(10, 8+bob, 3, 3); ctx.fillRect(19, 8+bob, 3, 3);
                ctx.fillStyle = '#FFEB3B'; ctx.fillRect(11, 9+bob, 1, 1); ctx.fillRect(20, 9+bob, 1, 1); 
                ctx.fillStyle = '#F48FB1'; ctx.fillRect(10, 22+bob, 4, 6-zl); ctx.fillRect(18, 22+bob, 4, 6-zr);
                ctx.fillStyle = '#FFF'; ctx.fillRect(10, 28+bob-zl, 4, 2); ctx.fillRect(18, 28+bob-zr, 4, 2); 
                ctx.restore();
            });
        })),

        // [신규] 고대 수호탑 (타워)
        loadImage(Assets.enemyTower, createPixelAsset(48, 64, (ctx) => {
            // 탑신
            ctx.fillStyle = '#555'; ctx.fillRect(10, 10, 28, 54);
            ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.strokeRect(10, 10, 28, 54);
            // 벽돌 무늬
            ctx.beginPath(); ctx.moveTo(10, 25); ctx.lineTo(38, 25); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(10, 40); ctx.lineTo(38, 40); ctx.stroke();
            // 상단 크리스탈 (눈)
            ctx.fillStyle = '#f00'; ctx.shadowBlur = 10; ctx.shadowColor = 'red';
            ctx.beginPath(); ctx.arc(24, 15, 6, 0, Math.PI*2); ctx.fill();
            ctx.shadowBlur = 0;
        })),

        loadImage(Assets.enemyGolem, createPixelAsset(128, 64, (ctx) => {
            [0, 64].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const isWalk = i === 1; const bob = isWalk ? 2 : 0; const armSwing = isWalk ? 4 : 0;
                ctx.fillStyle = '#555'; ctx.fillRect(22, 16 + bob, 20, 24); 
                ctx.fillStyle = '#777'; ctx.fillRect(18, 12 + bob, 28, 8);   
                ctx.fillStyle = '#0ff'; ctx.shadowColor = '#0ff'; ctx.shadowBlur = 5; ctx.fillRect(26, 18 + bob, 4, 4); ctx.fillRect(34, 18 + bob, 4, 4); ctx.shadowBlur = 0;
                ctx.fillStyle = '#444'; ctx.fillRect(14, 18 + armSwing, 6, 22); ctx.fillRect(44, 18 - armSwing, 6, 22);     
                ctx.fillStyle = '#333'; ctx.fillRect(22, 40, 8, 12 - bob); ctx.fillRect(34, 40, 8, 12 + bob);
                ctx.restore();
            });
        })),

        loadImage(Assets.enemyGhoul, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*1;
                ctx.fillStyle = '#111'; 
                ctx.fillRect(10, 22, 5, 8); ctx.fillRect(17, 22, 5, 8);
                ctx.fillStyle = '#2f4f4f'; 
                ctx.beginPath(); ctx.moveTo(8, 12+bob); ctx.lineTo(24, 12+bob); ctx.lineTo(22, 24+bob); ctx.lineTo(10, 24+bob); ctx.fill();
                ctx.fillStyle = '#1f3f3f'; ctx.fillRect(12, 14+bob, 8, 2); ctx.fillRect(12, 18+bob, 8, 2);
                ctx.fillStyle = '#3a6a6a'; 
                ctx.fillRect(10, 2+bob, 12, 11);
                ctx.fillStyle = '#f00'; ctx.shadowColor = '#f00'; ctx.shadowBlur = 4;
                ctx.fillRect(11, 5+bob, 3, 3); ctx.fillRect(17, 5+bob, 3, 3);
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#1a1a1a'; ctx.fillRect(12, 9+bob, 8, 4); 
                ctx.fillStyle = '#fff'; ctx.fillRect(12, 9+bob, 2, 2); ctx.fillRect(18, 9+bob, 2, 2); 
                ctx.fillStyle = '#2f4f4f';
                ctx.fillRect(4, 14+bob, 6, 12); ctx.fillRect(22, 14+bob, 6, 12); 
                ctx.fillStyle = '#a00'; ctx.fillRect(4, 24+bob, 6, 2); 
                ctx.restore();
            });
        })),

        loadImage(Assets.enemyMushroom, createPixelAsset(64, 32, (ctx) => { 
             [0, 32].forEach((ox, i) => { 
                ctx.translate(ox, 0); const bob = i*2;
                ctx.fillStyle = '#ffa500'; ctx.beginPath(); ctx.arc(16, 12+bob, 10, 0, Math.PI*2); ctx.fill(); 
                ctx.fillStyle = '#ffecb3'; ctx.beginPath(); ctx.arc(16, 12+bob, 4, 0, Math.PI*2); ctx.fill(); 
                ctx.fillStyle = '#fff'; ctx.fillRect(10, 18+bob, 12, 10); 
                ctx.fillStyle = '#000'; ctx.fillRect(12, 22+bob, 2, 2); ctx.fillRect(18, 22+bob, 2, 2); 
                ctx.translate(-ox, 0); 
            });
        })),

        loadImage(Assets.enemyRootDragon, createPixelAsset(256, 128, (ctx) => {
            [0, 128].forEach((ox, i) => {
                ctx.save();
                ctx.translate(ox, 0);
                
                // 웅장한 호흡 애니메이션 (몸통 전체가 들썩임)
                const breath = i === 0 ? 0 : 4;
                const headNod = i === 0 ? 0 : 2;

                // 1. 그림자 (거대한 몸집 강조)
                ctx.fillStyle = 'rgba(0,0,0,0.3)';
                ctx.beginPath(); ctx.ellipse(64, 115 + breath/2, 55, 20, 0, 0, Math.PI * 2); ctx.fill();

                // 2. 뒷다리 (양쪽 대칭, 어두운 색으로 원근감 표현)
                ctx.fillStyle = '#2b1b12';
                // 왼쪽 뒷다리
                ctx.fillRect(20, 75 - breath, 25, 45 + breath);
                ctx.beginPath(); ctx.moveTo(18, 120); ctx.lineTo(25, 115); ctx.lineTo(45, 120); ctx.lineTo(38, 125); ctx.fill(); // 발
                // 오른쪽 뒷다리
                ctx.fillRect(83, 75 - breath, 25, 45 + breath);
                ctx.beginPath(); ctx.moveTo(83, 115); ctx.lineTo(110, 120); ctx.lineTo(103, 125); ctx.lineTo(90, 120); ctx.fill(); // 발

                // 3. 몸통 (거대한 정면 흉부)
                ctx.fillStyle = '#3a2315'; // 기본 껍질색
                ctx.beginPath(); ctx.ellipse(64, 65 + breath, 50, 45, 0, 0, Math.PI * 2); ctx.fill();
                
                // 가슴팍 갑옷 표현
                ctx.fillStyle = '#4a2d1a';
                ctx.beginPath(); ctx.moveTo(30, 50 + breath); ctx.quadraticCurveTo(64, 80 + breath, 98, 50 + breath); ctx.lineTo(90, 90 + breath); ctx.quadraticCurveTo(64, 110 + breath, 38, 90 + breath); ctx.fill();

                // 4. 앞다리 (양쪽 대칭, 두껍고 강력하게)
                ctx.fillStyle = '#422818';
                // 왼쪽 앞다리
                ctx.beginPath(); ctx.roundRect(25, 60 + breath, 30, 55 - breath, 10); ctx.fill();
                ctx.fillStyle = '#5c3821'; ctx.fillRect(28, 75 + breath, 24, 20); // 다리 갑옷
                // 오른쪽 앞다리
                ctx.fillStyle = '#422818';
                ctx.beginPath(); ctx.roundRect(73, 60 + breath, 30, 55 - breath, 10); ctx.fill();
                ctx.fillStyle = '#5c3821'; ctx.fillRect(76, 75 + breath, 24, 20); // 다리 갑옷

                // 앞발 발톱
                ctx.fillStyle = '#8b7355';
                [25, 35, 45, 73, 83, 93].forEach(x => {
                    ctx.beginPath(); ctx.moveTo(x, 115); ctx.lineTo(x-3, 122); ctx.lineTo(x+5, 122); ctx.fill();
                });

                // 5. 어깨 및 등 갑옷 (양쪽으로 벌어진 거대한 형태)
                ctx.fillStyle = '#5c3821';
                // 왼쪽 어깨
                ctx.beginPath(); ctx.ellipse(25, 45 + breath, 30, 20, Math.PI/4, 0, Math.PI * 2); ctx.fill();
                // 오른쪽 어깨
                ctx.beginPath(); ctx.ellipse(103, 45 + breath, 30, 20, -Math.PI/4, 0, Math.PI * 2); ctx.fill();
                
                // 이끼 장식
                ctx.fillStyle = '#3a6b2c';
                ctx.beginPath(); ctx.ellipse(30, 35 + breath, 20, 10, Math.PI/4, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.ellipse(98, 35 + breath, 20, 10, -Math.PI/4, 0, Math.PI * 2); ctx.fill();

                // 6. 머리 (정면)
                ctx.fillStyle = '#422818';
                ctx.beginPath(); ctx.ellipse(64, 55 + headNod, 35, 28, 0, 0, Math.PI * 2); ctx.fill();

                // 7. 거대한 메인 뿔 (중앙에서 앞으로 돌출)
                ctx.fillStyle = '#8b7355'; // 뿔 기본색
                ctx.beginPath(); ctx.moveTo(64, 45 + headNod); ctx.lineTo(50, 10 + headNod); ctx.lineTo(78, 10 + headNod); ctx.fill();
                ctx.fillStyle = '#a68a68'; // 뿔 하이라이트
                ctx.beginPath(); ctx.moveTo(64, 45 + headNod); ctx.lineTo(55, 10 + headNod); ctx.lineTo(68, 10 + headNod); ctx.fill();
                
                // 작은 옆 뿔들
                ctx.fillStyle = '#7a6245';
                ctx.beginPath(); ctx.moveTo(45, 40 + headNod); ctx.lineTo(38, 25 + headNod); ctx.lineTo(50, 35 + headNod); ctx.fill();
                ctx.beginPath(); ctx.moveTo(83, 40 + headNod); ctx.lineTo(90, 25 + headNod); ctx.lineTo(78, 35 + headNod); ctx.fill();

                // 8. 눈 (정면을 노려보는 강렬한 빛)
                ctx.fillStyle = '#ffcc00'; ctx.shadowColor = '#ffcc00'; ctx.shadowBlur = 15;
                // 왼쪽 눈
                ctx.beginPath(); ctx.ellipse(50, 50 + headNod, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
                // 오른쪽 눈
                ctx.beginPath(); ctx.ellipse(78, 50 + headNod, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#fff'; // 눈동자 하이라이트
                ctx.fillRect(48, 49 + headNod, 2, 2); ctx.fillRect(76, 49 + headNod, 2, 2);

                // 9. 디테일 선 및 덩굴
                ctx.strokeStyle = '#221208'; ctx.lineWidth = 3;
                // 가슴팍 나뭇결
                ctx.beginPath(); ctx.moveTo(40, 70 + breath); ctx.quadraticCurveTo(64, 90 + breath, 88, 70 + breath); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(50, 85 + breath); ctx.quadraticCurveTo(64, 100 + breath, 78, 85 + breath); ctx.stroke();
                // 다리 경계선
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(35, 50 + breath); ctx.lineTo(30, 110 + breath); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(93, 50 + breath); ctx.lineTo(98, 110 + breath); ctx.stroke();

                // 몸을 휘감는 덩굴
                ctx.strokeStyle = '#558b2f'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.moveTo(20, 40 + breath); ctx.quadraticCurveTo(40, 80 + breath, 64, 100 + breath); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(108, 40 + breath); ctx.quadraticCurveTo(88, 80 + breath, 64, 100 + breath); ctx.stroke();

                ctx.restore();
            });
        })),

        // [누락된 에셋 렌더링 추가] 그루터기, 타락 그루터기, 덩굴 그루터기, 발록
        loadImage(Assets.enemyStump, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*1; const zl = i===0?0:2; const zr = i===0?2:0;
                ctx.fillStyle = '#654321'; ctx.fillRect(10, 12+bob, 12, 14); 
                ctx.fillStyle = '#4a3728'; ctx.fillRect(10, 12+bob, 4, 14); 
                ctx.fillStyle = '#e8dcb5'; ctx.beginPath(); ctx.ellipse(16, 12+bob, 6, 3, 0, 0, Math.PI*2); ctx.fill(); 
                ctx.fillStyle = '#111'; ctx.fillRect(12, 16+bob, 2, 2); ctx.fillRect(18, 16+bob, 2, 2); 
                ctx.fillStyle = '#222'; ctx.fillRect(14, 20+bob, 4, 2); 
                ctx.fillStyle = '#4a7038'; ctx.fillRect(8, 14+bob, 4, 4); ctx.fillRect(20, 18+bob, 3, 3); 
                ctx.fillStyle = '#3a2718'; ctx.fillRect(12, 26+bob, 3, 6-zl); ctx.fillRect(17, 26+bob, 3, 6-zr);
                ctx.restore();
            });
        })),

        loadImage(Assets.enemyCStump, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*1; const zl = i===0?0:2; const zr = i===0?2:0;
                ctx.fillStyle = '#3a203a'; ctx.fillRect(9, 10+bob, 14, 16); 
                ctx.fillStyle = '#2a102a'; ctx.fillRect(9, 10+bob, 5, 16); 
                ctx.fillStyle = '#7a507a'; ctx.beginPath(); ctx.ellipse(16, 10+bob, 7, 3, 0, 0, Math.PI*2); ctx.fill(); 
                ctx.fillStyle = '#f00'; ctx.shadowColor = '#f00'; ctx.shadowBlur = 4;
                ctx.fillRect(12, 15+bob, 2, 2); ctx.fillRect(18, 15+bob, 2, 2); 
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#900'; ctx.fillRect(15, 19+bob, 2, 3); 
                ctx.fillStyle = '#222'; ctx.fillRect(12, 26+bob, 3, 6-zl); ctx.fillRect(17, 26+bob, 3, 6-zr); 
                ctx.restore();
            });
        })),

        loadImage(Assets.enemyVStump, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*1; const zl = i===0?0:2; const zr = i===0?2:0;
                ctx.fillStyle = '#4d3319'; ctx.fillRect(6, 6+bob, 20, 20); 
                ctx.fillStyle = '#332211'; ctx.fillRect(6, 6+bob, 6, 20); 
                ctx.fillStyle = '#cdaa7d'; ctx.beginPath(); ctx.ellipse(16, 6+bob, 10, 4, 0, 0, Math.PI*2); ctx.fill(); 
                ctx.strokeStyle = '#2d5a27'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(6, 12+bob); ctx.lineTo(26, 16+bob); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(6, 20+bob); ctx.lineTo(26, 12+bob); ctx.stroke();
                ctx.fillStyle = '#4caf50'; ctx.fillRect(8, 10+bob, 3,3); ctx.fillRect(22, 14+bob, 3,3); ctx.fillRect(10, 20+bob, 4,4); 
                ctx.fillStyle = '#ffcc00'; ctx.shadowColor = '#ffcc00'; ctx.shadowBlur = 3;
                ctx.fillRect(12, 14+bob, 3, 2); ctx.fillRect(19, 14+bob, 3, 2); 
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#222'; ctx.fillRect(10, 26+bob, 4, 6-zl); ctx.fillRect(18, 26+bob, 4, 6-zr); 
                ctx.restore();
            });
        })),

        loadImage(Assets.enemyBalrog, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*1;
                ctx.fillStyle = '#800'; 
                ctx.beginPath(); ctx.moveTo(16, 12+bob); ctx.lineTo(4, 2+bob); ctx.lineTo(4, 16+bob); ctx.fill();
                ctx.beginPath(); ctx.moveTo(16, 12+bob); ctx.lineTo(28, 2+bob); ctx.lineTo(28, 16+bob); ctx.fill();
                ctx.fillStyle = '#222'; ctx.fillRect(10, 8+bob, 12, 16);
                ctx.fillStyle = '#422'; ctx.fillRect(12, 10+bob, 8, 12);
                ctx.fillStyle = '#ddaa00'; ctx.fillRect(8, 6+bob, 2, 4); ctx.fillRect(22, 6+bob, 2, 4);
                ctx.fillStyle = '#f50'; ctx.shadowColor = '#f00'; ctx.shadowBlur = 5;
                ctx.fillRect(12, 12+bob, 3, 2); ctx.fillRect(17, 12+bob, 3, 2);
                ctx.fillRect(13, 16+bob, 6, 2);
                ctx.shadowBlur = 0;
                const zl = i===0?0:2; const zr = i===0?2:0;
                ctx.fillStyle = '#111'; ctx.fillRect(12, 24+bob, 3, 8-zl); ctx.fillRect(17, 24+bob, 3, 8-zr);
                ctx.restore();
            });
        })),

        // --- SUMMONS ---
        loadImage(Assets.summonFox, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*1; const zl = i===0?0:2; const zr = i===0?2:0;
                ctx.fillStyle = '#FFA040'; ctx.fillRect(22, 14+bob, 6, 8);
                ctx.fillStyle = '#FFF'; ctx.fillRect(27, 12+bob, 3, 3);
                ctx.fillStyle = '#E65100'; ctx.fillRect(10, 14+bob, 12, 10);
                ctx.fillRect(8, 6+bob, 16, 10);
                ctx.fillStyle = '#FFF';
                ctx.beginPath(); ctx.moveTo(8, 12+bob); ctx.lineTo(24, 12+bob); ctx.lineTo(16, 20+bob); ctx.fill();
                ctx.fillStyle = '#111'; ctx.fillRect(11, 10+bob, 3, 3); ctx.fillRect(18, 10+bob, 3, 3);
                ctx.fillStyle = '#FFF'; ctx.fillRect(12, 10+bob, 1, 1); ctx.fillRect(19, 10+bob, 1, 1);
                ctx.fillStyle = '#5D4037'; ctx.fillRect(8, 2+bob, 4, 4); ctx.fillRect(20, 2+bob, 4, 4);
                ctx.fillRect(11, 24+bob, 3, 6-zl); ctx.fillRect(18, 24+bob, 3, 6-zr);
                ctx.restore();
            });
        })),

        loadImage(Assets.summonWolf, createPixelAsset(128, 64, (ctx) => {
            [0, 64].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*2; const zl = i===0?0:4; const zr = i===0?4:0;
                ctx.fillStyle = '#B0BEC5'; ctx.fillRect(44, 26+bob, 12, 16);
                ctx.fillStyle = '#ECEFF1'; ctx.fillRect(54, 22+bob, 6, 6);
                ctx.fillStyle = '#90A4AE'; ctx.fillRect(20, 28+bob, 24, 20);
                ctx.fillRect(16, 12+bob, 32, 20);
                ctx.fillStyle = '#ECEFF1';
                ctx.beginPath(); ctx.moveTo(16, 24+bob); ctx.lineTo(48, 24+bob); ctx.lineTo(32, 40+bob); ctx.fill();
                ctx.fillStyle = '#263238'; ctx.fillRect(22, 20+bob, 6, 6); ctx.fillRect(36, 20+bob, 6, 6);
                ctx.fillStyle = '#FFF'; ctx.fillRect(24, 20+bob, 2, 2); ctx.fillRect(38, 20+bob, 2, 2);
                ctx.fillStyle = '#455A64'; ctx.fillRect(16, 4+bob, 8, 8); ctx.fillRect(40, 4+bob, 8, 8);
                ctx.fillRect(22, 48+bob, 6, 12-zl); ctx.fillRect(36, 48+bob, 6, 12-zr);
                ctx.restore();
            });
        })),
        
        loadImage(Assets.summonSpirit, createPixelAsset(128, 32, (ctx) => {
            for (let i = 0; i < 4; i++) {
                ctx.save();
                ctx.translate(i * 32, 0);
                
                // 프레임별 애니메이션 (위아래 둥실둥실 + 날개 퍼덕임)
                let bob = 0; let wingY = 0;
                if (i === 1) { bob = -1; wingY = 2; }
                if (i === 2) { bob = 0; wingY = 0; }
                if (i === 3) { bob = 1; wingY = -2; }

                // 1. 요정 날개 (몸통보다 뒤에 렌더링)
                ctx.fillStyle = 'rgba(240, 255, 255, 0.8)'; // 반투명한 파스텔 시안(하얀빛)
                // 왼쪽 날개
                ctx.fillRect(6, 14 + bob + wingY, 6, 8);
                ctx.fillRect(8, 12 + bob + wingY, 4, 2);
                // 오른쪽 날개
                ctx.fillRect(20, 14 + bob + wingY, 6, 8);
                ctx.fillRect(20, 12 + bob + wingY, 4, 2);

                // 2. 슬라임 몸통 (파스텔 블루톤)
                ctx.fillStyle = '#5A9BD5'; // 외곽선/그림자 역할을 하는 약간 짙은 블루
                ctx.fillRect(10, 16 + bob, 12, 10);
                ctx.fillRect(12, 14 + bob, 8, 2);
                
                ctx.fillStyle = '#87CEFA'; // 메인 파스텔 블루 (Sky Blue)
                ctx.fillRect(11, 17 + bob, 10, 8);
                ctx.fillRect(13, 15 + bob, 6, 2);

                // 몸통 상단의 반짝이는 하이라이트
                ctx.fillStyle = '#DDF0FF'; 
                ctx.fillRect(12, 17 + bob, 2, 2);

                // 3. 동글동글한 눈
                ctx.fillStyle = '#000033'; // 짙은 네이비색 눈
                ctx.fillRect(13, 20 + bob, 2, 2);
                ctx.fillRect(17, 20 + bob, 2, 2);

                // 4. 귀여운 볼터치 (페어리 느낌 강조)
                ctx.fillStyle = '#FFB6C1'; // 파스텔 핑크
                ctx.fillRect(11, 22 + bob, 2, 1);
                ctx.fillRect(19, 22 + bob, 2, 1);

                ctx.restore();
            }
        })),

        // [신규] 수호 골렘 (보스 골렘 기반, 밝은 회색과 빛나는 눈 적용)
        loadImage(Assets.summonGolem, createPixelAsset(128, 64, (ctx) => {
            [0, 64].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const isWalk = i === 1; const bob = isWalk ? 2 : 0; const armSwing = isWalk ? 4 : 0;
                ctx.fillStyle = '#aaa'; ctx.fillRect(22, 16 + bob, 20, 24); // 몸통 (밝은 회색)
                ctx.fillStyle = '#ccc'; ctx.fillRect(18, 12 + bob, 28, 8);  // 어깨 장갑 (더 밝은 회색)
                ctx.fillStyle = '#0ff'; ctx.shadowColor = '#0ff'; ctx.shadowBlur = 8; ctx.fillRect(26, 18 + bob, 4, 4); ctx.fillRect(34, 18 + bob, 4, 4); ctx.shadowBlur = 0; // 빛나는 눈
                ctx.fillStyle = '#888'; ctx.fillRect(14, 18 + armSwing, 6, 22); ctx.fillRect(44, 18 - armSwing, 6, 22); // 팔
                ctx.fillStyle = '#666'; ctx.fillRect(22, 40, 8, 12 - bob); ctx.fillRect(34, 40, 8, 12 + bob); // 다리
                ctx.restore();
            });
        })),

        // [신규] 수호 드래곤 (적 드래곤 기반, 밝은 회색과 빛나는 눈 적용)
        loadImage(Assets.summonDragon, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i===0?0:1;
                ctx.fillStyle = '#ccc'; // 날개 (밝은 회색)
                if (i===0) { ctx.fillRect(2, 12+bob, 10, 8); ctx.fillRect(20, 12+bob, 10, 8); }
                else { ctx.fillRect(2, 6+bob, 10, 10); ctx.fillRect(20, 6+bob, 10, 10); }
                ctx.fillStyle = '#aaa'; ctx.fillRect(10, 12+bob, 12, 14); // 몸통
                ctx.fillStyle = '#eee'; ctx.fillRect(12, 16+bob, 8, 10); // 밝은 배
                ctx.fillStyle = '#aaa'; ctx.fillRect(8, 4+bob, 16, 10); // 머리
                ctx.fillStyle = '#eee'; ctx.fillRect(8, 0+bob, 3, 4); ctx.fillRect(21, 0+bob, 3, 4); // 뿔
                ctx.fillStyle = '#ccc'; ctx.fillRect(10, 8+bob, 3, 3); ctx.fillRect(19, 8+bob, 3, 3);
                // 빛나는 청록색 눈
                ctx.fillStyle = '#0ff'; ctx.shadowColor = '#0ff'; ctx.shadowBlur = 6; ctx.fillRect(10, 12+bob, 2, 2); ctx.fillRect(20, 12+bob, 2, 2); ctx.shadowBlur = 0;
                ctx.fillStyle = '#fff'; ctx.fillRect(8, 26+bob, 4, 3); ctx.fillRect(20, 26+bob, 4, 3); // 발
                ctx.fillStyle = '#aaa'; ctx.fillRect(9, 24+bob, 2, 2); ctx.fillRect(21, 24+bob, 2, 2);
                ctx.restore();
            });
        })),

        // --- Objects & Backgrounds ---
        loadImage(Assets.obsTree, createPixelAsset(32, 32, (ctx) => { ctx.fillStyle = '#420'; ctx.fillRect(14, 20, 4, 12); ctx.fillStyle = '#262'; ctx.fillRect(6, 10, 20, 10); ctx.fillStyle = '#383'; ctx.fillRect(10, 2, 12, 8); })),
        loadImage(Assets.obsTreeLarge, createPixelAsset(64, 64, (ctx) => { 
            ctx.fillStyle = '#420'; ctx.fillRect(28, 48, 8, 16); 
            ctx.fillStyle = '#141'; ctx.fillRect(12, 36, 40, 16); 
            ctx.fillStyle = '#262'; ctx.fillRect(16, 22, 32, 16); 
            ctx.fillStyle = '#383'; ctx.fillRect(20, 10, 24, 14); 
        })),
        loadImage(Assets.obsRock, createPixelAsset(32, 32, (ctx) => { ctx.fillStyle = '#555'; ctx.fillRect(4, 14, 24, 14); ctx.fillStyle = '#777'; ctx.fillRect(8, 10, 16, 8); ctx.fillStyle = '#333'; ctx.fillRect(6, 20, 4, 4); })),
        loadImage(Assets.obsFence, createPixelAsset(32, 32, (ctx) => { ctx.fillStyle = '#532'; ctx.fillRect(4, 20, 24, 6); ctx.fillRect(8, 10, 4, 22); ctx.fillRect(20, 10, 4, 22); })),
        
        loadImage(Assets.obsVine, createPixelAsset(32, 32, (ctx) => {
            ctx.strokeStyle = '#262'; ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(16, 32); ctx.bezierCurveTo(4, 20, 28, 10, 16, 0);
            ctx.stroke();
            ctx.fillStyle = '#141'; ctx.fillRect(10, 20, 4, 4); ctx.fillRect(18, 10, 4, 4);
        })),
        loadImage(Assets.obsThornVine, createPixelAsset(32, 32, (ctx) => {
            ctx.strokeStyle = '#242'; ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(10, 32); ctx.bezierCurveTo(0, 20, 32, 10, 22, 0);
            ctx.stroke();
            ctx.fillStyle = '#a22'; 
            ctx.beginPath(); ctx.moveTo(10,20); ctx.lineTo(6,16); ctx.lineTo(14,16); ctx.fill();
            ctx.beginPath(); ctx.moveTo(22,10); ctx.lineTo(18,6); ctx.lineTo(26,6); ctx.fill();
        })),
        loadImage(Assets.obsStump, createPixelAsset(32, 32, (ctx) => {
            ctx.fillStyle = '#4a3728';
            ctx.beginPath();
            ctx.moveTo(6, 28); ctx.lineTo(10, 20); ctx.lineTo(22, 20); ctx.lineTo(26, 28);
            ctx.fill();
            ctx.fillStyle = '#654321';
            ctx.fillRect(8, 14, 16, 12);
            ctx.fillStyle = '#e8dcb5';
            ctx.beginPath();
            ctx.ellipse(16, 14, 8, 4, 0, 0, Math.PI*2);
            ctx.fill();
            ctx.strokeStyle = '#8b7355'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.ellipse(16, 14, 5, 2.5, 0, 0, Math.PI*2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(16, 14); ctx.lineTo(12, 12); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(16, 14); ctx.lineTo(20, 16); ctx.stroke();
            ctx.fillStyle = '#4a7038';
            ctx.fillRect(6, 26, 3, 3); ctx.fillRect(24, 25, 3, 3); ctx.fillRect(10, 24, 2, 2);
        })),

        // [신규] 무너진 기둥
        loadImage(Assets.obsPillar, createPixelAsset(48, 80, (ctx) => {
            ctx.fillStyle='#666'; ctx.fillRect(10, 40, 28, 40); // 기둥 하단
            ctx.fillStyle='#555'; ctx.fillRect(8, 70, 32, 10); // 받침대
            ctx.fillStyle='#444'; // 부서진 단면
            ctx.beginPath(); ctx.moveTo(10,40); ctx.lineTo(20,50); ctx.lineTo(30,35); ctx.lineTo(38,40); ctx.lineTo(38,45); ctx.lineTo(10,45); ctx.fill();
        })),

        // [신규] 파괴 오브젝트: 바리케이드
        loadImage(Assets.destBarricade, createPixelAsset(64, 64, (ctx) => {
            ctx.fillStyle = '#532'; 
            ctx.save(); ctx.translate(32,32); ctx.rotate(0.2); ctx.fillRect(-25,-5,50,10); ctx.restore();
            ctx.save(); ctx.translate(32,32); ctx.rotate(-0.2); ctx.fillRect(-25,-5,50,10); ctx.restore();
            ctx.fillStyle = '#643'; ctx.fillRect(10, 10, 10, 44); ctx.fillRect(44, 10, 10, 44);
            ctx.strokeStyle = '#321'; ctx.lineWidth = 2; ctx.strokeRect(10,10,10,44); ctx.strokeRect(44,10,10,44);
        })),

        // [신규] 녹슨 무기 (장식)
        loadImage(Assets.decoWeapon, createPixelAsset(32, 32, (ctx) => {
            ctx.save(); ctx.translate(16,16); ctx.rotate(Math.PI/4);
            ctx.fillStyle = '#543'; ctx.fillRect(-2, -10, 4, 10); // 자루
            ctx.fillStyle = '#777'; ctx.beginPath(); ctx.moveTo(0,-10); ctx.lineTo(-3,5); ctx.lineTo(0,14); ctx.lineTo(3,5); ctx.fill(); // 녹슨 날
            ctx.restore();
        })),

        loadImage(Assets.objBarrel, createPixelAsset(32, 32, (ctx) => { 
            ctx.fillStyle = '#642'; ctx.fillRect(8, 6, 16, 20); ctx.fillStyle = '#864'; ctx.fillRect(10, 6, 12, 20); 
            ctx.fillStyle = '#222'; ctx.fillRect(8, 10, 16, 2); ctx.fillStyle = '#222'; ctx.fillRect(8, 20, 16, 2); 
            ctx.fillStyle = '#531'; ctx.fillRect(10, 6, 1, 20); ctx.fillStyle = '#531'; ctx.fillRect(21, 6, 1, 20); 
        })),
        loadImage(Assets.objChest, createPixelAsset(32, 32, (ctx) => { 
            ctx.fillStyle = '#853'; ctx.fillRect(6, 10, 20, 14); ctx.fillStyle = '#ea0'; ctx.fillRect(14, 15, 4, 4); 
            ctx.strokeStyle = '#420'; ctx.lineWidth=2; ctx.strokeRect(6,10,20,14); 
            ctx.fillStyle = '#420'; ctx.fillRect(6, 13, 20, 2); ctx.fillStyle = '#321'; ctx.fillRect(6, 22, 20, 2); 
        })),

        loadImage(Assets.gem, createPixelAsset(32, 32, (ctx) => { ctx.translate(16,16); ctx.rotate(Math.PI/4); ctx.fillStyle = '#f44'; ctx.fillRect(-6,-6,12,12); ctx.fillStyle = '#faa'; ctx.fillRect(-4,-4,4,4); })),
        loadImage(Assets.potionSmall, createPixelAsset(32, 32, (ctx) => { ctx.fillStyle = '#f00'; ctx.beginPath(); ctx.arc(16, 20, 6, 0, Math.PI*2); ctx.fill(); ctx.fillStyle='#ccc'; ctx.fillRect(14,10,4,6); })),
        loadImage(Assets.potionMedium, createPixelAsset(32, 32, (ctx) => { ctx.fillStyle = '#f00'; ctx.beginPath(); ctx.arc(16, 20, 9, 0, Math.PI*2); ctx.fill(); ctx.fillStyle='#ccc'; ctx.fillRect(13,8,6,6); })),
        loadImage(Assets.potionLarge, createPixelAsset(32, 32, (ctx) => { ctx.fillStyle = '#f00'; ctx.beginPath(); ctx.arc(16, 18, 12, 0, Math.PI*2); ctx.fill(); ctx.fillStyle='#ccc'; ctx.fillRect(12,4,8,6); })),

        loadImage(Assets.bgDungeon, createDungeonTexture()),
        loadImage(Assets.bgRoot, createRootTexture()), 
        loadImage(Assets.bgMid, createMidTexture()),
        loadImage(Assets.bgUpper, createUpperTexture()), // [신규] 상층 배경

        // [신규] 상층 에셋 로드
        loadImage(Assets.enemyBlackDragon, createPixelAsset(64, 32, (ctx) => drawBlackDragonCanvas(ctx, false))),
        loadImage(Assets.bossGiantBlackDragon, createPixelAsset(64, 32, (ctx) => drawBlackDragonCanvas(ctx, true))),
        loadImage(Assets.enemyCorrGuard, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'none', false, false, false))),
        loadImage(Assets.enemyCorrArcher, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'bow', false, false, false))),
        loadImage(Assets.enemyCorrRogue, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'dagger', false, false, false))),
        loadImage(Assets.enemyCorrWarrior, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'greatsword', false, false, false))),
        loadImage(Assets.enemyCorrMage, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'staff', false, false, false))),
        loadImage(Assets.enemyCorrEliteArcher, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'bow', true, false, false))),
        loadImage(Assets.enemyCorrEliteWarrior, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'greatsword', true, false, false))),
        loadImage(Assets.enemyCorrEliteKnight, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'dual', true, false, false))),
        loadImage(Assets.bossNimbleGuard, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'none', false, true, false))),
        loadImage(Assets.bossNimbleEliteArcher, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'bow', true, true, false))),
        loadImage(Assets.bossNimbleEliteWarrior, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'greatsword', true, true, false))),
        loadImage(Assets.bossNimbleEliteKnight, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'dual', true, true, false))),
        loadImage(Assets.bossCorrLord, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'aura_sword', true, false, false))),
        loadImage(Assets.bossCorrKing, createPixelAsset(64, 32, (ctx) => drawCorruptedElf(ctx, 'aura_sword', true, false, true))),
        loadImage(Assets.obsElfTrap, createPixelAsset(32, 32, (ctx) => drawElfTrapCanvas(ctx))),

        loadImage(Assets.iconMultishot, createPixelAsset(64, 64, (ctx) => { ctx.fillStyle='#eee'; ctx.font='40px monospace'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('🏹',32,32); })), 
        loadImage(Assets.iconRapid, createPixelAsset(64, 64, (ctx) => { ctx.fillStyle='#ff0'; ctx.beginPath(); ctx.moveTo(40,10); ctx.lineTo(20,34); ctx.lineTo(34,34); ctx.lineTo(24,54); ctx.lineTo(44,30); ctx.lineTo(30,30); ctx.fill(); })),
        loadImage(Assets.iconBounce, createPixelAsset(64, 64, (ctx) => { ctx.strokeStyle='#0ff'; ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(10,50); ctx.lineTo(30,20); ctx.lineTo(54,40); ctx.stroke(); ctx.fillStyle='#fff'; ctx.fillRect(28,18,4,4); ctx.fillRect(52,38,4,4); })),
        loadImage(Assets.iconStrength, createPixelAsset(64, 64, (ctx) => { ctx.fillStyle='#f44'; ctx.fillRect(20,20,24,24); ctx.fillStyle='#a00'; ctx.fillRect(10,25,10,14); ctx.fillRect(44,25,10,14); })),
        loadImage(Assets.iconString, createPixelAsset(64, 64, (ctx) => { ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(32,32,20, -Math.PI/2, Math.PI/2); ctx.stroke(); ctx.strokeStyle='#888'; ctx.beginPath(); ctx.moveTo(32,12); ctx.lineTo(32,52); ctx.stroke(); })),
        loadImage(Assets.iconCritRate, createPixelAsset(64, 64, (ctx) => { ctx.strokeStyle='#f00'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(32,32,20,0,Math.PI*2); ctx.stroke(); ctx.fillStyle='#f00'; ctx.fillRect(30,30,4,4); ctx.fillRect(31,10,2,44); ctx.fillRect(10,31,44,2); })),
        loadImage(Assets.iconCritDmg, createPixelAsset(64, 64, (ctx) => { ctx.fillStyle='#a00'; ctx.beginPath(); ctx.moveTo(32,10); ctx.lineTo(10,30); ctx.lineTo(32,54); ctx.lineTo(54,30); ctx.fill(); ctx.fillStyle='#f00'; ctx.fillRect(28,26,8,12); })),
        loadImage(Assets.iconSpeed, createPixelAsset(64, 64, (ctx) => { ctx.fillStyle='#aaa'; ctx.beginPath(); ctx.moveTo(10,30); ctx.lineTo(40,30); ctx.lineTo(54,10); ctx.lineTo(40,30); ctx.lineTo(54,54); ctx.lineTo(40,30); ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.stroke(); })),
        loadImage(Assets.iconMeditation, createPixelAsset(64, 64, (ctx) => { ctx.fillStyle='#4f4'; ctx.beginPath(); ctx.arc(32,32,15,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(32,32,22,0,Math.PI*2); ctx.stroke(); })),
        loadImage(Assets.iconMagnet, createPixelAsset(64, 64, (ctx) => { ctx.strokeStyle='#f00'; ctx.lineWidth=6; ctx.beginPath(); ctx.arc(32,32,20,Math.PI,0); ctx.stroke(); ctx.strokeStyle='#fff'; ctx.lineWidth=6; ctx.beginPath(); ctx.moveTo(12,32); ctx.lineTo(12,50); ctx.moveTo(52,32); ctx.lineTo(52,50); ctx.stroke(); })),
        loadImage(Assets.iconLife, createPixelAsset(64, 64, (ctx) => { ctx.fillStyle='#f48'; ctx.beginPath(); ctx.arc(20,24,12,Math.PI,0); ctx.arc(44,24,12,Math.PI,0); ctx.lineTo(32,54); ctx.fill(); })),
        loadImage(Assets.iconRange, createPixelAsset(64, 64, (ctx) => {
            ctx.fillStyle = '#88ccff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(10, 44); ctx.lineTo(24, 44); ctx.lineTo(54, 24); ctx.lineTo(50, 14); ctx.lineTo(20, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#004488'; ctx.beginPath(); ctx.ellipse(52, 19, 4, 8, -0.6, 0, Math.PI*2); ctx.fill();
        })),
        loadImage(Assets.iconShield, createPixelAsset(64, 64, (ctx) => {
            ctx.fillStyle='#888'; 
            ctx.beginPath(); ctx.moveTo(32, 10); ctx.lineTo(10, 20); ctx.lineTo(10, 40); ctx.quadraticCurveTo(32, 60, 54, 40); ctx.lineTo(54, 20); ctx.closePath(); ctx.fill(); 
            ctx.strokeStyle='#fff'; ctx.lineWidth=4; ctx.stroke();
            ctx.fillStyle='#ccc'; ctx.fillRect(28,20,8,20); ctx.fillRect(20,26,24,8);
        })),

        // ==================================================================================
        // [신규] 이그드라실 : 중층 (Stage 2) 몬스터 및 보스 에셋 (픽셀 규격 수정 완료)
        // ==================================================================================

        // 1. 병사 스켈레톤 (64x32 캔버스 -> 32x32 프레임 2장)
        loadImage(Assets.enemySkeletonSoldier, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0); const bob=i===0?0:1;
                ctx.fillStyle='#567'; ctx.fillRect(6, 12+bob, 6, 12); // 방패
                ctx.fillStyle='#eee'; ctx.fillRect(12, 14+bob, 8, 10); // 뼈대 몸통
                ctx.fillRect(10, 24+bob, 4, 8); ctx.fillRect(18, 24+bob, 4, 8); // 다리
                ctx.fillStyle='#aaa'; ctx.fillRect(22, 10+bob, 2, 14); ctx.fillStyle='#444'; ctx.fillRect(20, 18+bob, 6, 2); // 검
                ctx.fillStyle='#89a'; ctx.fillRect(10, 4+bob, 12, 10); ctx.fillRect(14, 4+bob, 4, 12); // 철 투구
                ctx.fillStyle='#222'; ctx.fillRect(12, 8+bob, 3, 3); ctx.fillRect(17, 8+bob, 3, 3); // 눈
                ctx.restore();
            });
        })),

        // [신규] 병사 좀비 (기존 좀비 베이스 + 철 투구)
        loadImage(Assets.enemyZombieSoldier, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0);
                const bob = i*1; const zl = i===0?0:2; const zr = i===0?2:0;
                
                // --- 기존 좀비 에셋 (유지) ---
                ctx.fillStyle = '#4CAF50'; ctx.fillRect(10, 4+bob, 12, 10);
                ctx.fillStyle = '#111'; ctx.fillRect(12, 8+bob, 3, 3); ctx.fillRect(17, 8+bob, 3, 3);
                ctx.fillStyle = '#5D4037'; ctx.fillRect(12, 14+bob, 8, 9);
                ctx.fillStyle = '#388E3C'; ctx.fillRect(8, 14+bob, 4, 4); ctx.fillRect(20, 14+bob, 4, 4);
                ctx.fillStyle = '#1e3f20'; ctx.fillRect(12, 23+bob, 3, 7-zl); ctx.fillRect(17, 23+bob, 3, 7-zr);

                // --- [추가] 철 투구 씌우기 ---
                ctx.fillStyle = '#78909C'; ctx.fillRect(9, 2+bob, 14, 5); // 투구 윗부분
                ctx.fillStyle = '#B0BEC5'; ctx.fillRect(10, 2+bob, 12, 2); // 윗부분 빛 반사
                ctx.fillStyle = '#546E7A'; ctx.fillRect(9, 6+bob, 14, 2); // 투구 챙 (눈 바로 위까지 내려옴)
                ctx.fillRect(9, 6+bob, 2, 4); ctx.fillRect(21, 6+bob, 2, 4); // 투구 양옆 귀 덮개 부분
                
                ctx.restore();
            });
        })),

        // 3. 타락한 왕국 전사
        loadImage(Assets.enemyFallenWarrior, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0); const bob=i===0?0:1;
                ctx.fillStyle='#322'; ctx.fillRect(10, 14+bob, 14, 14); // 망토
                ctx.fillStyle='#444'; ctx.fillRect(12, 12+bob, 10, 10); // 갑옷
                ctx.fillStyle='#333'; ctx.fillRect(12, 22+bob, 4, 8); ctx.fillRect(18, 22+bob, 4, 8); // 다리
                ctx.fillStyle='#543'; ctx.fillRect(6, 14+bob, 4, 10); // 방패
                ctx.fillStyle='#666'; ctx.fillRect(24, 8+bob, 4, 6); ctx.fillStyle='#222'; ctx.fillRect(25, 14+bob, 2, 8); // 둔기
                ctx.fillStyle='#444'; ctx.fillRect(10, 4+bob, 12, 10); // 투구
                ctx.fillStyle='#f00'; ctx.fillRect(13, 8+bob, 2, 2); ctx.fillRect(17, 8+bob, 2, 2); // 붉은 눈
                ctx.restore();
            });
        })),

        // 4. 타락한 왕국 기사 (등에 대검)
        loadImage(Assets.enemyFallenKnight, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0); const bob=i===0?0:1;
                ctx.fillStyle='#888'; ctx.fillRect(22, 2+bob, 4, 20); ctx.fillStyle='#222'; ctx.fillRect(20, 10+bob, 8, 2); // 등 대검
                ctx.fillStyle='#333'; ctx.fillRect(12, 12+bob, 10, 10); // 갑옷
                ctx.fillStyle='#222'; ctx.fillRect(12, 22+bob, 4, 8); ctx.fillRect(18, 22+bob, 4, 8);
                ctx.fillStyle='#333'; ctx.fillRect(8, 14+bob, 4, 8); ctx.fillRect(22, 14+bob, 4, 8); // 양팔
                ctx.fillStyle='#333'; ctx.fillRect(10, 4+bob, 12, 10); // 투구
                ctx.fillStyle='#f00'; ctx.fillRect(13, 8+bob, 2, 2); ctx.fillRect(17, 8+bob, 2, 2); // 붉은 눈
                ctx.restore();
            });
        })),

        // 6. 감염된 해츨링
        loadImage(Assets.enemyInfectedHatchling, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0); const bob=i===0?0:1;
                ctx.fillStyle = '#4B5320'; ctx.fillRect(10, 12+bob, 12, 10); // 어두운 녹색
                ctx.fillStyle = '#2E3B1F'; ctx.fillRect(8, 4+bob, 16, 10); 
                ctx.fillStyle = '#000'; ctx.fillRect(6, 0+bob, 4, 8); ctx.fillRect(22, 0+bob, 4, 8); // 검은 뿔
                ctx.fillStyle = '#f00'; ctx.shadowColor='#f00'; ctx.shadowBlur=5; ctx.fillRect(10, 8+bob, 3, 3); ctx.fillRect(19, 8+bob, 3, 3); ctx.shadowBlur=0; // 붉은 눈
                ctx.fillStyle = '#4B5320'; ctx.fillRect(10, 22+bob, 4, 6); ctx.fillRect(18, 22+bob, 4, 6); // 다리
                ctx.restore();
            });
        })),

        // 7. 타락한 제국 전사 (검은 망토 추가)
        loadImage(Assets.enemyImperialWarrior, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0); const bob=i===0?0:1;
                ctx.fillStyle='#111'; ctx.fillRect(8, 12+bob, 18, 18); // 검은 망토
                ctx.fillStyle='#444'; ctx.fillRect(12, 12+bob, 10, 10); 
                ctx.fillStyle='#333'; ctx.fillRect(12, 22+bob, 4, 8); ctx.fillRect(18, 22+bob, 4, 8);
                ctx.fillStyle='#543'; ctx.fillRect(6, 14+bob, 4, 10); // 방패
                ctx.fillStyle='#666'; ctx.fillRect(24, 8+bob, 4, 6); ctx.fillStyle='#444'; ctx.fillRect(25, 14+bob, 2, 8);
                ctx.fillStyle='#444'; ctx.fillRect(10, 4+bob, 12, 10); 
                ctx.fillStyle='#f00'; ctx.fillRect(13, 8+bob, 2, 2); ctx.fillRect(17, 8+bob, 2, 2); 
                ctx.restore();
            });
        })),

        // 8. 타락한 제국 기사 (붉은 망토 추가)
        loadImage(Assets.enemyImperialKnight, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0); const bob=i===0?0:1;
                ctx.fillStyle='#800'; ctx.fillRect(8, 12+bob, 18, 18); // 붉은 망토
                ctx.fillStyle='#888'; ctx.fillRect(22, 2+bob, 4, 20); ctx.fillStyle='#222'; ctx.fillRect(20, 10+bob, 8, 2); // 대검
                ctx.fillStyle='#333'; ctx.fillRect(12, 12+bob, 10, 10); 
                ctx.fillStyle='#222'; ctx.fillRect(12, 22+bob, 4, 8); ctx.fillRect(18, 22+bob, 4, 8);
                ctx.fillStyle='#333'; ctx.fillRect(8, 14+bob, 4, 8); ctx.fillRect(22, 14+bob, 4, 8);
                ctx.fillStyle='#333'; ctx.fillRect(10, 4+bob, 12, 10);
                ctx.fillStyle='#f00'; ctx.fillRect(13, 8+bob, 2, 2); ctx.fillRect(17, 8+bob, 2, 2);
                ctx.restore();
            });
        })),

        // 9. 타락한 정예 기사 (쌍검)
        loadImage(Assets.enemyEliteKnight, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0); const bob=i===0?0:1;
                ctx.fillStyle='#aaa'; ctx.fillRect(6, 10+bob, 2, 14); ctx.fillStyle='#222'; ctx.fillRect(4, 18+bob, 6, 2); // 왼검
                ctx.fillStyle='#aaa'; ctx.fillRect(24, 10+bob, 2, 14); ctx.fillStyle='#222'; ctx.fillRect(22, 18+bob, 6, 2); // 오른검
                ctx.fillStyle='#300'; ctx.fillRect(10, 12+bob, 12, 18); // 망토
                ctx.fillStyle='#222'; ctx.fillRect(12, 12+bob, 10, 10); // 갑옷
                ctx.fillRect(12, 22+bob, 4, 8); ctx.fillRect(18, 22+bob, 4, 8);
                ctx.fillStyle='#222'; ctx.fillRect(10, 4+bob, 12, 10);
                ctx.fillStyle='#f00'; ctx.fillRect(13, 8+bob, 2, 2); ctx.fillRect(17, 8+bob, 2, 2);
                ctx.restore();
            });
        })),

        // 5. 타락한 제국 망령 (보스)
        loadImage(Assets.enemyImperialWraith, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0); const bob=i===0?0:2;
                ctx.fillStyle='#111'; ctx.beginPath(); ctx.moveTo(16, 4+bob); ctx.lineTo(6, 28+bob); ctx.lineTo(26, 28+bob); ctx.fill();
                ctx.fillStyle='#000'; ctx.fillRect(12, 10+bob, 8, 8);
                ctx.fillStyle='#f00'; ctx.shadowColor='#f00'; ctx.shadowBlur=6; ctx.fillRect(13, 14+bob, 2, 2); ctx.fillRect(17, 14+bob, 2, 2); ctx.shadowBlur=0;
                ctx.restore();
            });
        })),

        // 6. 타락한 제국 망령(강화) (보스)
        loadImage(Assets.enemyImperialWraithEnhanced, createPixelAsset(64, 32, (ctx) => {
            [0, 32].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0); const bob=i===0?0:2;
                ctx.fillStyle='rgba(255,50,50,0.5)'; ctx.beginPath(); ctx.moveTo(16, 2+bob); ctx.lineTo(2, 30+bob); ctx.lineTo(30, 30+bob); ctx.fill();
                ctx.fillStyle='#111'; ctx.beginPath(); ctx.moveTo(16, 4+bob); ctx.lineTo(6, 28+bob); ctx.lineTo(26, 28+bob); ctx.fill();
                ctx.fillStyle='#000'; ctx.fillRect(12, 10+bob, 8, 8);
                ctx.fillStyle='#fff'; ctx.shadowColor='#f00'; ctx.shadowBlur=8; ctx.fillRect(13, 14+bob, 2, 2); ctx.fillRect(17, 14+bob, 2, 2); ctx.shadowBlur=0;
                ctx.restore();
            });
        })),

        // 7. 타락한 왕 (최종 보스, 96x48 캔버스 -> 48x48 프레임 2장)
        loadImage(Assets.bossFallenKing, createPixelAsset(96, 48, (ctx) => { 
            [0, 48].forEach((ox, i) => {
                ctx.save(); ctx.translate(ox, 0); const bob=i===0?0:2;
                ctx.fillStyle='#600'; ctx.fillRect(10, 16+bob, 28, 30); // 거대 망토
                ctx.fillStyle='#aaa'; ctx.fillRect(20, 20+bob, 8, 28); ctx.fillStyle='#333'; ctx.fillRect(16, 16+bob, 16, 4); ctx.fillRect(22, 10+bob, 4, 6); // 대검
                ctx.fillStyle='#222'; ctx.fillRect(14, 16+bob, 20, 16); // 갑옷
                ctx.fillStyle='#111'; ctx.fillRect(16, 32+bob, 6, 14); ctx.fillRect(26, 32+bob, 6, 14); // 다리
                ctx.fillStyle='#333'; ctx.fillRect(16, 6+bob, 16, 10); // 투구
                ctx.fillStyle='#da0'; ctx.fillRect(16, 2+bob, 16, 4); ctx.fillRect(16, 0+bob, 2, 2); ctx.fillRect(23, 0+bob, 2, 2); ctx.fillRect(30, 0+bob, 2, 2); // 왕관
                ctx.fillStyle='#f00'; ctx.shadowColor='#f00'; ctx.shadowBlur=5; ctx.fillRect(20, 10+bob, 2, 2); ctx.fillRect(26, 10+bob, 2, 2); ctx.shadowBlur=0; // 붉은 눈
                ctx.restore();
            });
        }))
    ];

    await Promise.all(promises);
}

function drawBlackDragonCanvas(ctx, isGiant = false) {
    [0, 32].forEach((ox, i) => {
        ctx.save(); ctx.translate(ox, 0); const bob = i===0?0:1;
        ctx.fillStyle = '#1a1a1a'; if (i===0) { ctx.fillRect(2, 12+bob, 10, 8); ctx.fillRect(20, 12+bob, 10, 8); } else { ctx.fillRect(2, 6+bob, 10, 10); ctx.fillRect(20, 6+bob, 10, 10); }
        ctx.fillStyle = '#111'; ctx.fillRect(10, 12+bob, 12, 14); 
        ctx.fillStyle = '#333'; ctx.fillRect(12, 16+bob, 8, 10); 
        ctx.fillStyle = '#0a0a0a'; ctx.fillRect(8, 4+bob, 16, 10); 
        ctx.fillStyle = '#555'; ctx.fillRect(8, 0+bob, 3, 4); ctx.fillRect(21, 0+bob, 3, 4); 
        ctx.fillStyle = '#ff0000'; ctx.shadowColor = 'red'; ctx.shadowBlur = isGiant ? 10 : 0;
        ctx.fillRect(10, 12+bob, 2, 2); ctx.fillRect(20, 12+bob, 2, 2); ctx.shadowBlur = 0;
        ctx.fillStyle = '#333'; ctx.fillRect(8, 26+bob, 4, 3); ctx.fillRect(20, 26+bob, 4, 3);
        ctx.restore();
    });
}

function drawCorruptedElf(ctx, wType, isElite, hasAura, isKing) {
    [0, 32].forEach((ox, i) => {
        ctx.save(); ctx.translate(ox, 0); const bob = i===0?0:1;
        const eyeColor = hasAura ? '#000' : '#f00';
        
        if (hasAura) {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath(); ctx.arc(16, 16+bob, 16, 0, Math.PI*2); ctx.fill();
        }
        
        if (isElite || isKing) {
            ctx.fillStyle = '#300'; ctx.fillRect(8, 12+bob, 16, 16); // 망토
        }

        ctx.fillStyle = '#d4a373'; // 엘프 피부
        ctx.fillRect(10, 4+bob, 12, 10); 
        ctx.fillStyle = '#e0e0e0'; // 은발
        ctx.fillRect(8, 2+bob, 16, 4); ctx.fillRect(8, 6+bob, 2, 6); ctx.fillRect(22, 6+bob, 2, 6);
        
        if (isKing) {
            ctx.fillStyle = '#da0'; ctx.fillRect(10, 0+bob, 12, 3); ctx.fillRect(10,-2+bob,2,2); ctx.fillRect(15,-2+bob,2,2); ctx.fillRect(20,-2+bob,2,2);
        }

        ctx.fillStyle = eyeColor; // 눈
        if(eyeColor==='#f00'){ ctx.shadowColor='red'; ctx.shadowBlur=4; }
        ctx.fillRect(12, 8+bob, 2, 2); ctx.fillRect(18, 8+bob, 2, 2);
        ctx.shadowBlur=0;

        ctx.fillStyle = '#333'; ctx.fillRect(12, 14+bob, 8, 10); // 타락한 옷
        ctx.fillStyle = '#222'; ctx.fillRect(12, 24+bob, 3, 6); ctx.fillRect(17, 24+bob, 3, 6); // 다리

        // 무기
        if (wType === 'bow') {
            ctx.fillStyle = '#5c2e0b'; ctx.fillRect(20, 12+bob, 2, 12); // 활
            ctx.fillStyle = '#ccc'; ctx.fillRect(22, 12+bob, 1, 12); // 시위
        } else if (wType === 'dagger') {
            ctx.fillStyle = '#aaa'; ctx.fillRect(22, 16+bob, 6, 2); // 단검
        } else if (wType === 'greatsword') {
            ctx.fillStyle = '#888'; ctx.fillRect(22, 4+bob, 4, 18); ctx.fillStyle = '#222'; ctx.fillRect(20, 16+bob, 8, 2);
        } else if (wType === 'staff') {
            ctx.fillStyle = '#4a2f1d'; ctx.fillRect(22, 8+bob, 2, 16); 
            ctx.fillStyle = '#00f'; ctx.fillRect(21, 6+bob, 4, 4); // 파란 보석
        } else if (wType === 'dual') {
            ctx.fillStyle = '#aaa'; ctx.fillRect(6, 12+bob, 2, 12); ctx.fillRect(24, 12+bob, 2, 12);
        } else if (wType === 'aura_sword') {
            ctx.fillStyle = '#fff'; ctx.shadowColor='#f00'; ctx.shadowBlur=8;
            ctx.fillRect(22, 2+bob, 4, 20); ctx.shadowBlur=0;
            ctx.fillStyle = '#222'; ctx.fillRect(20, 18+bob, 8, 2);
        }
        ctx.restore();
    });
}

function drawElfTrapCanvas(ctx) {
    ctx.fillStyle = '#444'; ctx.beginPath(); ctx.arc(16, 16, 14, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(16, 16, 10, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#aaa';
    ctx.beginPath(); ctx.moveTo(16, 2); ctx.lineTo(14, 8); ctx.lineTo(18, 8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, 30); ctx.lineTo(14, 24); ctx.lineTo(18, 24); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, 16); ctx.lineTo(8, 14); ctx.lineTo(8, 18); ctx.fill();
    ctx.beginPath(); ctx.moveTo(30, 16); ctx.lineTo(24, 14); ctx.lineTo(24, 18); ctx.fill();
}

export function drawWindArrowEffect(ctx, time, scale = 1.0) {
    ctx.save();
    
    // 전체 크기 절반 축소 유지 (이 기준 스케일 내에서 더 길고 크게 그립니다)
    ctx.scale(scale * 0.6, scale * 0.6);

    const windColors = [
        'rgba(173, 216, 230, 0.8)', 
        'rgba(135, 206, 235, 0.6)', 
        'rgba(224, 255, 255, 0.5)'  // 마지막 색상 투명도 약간 조정
    ];

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 1. 돌풍 이펙트 그리기 (훨씬 길고 크게 수정)
    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.strokeStyle = windColors[i];
        // 이펙트가 커진 만큼 선 두께도 약간 더 두껍게 조정
        ctx.lineWidth = 3.5 - (i * 0.8);

        const basePhase = i * (Math.PI * 2 / 3);
        // 회전 속도 조절 (너무 빠르지 않게)
        const currentAngle = time * 14.0 + basePhase;

        // [수정] 루프 단계 증가 (더 긴 거리를 부드럽게 표현하기 위함)
        const steps = 25; 
        for (let j = 0; j <= steps; j++) {
            const ratio = j / steps; // 0.0 ~ 1.0 진행률

            // [수정] X축 길이 대폭 증가: -50(꼬리 뒤) ~ +50(촉 앞) (총 길이 100)
            const tx = -25 + (ratio * 50);

            // [수정] 진폭(너비) 대폭 증가: 기본 16까지 커짐 (기존의 약 2배)
            // sin(PI * ratio)를 사용하여 양 끝은 좁고 가운데가 넓은 형태 유지
            const amplitude = 12 * Math.sin(Math.PI * ratio);

            // 나선형 궤적 계산 (길어진 만큼 공간적 꼬임 횟수도 늘림 * 3.5)
            const angleAlongPath = currentAngle - (ratio * Math.PI * 3.5);
            
            const ty = amplitude * Math.sin(angleAlongPath);
            
            if (j === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
        }
        ctx.stroke();
    }

    // 2. 화살 본체 그리기 (살짝 더 길게 수정)
    // 기준 좌표들을 전체적으로 X축 방향으로 늘렸습니다.

    // 화살 깃(Fletching) - 더 뒤로 길게
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-28, 0);         // 꼬리 중심 시작점 (더 뒤로)
    ctx.lineTo(-35, -6);        // 깃 날개 끝 (더 넓고 뒤로)
    ctx.lineTo(-24, -6);        // 깃 날개 앞
    ctx.lineTo(-20, 0);         // 샤프트 연결부
    ctx.lineTo(-24, 6);
    ctx.lineTo(-35, 6);
    ctx.closePath();
    ctx.fill();

    // 화살 대(Shaft) - 더 길게
    ctx.strokeStyle = '#8a2b5e'; // 중심 코어 색상
    ctx.lineWidth = 2.5;         // 대 두께 약간 증가
    ctx.beginPath();
    ctx.moveTo(-28, 0);          // 꼬리에서 시작
    ctx.lineTo(18, 0);           // 촉 앞부분까지 연결 (더 길게)
    ctx.stroke();

    // 화살촉(Arrowhead) - 더 앞으로 빼고 날렵하게
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(14, -7);          // 촉 날개 시작점 (더 앞으로)
    ctx.lineTo(32, 0);           // 촉 끝점 (훨씬 더 앞으로 길게)
    ctx.lineTo(14, 7);
    ctx.lineTo(18, 0);           // 촉 중심 오목한 부분
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}