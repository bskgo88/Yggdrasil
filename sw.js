/* sw.js */

// ⚠️ 업데이트를 배포할 때마다 이 버전을 반드시 올려주세요!
const CACHE_NAME = 'yggdrasil-cache-v1.2.1'; 

const urlsToCache = [
    './',
    './index.html',
    './style.css',
    './src/main.js',
    './src/core.js',
    './src/game.js',
    './src/assets.js',
    './src/actors.js',
    './src/world.js',
    './src/utils.js',
    './src/system.js'
];

// 1. 설치 단계 (새로운 파일들을 캐싱)
self.addEventListener('install', event => {
    self.skipWaiting(); // 대기 상태를 건너뛰고 즉시 활성화
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Opened cache');
                return cache.addAll(urlsToCache);
            })
    );
});

// 2. 활성화 단계 (이전 버전의 오래된 캐시를 삭제)
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    // 현재 버전과 이름이 다른 캐시는 모두 삭제
                    if (cacheName !== CACHE_NAME) {
                        console.log('Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim()) // 활성화 즉시 클라이언트에 제어권 부여
    );
});

// 3. 요청 처리 단계 (Network First 전략)
// 네트워크에서 최신 버전을 먼저 가져오고, 오프라인이거나 실패할 경우에만 캐시를 사용합니다.
self.addEventListener('fetch', event => {
    // http, https 요청만 처리 (크롬 확장프로그램 등의 요청은 무시)
    if (!event.request.url.startsWith('http')) return;

    // [신규 추가] GET 요청이 아니거나(POST 등), API 서버(api.php)를 호출하는 경우 캐싱 로직을 타지 않고 네트워크 통신만 수행합니다.
    if (event.request.method !== 'GET' || event.request.url.includes('api.php')) {
        return; 
    }

    event.respondWith(
        fetch(event.request)
            .then(response => {
                // 네트워크 요청이 성공하면 캐시도 최신화
                if (response && response.status === 200 && response.type === 'basic') {
                    const responseToCache = response.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, responseToCache);
                    });
                }
                return response;
            })
            .catch(() => {
                // 네트워크 실패 시(오프라인 상태) 캐시에서 찾아 반환
                return caches.match(event.request);
            })
    );
});