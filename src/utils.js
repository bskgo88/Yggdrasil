/* src/utils.js */

// 객체 재사용을 위한 풀링 시스템
export class ObjectPool {
    constructor(createFn, initialSize = 10) {
        this.createFn = createFn; this.pool = []; this.active = [];
        for (let i = 0; i < initialSize; i++) this.pool.push(this.createFn());
    }
    get() {
        let obj = this.pool.length > 0 ? this.pool.pop() : this.createFn();
        obj.active = true; this.active.push(obj); return obj;
    }
    release(obj) {
        const index = this.active.indexOf(obj);
        if (index > -1) { this.active.splice(index, 1); obj.active = false; this.pool.push(obj); }
    }
    updateAll(dt, targetInfo) {
        for (let i = this.active.length - 1; i >= 0; i--) {
            const obj = this.active[i];
            obj.update(dt, targetInfo);
            if (!obj.active) this.release(obj);
        }
    }
    drawAll(ctx) { this.active.forEach(obj => obj.draw(ctx)); }
}

// [수정] 충돌 감지 최적화를 위한 쿼드트리 (최대 깊이 제한 추가)
export class Quadtree {
    constructor(boundary, capacity, depth = 0) { // depth 인자 추가
        this.boundary = boundary; 
        this.capacity = capacity; 
        this.points = []; 
        this.divided = false;
        this.depth = depth;
        this.MAX_DEPTH = 10; // [수정] 최대 깊이 제한 (무한 루프/스택 오버플로우 방지)
    }
    
    contains(point) {
        return (point.x >= this.boundary.x - this.boundary.w && point.x <= this.boundary.x + this.boundary.w &&
                point.y >= this.boundary.y - this.boundary.h && point.y <= this.boundary.y + this.boundary.h);
    }
    
    insert(point) {
        if (!this.contains(point)) return false;
        
        // [수정] 용량이 찼더라도 최대 깊이에 도달했으면 그냥 현재 노드에 추가 (분할 중지)
        if (this.points.length < this.capacity || this.depth >= this.MAX_DEPTH) { 
            this.points.push(point); 
            return true; 
        }
        
        if (!this.divided) this.subdivide();
        
        // 자식 노드 중 하나에 삽입 시도
        if (this.northeast.insert(point)) return true;
        if (this.northwest.insert(point)) return true;
        if (this.southeast.insert(point)) return true;
        if (this.southwest.insert(point)) return true;
        
        // 경계선에 걸쳐서 자식 노드 어디에도 못 들어가는 경우 (부동소수점 오차 등)
        // 현재 노드에 강제 삽입하여 데이터 유실 방지
        this.points.push(point);
        return true;
    }
    
    subdivide() {
        const { x, y, w, h } = this.boundary;
        const nw = w / 2, nh = h / 2;
        const nextDepth = this.depth + 1; // [수정] 깊이 증가
        
        this.northeast = new Quadtree({ x: x + nw, y: y - nh, w: nw, h: nh }, this.capacity, nextDepth);
        this.northwest = new Quadtree({ x: x - nw, y: y - nh, w: nw, h: nh }, this.capacity, nextDepth);
        this.southeast = new Quadtree({ x: x + nw, y: y + nh, w: nw, h: nh }, this.capacity, nextDepth);
        this.southwest = new Quadtree({ x: x - nw, y: y + nh, w: nw, h: nh }, this.capacity, nextDepth);
        this.divided = true;
    }
    
    query(range, found = []) {
        if (!this.intersects(range, this.boundary)) return found;
        for (let p of this.points) if (this.intersectsPoint(range, p)) found.push(p);
        if (this.divided) {
            this.northeast.query(range, found); this.northwest.query(range, found);
            this.southeast.query(range, found); this.southwest.query(range, found);
        }
        return found;
    }
    
    intersects(range, boundary) {
        return !(range.x - range.w > boundary.x + boundary.w || range.x + range.w < boundary.x - boundary.w ||
                 range.y - range.h > boundary.y + boundary.h || range.y + range.h < boundary.y - boundary.h);
    }
    
    intersectsPoint(range, point) {
        return (point.x >= range.x - range.w && point.x <= range.x + range.w &&
                point.y >= range.y - range.h && point.y <= range.y + range.h);
    }
    
    clear() {
        this.points = []; this.divided = false;
        this.northeast = null; this.northwest = null; this.southeast = null; this.southwest = null;
    }
}

