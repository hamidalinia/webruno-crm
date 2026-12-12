<?php
/**
 * Plugin Name: AI Agents: Support, Webmaster, CRM & Workflow – Webruno
 * Plugin URI: https://webruno.com
 * Description: AI agent for WordPress: free support AI agent and chatbot, webmaster AI agent that builds pages, CRM, workflow automation and more AI agents.
 * Version: 1.8.5
 * Author: Hamid Alinia - idehweb
 * Author URI: https://idehweb.com
 * Text Domain: webruno-crm
 * Requires at least: 5.9
 * Requires PHP: 7.4
 * License: GPLv2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 */

if (!defined('ABSPATH')) exit;

// Two copies of this plugin (for example an old folder left behind) must never both load: that would be a fatal error.
if (defined('WEBRUNO_CRM_VERSION')) {
    add_action('admin_notices', function () {
        echo '<div class="notice notice-warning"><p>' . esc_html__('Webruno CRM is installed twice. Only the first copy is running; deactivate and delete the extra one.', 'webruno-crm') . '</p></div>';
    });
    return;
}

define('WEBRUNO_CRM_VERSION', '1.8.5');
define('WEBRUNO_CRM_DIR', plugin_dir_path(__FILE__));
define('WEBRUNO_CRM_URL', plugin_dir_url(__FILE__));
define('WEBRUNO_CRM_DEFAULT_DOMAIN', 'webruno.com'); // fallback if nothing is configured yet

// Ships a Persian (fa_IR) translation so Persian sites get it before wordpress.org community translations exist.
add_action('init', function () {
    load_plugin_textdomain('webruno-crm', false, dirname(plugin_basename(__FILE__)) . '/languages');
});

require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-region.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-auth.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-dashboard.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-customer-meta.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-admin.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-sync.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-bulk-sync.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-webhook.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-elementor.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-content-api.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-mcp-guide.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-support-agent.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-hire-agents.php';
require_once WEBRUNO_CRM_DIR . 'includes/class-webruno-mani.php';

add_action('plugins_loaded', 'webruno_crm_init');
function webruno_crm_init() {
    Webruno_Auth::init();
    Webruno_Customer_Meta::init();
    Webruno_Admin::init();
    Webruno_Sync::init();
    Webruno_Bulk_Sync::init();
    Webruno_Webhook::init();
    Webruno_Content_API::init();
    Webruno_MCP_Guide::init();
    Webruno_Support_Agent::init();
    Webruno_Hire_Agents::init();
    Webruno_Mani::init();
}

register_deactivation_hook(__FILE__, function () {
    wp_clear_scheduled_hook('webruno_crm_prune_content_tables');
});

// Clean, standard activation/deactivation — no artificial feature gating.
register_activation_hook(__FILE__, function () {
    if (!get_option('webruno_crm_site_id')) {
        add_option('webruno_crm_site_id', wp_generate_uuid4());
    }
});