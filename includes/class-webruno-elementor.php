<?php
/**
 * Webruno_Elementor: turns a plain section description (texts, links, image address) into Elementor data.
 * The layout is decided here; the caller never sends Elementor JSON, so no HTML / code widgets can be injected.
 */
if (!defined('ABSPATH')) exit;

class Webruno_Elementor {
    const SECTIONS  = ['hero', 'features', 'steps', 'text', 'image_text', 'faq', 'cta', 'html'];
    const SNAPSHOTS = '_webruno_elementor_snapshots';
    const DARK      = '#1e1b4b';

    public static function active() { return defined('ELEMENTOR_VERSION'); }

    public static function is_built($id) {
        return get_post_meta($id, '_elementor_edit_mode', true) === 'builder' && self::data($id) !== [];
    }

    public static function data($id) {
        $raw  = get_post_meta($id, '_elementor_data', true);
        $data = is_string($raw) && $raw !== '' ? json_decode($raw, true) : $raw;
        return is_array($data) ? $data : [];
    }

    private static function eid() { return substr(md5(wp_generate_uuid4()), 0, 7); }

    private static function str($a, $k, $max = 600) {
        return isset($a[$k]) && is_scalar($a[$k]) ? mb_substr(sanitize_textarea_field((string) $a[$k]), 0, $max) : '';
    }

    private static function rows($a, $k, $max) {
        return isset($a[$k]) && is_array($a[$k]) ? array_slice(array_values(array_filter($a[$k])), 0, $max) : [];
    }

    private static function url($v) {
        $v = is_string($v) ? trim($v) : '';
        return preg_match('#^(https?://|/|\#|mailto:|tel:)#i', $v) ? esc_url_raw($v) : '';
    }

    private static function widget($type, array $settings) {
        return ['id' => self::eid(), 'elType' => 'widget', 'widgetType' => $type, 'settings' => $settings, 'elements' => []];
    }

    private static function heading($text, $tag, $dark, $align = 'center') {
        $s = ['title' => esc_html($text), 'header_size' => $tag, 'align' => $align];
        if ($dark) $s['title_color'] = '#ffffff';
        return self::widget('heading', $s);
    }

    private static function editor($html, $dark, $align = 'center') {
        $s = ['editor' => $html];
        if ($align !== '') $s['align'] = $align;
        if ($dark) $s['text_color'] = '#e2e8f0';
        return self::widget('text-editor', $s);
    }

    private static function para($text, $dark, $align = 'center') {
        return self::editor('<p>' . esc_html($text) . '</p>', $dark, $align);
    }

    private static function buttons(array $c) {
        $out = [];
        foreach (['button', 'button2'] as $k) {
            $b = isset($c[$k]) && is_array($c[$k]) ? $c[$k] : [];
            $text = self::str($b, 'text', 60);
            $link = self::url(isset($b['link']) ? $b['link'] : '');
            if ($text !== '' && $link !== '') $out[] = self::widget('button', ['text' => $text, 'link' => ['url' => $link], 'align' => 'center']);
        }
        return $out;
    }

    private static function image($src, $alt) {
        return self::widget('image', ['image' => ['url' => $src, 'id' => '', 'alt' => $alt], 'image_size' => 'full']);
    }

    private static function column($size, array $widgets, $inner = false) {
        return ['id' => self::eid(), 'elType' => 'column', 'settings' => ['_column_size' => $size, '_inline_size' => null], 'elements' => $widgets, 'isInner' => $inner];
    }

    private static function section(array $columns, array $settings = [], $inner = false) {
        return ['id' => self::eid(), 'elType' => 'section', 'settings' => $settings, 'elements' => $columns, 'isInner' => $inner];
    }