// 플레이어를 따라다니는 카메라
export class Camera {
    constructor(width, height) {
        this.x = 0; this.y = 0; this.width = width; this.height = height;
        this.shakeTimer = 0; this.shakeIntensity = 0;
    }
    resize(width, height) { this.width = width; this.height = height; }
    shake(duration, intensity) { this.shakeTimer = duration; this.shakeIntensity = intensity; }
    follow(target, deltaTime = 0) {
        let tx = target.x - this.width / 2;
        let ty = target.y - this.height / 2;
        if (this.shakeTimer > 0) {
            this.shakeTimer -= deltaTime;
            tx += (Math.random() - 0.5) * 2 * this.shakeIntensity;
            ty += (Math.random() - 0.5) * 2 * this.shakeIntensity;
        }
        this.x += (tx - this.x) * 5 * deltaTime;
        this.y += (ty - this.y) * 5 * deltaTime;
    }
}

// 키보드, 마우스, 가상 조이스틱 통합 입력 처리
export class Input {
    constructor() {
        this.keys = {}; 
        this.mouse = { x: 0, y: 0, isDown: false };
        
        // 가상 조이스틱 상태
        this.joystick = {
            active: false,
            id: null,
            x: 0, y: 0,
            originX: 0, originY: 0
        };

        // 대시 버튼 상태
        this.dashBtn = { active: false };

        // 키보드 이벤트
        window.addEventListener('keydown', e => this.keys[e.code] = true);
        window.addEventListener('keyup', e => this.keys[e.code] = false);

        // 마우스 이벤트 (PC 테스트용)
        window.addEventListener('mousemove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
        window.addEventListener('mousedown', () => this.mouse.isDown = true);
        window.addEventListener('mouseup', () => this.mouse.isDown = false);
        
        // --- 모바일 가상 컨트롤러 이벤트 ---
        this.setupMobileControls();

        // 터치 스크롤 방지
        window.addEventListener('touchmove', e => { 
            const target = e.target;
            const isScrollable = target.closest('#char-select-screen') || 
                                target.closest('#shop-layer') || 
                                target.closest('#status-modal') ||
                                target.closest('#level-up-modal') ||
                                target.closest('#game-over-modal') ||
                                target.closest('#char-tooltip') ||
                                target.closest('#shop-tooltip') ||
                                target.closest('#bestiary-screen') ||
                                target.closest('#monster-detail-modal') ||
                                target.closest('#dungeon-select-screen') ||
                                target.closest('#blessing-detail-modal') ||
                                target.closest('#data-modal');
            if (!isScrollable) { e.preventDefault(); }
        }, { passive: false });
    }

    setupMobileControls() {
        const joyZone = document.getElementById('joystick-zone');
        const joyStick = document.getElementById('joystick-stick');
        const dashBtn = document.getElementById('mobile-dash-btn');

        if (!joyZone || !dashBtn) return;

        // 조이스틱 터치 시작
        joyZone.addEventListener('touchstart', e => {
            e.preventDefault();
            const touch = e.changedTouches[0];
            if (!this.joystick.active) {
                this.joystick.active = true;
                this.joystick.id = touch.identifier;
                const rect = joyZone.getBoundingClientRect();
                this.joystick.originX = rect.left + rect.width / 2;
                this.joystick.originY = rect.top + rect.height / 2;
                this.updateJoystick(touch.clientX, touch.clientY);
            }
        }, { passive: false });

        // 대시 버튼 터치 시작
        dashBtn.addEventListener('touchstart', e => {
            e.preventDefault();
            this.dashBtn.active = true;
            this.keys['Space'] = true;
        }, { passive: false });

        // 터치 이동 (전역)
        window.addEventListener('touchmove', e => {
            for (let i = 0; i < e.changedTouches.length; i++) {
                const t = e.changedTouches[i];
                if (this.joystick.active && t.identifier === this.joystick.id) {
                    this.updateJoystick(t.clientX, t.clientY);
                }
            }
        }, { passive: false });

        // 터치 종료 핸들러
        const endTouch = (e) => {
            for (let i = 0; i < e.changedTouches.length; i++) {
                const t = e.changedTouches[i];
                if (this.joystick.active && t.identifier === this.joystick.id) {
                    this.joystick.active = false;
                    this.joystick.x = 0; this.joystick.y = 0;
                    joyStick.style.transform = `translate(-50%, -50%)`; 
                }
            }
        };
        window.addEventListener('touchend', endTouch);
        window.addEventListener('touchcancel', endTouch);

        // 대시 버튼 해제 로직
        const endDash = (e) => {
            if(this.dashBtn.active) {
                this.dashBtn.active = false;
                this.keys['Space'] = false;
            }
        };
        dashBtn.addEventListener('touchend', endDash);
        dashBtn.addEventListener('touchcancel', endDash);
    }

    updateJoystick(clientX, clientY) {
        const joyStick = document.getElementById('joystick-stick');
        const maxRadius = 27; 
        
        const dx = clientX - this.joystick.originX;
        const dy = clientY - this.joystick.originY;
        const dist = Math.sqrt(dx*dx + dy*dy);
        let moveX = dx; let moveY = dy;

        if (dist > maxRadius) {
            moveX = (dx / dist) * maxRadius;
            moveY = (dy / dist) * maxRadius;
        }
        joyStick.style.transform = `translate(calc(-50% + ${moveX}px), calc(-50% + ${moveY}px))`;
        this.joystick.x = moveX / maxRadius;
        this.joystick.y = moveY / maxRadius;
    }

    getVector(playerX, playerY, camera) {
        let x = 0; let y = 0;
        if (this.keys['ArrowUp'] || this.keys['KeyW']) y -= 1;
        if (this.keys['ArrowDown'] || this.keys['KeyS']) y += 1;
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) x -= 1;
        if (this.keys['ArrowRight'] || this.keys['KeyD']) x += 1;

        if (x === 0 && y === 0 && this.joystick.active) {
            x = this.joystick.x; y = this.joystick.y;
        }

        if (!this.joystick.active) {
            const length = Math.sqrt(x * x + y * y);
            if (length > 0) { x /= length; y /= length; }
        }

        if (x === 0 && y === 0 && this.mouse.isDown && !this.joystick.active) {
            const worldX = this.mouse.x + camera.x; const worldY = this.mouse.y + camera.y;
            const dx = worldX - playerX; const dy = worldY - playerY; const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist > 10) { x = dx / dist; y = dy / dist; }
        }

