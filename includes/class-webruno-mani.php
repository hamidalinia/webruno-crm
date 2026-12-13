<?php
if (!defined('ABSPATH')) exit;

/**
 * Mani, the Webruno AI site manager, inside the WordPress admin.
 *
 * The page is only a chat window. Messages go (server side, with the site's own Webruno token) to your Webruno
 * account; Mani there works on this site through the same signed content connection as AI apps (MCP): it creates
 * drafts first, and publishing or changing a live page waits for your approval here. Nothing is sent until the
 * owner writes a message, and only administrators (manage_options) can use it.
 */
class Webruno_Mani {

    const PAGE   = 'webruno-crm-mani';
    const ACTION = 'webruno_mani';

    private static $hook = '';

    public static function init() {
        add_action('admin_menu', [__CLASS__, 'menu'], 22);
        add_action('admin_enqueue_scripts', [__CLASS__, 'enqueue']);
        add_action('wp_ajax_' . self::ACTION, [__CLASS__, 'ajax']);
    }

    public static function menu() {
        self::$hook = add_submenu_page(
            'webruno-crm',
            __('Mani, your AI site manager', 'webruno-crm'),
            __('Mani (AI)', 'webruno-crm'),
            'manage_options',
            self::PAGE,
            [__CLASS__, 'render']
        );
    }

    private static function lang() {
        return strpos((string) get_locale(), 'fa') === 0 ? 'fa' : 'en';
    }

    public static function enqueue($hook) {
        if ($hook !== self::$hook) return;
        wp_enqueue_style('webruno-mani', WEBRUNO_CRM_URL . 'assets/mani.css', [], WEBRUNO_CRM_VERSION);
        wp_enqueue_script('webruno-mani-core', WEBRUNO_CRM_URL . 'assets/mani-core.js', [], WEBRUNO_CRM_VERSION, true);
        wp_enqueue_script('webruno-mani', WEBRUNO_CRM_URL . 'assets/mani.js', ['webruno-mani-core'], WEBRUNO_CRM_VERSION, true);
        wp_localize_script('webruno-mani', 'WebrunoMani', [
            'ajax'       => admin_url('admin-ajax.php'),
            'nonce'      => wp_create_nonce(self::ACTION),
            'upgradeUrl' => esc_url_raw(Webruno_Auth::get_api_base() . '/'),
            's'          => self::strings(),
        ]);
    }

    /** Every text of the screen, translatable. */
    private static function strings() {
        return [
            'placeholder' => __('Tell Mani what you want, for example: write a page about our delivery service', 'webruno-crm'),
            'placeholder_short' => __('Tell Mani what you want…', 'webruno-crm'),
            'send'        => __('Send', 'webruno-crm'),
            'hint'      => __('Enter to send, Shift+Enter for a new line', 'webruno-crm'),
            'working'     => __('Mani is working…', 'webruno-crm'),
            'thinking'    => __('Mani is thinking…', 'webruno-crm'),
            'thought'     => __('Thought it through', 'webruno-crm'),
            /* translators: %d: number of steps Mani finished */
            'steps_done'  => __('Steps done: %d', 'webruno-crm'),
            /* translators: %d: number of seconds */
            'seconds'     => __('%d s', 'webruno-crm'),
            'approve'     => __('Approve', 'webruno-crm'),
            'reject'      => __('Reject', 'webruno-crm'),
            'approved'    => __('Approved.', 'webruno-crm'),
            'rejected'    => __('Rejected.', 'webruno-crm'),
            'undo'        => __('Undo', 'webruno-crm'),
            'undone'      => __('Undone.', 'webruno-crm'),
            'irreversible' => __('cannot be undone', 'webruno-crm'),
            'waiting'     => __('Waiting for your approval:', 'webruno-crm'),
            'mani'        => __('Mani', 'webruno-crm'),
            'subtitle'    => __('Your AI site manager. Drafts first, nothing goes live without your approval.', 'webruno-crm'),
            'empty_title' => __('What should Mani do for your site?', 'webruno-crm'),
            'empty_text'  => __('Hi! I am Mani. I can write pages and posts for this site as drafts, fix your SEO and manage your products. Nothing goes live without your approval.', 'webruno-crm'),
            'about'       => __('Mani creates pages, posts and products as drafts. Publishing, deleting or changing a live page, menus or the header/footer always waits for your approval. In WordPress > Webruno, switch on reading and editing content for Mani to see and change your site.', 'webruno-crm'),
            'suggestions' => [
                __('Write a page about our services', 'webruno-crm'),
                __('Check the SEO of my pages and fix what is missing', 'webruno-crm'),
                __('Write a blog post about our latest product', 'webruno-crm'),
                __('What should I improve on this site first?', 'webruno-crm'),
            ],
            'jump'        => __('Latest messages', 'webruno-crm'),
            'copy'        => __('Copy', 'webruno-crm'),
            'copied'      => __('Copied', 'webruno-crm'),
            'dismiss'     => __('Dismiss', 'webruno-crm'),
            'upgrade'     => __('Open your Webruno account', 'webruno-crm'),
            'busy'        => __('Mani is still busy with your previous message. Please wait a moment.', 'webruno-crm'),
            'offline'     => __('Could not reach Webruno. Please try again in a minute.', 'webruno-crm'),
            'error'       => __('Something went wrong. Please try again.', 'webruno-crm'),
            'credit'      => __('The AI credit of your Webruno account is finished.', 'webruno-crm'),
            'plan'        => __('Plan', 'webruno-crm'),
            'expires'     => __('Expires', 'webruno-crm'),
            'credit_left' => __('AI credit', 'webruno-crm'),
            /* translators: %d: number of days left until the plan expires */
            'days_left'   => __('%d days left', 'webruno-crm'),
            'expired'     => __('The Webruno plan of this site has expired.', 'webruno-crm'),
            'plans'       => [
                'free'         => __('Free', 'webruno-crm'),
                'growth'       => __('Growth', 'webruno-crm'),
                'professional' => __('Professional', 'webruno-crm'),
                'advanced'     => __('Advanced', 'webruno-crm'),
            ],
        ];
    }

