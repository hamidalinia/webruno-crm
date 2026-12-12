<?php
if (!defined('ABSPATH')) exit;

/**
 * Information page about the optional, external Webruno AI agents (early access).
 * Nothing in the plugin is locked and no data is sent: the buttons are plain links.
 */
class Webruno_Hire_Agents {

    const PAGE = 'webruno-crm-hire';

    public static function init() {
        add_action('admin_menu', array(__CLASS__, 'menu'), 20);
    }

    public static function menu() {
        add_submenu_page('webruno-crm', __('Hire AI Agents', 'webruno-crm'), __('Hire AI Agents', 'webruno-crm'), 'manage_options', self::PAGE, array(__CLASS__, 'render'));
    }

    private static function url($plan) {
        return add_query_arg(
            array('utm_source' => 'wp-plugin', 'utm_medium' => 'hire-agents', 'utm_campaign' => 'early-access', 'plan' => $plan),
            Webruno_Dashboard::site_url_for('contact-us')
        );
    }

    private static function button($plan, $label, $class) {
        if ($plan === 'mani' && class_exists('Webruno_Auth') && Webruno_Auth::is_connected()) {
            printf('<a class="button %s" href="%s">%s</a>', esc_attr($class), esc_url(admin_url('admin.php?page=' . Webruno_Mani::PAGE)), esc_html__('Open Mani', 'webruno-crm'));
            return;
        }
        printf('<a class="button %s" href="%s" target="_blank" rel="noopener noreferrer">%s</a>', esc_attr($class), esc_url(self::url($plan)), esc_html($label));
    }

