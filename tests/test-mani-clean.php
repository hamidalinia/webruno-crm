<?php
// Run: cd /home/wordpress && bin/wp eval-file webruno-crm/tests/test-mani-clean.php   (needs WordPress for the sanitize_* functions)
// Webruno_Mani::clean() against a tenant-shaped answer, including hostile content.
require_once dirname(__DIR__) . '/includes/class-webruno-mani.php';
$fail = 0;
function check($name, $ok) { global $fail; if (!$ok) $fail++; echo ($ok ? 'ok   ' : 'FAIL ') . $name . "\n"; }

$tenant = [
    'status' => 'running', 'progress' => 'Writing <b>x</b>',
    'memory' => ['summary' => 'SECRET MEMORY', 'notes' => [['id' => 1, 'text' => 'private note']]],
    'live' => ['label' => 'x', 'startedAt' => 1, 'steps' => [
        ['kind' => 'tool', 'tool' => 'wp_list_posts', 'label' => 'wp_list_posts', 'say' => 'Checking <script>alert(1)</script>pages', 'detail' => str_repeat('d', 900), 'status' => 'running', 'ms' => 0, 'summary' => ''],
        ['kind' => 'weird', 'label' => '', 'status' => 'ok'],
        'not an array',
    ]],
    'agent' => ['id' => 'a1', 'name' => '<i>Mani</i>', 'enabled' => true, 'token' => 'LEAK'],
    'messages' => [
        ['id' => str_repeat('a', 24), 'role' => 'owner', 'text' => 'hi <script>alert(1)</script>', 'at' => 1],
        ['id' => str_repeat('b', 24), 'role' => 'agent', 'text' => "# T\n**b** <img src=x onerror=1>", 'meta' => [
            'cards' => [['ok' => true, 'label' => 'Draft', 'detail' => 'd', 'irreversible' => true, 'edit' => '/builder/page/1', 'secret' => 'LEAK']],
            'proposal' => ['status' => 'pending', 'items' => [['label' => 'Publish', 'detail' => 'p']]],
            'undo' => ['status' => 'undone', 'snapshot' => 'LEAK'],
            'steps' => [['kind' => 'tool', 'label' => 'wp_create_post', 'status' => 'ok', 'ms' => 3400, 'say' => 's', 'detail' => 'dd', 'summary' => '']],
        ]],
        'junk',
    ],
];
$v = Webruno_Mani::clean('view', $tenant);
$json = wp_json_encode($v);
check('running', $v['status'] === 'running');
check('progress has no tags', strpos($v['progress'], '<') === false);
check('live: only valid steps, 1 left', count($v['live']) === 1 && $v['live'][0]['status'] === 'running');
check('live: script tag stripped', strpos($v['live'][0]['say'], '<') === false);
check('live: detail cut to 300', strlen($v['live'][0]['detail']) === 300);
check('agent name plain', $v['agent'] === 'Mani');
check('two messages (junk dropped)', count($v['messages']) === 2);
check('owner text has no tags', strpos($v['messages'][0]['text'], '<') === false);
check('agent text has no tags', strpos($v['messages'][1]['text'], '<') === false && strpos($v['messages'][1]['text'], '**b**') !== false);
check('cards keep irreversible', $v['messages'][1]['cards'][0]['irreversible'] === true);
check('proposal pending', $v['messages'][1]['proposal']['status'] === 'pending');
check('undo undone', $v['messages'][1]['undo'] === 'undone');
check('steps ms', $v['messages'][1]['steps'][0]['ms'] === 3400 && $v['messages'][1]['steps'][0]['kind'] === 'tool');
check('nothing private leaks', strpos($json, 'LEAK') === false && strpos($json, 'SECRET') === false && strpos($json, 'private note') === false && strpos($json, '/builder/') === false);

$e = Webruno_Mani::clean('view', []);
check('empty answer is safe', $e['messages'] === [] && $e['live'] === [] && $e['agent'] === '' && $e['status'] === '');
$a = Webruno_Mani::clean('account', ['plan' => 'hacker', 'aiCredit' => -5, 'expired' => 1]);
check('account: unknown plan -> free, credit >= 0', $a['plan'] === 'free' && $a['aiCredit'] === 0 && $a['expired'] === true);
$s = Webruno_Mani::clean('send', ['result' => 'started']);
check('send passes only result', $s === ['result' => 'started']);
echo $fail ? "FAILED $fail\n" : "ALL OK\n";
exit($fail ? 1 : 0);