    public static function render() {
        if (!current_user_can('manage_options')) return;
        echo '<div class="wrap webruno-mani-wrap"><h1>' . esc_html__('Mani, your AI site manager', 'webruno-crm') . '</h1>';
        if (!Webruno_Auth::is_connected()) {
            echo '<div class="notice notice-warning inline"><p>' . esc_html__('Connect this site to your Webruno account first, then Mani can work on it.', 'webruno-crm') . ' '
                . '<a href="' . esc_url(admin_url('admin.php?page=webruno-crm')) . '">' . esc_html__('Connect now', 'webruno-crm') . '</a></p></div></div>';
            return;
        }
        // the screen itself is built by assets/mani.js; without JavaScript this sentence is all that shows
        echo '<div id="webruno-mani" class="webruno-mani" dir="auto"><noscript>' . esc_html__('Mani needs JavaScript. Please enable it in your browser.', 'webruno-crm') . '</noscript></div>';
        echo '</div>';
    }

    /** One AJAX endpoint, four operations: account (plan, expiry, AI credit), view (history), send (a message), action (approve / reject / undo). */
    public static function ajax() {
        check_ajax_referer(self::ACTION, 'nonce');
        if (!current_user_can('manage_options')) wp_send_json_error(['code' => 'forbidden'], 403);
        if (!Webruno_Auth::is_connected()) wp_send_json_error(['code' => 'not_connected'], 400);

        $op   = isset($_POST['op']) ? sanitize_key(wp_unslash($_POST['op'])) : '';
        $lang = self::lang();
        $base = Webruno_Auth::get_api_base() . '/api/mani';
        $args = [
            'timeout' => 25,
            'headers' => [
                'Authorization' => 'Bearer ' . Webruno_Auth::get_token(),
                'X-Site-Id'     => get_option('webruno_crm_site_id'),
                'Content-Type'  => 'application/json',
            ],
        ];

        if ($op === 'account') {
            // plan, expiry and AI credit of the connected site (also answers for an expired site)
            $res = wp_remote_get(Webruno_Auth::get_api_base() . '/api/account', $args);
        } elseif ($op === 'view') {
            $res = wp_remote_get($base . '?lang=' . $lang, $args);
        } elseif ($op === 'send') {
            $text = isset($_POST['text']) ? sanitize_textarea_field(wp_unslash($_POST['text'])) : '';
            $text = trim(function_exists('mb_substr') ? mb_substr($text, 0, 3000) : substr($text, 0, 3000));
            if ($text === '') wp_send_json_error(['code' => 'invalid_request'], 400);
            $args['body'] = wp_json_encode(['text' => $text]);
            $res = wp_remote_post($base . '/send?lang=' . $lang, $args);
        } elseif ($op === 'action') {
            $id     = isset($_POST['messageId']) ? sanitize_text_field(wp_unslash($_POST['messageId'])) : '';
            $action = isset($_POST['act']) ? sanitize_key(wp_unslash($_POST['act'])) : '';
            if (!preg_match('/^[a-f0-9]{24}$/i', $id) || !in_array($action, ['approve', 'reject', 'undo'], true)) {
                wp_send_json_error(['code' => 'invalid_request'], 400);
            }
            $args['body'] = wp_json_encode(['messageId' => $id, 'action' => $action]);
            $res = wp_remote_post($base . '/action?lang=' . $lang, $args);
        } else {
            wp_send_json_error(['code' => 'invalid_request'], 400);
        }

        if (is_wp_error($res)) wp_send_json_error(['code' => 'offline'], 502);
        $status = (int) wp_remote_retrieve_response_code($res);
        $data   = json_decode(wp_remote_retrieve_body($res), true);
        if ($status < 200 || $status >= 300 || !is_array($data)) {
            $code = (is_array($data) && isset($data['code'])) ? sanitize_key($data['code']) : 'error';
            wp_send_json_error(['code' => $code], $status >= 400 && $status < 600 ? $status : 502);
        }
        wp_send_json_success(self::clean($op, $data));
    }

