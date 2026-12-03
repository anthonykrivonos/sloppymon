// Vercel Web Analytics on a page with no framework (docs/SEO.md): the queue Vercel documents,
// and its script, asked for only where Vercel serves it. On the Wi-Fi address, on localhost
// and in the single file there is no /_vercel path, so nothing is requested and nothing fails.
// No cookie is set and no personal data is sent; the two events of the home page say only that
// the game finished loading and whether a new or a saved game was started.
export const ANALYTICS_HOSTS = ['sloppymon.com', 'www.sloppymon.com'];
/**
 * Where Vercel serves the script once Web Analytics is enabled for the project. The dashboard
 * also offers a path of the project's own that ad blockers do not know; to use it, put it here.
 */
export const ANALYTICS_SCRIPT = '/_vercel/insights/script.js';
const queue = 'window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};';
const loader = `(function(h){if(${JSON.stringify(ANALYTICS_HOSTS)}.indexOf(h)<0&&!/\\.vercel\\.app$/.test(h))return;var s=document.createElement("script");s.defer=true;s.src=${JSON.stringify(ANALYTICS_SCRIPT)};document.head.appendChild(s)})(location.hostname);`;
// Runs after the game's module: watches the loading screen reach its last stage, and the title
// menu for the row that starts a game. It reads nothing else and never touches the game.
const events = `document.addEventListener("DOMContentLoaded",function(){var b=document.getElementById("boot"),sent=0,said=0;function load(){if(sent||!b||b.getAttribute("data-stage")!=="ready")return;sent=1;var s=performance.now()/1e3;va("event",{name:"Game loaded",data:{wait:s<5?"under 5 s":s<10?"5 to 10 s":s<20?"10 to 20 s":"over 20 s"}})}if(b&&window.MutationObserver){new MutationObserver(load).observe(b,{attributes:true,attributeFilter:["data-stage"]});load()}document.addEventListener("click",function(e){var r=e.target&&e.target.closest&&e.target.closest('[data-fu="new"],[data-fu="continue"]');if(!r||said)return;said=1;va("event",{name:"Game started",data:{save:r.getAttribute("data-fu")}})},true)});`;
/** The script elements of every page; the home page adds its two events. */
export const analyticsHead = (home = false) => `<script>${queue}${loader}${home ? events : ''}</script>`;