        return { x, y, space: this.keys['Space'] };
    }
}

export class SoundEngine {
    constructor() {
        // 브라우저의 오디오 컨텍스트 초기화
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();
        
        this.masterGain = this.ctx.createGain();
        this.bgmGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        
        this.bgmGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        
        this.bgmAudio = new Audio();
        this.bgmAudio.loop = true;
        this.bgmSource = this.ctx.createMediaElementSource(this.bgmAudio);
        this.bgmSource.connect(this.bgmGain);
        
        this.settings = { volume: 0.5, bgm: 0.5, sfx: 0.5, mute: false, speed: 1.0 };
        this.loadSettings();
    }

    loadSettings() {
        const saved = localStorage.getItem('ygg_settings');
        if (saved) {
            this.settings = JSON.parse(saved);
        }
        this.applyVolumes();
    }

    saveSettings() {
        localStorage.setItem('ygg_settings', JSON.stringify(this.settings));
        this.applyVolumes();
    }

    applyVolumes() {
        const m = this.settings.mute ? 0 : 1;
        this.masterGain.gain.value = m;
        this.bgmAudio.volume = this.settings.bgm * this.settings.volume * m; // BGM은 HTML5 Audio 태그 자체 볼륨 사용
        this.sfxGain.gain.value = this.settings.sfx * this.settings.volume;
    }

    // [BGM] 스테이지별 BGM 재생 (추후 mp3 파일 경로만 수정하시면 됩니다)
    playBGM(stageId) {
        let src = "";
        if (stageId === 0) src = "assets/bgm_deep.mp3";      // 어둡고 웅장한 오케스트라
        else if (stageId === 1) src = "assets/bgm_root.mp3"; // 빠르고 아기자기한 숲
        else if (stageId === 2) src = "assets/bgm_mid.mp3";  // 슬프고 몽환적인 도시
        else if (stageId === 3) src = "assets/bgm_deep.mp3";// 어둡지만 밝은 척하는 미들톤
        
        if (this.bgmAudio.src !== src && src !== "") {
            this.bgmAudio.src = src;
            this.bgmAudio.play().catch(e => console.log("BGM Play Error:", e));
        }
    }

    // [SFX 1] 타격음 (경쾌하고 짧은 '탁!' 소리, 겹침 시 찢어짐 방지)
    playHit() {
        if (this.settings.mute || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        // 둔탁한 삼각파 대신 타격감이 있는 사각파(square) 사용
        osc.type = 'square'; 
        
        // 300Hz에서 50Hz로 아주 짧은 시간(0.04초) 안에 뚝 떨어지게 하여 둔탁하지 않은 '탁!' 생성
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.04); 
        
        // 여러 발이 동시에 맞아도 찢어지지 않도록 시작 볼륨을 0.2로 낮게 잡고 즉시 소멸
        gain.gain.setValueAtTime(0.2, t); 
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.04);
        
        osc.connect(gain); 
        gain.connect(this.sfxGain);
        
