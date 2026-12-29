<?php
/**
 * 杨博 · 2027 新年之约 —— 回执接口
 *
 * 部署要求：PHP 7.4 及以上；data 目录（或自定义 DATA_FILE 所在目录）对 PHP 进程可写。
 * 接口约定：
 *   GET  ?action=list    公开回执列表（不含手机号）
 *   POST ?action=create  提交回执  {name, phone, attending, blessing} -> {ok, entry, token}
 *   POST ?action=update  修改回执  {id, token, name, phone, attending, blessing} -> {ok, entry}
 *   POST ?action=delete  删除回执  {id, token} -> {ok}
 *   GET  ?action=export  管理员导出（含手机号），需在请求头携带 X-Admin-Token
 *
 * 上线前请务必修改 ADMIN_TOKEN，并确认 data 目录无法被公网直接访问。
 */

ini_set('display_errors', '0');
ini_set('html_errors', '0');
error_reporting(E_ALL);

/* ============================ 可修改配置 ============================ */

// 管理员导出令牌：留空表示关闭导出。请改成至少 32 位随机字符（例如 openssl rand -hex 32）。
const ADMIN_TOKEN = '';

// 数据文件：默认在站点目录的 data/rsvp.json。
// 更安全的做法是移到站点根目录之外（确保不在 Web 根目录之下），例如项目就是 /var/www/html 时：
// const DATA_FILE = '/var/www/yb-rsvp-data/rsvp.json';
const DATA_FILE = __DIR__ . '/data/rsvp.json';

// 最多保存的回执数量与单次请求体上限（字节）。
const MAX_ENTRIES = 5000;
const MAX_BODY_BYTES = 16384;

/* ============================ 基础响应 ============================ */

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Referrer-Policy: no-referrer');

class ApiException extends Exception
{
    public $status;
    public $errorCode;

    public function __construct($status, $errorCode, $message)
    {
        parent::__construct($message);
        $this->status = $status;
        $this->errorCode = $errorCode;
    }
}

class StoreException extends Exception
{
}

function send_json($status, array $payload)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(
        $payload,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE
    );
    exit;
}

function fail($status, $code, $message)
{
    throw new ApiException($status, $code, $message);
}

function request_method()
{
    return isset($_SERVER['REQUEST_METHOD']) ? strtoupper((string) $_SERVER['REQUEST_METHOD']) : 'GET';
}

function require_method($method)
{
    if (request_method() !== $method) {
        header('Allow: ' . $method);
        fail(405, 'method_not_allowed', '不支持的请求方式。');
    }
}

function read_json_body()
{
    $contentType = isset($_SERVER['CONTENT_TYPE']) ? strtolower((string) $_SERVER['CONTENT_TYPE']) : '';
    if (strpos($contentType, 'application/json') !== 0) {
        fail(415, 'unsupported_media_type', '请求格式不正确。');
    }

    $raw = file_get_contents('php://input');
    if ($raw === false) {
        fail(400, 'invalid_body', '请求内容无法读取。');
    }
    if (strlen($raw) > MAX_BODY_BYTES) {
        fail(413, 'payload_too_large', '提交的内容太长了。');
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        fail(400, 'invalid_json', '请求内容无法解析。');
    }
    return $data;
}

/* ============================ 输入校验 ============================ */

function text_length($text)
{
    if (function_exists('mb_strlen')) {
        return mb_strlen($text, 'UTF-8');
    }
    $count = preg_match_all('/./us', $text, $matches);
    return $count === false ? 0 : $count;
}

function clean_text($value, $max, $label)
{
    if (!is_string($value)) {
        fail(400, 'validation_error', $label . '格式不正确。');
    }
    if (!preg_match('//u', $value)) {
        fail(400, 'validation_error', $label . '包含无法识别的字符。');
    }
    $text = preg_replace('/[\s\p{Z}\x{0000}-\x{001F}\x{007F}]+/u', ' ', $value);
    $text = trim((string) $text);
    if ($text === '') {
        fail(400, 'validation_error', '请填写' . $label . '。');
    }
    if (text_length($text) > $max) {
        fail(400, 'validation_error', $label . '最多 ' . $max . ' 个字。');
    }
    return $text;
}