    /** @return array|WP_Error one top level Elementor section */
    public static function build($name, array $c) {
        if (!in_array($name, self::SECTIONS, true)) return new WP_Error('webruno_bad_request', __('Unknown section type.', 'webruno-crm'), ['status' => 400]);
        $dark  = $name === 'hero' || $name === 'cta';
        $title = self::str($c, 'title', 200);
        $text  = self::str($c, 'text', 2000);
        $w = [];

        if ($name !== 'html') {
            if (self::str($c, 'eyebrow', 100) !== '') $w[] = self::para(self::str($c, 'eyebrow', 100), $dark);
            if ($title !== '' && $name !== 'image_text') $w[] = self::heading($title, 'h2', $dark);
            if ($text !== '' && $name !== 'image_text') $w[] = self::para($text, $dark);
        }

        if ($name === 'features' || $name === 'steps') {
            $cols = [];
            foreach (self::rows($c, 'items', 6) as $i => $item) {
                if (!is_array($item)) continue;
                $head = ($name === 'steps' ? ($i + 1) . '. ' : '') . self::str($item, 'title', 160);
                $cols[] = [self::heading($head, 'h3', false), self::para(self::str($item, 'text', 800), false)];
            }
            $per = count($cols) === 2 || count($cols) === 4 ? 2 : 3;
            foreach (array_chunk($cols, $per) as $row) {
                $size = (int) floor(100 / count($row));
                $w[] = self::section(array_map(function ($widgets) use ($size) { return self::column($size, $widgets, true); }, $row), [], true);
            }
        } elseif ($name === 'text') {
            $paragraphs = self::rows($c, 'paragraphs', 8);
            $html = '';
            foreach ($paragraphs as $p) { if (is_string($p)) $html .= '<p>' . esc_html(mb_substr($p, 0, 2000)) . '</p>'; }
            foreach (self::rows($c, 'links', 6) as $l) {
                if (!is_array($l) || self::url(isset($l['link']) ? $l['link'] : '') === '') continue;
                $html .= '<p><a href="' . esc_url($l['link']) . '">' . esc_html(self::str($l, 'text', 160)) . '</a></p>';
            }
            if ($html !== '') $w[] = self::editor($html, false, '');
        } elseif ($name === 'html') {
            $html = isset($c['html']) && is_string($c['html']) ? wp_kses_post(mb_substr($c['html'], 0, 5000)) : '';
            if ($html !== '') $w[] = self::editor($html, false, '');
        } elseif ($name === 'faq') {
            $tabs = [];
            foreach (self::rows($c, 'items', 8) as $item) {
                if (!is_array($item)) continue;
                $tabs[] = ['_id' => self::eid(), 'tab_title' => self::str($item, 'q', 200), 'tab_content' => '<p>' . esc_html(self::str($item, 'a', 1500)) . '</p>'];
            }
            if ($tabs) $w[] = self::widget('toggle', ['tabs' => $tabs]);
        }

        if ($name === 'image_text') {
            $src = self::url(isset($c['image']) ? $c['image'] : '');
            if ($src !== '' && $title !== '') {
                $copy = array_merge([self::heading($title, 'h2', false, ''), self::para($text, false, '')], self::buttons($c));
                $cols = [self::column(50, [self::image($src, $title)], true), self::column(50, $copy, true)];
                if (!empty($c['reverse'])) $cols = array_reverse($cols);
                $w[] = self::section($cols, [], true);
            }
        } else {
            $w = array_merge($w, self::buttons($c));
            $src = self::url(isset($c['image']) ? $c['image'] : '');
            if ($name === 'hero' && $src !== '') $w[] = self::image($src, $title);
        }

        if (!$w) return new WP_Error('webruno_bad_request', __('This section has no content.', 'webruno-crm'), ['status' => 400]);
        $settings = ['padding' => ['unit' => 'px', 'top' => '64', 'right' => '16', 'bottom' => '64', 'left' => '16', 'isLinked' => false]];
        if ($dark) $settings += ['background_background' => 'classic', 'background_color' => self::DARK];
        return self::section([self::column(100, $w)], $settings);
    }

