=== AI Agents: Support, Webmaster, CRM & Workflow – Webruno ===
Contributors: glboy
Tags: ai-agent, ai-chatbot, support, crm, workflow
Requires at least: 5.9
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.8.5
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

AI agent for WordPress: free support AI agent and chatbot, webmaster AI agent that builds pages, CRM, workflow automation and more AI agents.

== Description ==

Webruno brings a team of AI agents to WordPress. Start with the free WordPress support AI agent and chatbot, then add a webmaster AI agent, other AI agents, a CRM and workflow automation as your WordPress business grows.

= Support AI Agent for WordPress (free) =

The **support AI agent** is a WordPress AI chatbot for your visitors. The chatbot answers from your WordPress pages, posts and products, can check an order, and hands the visitor to a human when needed. This support AI agent runs with your own AI key and needs no Webruno account.

= Webmaster AI Agent: Mani =

**Mani** is a webmaster AI agent for WordPress, inside wp-admin. Ask this AI agent to write pages and posts as drafts, add sections in Gutenberg or Elementor and check SEO. Nothing goes live without your approval. The webmaster AI agent needs a connected Webruno account and AI credit.

= More AI agents for your business =

In your Webruno account you can activate more AI agents for your WordPress site, for example a sales AI agent, an SEO AI agent and a content AI agent. These AI agents are optional paid services.

= CRM and workflow automation for your AI agents =

Keep leads and WooCommerce orders in the **CRM**, with Contact Form 7 and WPForms support. In your Webruno account, build a **workflow** around the CRM, with tasks and sales pipelines (some workflow and CRM features need a paid plan). Your WordPress AI agent, chatbot, CRM and workflow automation work together.

You can also manage your WordPress site from Claude, ChatGPT, Claude Code or Cursor through MCP.

The plugin is free and none of its features are locked; the services that need a paid Webruno plan are listed below.

فارسی: ایجنت هوش مصنوعی برای وردپرس: ایجنت پشتیبان رایگان، ایجنت وب‌مستر (مانی)، ایجنت‌های فروش و سئو، CRM و گردش کار (workflow) وبرانو.

= How the support AI agent works =

* Runs on your own site. You paste your own key for Google Gemini, OpenAI, GapGPT, OpenRouter or any OpenAI-compatible address, so you pay your AI provider directly.
* Switch each provider on or off and choose the primary one. If it fails, the next provider that is switched on answers instead.
* A "Test" button next to each key checks the connection before you save it.
* Answers from your public posts, pages and products and from the business info you write (hours, shipping, returns, prices, tone).
* Checks a WooCommerce order only after the visitor gives the order number and the billing email. Only status, date, items and total are shared.
* Hands people to you: the "Talk to a human" form emails the site admin and creates a lead in your Webruno CRM.
* Protects your bill and your site: a daily message limit, per-visitor rate limits and a clear "AI assistant" notice for visitors.
* Works left to right and right to left. The plugin includes a Persian (fa_IR) translation.

= 2. Smart site management with your own AI assistant (MCP) =

Connect Claude, ChatGPT, Claude Code or Cursor to your site and manage it by chatting: read your posts, pages, media and WooCommerce products and, only if you allow it, create and edit content, products, menus and block-theme header and footer.

* Reading and editing are two separate switches, both off by default.
* New items are always drafts. Publishing, trashing or changing live content needs your confirmation in the chat.
* Before a change the plugin keeps a revision you can restore. Permanent deletion is refused unless you explicitly confirm.
* The AI works with the permissions of the WordPress user who connected the site, never more.

= 3. CRM sync with Webruno =

* Leads from Contact Form 7 and WPForms, and from the Support Agent
* WooCommerce orders (optional), new posts and user registrations (optional)
* A summary of leads, orders and posts in wp-admin and one-click access to the full CRM on webruno.com or webruno.ir
* Status updates back from Webruno through a secure webhook

Everything above is free. A free Webruno account is needed for CRM sync. Managing your site with an AI assistant (MCP) is free for a 14-day trial, after which it needs a paid Webruno plan. Webruno also offers further AI agents (for example for sales, SEO and content) in your Webruno account as optional paid services. Plans and prices are on webruno.com/plans and webruno.ir/plans. Your site and the Support Agent keep working without any of them.