function validate_payload(array $input)
{
    // 蜜罐字段：正常页面不会提交 website。
    if (isset($input['website']) && is_string($input['website']) && trim($input['website']) !== '') {
        fail(400, 'spam', '提交未通过验证。');
    }

    $name = clean_text(isset($input['name']) ? $input['name'] : null, 20, '姓名');

    $phoneRaw = isset($input['phone']) && is_string($input['phone']) ? $input['phone'] : '';
    $phone = preg_replace('/[\s\-()（）]+/u', '', $phoneRaw);
    if (!is_string($phone) || !preg_match('/^1[3-9]\d{9}$/', $phone)) {
        fail(400, 'validation_error', '请填写正确的 11 位手机号码。');
    }

    $attending = isset($input['attending']) ? $input['attending'] : '';
    if ($attending !== 'yes' && $attending !== 'no') {
        fail(400, 'validation_error', '请选择是否赴约。');
    }

    $blessing = clean_text(isset($input['blessing']) ? $input['blessing'] : null, 80, '一句祝福');

    return array(
        'name' => $name,
        'phone' => $phone,
        'attending' => $attending,
        'blessing' => $blessing,
    );
}

/* ============================ 数据存储 ============================ */

function protect_data_dir($dir)
{
    $htaccess = $dir . '/.htaccess';
    if (!file_exists($htaccess)) {
        $rules = "<IfModule mod_authz_core.c>\n"
            . "  Require all denied\n"
            . "</IfModule>\n"
            . "<IfModule !mod_authz_core.c>\n"
            . "  Order allow,deny\n"
            . "  Deny from all\n"
            . "</IfModule>\n";
        @file_put_contents($htaccess, $rules);
    }
    $index = $dir . '/index.html';
    if (!file_exists($index)) {
        @file_put_contents($index, "<!doctype html><meta charset=\"utf-8\"><title>403</title>\n");
    }
}

function decode_store($raw)
{
    $raw = trim((string) $raw);
    if ($raw === '') {
        return array('version' => 1, 'entries' => array());
    }
    $data = json_decode($raw, true);
    if (!is_array($data) || !isset($data['entries']) || !is_array($data['entries'])) {
        error_log('yb-rsvp: data file is corrupted or unreadable');
        throw new StoreException('data file is corrupted');
    }
    return array('version' => 1, 'entries' => array_values($data['entries']));
}

/**
 * 在文件锁保护下读取/修改数据。
 * 回调签名：function (array &$data) { ... return $result; }
 * 写操作先写临时文件再 rename，避免写到一半时损坏原文件。
 */
function with_store($write, $callback)
{
    $dir = dirname(DATA_FILE);

    if ($write) {
        if (!is_dir($dir)) {
            if (!@mkdir($dir, 0750, true) && !is_dir($dir)) {
                error_log('yb-rsvp: cannot create data directory');
                throw new StoreException('cannot create data directory');
            }
            @chmod($dir, 0750);
        }
        protect_data_dir($dir);
    } elseif (!is_file(DATA_FILE)) {
        $empty = array('version' => 1, 'entries' => array());
        return $callback($empty);
    }

    $lockHandle = @fopen(DATA_FILE . '.lock', 'c');
    if (!$lockHandle) {
        error_log('yb-rsvp: cannot open lock file');
        throw new StoreException('cannot open lock file');
    }
    @chmod(DATA_FILE . '.lock', 0600);

    if (!@flock($lockHandle, $write ? LOCK_EX : LOCK_SH)) {
        fclose($lockHandle);
        error_log('yb-rsvp: cannot lock data file');
        throw new StoreException('cannot lock data file');
    }

    try {
        if (!is_file(DATA_FILE)) {
            $data = array('version' => 1, 'entries' => array());
        } else {
            $raw = @file_get_contents(DATA_FILE);
            if ($raw === false) {
                error_log('yb-rsvp: cannot read data file');
                throw new StoreException('cannot read data file');
            }
            $data = decode_store($raw);
        }

        $result = $callback($data);

        if ($write) {
            $json = json_encode(
                $data,
                JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_INVALID_UTF8_SUBSTITUTE
            );
            if ($json === false) {
                throw new StoreException('cannot encode data');
            }
            $tmp = DATA_FILE . '.tmp.' . getmypid() . '.' . bin2hex(random_bytes(4));
            $written = @file_put_contents($tmp, $json . "\n");
            if ($written === false) {
                @unlink($tmp);
                error_log('yb-rsvp: cannot write temp data file');
                throw new StoreException('cannot write temp data file');
            }
            @chmod($tmp, 0600);
            if (!@rename($tmp, DATA_FILE)) {
                @unlink($tmp);
                error_log('yb-rsvp: cannot replace data file');
                throw new StoreException('cannot replace data file');
            }
        }

        return $result;
    } finally {
        @flock($lockHandle, LOCK_UN);
        fclose($lockHandle);
    }
}

