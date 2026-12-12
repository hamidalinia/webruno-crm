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
        wp_enqueue_script('webruno-mani', WEBRUNO_CRM_URL . 'assets/mani.js', [], WEBRUNO_CRM_VERSION, true);
        wp_localize_script('webruno-mani', 'WebrunoMani', [
            'ajax'  => admin_url('admin-ajax.php'),
            'nonce' => wp_create_nonce(self::ACTION),
            's'     => [
                'placeholder' => __('Tell Mani what you want, for example: write a page about our delivery service', 'webruno-crm'),
                'send'        => __('Send', 'webruno-crm'),
                'working'     => __('Mani is working…', 'webruno-crm'),
                'approve'     => __('Approve', 'webruno-crm'),
                'reject'      => __('Reject', 'webruno-crm'),
                'undo'        => __('Undo', 'webruno-crm'),
                'waiting'     => __('Waiting for your approval:', 'webruno-crm'),
                'done'        => __('Done:', 'webruno-crm'),
                'failed'      => __('Failed:', 'webruno-crm'),
                'you'         => __('You', 'webruno-crm'),
                'mani'        => __('Mani', 'webruno-crm'),
                'empty'       => __('Hi! I am Mani. I can write pages and posts for this site as drafts, fix your SEO and manage your products. Nothing goes live without your approval.', 'webruno-crm'),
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
            ],
        ]);
    }

    public static function render() {
        if (!current_user_can('manage_options')) return;
        echo '<div class="wrap webruno-mani-wrap"><h1>' . esc_html__('Mani, your AI site manager', 'webruno-crm') . '</h1>';
        if (!Webruno_Auth::is_connected()) {
            echo '<div class="notice notice-warning inline"><p>' . esc_html__('Connect this site to your Webruno account first, then Mani can work on it.', 'webruno-crm') . ' '
                . '<a href="' . esc_url(admin_url('admin.php?page=webruno-crm')) . '">' . esc_html__('Connect now', 'webruno-crm') . '</a></p></div></div>';
            return;
        }
        echo '<p class="description">' . esc_html__('Mani creates pages, posts and products as drafts. Publishing, deleting or changing a live page, menus or the header/footer always waits for your approval. In WordPress > Webruno, switch on reading and editing content for Mani to see and change your site.', 'webruno-crm') . '</p>';
        echo '<div id="webruno-mani" class="webruno-mani" dir="auto"><div class="wm-account" hidden></div><div class="wm-list" aria-live="polite"></div>'
            . '<div class="wm-status" hidden></div>'
            . '<div class="wm-form"><textarea class="wm-input" rows="2" maxlength="3000" dir="auto"></textarea><button type="button" class="button button-primary wm-send"></button></div></div>';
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

    /** Only the fields the screen needs leave this function (the browser never sees the raw reply). */
    private static function clean($op, $d) {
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
        $out = ['status' => !empty($d['status']) ? 'running' : '', 'progress' => isset($d['progress']) ? sanitize_text_field($d['progress']) : '', 'messages' => []];
        foreach ((array) ($d['messages'] ?? []) as $m) {
            if (!is_array($m)) continue;
            $meta = isset($m['meta']) && is_array($m['meta']) ? $m['meta'] : [];
            $row = [
                'id'   => isset($m['id']) ? sanitize_text_field($m['id']) : '',
                'role' => (isset($m['role']) && $m['role'] === 'owner') ? 'owner' : 'agent',
                'text' => isset($m['text']) ? wp_kses($m['text'], []) : '',
                'cards' => [],
                'proposal' => null,
                'undo' => (isset($meta['undo']['status']) && $meta['undo']['status'] === 'available') ? 'available' : '',
            ];
            foreach (array_slice((array) ($meta['cards'] ?? []), 0, 12) as $c) {
                if (!is_array($c)) continue;
                $row['cards'][] = [
                    'label'  => isset($c['label']) ? sanitize_text_field($c['label']) : '',
                    'detail' => isset($c['detail']) ? sanitize_text_field($c['detail']) : '',
                    'ok'     => !empty($c['ok']),
                    'error'  => isset($c['error']) ? sanitize_text_field($c['error']) : '',
                ];
            }
            if (!empty($meta['proposal']) && is_array($meta['proposal'])) {
                $items = [];
                foreach (array_slice((array) ($meta['proposal']['items'] ?? []), 0, 12) as $it) {
                    if (is_array($it)) $items[] = ['label' => sanitize_text_field($it['label'] ?? ''), 'detail' => sanitize_text_field($it['detail'] ?? '')];
                }
                $row['proposal'] = ['status' => sanitize_key($meta['proposal']['status'] ?? ''), 'items' => $items];
            }
            $out['messages'][] = $row;
        }
        return $out;
    }
}