    public static function render() {
        $agents = array(
            array('🧭', __('Team manager', 'webruno-crm'), __('You talk to one agent; it splits the work across your team.', 'webruno-crm')),
            array('🔍', __('SEO specialist', 'webruno-crm'), __('Finds SEO problems and tells you which page to fix and how.', 'webruno-crm')),
            array('✍️', __('Content writer', 'webruno-crm'), __('Writes articles and social posts for your business.', 'webruno-crm')),
            array('📊', __('Market researcher', 'webruno-crm'), __('Studies competitors, customers and opportunities.', 'webruno-crm')),
            array('🔗', __('Backlink specialist', 'webruno-crm'), __('Lists your business in reputable directories.', 'webruno-crm')),
            array('💰', __('Sales and follow-up', 'webruno-crm'), __('Prepares follow-ups so customers are not forgotten.', 'webruno-crm')),
            array('🎨', __('Designer', 'webruno-crm'), __('Prepares ad images and design suggestions.', 'webruno-crm')),
            array('🛡️', __('Security specialist', 'webruno-crm'), __('Checks your site for common security weaknesses.', 'webruno-crm')),
        );
        $plans = array(
            array('free', __('Free', 'webruno-crm'), '$0', false, array(__('Support chat on your site with your own AI key', 'webruno-crm'), __('Manage your site with your own AI assistant (14-day trial)', 'webruno-crm'))),
            array('pro', __('Pro', 'webruno-crm'), '$30', true, array(__('A ready team of AI agents', 'webruno-crm'), __('SEO problem reports and content', 'webruno-crm'), __('One manager that coordinates the work', 'webruno-crm'))),
            array('business', __('Business', 'webruno-crm'), '$100', false, array(__('Everything in Pro', 'webruno-crm'), __('Build your own custom agents', 'webruno-crm'), __('Higher usage', 'webruno-crm'))),
        );
        $cta = __('Request early access', 'webruno-crm');
        $steps = array(
            array('💬', __('Tell him your business', 'webruno-crm'), __('Describe what you sell and who your customers are, in plain words.', 'webruno-crm')),
            array('🧱', __('Professional pages, section by section', 'webruno-crm'), __('Hero, benefits, steps, products, FAQ and a call to action, built one section at a time instead of one big guess.', 'webruno-crm')),
            array('✍️', __('Posts and products, little by little', 'webruno-crm'), __('He starts a draft and completes it in small steps, so every article and product page is accurate.', 'webruno-crm')),
            array('🔍', __('SEO and marketing check', 'webruno-crm'), __('Titles, descriptions, headings, internal links and buttons are checked and fixed before publishing.', 'webruno-crm')),
            array('✅', __('You stay in control', 'webruno-crm'), __('New pages start as drafts, important changes wait for your approval, and you can undo them.', 'webruno-crm')),
        );
        ?>
        <div class="wrap wr-hire">
            <style>
                .wr-hire{max-width:1040px}
                .wr-hire .wr-hero{background:#0f1115;color:#fff;border-radius:16px;padding:40px 24px;text-align:center}
                .wr-hire .wr-hero h1{color:#fff;font-size:30px;line-height:1.5;margin:0 0 12px;padding:0}
                .wr-hire .wr-hero p{font-size:15px;color:#c9ced6;max-width:640px;margin:0 auto 20px}
                .wr-hire h2{font-size:20px;margin:32px 0 14px}
                .wr-hire .wr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
                .wr-hire .wr-card{background:#fff;border:1px solid #dcdcde;border-radius:12px;padding:20px;display:flex;flex-direction:column}
                .wr-hire .wr-card.wr-featured{border:2px solid #2271b1}
                .wr-hire .wr-icon{font-size:30px}
                .wr-hire .wr-card h3{margin:10px 0 6px}
                .wr-hire .wr-price{font-size:30px;font-weight:700}
                .wr-hire .wr-card ul{flex:1;list-style:disc;padding-inline-start:18px}
                .wr-hire .wr-card .button{text-align:center}
                .wr-hire .wr-note{color:#646970;margin-top:20px}
            </style>
            <div class="wr-hero">
                <h1><?php esc_html_e('Your whole website, from zero to launch, with Mani', 'webruno-crm'); ?></h1>
                <p><?php esc_html_e('Mani is the AI site manager of Webruno. Tell him about your business and he builds your pages section by section, writes your posts and products step by step, and checks SEO and marketing before anything goes live. You approve every important change.', 'webruno-crm'); ?></p>
                <?php self::button('mani', __('Start with Mani', 'webruno-crm'), 'button-primary button-hero'); ?>
            </div>

            <h2><?php esc_html_e('How Mani builds your site', 'webruno-crm'); ?></h2>
            <div class="wr-grid">
                <?php foreach ($steps as $s) : ?>
                    <div class="wr-card">
                        <span class="wr-icon" aria-hidden="true"><?php echo esc_html($s[0]); ?></span>
                        <h3><?php echo esc_html($s[1]); ?></h3>
                        <p><?php echo esc_html($s[2]); ?></p>
                    </div>
                <?php endforeach; ?>
            </div>

            <h2><?php esc_html_e('More agents for your team (early access)', 'webruno-crm'); ?></h2>
            <div class="wr-grid">
                <?php foreach ($agents as $a) : ?>
                    <div class="wr-card">
                        <span class="wr-icon" aria-hidden="true"><?php echo esc_html($a[0]); ?></span>
                        <h3><?php echo esc_html($a[1]); ?></h3>
                        <p><?php echo esc_html($a[2]); ?></p>
                    </div>
                <?php endforeach; ?>
            </div>

            <h2><?php esc_html_e('Planned monthly plans', 'webruno-crm'); ?></h2>
            <div class="wr-grid">
                <?php foreach ($plans as $p) : ?>
                    <div class="wr-card<?php echo $p[3] ? ' wr-featured' : ''; ?>">
                        <h3><?php echo esc_html($p[1]); ?></h3>
                        <div><span class="wr-price" dir="ltr"><?php echo esc_html($p[2]); ?></span> / <?php esc_html_e('month', 'webruno-crm'); ?></div>
                        <ul>
                            <?php foreach ($p[4] as $feature) : ?>
                                <li><?php echo esc_html($feature); ?></li>
                            <?php endforeach; ?>
                        </ul>
                        <?php if ($p[0] !== 'free') self::button($p[0], $cta, $p[3] ? 'button-primary' : 'button-secondary'); ?>
                    </div>
                <?php endforeach; ?>
            </div>

            <p class="wr-note"><?php esc_html_e('Mani works on websites that run on Webruno: start a new Webruno site, or move your site, and he builds it with you. Your existing WordPress site keeps using the free tools of this plugin. The agent team is an optional external Webruno service in early access: features are being added step by step, not all of them work with WordPress yet, and prices may change. No payment is taken on this page. Everything in this plugin stays free.', 'webruno-crm'); ?></p>
        </div>
        <?php
    }
}
