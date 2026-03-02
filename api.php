<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// ==========================================
// [수정 필요] 본인의 MySQL DB 정보로 정확히 변경해주세요.
// ==========================================
$host = 'localhost'; // 만약 계속 실패한다면 이 부분을 '127.0.0.1' 로 변경해보세요.
$dbname = 'bskgo88'; 
$user = 'bskgo88'; 
$pass = '87ekdrmsdk'; 

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    // [수정됨] 정확히 어떤 이유로 DB 연결이 거부되었는지 상세 에러 메세지를 출력합니다.
    die(json_encode(array('success' => false, 'message' => 'DB 연결 실패 원인: ' . $e->getMessage())));
}

$action = isset($_GET['action']) ? $_GET['action'] : '';

// 데이터 불러오기 (로그인)
if ($action === 'load') {
    $userId = isset($_GET['user_id']) ? trim($_GET['user_id']) : '';
    $userPw = isset($_GET['user_pw']) ? trim($_GET['user_pw']) : '';

    if (empty($userId) || empty($userPw)) {
        echo json_encode(array('success' => false, 'message' => '아이디와 비밀번호를 모두 입력해주세요.'));
        exit;
    }

    $hashedPw = hash('sha256', $userPw);

    $stmt = $pdo->prepare("SELECT save_data, user_pw FROM yggdrasil_saves WHERE user_id = :user_id");
    $stmt->execute(array(':user_id' => $userId));
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($row) {
        // 기존 유저: 비밀번호 검증
        if ($row['user_pw'] !== $hashedPw) {
            echo json_encode(array('success' => false, 'message' => '비밀번호가 일치하지 않습니다.'));
            exit;
        }
        // 비밀번호 일치 시 데이터 반환
        $saveData = json_decode($row['save_data'], true);
        echo json_encode(array('success' => true, 'data' => $saveData));
    } else {
        // 신규 유저: 빈 데이터 반환 (첫 저장 시 아이디/비밀번호가 생성됨)
        echo json_encode(array('success' => true, 'data' => null));
    }
} 
// 데이터 저장하기
elseif ($action === 'save') {
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    $userId = isset($data['user_id']) ? trim($data['user_id']) : '';
    $userPw = isset($data['user_pw']) ? trim($data['user_pw']) : '';
    $saveData = isset($data['save_data']) ? json_encode($data['save_data']) : '';

    if (empty($userId) || empty($userPw) || empty($saveData)) {
        echo json_encode(array('success' => false, 'message' => '잘못된 데이터입니다.'));
        exit;
    }

    $hashedPw = hash('sha256', $userPw);

    // 보안 검증: 이미 존재하는 유저 데이터를 덮어쓸 경우 비밀번호가 맞는지 한 번 더 확인
    $stmt = $pdo->prepare("SELECT user_pw FROM yggdrasil_saves WHERE user_id = :user_id");
    $stmt->execute(array(':user_id' => $userId));
    $row = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($row && $row['user_pw'] !== $hashedPw) {
        echo json_encode(array('success' => false, 'message' => '비밀번호 불일치로 저장할 권한이 없습니다.'));
        exit;
    }

    $stmt = $pdo->prepare("
        INSERT INTO yggdrasil_saves (user_id, user_pw, save_data) 
        VALUES (:user_id, :user_pw, :save_data) 
        ON DUPLICATE KEY UPDATE save_data = :save_data2
    ");
    
    $stmt->execute(array(
        ':user_id' => $userId,
        ':user_pw' => $hashedPw,
        ':save_data' => $saveData,
        ':save_data2' => $saveData
    ));
    
    echo json_encode(array('success' => true));
} else {
    echo json_encode(array('success' => false, 'message' => '잘못된 요청입니다.'));
}
?>