    /** Plain HTML copy of the data, kept in post_content for search, excerpts and SEO plugins (Elementor does the same). */
    public static function fallback(array $elements) {
        $html = '';
        foreach ($elements as $e) {
            $s = isset($e['settings']) && is_array($e['settings']) ? $e['settings'] : [];
            $type = isset($e['widgetType']) ? $e['widgetType'] : '';
            if ($type === 'heading') {
                $tag = isset($s['header_size']) && preg_match('/^h[1-6]$/', $s['header_size']) ? $s['header_size'] : 'h2';
                $html .= "<{$tag}>" . (isset($s['title']) ? $s['title'] : '') . "</{$tag}>\n";
            } elseif ($type === 'text-editor') {
                $html .= (isset($s['editor']) ? $s['editor'] : '') . "\n";
            } elseif ($type === 'button') {
                $url = isset($s['link']['url']) ? $s['link']['url'] : '';
                $html .= '<p><a href="' . esc_url($url) . '">' . esc_html(isset($s['text']) ? $s['text'] : '') . "</a></p>\n";
            } elseif ($type === 'image') {
                $html .= '<img src="' . esc_url(isset($s['image']['url']) ? $s['image']['url'] : '') . '" alt="' . esc_attr(isset($s['image']['alt']) ? $s['image']['alt'] : '') . "\" />\n";
            } elseif ($type === 'toggle' && !empty($s['tabs'])) {
                foreach ($s['tabs'] as $t) $html .= '<h3>' . esc_html($t['tab_title']) . "</h3>\n" . $t['tab_content'] . "\n";
            }
            if (!empty($e['elements'])) $html .= self::fallback($e['elements']);
        }
        return wp_kses_post($html);
    }

    /** Remembers the current state (last 5) and returns its ID. */
    public static function snapshot($p) {
        $all = get_post_meta($p->ID, self::SNAPSHOTS, true);
        $all = is_array($all) ? $all : [];
        $id  = self::eid();
        $all[] = [
            'id' => $id,
            'data' => (string) get_post_meta($p->ID, '_elementor_data', true),
            'mode' => (string) get_post_meta($p->ID, '_elementor_edit_mode', true),
            'template' => (string) get_post_meta($p->ID, '_wp_page_template', true),
            'content' => $p->post_content,
        ];
        update_post_meta($p->ID, self::SNAPSHOTS, wp_slash(array_slice($all, -5)));
        return $id;
    }

    public static function find_snapshot($post_id, $id) {
        foreach ((array) get_post_meta($post_id, self::SNAPSHOTS, true) as $s) {
            if (is_array($s) && $s['id'] === $id) return $s;
        }
        return null;
    }

    /** Stores data + fallback text. Returns true or WP_Error. */
    public static function store($p, $data, $mode, $template, $content) {
        if ($data === '') {
            delete_post_meta($p->ID, '_elementor_data');
        } else {
            update_post_meta($p->ID, '_elementor_data', wp_slash($data));
        }
        if ($mode === '') {
            delete_post_meta($p->ID, '_elementor_edit_mode');
        } else {
            update_post_meta($p->ID, '_elementor_edit_mode', $mode);
            update_post_meta($p->ID, '_elementor_template_type', $p->post_type === 'page' ? 'wp-page' : 'wp-post');
            if (self::active()) update_post_meta($p->ID, '_elementor_version', ELEMENTOR_VERSION);
        }
        if ($template === '') delete_post_meta($p->ID, '_wp_page_template');
        else update_post_meta($p->ID, '_wp_page_template', $template);
        delete_post_meta($p->ID, '_elementor_css');
        delete_post_meta($p->ID, '_elementor_element_cache');
        $res = wp_update_post(wp_slash(['ID' => $p->ID, 'post_content' => $content]), true);
        return is_wp_error($res) || !$res ? new WP_Error('webruno_error', __('Could not update the item.', 'webruno-crm'), ['status' => 500]) : true;
    }
}