/* ============================ 回执工具 ============================ */

function public_entry(array $entry)
{
    $attending = isset($entry['attending']) && $entry['attending'] === 'yes' ? 'yes' : 'no';
    return array(
        'id' => isset($entry['id']) ? (string) $entry['id'] : '',
        'name' => isset($entry['name']) ? (string) $entry['name'] : '',
        'attending' => $attending,
        'blessing' => isset($entry['blessing']) ? (string) $entry['blessing'] : '',
        'createdAt' => isset($entry['createdAt']) ? (string) $entry['createdAt'] : '',
        'updatedAt' => isset($entry['updatedAt']) ? (string) $entry['updatedAt'] : '',
    );
}

function sort_entries(array $entries)
{
    usort($entries, function ($a, $b) {
        $ua = isset($a['updatedAt']) ? (string) $a['updatedAt'] : '';
        $ub = isset($b['updatedAt']) ? (string) $b['updatedAt'] : '';
        if ($ua !== $ub) {
            return strcmp($ub, $ua);
        }
        $ca = isset($a['createdAt']) ? (string) $a['createdAt'] : '';
        $cb = isset($b['createdAt']) ? (string) $b['createdAt'] : '';
        return strcmp($cb, $ca);
    });
    return $entries;
}

function find_entry_index(array $entries, $id)
{
    foreach ($entries as $index => $entry) {
        if (is_array($entry) && isset($entry['id']) && $entry['id'] === $id) {
            return $index;
        }
    }
    return -1;
}

function token_matches(array $entry, $token)
{
    $hash = isset($entry['tokenHash']) && is_string($entry['tokenHash']) ? $entry['tokenHash'] : '';
    if ($hash === '' || $token === '') {
        return false;
    }
    return hash_equals($hash, hash('sha256', $token));
}

function require_id_token(array $input)
{
    $id = isset($input['id']) && is_string($input['id']) ? trim($input['id']) : '';
    if ($id === '' || strlen($id) > 64) {
        fail(400, 'validation_error', '缺少回执编号。');
    }
    $token = isset($input['token']) && is_string($input['token']) ? trim($input['token']) : '';
    return array($id, $token);
}

/* ============================ 接口处理 ============================ */

function handle_list()
{
    require_method('GET');

    $entries = with_store(false, function (&$data) {
        return isset($data['entries']) && is_array($data['entries']) ? $data['entries'] : array();
    });

    $public = array();
    foreach (sort_entries($entries) as $entry) {
        if (is_array($entry)) {
            $public[] = public_entry($entry);
        }
    }

    send_json(200, array('ok' => true, 'entries' => $public));
}

function handle_create()
{
    require_method('POST');
    $input = read_json_body();
    $values = validate_payload($input);
    $token = bin2hex(random_bytes(24));

    $result = with_store(true, function (&$data) use ($values, $token) {
        if (count($data['entries']) >= MAX_ENTRIES) {
            fail(503, 'full', '回执数量已达上限，请直接联系主办方。');
        }

        do {
            $id = 'r-' . bin2hex(random_bytes(8));
        } while (find_entry_index($data['entries'], $id) >= 0);

        $now = gmdate('c');
        $entry = array(
            'id' => $id,
            'name' => $values['name'],
            'phone' => $values['phone'],
            'attending' => $values['attending'],
            'blessing' => $values['blessing'],
            'createdAt' => $now,
            'updatedAt' => $now,
            'tokenHash' => hash('sha256', $token),
        );
        $data['entries'][] = $entry;

        return array('entry' => public_entry($entry), 'token' => $token);
    });

    send_json(200, array(
        'ok' => true,
        'entry' => $result['entry'],
        'token' => $result['token'],
    ));
}