        osc.start(t); 
        osc.stop(t + 0.04);
    }

    // [SFX 2] 바람살 발동 ("슈우웅~" 부드럽고 여운이 남는 바람 소리)
    playWind() {
        if (this.settings.mute || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const duration = 1.2; // 재생 시간을 1.2초로 늘려 여운을 줌
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1; 
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass'; 
        filter.Q.value = 0.8; // 공명(Q) 값을 낮춰 찌르는 듯한 날카로움을 부드럽게 완화
        
        // 주파수를 천천히 올렸다가 천천히 내림 (고음역대 피크를 800Hz로 제한)
        filter.frequency.setValueAtTime(150, t);
        filter.frequency.exponentialRampToValueAtTime(800, t + 0.25); 
        filter.frequency.exponentialRampToValueAtTime(100, t + duration);
        
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        // 볼륨이 서서히 커지게(Fade-in) 하여 타격감보다는 휩쓰는 느낌 강조
        gain.gain.linearRampToValueAtTime(0.5, t + 0.2); 
        gain.gain.exponentialRampToValueAtTime(0.01, t + duration);
        
        noise.connect(filter); filter.connect(gain); gain.connect(this.sfxGain);
        noise.start(t);
    }

    // [SFX 3] 퀘스트 완료 ("삐이이익- 팡!" 폭죽 터지는 연출)
    playQuestClear() {
        if (this.settings.mute || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        
        // 1. 쏘아 올려지는 소리 (삐이이익)
        const osc = this.ctx.createOscillator();
        const oscGain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, t);
        osc.frequency.linearRampToValueAtTime(1200, t + 0.5);
        oscGain.gain.setValueAtTime(0, t);
        oscGain.gain.linearRampToValueAtTime(0.3, t + 0.1);
        oscGain.gain.linearRampToValueAtTime(0, t + 0.5);
        osc.connect(oscGain); oscGain.connect(this.sfxGain);
        osc.start(t); osc.stop(t + 0.5);

        // 2. 터지는 소리 (팡!)
        const bufferSize = this.ctx.sampleRate * 0.6;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2000, t + 0.5);
        filter.frequency.exponentialRampToValueAtTime(200, t + 1.0);
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0, t + 0.5);
        noiseGain.gain.linearRampToValueAtTime(1.0, t + 0.52);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 1.1);
        
        noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(this.sfxGain);
        noise.start(t + 0.5);
    }

    // [SFX 4] 중간 보스 등장 ("두두둥둥둥!" 5연타)
    playMidBoss() {
        if (this.settings.mute || this.ctx.state !== 'running') return;
        this._playTone(120, 'square', 0, 0.2, 0.6);
        this._playTone(120, 'square', 0.15, 0.2, 0.6);
        this._playTone(90, 'square', 0.3, 0.3, 0.8);
        this._playTone(90, 'square', 0.5, 0.3, 0.8);
        this._playTone(70, 'square', 0.7, 0.6, 1.0);
    }

    // [SFX 5] 최종 보스 등장 ("두두두두 둥!!! 콰아아앙" 극한의 웅장함)
    playFinalBoss() {
        if (this.settings.mute || this.ctx.state !== 'running') return;
        this._playTone(100, 'sawtooth', 0, 0.2, 0.8);
        this._playTone(100, 'sawtooth', 0.15, 0.2, 0.8);
        this._playTone(80, 'sawtooth', 0.3, 0.2, 0.9);
        this._playTone(80, 'sawtooth', 0.45, 0.2, 0.9);
        
        // 강렬한 저음
        this._playTone(50, 'sawtooth', 0.6, 1.5, 1.0);
        this._playTone(50, 'square', 0.6, 1.5, 1.0);
        
        // 지진/폭발음 럼블 이펙트
        const t = this.ctx.currentTime + 0.6;
        const bufferSize = this.ctx.sampleRate * 1.5;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, t);
        filter.frequency.exponentialRampToValueAtTime(100, t + 1.5);
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0, t);
        noiseGain.gain.linearRampToValueAtTime(1.0, t + 0.1);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 1.5);
        noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(this.sfxGain);
        noise.start(t);
    }

    playClear() {
        if (this.settings.mute || this.ctx.state !== 'running') return;
        const notes = [440, 554, 659, 880]; 
        notes.forEach((freq, i) => { this._playTone(freq, 'sine', i * 0.15, 0.4, 0.6); });
    }

    // 볼륨(vol) 파라미터 추가됨
    _playTone(freq, type, delay, duration, vol = 0.8) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, this.ctx.currentTime + delay);
        gain.gain.linearRampToValueAtTime(vol, this.ctx.currentTime + delay + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + delay + duration);
        osc.connect(gain); gain.connect(this.sfxGain);
        osc.start(this.ctx.currentTime + delay);
        osc.stop(this.ctx.currentTime + delay + duration);
    }
}

// [신규] 순환 참조 방지를 위해 모듈 최하단 계층인 utils.js에서 전역 오디오 객체를 생성합니다.
export const audio = new SoundEngine();