    /** One step of the agent's work ("what Mani does now"): only plain, length-limited fields leave this function. */
    public static function clean_step($s) {
        if (!is_array($s)) return null;
        $status = isset($s['status']) ? sanitize_key($s['status']) : 'ok';
        return [
            'kind'    => (isset($s['kind']) && $s['kind'] === 'tool') ? 'tool' : 'think',
            'label'   => mb_substr(sanitize_text_field(isset($s['label']) ? (string) $s['label'] : ''), 0, 200),
            'say'     => mb_substr(sanitize_text_field(isset($s['say']) ? (string) $s['say'] : ''), 0, 300),
            'detail'  => mb_substr(sanitize_text_field(isset($s['detail']) ? (string) $s['detail'] : ''), 0, 300),
            'summary' => mb_substr(sanitize_text_field(isset($s['summary']) ? (string) $s['summary'] : ''), 0, 300),
            'status'  => in_array($status, ['running', 'ok', 'error', 'waiting'], true) ? $status : 'ok',
            'ms'      => (isset($s['ms']) && is_numeric($s['ms'])) ? max(0, min(3600000, (int) $s['ms'])) : 0,
        ];
    }

    private static function clean_steps($list, $max) {
        $out = [];
        foreach (array_slice(is_array($list) ? $list : [], 0, $max) as $s) {
            $row = self::clean_step($s);
            if ($row && $row['label'] !== '') $out[] = $row;
        }
        return $out;
    }

    /** Only the fields the screen needs leave this function (the browser never sees the raw reply). */
    public static function clean($op, $d) {
        if ($op === 'account') {
            $plan = isset($d['plan']) ? sanitize_key($d['plan']) : 'free';
            return [
                'plan'       => in_array($plan, ['free', 'growth', 'professional', 'advanced'], true) ? $plan : 'free',
                'expireDate' => isset($d['expireDate']) && is_string($d['expireDate']) ? sanitize_text_field($d['expireDate']) : '',
                'daysLeft'   => isset($d['daysLeft']) && is_numeric($d['daysLeft']) ? (int) $d['daysLeft'] : null,
                'expired'    => !empty($d['expired']),
                'aiCredit'   => isset($d['aiCredit']) && is_numeric($d['aiCredit']) ? max(0, (int) $d['aiCredit']) : 0,
            ];
        }
        if ($op !== 'view') return ['result' => isset($d['result']) ? sanitize_key($d['result']) : 'ok'];
        $live = (isset($d['live']) && is_array($d['live']) && isset($d['live']['steps'])) ? $d['live']['steps'] : [];
        $out = [
            'status'   => !empty($d['status']) ? 'running' : '',
            'progress' => isset($d['progress']) ? sanitize_text_field($d['progress']) : '',
            'live'     => self::clean_steps($live, 60),
            'agent'    => (isset($d['agent']['name']) && is_string($d['agent']['name'])) ? mb_substr(sanitize_text_field($d['agent']['name']), 0, 60) : '',
            'messages' => [],
        ];
        foreach ((array) ($d['messages'] ?? []) as $m) {
            if (!is_array($m)) continue;
            $meta = isset($m['meta']) && is_array($m['meta']) ? $m['meta'] : [];
            $undo = isset($meta['undo']['status']) ? sanitize_key($meta['undo']['status']) : '';
            $row = [
                'id'   => isset($m['id']) ? sanitize_text_field($m['id']) : '',
                'role' => (isset($m['role']) && $m['role'] === 'owner') ? 'owner' : 'agent',
                'text' => isset($m['text']) ? wp_kses((string) $m['text'], []) : '',
                'cards' => [],
                'proposal' => null,
                'undo' => in_array($undo, ['available', 'undone'], true) ? $undo : '',
                'steps' => self::clean_steps(isset($meta['steps']) ? $meta['steps'] : [], 60),
            ];
            foreach (array_slice((array) ($meta['cards'] ?? []), 0, 12) as $c) {
                if (!is_array($c)) continue;
                $row['cards'][] = [
                    'label'  => isset($c['label']) ? sanitize_text_field($c['label']) : '',
                    'detail' => isset($c['detail']) ? sanitize_text_field($c['detail']) : '',
                    'ok'     => !empty($c['ok']),
                    'error'  => isset($c['error']) ? sanitize_text_field($c['error']) : '',
                    'irreversible' => !empty($c['irreversible']),
                ];
            }
            if (!empty($meta['proposal']) && is_array($meta['proposal'])) {
                $items = [];
                foreach (array_slice((array) ($meta['proposal']['items'] ?? []), 0, 12) as $it) {
                    if (is_array($it)) $items[] = ['label' => sanitize_text_field($it['label'] ?? ''), 'detail' => sanitize_text_field($it['detail'] ?? ''), 'irreversible' => !empty($it['irreversible'])];
                }
                $row['proposal'] = ['status' => sanitize_key($meta['proposal']['status'] ?? ''), 'items' => $items];
            }
            $out['messages'][] = $row;
        }
        return $out;
    }
}