= Set up the Support Agent =

1. Open Webruno CRM > Support Agent.
2. Switch on one or more providers (Gemini, OpenAI, GapGPT, OpenRouter or Custom) and paste a key for each (stored encrypted). Pick the primary one. Set a spending limit in each provider account.
3. Press "Test" next to a key to check that it works.
4. Write your business info, set the daily message limit and switch the agent on.
5. Open your site and ask the chat a question.

= Connect to an AI assistant (MCP) =

After connecting, open Webruno CRM > Connect to AI. That page shows your MCP address (https://panel.webruno.com/customer/mcpCustomer, or panel.webruno.ir for the Iran server) and step-by-step instructions.

1. In Sync Settings, turn on "Reading content". Turn on "Editing posts and pages" only if you want the AI to create or edit content (both are off by default).
2. In Claude: Settings > Connectors > Add custom connector, paste the MCP address, then Connect and sign in to Webruno.
3. In ChatGPT: Settings > Connectors > enable Developer mode, create a connector with the MCP address and OAuth.
4. In Claude Code: run `claude mcp add --transport http webruno <address>`, then /mcp > Authenticate.
5. In Cursor: add {"mcpServers":{"webruno":{"url":"<address>"}}} to .cursor/mcp.json.
6. Ask your AI: "List my Webruno websites".

You stay in control: reading and editing are two separate switches in Webruno CRM > Sync Settings and both are off by default. The AI works with the permissions of the WordPress user who connected the site, never more. Before a change the plugin keeps a revision you can restore.
What the AI can do (only after you switch editing on): create drafts and edit posts, pages, categories and tags, simple and variable WooCommerce products with their variations, navigation menus and the header/footer of block themes. New items are always drafts. Publishing, trashing and changing something that is already live needs a confirmation that the AI asks you for in the chat. Permanent deletion (posts, pages, products, variations, categories, menus) is refused unless the AI sends an explicit confirmation after asking you; trashing stays the recoverable way to remove something.

== Installation ==

1. Install and activate the plugin.
2. Go to Webruno CRM in your admin menu and click "Connect via webruno.com" or "Connect via webruno.ir" (or enter a custom domain/token manually).
3. Approve the connection on Webruno.
4. Configure what to sync under Webruno CRM > Sync Settings.

== Frequently Asked Questions ==

= Is this an AI chatbot for WordPress? =
Yes. The support AI agent is a WordPress chatbot that runs on your own site with your own AI key.

= Does it offer workflow automation for WordPress? =
Yes, in your Webruno account: workflow automation around the CRM leads and orders that your WordPress site sends. Some automation features need a paid plan.

= What is an AI agent for WordPress? =
An AI agent does a job for your site. The support AI agent answers visitors, and the webmaster AI agent prepares pages and posts for your approval.

= Which AI agent is free? =
The support AI agent is free in the plugin and uses your own AI key. The webmaster AI agent and other AI agents use a Webruno account and may need AI credit or a paid plan.

= Can the AI agents work with a CRM and workflow? =
Yes. Leads from the support AI agent go to the Webruno CRM, where you can build a workflow around them.

= Can I add an AI chatbot to WooCommerce for free? =
Yes. The chat widget is free and uses your own AI key, so you pay only your AI provider (if it charges). It answers about your products and can check an order after the visitor gives the order number and billing email.

= Can Claude or ChatGPT edit my WordPress site? =
Yes, through MCP, if you connect a Webruno account and switch editing on. It is free for a 14-day trial, then needs a paid Webruno plan.

= Does the AI work with Elementor? =
The AI assistant can add ready-made sections as drafts in Elementor or in the block editor. Elementor has to be active for the Elementor option.

= Do I need a Webruno account? =
Not for the Support Agent chat: it works with only your own AI key. A free Webruno account is needed for CRM sync, the full CRM panel and MCP site management.

= Who pays for the Support Agent's AI answers? =
You do, directly to the AI provider whose key you paste (Google Gemini, OpenAI, GapGPT, OpenRouter or your custom address). Set a spending limit there, and use the daily message limit in the plugin.

= Can the Support Agent see everything on my site? =
No. It sees only public published posts, pages and products that match the visitor's question, the business info you wrote, and, after the visitor gives the order number and billing email, the status, date, items and total of that one order. It never sees admin data, other orders, addresses or phone numbers.

= Is the plugin available in Persian? =
Yes. A Persian (fa_IR) translation is included, so the Support Agent settings and the chat widget appear in Persian on Persian sites.

= Which AI model should I choose? =
Leave the model empty to use the provider default. A free router such as openrouter/free can be slow or unreliable; for a live shop choose a fixed model. If one provider can be down, switch on a second one: it answers when the primary fails.

= Does the Support Agent need WooCommerce? =
No. Order checks appear only when WooCommerce is active and you switch them on.

= Does this require WooCommerce? =
No. WooCommerce order sync is optional and only activates if WooCommerce is already installed.

= Is the AI feature free? =
The plugin is free. Managing your site with an AI assistant is free for a 14-day trial; after that it needs a paid Webruno plan. Your site keeps working and CRM sync is not affected.

= Can the AI change my site without asking? =
No. Reading and editing are off until you switch them on. New items are drafts, and publishing or changing live content needs a confirmation in the chat. Revisions can be restored, and deleting moves items to the trash unless you explicitly confirm permanent deletion.

= Where does my content go when I use AI? =
The AI app you connect (for example Claude or ChatGPT) talks to the Webruno MCP address. Webruno then asks your site for the content the AI requested, using signed requests, and returns it to that AI app. See External services below.

= Is my API token stored securely? =
Yes, it's encrypted at rest using a site-specific key derived from your WordPress salts.

== External services ==

This plugin connects to your chosen Webruno domain (webruno.com, webruno.ir, or a custom domain you provide) to send site data to your CRM account and to let you open the full CRM panel.

* What is sent: order details (WooCommerce orders, if enabled), form submissions from Contact Form 7 / WPForms (if enabled), published post titles/links/excerpts (if enabled), new user names/emails (if enabled), and — only when you manually click "Start Export" on the Bulk Sync page — your existing published posts and WooCommerce products, sent in batches.
* Why: to deliver that data into your own Webruno CRM account for you to view and act on.
* The plugin also makes a periodic read-only request to fetch a summary count (leads/orders/posts) for display in wp-admin, and opens the full CRM in a new browser tab/window when you click "Open full CRM on Webruno" (no data is exchanged via that link beyond your site ID).
* Support Agent: when you switch it on with your own key, each chat message a visitor types, the recent messages of that chat, your business info and the public site content (and, if the visitor verifies an order, its status, date, items and total) are sent to the AI providers you switched on, in order, until one answers: Google Gemini (terms https://ai.google.dev/gemini-api/terms, privacy https://policies.google.com/privacy), OpenAI (terms https://openai.com/policies/business-terms/, privacy https://openai.com/policies/row-privacy-policy/), GapGPT at api.gapgpt.ir (terms https://gapgpt.app/rules, privacy https://gapgpt.app/privacy), OpenRouter (terms https://openrouter.ai/terms, privacy https://openrouter.ai/privacy) or the custom address you entered, whose terms you are responsible for. Only providers you switched on with a key are contacted. Nothing is sent while the agent is off. The key is stored encrypted on your site.
* AI assistants (MCP): if you switch on "read content" and connect an AI app to your Webruno MCP address, the Webruno server sends signed requests to your site's REST API and passes the requested content (posts, pages, media, categories, WooCommerce products and, if you allow editing, your edits) to the AI app you connected, which is a third-party service under its own terms (for example Anthropic's Claude or OpenAI's ChatGPT). Nothing is exposed while both switches are off. Requests are signed, time-limited and cannot be replayed.
* Mani (AI) page: only when an administrator writes a message there, that message (and the approve / reject / undo buttons the administrator presses) is sent to your Webruno account with your site token, so the Webruno AI can work on your site through the signed content connection above. Nothing is sent otherwise.
* Service: Webruno (webruno.com / webruno.ir), operated by Idehweb. Terms of Service: https://webruno.com/terms — Privacy Policy: https://webruno.com/privacy

== Upgrade Notice ==

= 1.8.5 =
New animated icon and new banner. No functional changes.

== Changelog ==

= 1.8.5 =
* New animated icon and new banner. No functional changes.

Older versions are listed in changelog.txt inside the plugin.