function handle_update()
{
    require_method('POST');
    $input = read_json_body();
    list($id, $token) = require_id_token($input);
    $values = validate_payload($input);

    $entry = with_store(true, function (&$data) use ($id, $token, $values) {
        $index = find_entry_index($data['entries'], $id);
        if ($index < 0) {
            fail(404, 'not_found', '这份回执不存在或已被删除。');
        }
        if (!token_matches($data['entries'][$index], $token)) {
            fail(403, 'forbidden', '没有权限修改这份回执。');
        }

        $data['entries'][$index]['name'] = $values['name'];
        $data['entries'][$index]['phone'] = $values['phone'];
        $data['entries'][$index]['attending'] = $values['attending'];
        $data['entries'][$index]['blessing'] = $values['blessing'];
        $data['entries'][$index]['updatedAt'] = gmdate('c');

        return $data['entries'][$index];
    });

    send_json(200, array('ok' => true, 'entry' => public_entry($entry)));
}

function handle_delete()
{
    require_method('POST');
    $input = read_json_body();
    list($id, $token) = require_id_token($input);

    with_store(true, function (&$data) use ($id, $token) {
        $index = find_entry_index($data['entries'], $id);
        if ($index < 0) {
            fail(404, 'not_found', '这份回执不存在或已被删除。');
        }
        if (!token_matches($data['entries'][$index], $token)) {
            fail(403, 'forbidden', '没有权限删除这份回执。');
        }

        array_splice($data['entries'], $index, 1);
        return true;
    });

    send_json(200, array('ok' => true));
}

function admin_token_from_request()
{
    if (!empty($_SERVER['HTTP_X_ADMIN_TOKEN']) && is_string($_SERVER['HTTP_X_ADMIN_TOKEN'])) {
        return trim($_SERVER['HTTP_X_ADMIN_TOKEN']);
    }

    $auth = '';
    if (!empty($_SERVER['HTTP_AUTHORIZATION']) && is_string($_SERVER['HTTP_AUTHORIZATION'])) {
        $auth = $_SERVER['HTTP_AUTHORIZATION'];
    } elseif (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION']) && is_string($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $auth = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    }
    if (preg_match('/^Bearer\s+(.+)$/i', $auth, $matches)) {
        return trim($matches[1]);
    }
    return '';
}

function handle_export()
{
    require_method('GET');

    $expected = trim((string) ADMIN_TOKEN);
    if ($expected === '') {
        fail(403, 'export_disabled', '导出功能尚未开启。');
    }

    $given = admin_token_from_request();
    if ($given === '' || !hash_equals($expected, $given)) {
        fail(403, 'forbidden', '导出令牌不正确。');
    }

    $entries = with_store(false, function (&$data) {
        return isset($data['entries']) && is_array($data['entries']) ? $data['entries'] : array();
    });

    $full = array();
    $stats = array('total' => 0, 'attending' => 0, 'absent' => 0, 'blessings' => 0);

    foreach (sort_entries($entries) as $entry) {
        if (!is_array($entry)) {
            continue;
        }
        $item = public_entry($entry);
        $item['phone'] = isset($entry['phone']) ? (string) $entry['phone'] : '';
        $full[] = $item;

        $stats['total']++;
        if ($item['attending'] === 'yes') {
            $stats['attending']++;
        } else {
            $stats['absent']++;
        }
        if (trim($item['blessing']) !== '') {
            $stats['blessings']++;
        }
    }

    send_json(200, array(
        'ok' => true,
        'generatedAt' => gmdate('c'),
        'stats' => $stats,
        'entries' => $full,
    ));
}

/* ============================ 入口分发 ============================ */

try {
    $action = isset($_GET['action']) && is_string($_GET['action']) ? $_GET['action'] : '';

    switch ($action) {
        case 'list':
            handle_list();
            break;
        case 'create':
            handle_create();
            break;
        case 'update':
            handle_update();
            break;
        case 'delete':
            handle_delete();
            break;
        case 'export':
            handle_export();
            break;
        default:
            fail(404, 'unknown_action', '接口不存在。');
    }
} catch (ApiException $e) {
    send_json($e->status, array(
        'ok' => false,
        'error' => $e->getMessage(),
        'code' => $e->errorCode,
    ));
} catch (StoreException $e) {
    send_json(500, array(
        'ok' => false,
        'error' => '服务器暂时无法读写回执，请稍后再试。',
        'code' => 'storage_error',
    ));
} catch (Throwable $e) {
    error_log('yb-rsvp: ' . $e->getMessage());
    send_json(500, array(
        'ok' => false,
        'error' => '服务器开了个小差，请稍后再试。',
        'code' => 'server_error',
    ));
}
