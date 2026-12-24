import type { StageId } from './stages.ts';
import balloonSlideImg from '../assets/images/stage_balloon_slide_1797862608056.jpg';
import monsterMansionImg from '../assets/images/stage_monster_mansion_1797862608271.jpg';
import hammersHellImg from '../assets/images/stage_hammers_hell_1797862608434.jpg';
import iceRaceImg from '../assets/images/stage_ice_race_1797862607841.jpg';
import volcanoFireImg from '../assets/images/stage_volcano_fire_1797862608139.jpg';
import heroesTowerImg from '../assets/images/stage_heroes_tower_1797862609758.jpg';
import giantKitchenImg from '../assets/images/stage_giant_kitchen_1797886248833.jpg';
import spaceEscapeImg from '../assets/images/stage_space_escape_1797886249516.jpg';
import squidRedGreenImg from '../assets/images/squid_red_green_thumb_1797950401791.jpg';
import squidCandyImg from '../assets/images/squid_candy_thumb_1797950399732.jpg';
import squidTugWarImg from '../assets/images/squid_tug_war_thumb_1797950401525.jpg';
import squidMarblesImg from '../assets/images/squid_marbles_thumb_1797950413239.jpg';
import squidGlassBridgeImg from '../assets/images/squid_glass_bridge_thumb_1797950403776.jpg';
import squidFinalImg from '../assets/images/squid_final_thumb_1797950400782.jpg';
import cannonArenaImg from '../assets/images/cannon_arena_thumb_1797955776223.jpg';
import memoryColorsImg from '../assets/images/memory_colors_thumb_1797955774686.jpg';
import buttonOrderImg from '../assets/images/button_order_thumb_1797955774465.jpg';
import targetAimImg from '../assets/images/target_aim_thumb_1797955776446.jpg';
import coopRelayImg from '../assets/images/coop_relay_thumb_1797955775324.jpg';
import giantChaosImg from '../assets/images/giant_chaos_thumb_1797960110052.jpg';
import dpbBridgesImg from '../assets/images/dpb_bridges_thumb_1798129007002.jpg';
import dpbBarriersImg from '../assets/images/dpb_barriers_thumb_1798128879733.jpg';
import dpbSnowballsImg from '../assets/images/dpb_snowballs_thumb_1798128879851.jpg';
import dpbLogsImg from '../assets/images/dpb_logs_thumb_1798128882102.jpg';
import dpbWindImg from '../assets/images/dpb_wind_thumb_1798129047889.jpg';
import dpbCannonsImg from '../assets/images/dpb_cannons_thumb_1798129312711.jpg';
import dpbFinalImg from '../assets/images/dpb_final_thumb_1798129050720.jpg';

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

/** Unique 3D-cartoon styled vector art for the 4 stages beyond the 6-image generation batch. */
const FALLING_PATH_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2e1065"/><stop offset="55%" stop-color="#7c2d12"/><stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
    <linearGradient id="tileGold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
    <linearGradient id="tileRed" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fb7185"/><stop offset="100%" stop-color="#be123c"/>
    </linearGradient>
    <linearGradient id="tileSide" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#5b21b6"/><stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#sky)"/>
  <circle cx="515" cy="92" r="56" fill="#fde68a" opacity="0.85"/>
  <path d="M0 245 Q120 190 250 230 T520 205 L640 235 L640 360 L0 360 Z" fill="#1e1b4b" opacity="0.55"/>
  <g transform="translate(80,255)">
    <polygon points="0,0 92,-12 108,16 14,32" fill="url(#tileGold)" stroke="#0b1633" stroke-width="4"/>
    <polygon points="14,32 108,16 108,38 14,54" fill="url(#tileSide)" stroke="#0b1633" stroke-width="3"/>
  </g>
  <g transform="translate(215,222) rotate(-7)">
    <polygon points="0,0 88,-10 104,16 12,30" fill="url(#tileRed)" stroke="#0b1633" stroke-width="4"/>
    <polygon points="12,30 104,16 104,36 12,50" fill="#4c0519" stroke="#0b1633" stroke-width="3"/>
    <path d="M32,4 L54,18 M62,0 L48,22" stroke="#fef3c7" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g transform="translate(362,196) rotate(14)">
    <polygon points="0,0 84,-8 96,15 10,25" fill="url(#tileGold)" stroke="#0b1633" stroke-width="4" opacity="0.92"/>
    <polygon points="10,25 96,15 96,35 10,45" fill="url(#tileSide)" stroke="#0b1633" stroke-width="3"/>
  </g>
  <g transform="translate(495,248) rotate(32)" opacity="0.72">
    <polygon points="0,0 74,-8 86,14 10,24" fill="url(#tileRed)" stroke="#0b1633" stroke-width="3"/>
  </g>
  <g transform="translate(175,180) rotate(-12)">
    <polygon points="0,0 70,-8 80,10 8,20" fill="#a78bfa" stroke="#0b1633" stroke-width="3"/>
  </g>
  <g transform="translate(300,152)">
    <polygon points="0,0 68,-6 78,10 8,18" fill="url(#tileGold)" stroke="#0b1633" stroke-width="3"/>
  </g>
  <g transform="translate(425,134)">
    <polygon points="0,0 60,-6 68,8 6,16" fill="#34d399" stroke="#0b1633" stroke-width="3"/>
  </g>
  <!-- Jumping Hero -->
  <g transform="translate(268,128)">
    <ellipse cx="22" cy="88" rx="18" ry="6" fill="#0b1633" opacity="0.35"/>
    <path d="M12,48 L3,66 M32,48 L43,64" stroke="#1e40af" stroke-width="10" stroke-linecap="round"/>
    <rect x="6" y="20" width="32" height="34" rx="14" fill="#ea580c" stroke="#0b1633" stroke-width="4"/>
    <circle cx="22" cy="10" r="17" fill="#1e40af" stroke="#0b1633" stroke-width="4"/>
    <ellipse cx="26" cy="10" rx="8" ry="6" fill="#fef3c7"/>
    <circle cx="28" cy="10" r="2.6" fill="#0b1633"/>
    <path d="M8,32 L-8,18 M36,30 L52,14" stroke="#f59e0b" stroke-width="8" stroke-linecap="round"/>
  </g>
  <!-- Falling Dust & Sparkles -->
  <circle cx="255" cy="285" r="8" fill="#fef08a" opacity="0.8"/>
  <circle cx="408" cy="268" r="11" fill="#fb7185" opacity="0.7"/>
  <circle cx="430" cy="292" r="6" fill="#fef08a" opacity="0.7"/>
  <circle cx="150" cy="80" r="5" fill="#fff" opacity="0.6"/>
  <circle cx="370" cy="60" r="4" fill="#fff" opacity="0.5"/>
</svg>
`);

const CRAZY_VORTEX_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="vsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f172a"/><stop offset="55%" stop-color="#1e3a8a"/><stop offset="100%" stop-color="#10b981"/>
    </linearGradient>
    <radialGradient id="disc" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#34d399"/><stop offset="50%" stop-color="#0284c7"/><stop offset="100%" stop-color="#1e1b4b"/>
    </radialGradient>
  </defs>
  <rect width="640" height="360" fill="url(#vsky)"/>
  <!-- Swirling wind streams -->
  <path d="M40,95 Q210,45 430,105 T620,85" fill="none" stroke="#67e8f9" stroke-width="6" stroke-linecap="round" opacity="0.6"/>
  <path d="M10,145 Q190,115 390,155 T630,130" fill="none" stroke="#a7f3d0" stroke-width="4" stroke-linecap="round" opacity="0.55"/>
  <!-- Giant Turntable Discs -->
  <g transform="translate(320,252)">
    <ellipse cx="0" cy="22" rx="188" ry="62" fill="#0f172a" stroke="#0b1633" stroke-width="5"/>
    <ellipse cx="0" cy="0" rx="188" ry="62" fill="url(#disc)" stroke="#fde047" stroke-width="6"/>
    <ellipse cx="0" cy="0" rx="126" ry="40" fill="none" stroke="#ffffff" stroke-width="4" stroke-dasharray="28 18" opacity="0.7"/>
    <ellipse cx="0" cy="0" rx="64" ry="20" fill="#4c1d95" stroke="#34d399" stroke-width="4"/>
    <!-- Spinning sweeper arm -->
    <line x1="-156" y1="-16" x2="156" y2="16" stroke="#f97316" stroke-width="18" stroke-linecap="round"/>
    <line x1="-156" y1="-16" x2="156" y2="16" stroke="#fde047" stroke-width="6" stroke-linecap="round" stroke-dasharray="22 20"/>
    <circle cx="0" cy="0" r="20" fill="#ea580c" stroke="#0b1633" stroke-width="4"/>
  </g>
  <!-- Left Wind Fan Tower -->
  <g transform="translate(76,162)">
    <rect x="-18" y="34" width="36" height="125" rx="8" fill="#1e293b" stroke="#0b1633" stroke-width="4"/>
    <circle cx="0" cy="0" r="56" fill="#0e7490" stroke="#fde047" stroke-width="6"/>
    <g fill="#e0f2fe" stroke="#0b1633" stroke-width="3">
      <ellipse cx="0" cy="-26" rx="12" ry="24"/>
      <ellipse cx="24" cy="14" rx="12" ry="24" transform="rotate(120 24 14)"/>
      <ellipse cx="-24" cy="14" rx="12" ry="24" transform="rotate(240 -24 14)"/>
    </g>
    <circle cx="0" cy="0" r="12" fill="#f59e0b" stroke="#0b1633" stroke-width="3"/>
  </g>
  <!-- Right Wind Fan Tower -->
  <g transform="translate(564,174) scale(0.86)">
    <rect x="-18" y="34" width="36" height="125" rx="8" fill="#1e293b" stroke="#0b1633" stroke-width="4"/>
    <circle cx="0" cy="0" r="56" fill="#4c1d95" stroke="#34d399" stroke-width="6"/>
    <g fill="#cffafe" stroke="#0b1633" stroke-width="3">
      <ellipse cx="0" cy="-26" rx="12" ry="24"/>
      <ellipse cx="24" cy="14" rx="12" ry="24" transform="rotate(120 24 14)"/>
      <ellipse cx="-24" cy="14" rx="12" ry="24" transform="rotate(240 -24 14)"/>
    </g>
    <circle cx="0" cy="0" r="12" fill="#f97316" stroke="#0b1633" stroke-width="3"/>
  </g>
  <!-- Hero dashing across -->
  <g transform="translate(298,136)">
    <rect x="6" y="20" width="30" height="32" rx="13" fill="#059669" stroke="#0b1633" stroke-width="4"/>
    <circle cx="21" cy="10" r="16" fill="#5b21b6" stroke="#0b1633" stroke-width="4"/>
    <ellipse cx="25" cy="10" rx="7" ry="5" fill="#fff"/>
    <path d="M12,52 L0,70 M30,52 L42,68" stroke="#059669" stroke-width="9" stroke-linecap="round"/>
  </g>
</svg>
`);

const MIRROR_TEAM_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="msky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#071739"/><stop offset="65%" stop-color="#1e3a8a"/><stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e0f2fe"/><stop offset="45%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#msky)"/>
  <!-- Split Arena Lanes -->
  <polygon points="0,360 120,175 310,175 310,360" fill="#0c4a6e" stroke="#38bdf8" stroke-width="4"/>
  <polygon points="330,360 330,175 520,175 640,360" fill="#4c0519" stroke="#fb7185" stroke-width="4"/>
  <!-- Team A Mirror -->
  <g transform="translate(88,162) rotate(-5)">
    <rect x="20" y="0" width="144" height="28" rx="10" fill="url(#glass)" stroke="#e0f2fe" stroke-width="5"/>
    <path d="M40,4 L68,24 M112,4 L132,24" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.8"/>
    <circle cx="14" cy="40" r="15" fill="#0284c7" stroke="#0b1633" stroke-width="4"/>
    <rect x="2" y="54" width="24" height="34" rx="10" fill="#f59e0b" stroke="#0b1633" stroke-width="3"/>
    <circle cx="170" cy="40" r="15" fill="#0284c7" stroke="#0b1633" stroke-width="4"/>
    <rect x="158" y="54" width="24" height="34" rx="10" fill="#f59e0b" stroke="#0b1633" stroke-width="3"/>
  </g>
  <!-- Team B Mirror -->
  <g transform="translate(368,166) rotate(5)">
    <rect x="20" y="0" width="144" height="28" rx="10" fill="#fda4af" stroke="#ffe4e6" stroke-width="5"/>
    <path d="M42,4 L70,24 M110,4 L134,24" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.8"/>
    <circle cx="14" cy="40" r="15" fill="#d92652" stroke="#0b1633" stroke-width="4"/>
    <rect x="2" y="54" width="24" height="34" rx="10" fill="#fde047" stroke="#0b1633" stroke-width="3"/>
    <circle cx="170" cy="40" r="15" fill="#d92652" stroke="#0b1633" stroke-width="4"/>
    <rect x="158" y="54" width="24" height="34" rx="10" fill="#fde047" stroke="#0b1633" stroke-width="3"/>
  </g>
  <!-- Center Divider Beacon -->
  <line x1="320" y1="70" x2="320" y2="360" stroke="#fde047" stroke-width="4" stroke-dasharray="14 10" opacity="0.7"/>
  <circle cx="320" cy="86" r="24" fill="#0b1633" stroke="#fde047" stroke-width="4"/>
  <path d="M312,86 L328,86 M320,78 L320,94" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
  <!-- Spotlights -->
  <polygon points="150,0 110,190 250,190" fill="#38bdf8" opacity="0.14"/>
  <polygon points="490,0 390,190 530,190" fill="#fb7185" opacity="0.14"/>
</svg>
`);

const CHAIN_TEAM_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="csky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1a0c10"/><stop offset="60%" stop-color="#7c2d12"/><stop offset="100%" stop-color="#ea580c"/>
    </linearGradient>
    <linearGradient id="lava" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#dc2626"/><stop offset="50%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#ea580c"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#csky)"/>
  <!-- Molten Lava River -->
  <rect x="0" y="255" width="640" height="105" fill="url(#lava)"/>
  <path d="M0,278 Q100,262 210,280 T440,275 T640,284" fill="none" stroke="#fef08a" stroke-width="6" opacity="0.65"/>
  <!-- Floating Basalt Stepping Platforms -->
  <polygon points="56,210 184,210 198,244 42,244" fill="#292524" stroke="#f97316" stroke-width="4"/>
  <polygon points="246,192 394,192 406,226 234,226" fill="#292524" stroke="#f97316" stroke-width="4"/>
  <polygon points="456,210 584,210 598,244 442,244" fill="#292524" stroke="#f97316" stroke-width="4"/>
  <!-- Heavy Glowing Iron Chain connecting 5 heroes -->
  <path d="M98,176 Q170,224 232,190 Q282,162 320,162 Q370,192 426,174 Q482,154 532,178" fill="none" stroke="#0b1633" stroke-width="14" stroke-linecap="round"/>
  <path d="M98,176 Q170,224 232,190 Q282,162 320,162 Q370,192 426,174 Q482,154 532,178" fill="none" stroke="#cbd5e1" stroke-width="7" stroke-dasharray="16 10" stroke-linecap="round"/>
  <!-- 5 Linked Heroes -->
  <g stroke="#0b1633" stroke-width="3.5">
    <rect x="82" y="156" width="28" height="36" rx="12" fill="#1e40af"/><circle cx="96" cy="144" r="14" fill="#f59e0b"/>
    <rect x="218" y="166" width="28" height="36" rx="12" fill="#059669"/><circle cx="232" cy="154" r="14" fill="#fde047"/>
    <rect x="306" y="138" width="28" height="36" rx="12" fill="#d92652"/><circle cx="320" cy="126" r="14" fill="#fb7185"/>
    <rect x="412" y="152" width="28" height="36" rx="12" fill="#7c3aed"/><circle cx="426" cy="140" r="14" fill="#c4b5fd"/>
    <rect x="518" y="158" width="28" height="36" rx="12" fill="#ea580c"/><circle cx="532" cy="146" r="14" fill="#fed7aa"/>
  </g>
  <!-- Embers -->
  <circle cx="150" cy="95" r="5" fill="#fde047" opacity="0.8"/>
  <circle cx="378" cy="74" r="6" fill="#fb923c" opacity="0.85"/>
  <circle cx="496" cy="108" r="4" fill="#fde047" opacity="0.7"/>
  <circle cx="270" cy="102" r="4" fill="#fb923c" opacity="0.75"/>
</svg>
`);

const TEAM_WAR_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="twsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f172a"/><stop offset="55%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#twsky)"/>
  <polygon points="40,260 600,260 640,360 0,360" fill="#1e293b" stroke="#0b1633" stroke-width="4"/>
  <ellipse cx="320" cy="272" rx="145" ry="44" fill="#facc15" opacity="0.28"/>
  <ellipse cx="320" cy="272" rx="135" ry="38" fill="none" stroke="#facc15" stroke-width="10"/>
  <rect x="312" y="88" width="16" height="175" rx="8" fill="#fde047" stroke="#0b1633" stroke-width="3"/>
  <circle cx="320" cy="82" r="22" fill="#facc15" stroke="#0b1633" stroke-width="4"/>
  <rect x="75" y="135" width="46" height="125" rx="6" fill="#2563eb" stroke="#0b1633" stroke-width="4"/>
  <polygon points="62,135 98,75 134,135" fill="#60a5fa" stroke="#0b1633" stroke-width="4"/>
  <rect x="519" y="135" width="46" height="125" rx="6" fill="#f97316" stroke="#0b1633" stroke-width="4"/>
  <polygon points="506,135 542,75 578,135" fill="#fb923c" stroke="#0b1633" stroke-width="4"/>
  <g stroke="#0b1633" stroke-width="4">
    <rect x="200" y="210" width="38" height="44" rx="15" fill="#2563eb"/><circle cx="219" cy="196" r="18" fill="#60a5fa"/>
    <rect x="402" y="210" width="38" height="44" rx="15" fill="#f97316"/><circle cx="421" cy="196" r="18" fill="#fdba74"/>
  </g>
</svg>
`);

const FLOOR_IS_LAVA_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="flsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#450a0a"/><stop offset="60%" stop-color="#b91c1c"/><stop offset="100%" stop-color="#f97316"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#flsky)"/>
  <polygon points="60,210 130,68 205,210" fill="#292524"/>
  <polygon points="440,220 518,74 590,220" fill="#292524"/>
  <rect x="0" y="266" width="640" height="94" fill="#ea580c"/>
  <path d="M0,282 Q120,260 240,285 T480,275 T640,288" fill="none" stroke="#fef08a" stroke-width="8"/>
  <polygon points="240,175 400,175 415,210 225,210" fill="#44403c" stroke="#f59e0b" stroke-width="5"/>
  <polygon points="95,218 205,218 215,244 85,244" fill="#57534e" stroke="#fb923c" stroke-width="4"/>
  <polygon points="435,218 545,218 555,244 425,244" fill="#57534e" stroke="#fb923c" stroke-width="4"/>
  <g stroke="#0b1633" stroke-width="4" transform="translate(298,108)">
    <rect x="2" y="24" width="38" height="40" rx="14" fill="#facc15"/><circle cx="21" cy="12" r="17" fill="#38bdf8"/>
  </g>
</svg>
`);

const MONSTER_HIDE_SEEK_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="hssky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f172a"/><stop offset="60%" stop-color="#312e81"/><stop offset="100%" stop-color="#4c1d95"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#hssky)"/>
  <circle cx="510" cy="80" r="40" fill="#fef3c7" opacity="0.9"/>
  <rect x="0" y="245" width="640" height="115" fill="#14532d"/>
  <rect x="65" y="148" width="128" height="106" rx="8" fill="#fef3c7" stroke="#0b1633" stroke-width="4"/>
  <polygon points="50,152 129,88 208,152" fill="#7c3aed" stroke="#0b1633" stroke-width="4"/>
  <rect x="108" y="178" width="32" height="28" rx="4" fill="#fbbf24"/>
  <rect x="448" y="154" width="128" height="100" rx="8" fill="#fde68a" stroke="#0b1633" stroke-width="4"/>
  <polygon points="434,158 512,96 590,158" fill="#ec4899" stroke="#0b1633" stroke-width="4"/>
  <ellipse cx="295" cy="274" rx="52" ry="18" fill="none" stroke="#d946ef" stroke-width="6"/>
  <circle cx="295" cy="212" r="44" fill="#7e22ce" stroke="#0b1633" stroke-width="5"/>
  <circle cx="279" cy="202" r="9" fill="#fef08a"/><circle cx="311" cy="202" r="9" fill="#fef08a"/>
  <circle cx="279" cy="202" r="4" fill="#0b1633"/><circle cx="311" cy="202" r="4" fill="#0b1633"/>
  <ellipse cx="420" cy="282" rx="34" ry="10" fill="none" stroke="#34d399" stroke-width="5"/>
  <circle cx="420" cy="252" r="18" fill="#10b981" stroke="#0b1633" stroke-width="3.5"/>
</svg>
`);

const HOT_BOMB_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="hbsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f172a"/><stop offset="65%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#831843"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#hbsky)"/>
  <ellipse cx="320" cy="282" rx="260" ry="62" fill="#1e1b4b" stroke="#22d3ee" stroke-width="6"/>
  <ellipse cx="320" cy="282" rx="140" ry="34" fill="none" stroke="#ec4899" stroke-width="6"/>
  <circle cx="320" cy="148" r="68" fill="#0f172a" stroke="#ef4444" stroke-width="8"/>
  <rect x="302" y="64" width="36" height="24" rx="6" fill="#475569" stroke="#0b1633" stroke-width="4"/>
  <path d="M320,64 Q352,28 386,52" fill="none" stroke="#fde047" stroke-width="7" stroke-linecap="round"/>
  <polygon points="386,28 396,46 416,52 396,58 386,78 376,58 356,52 376,46" fill="#fef08a"/>
  <text x="320" y="164" text-anchor="middle" fill="#fef08a" font-size="44" font-weight="900" font-family="sans-serif">05</text>
  <g stroke="#0b1633" stroke-width="4">
    <rect x="135" y="218" width="34" height="40" rx="14" fill="#22d3ee"/><circle cx="152" cy="204" r="16" fill="#38bdf8"/>
    <rect x="472" y="218" width="34" height="40" rx="14" fill="#facc15"/><circle cx="489" cy="204" r="16" fill="#fde047"/>
  </g>
</svg>
`);

const TREASURE_HUNT_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="thsky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0284c7"/><stop offset="65%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#bae6fd"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#thsky)"/>
  <rect x="0" y="232" width="640" height="128" fill="#06b6d4"/>
  <ellipse cx="320" cy="264" rx="255" ry="70" fill="#fcd34d" stroke="#d97706" stroke-width="5"/>
  <rect x="92" y="112" width="22" height="145" rx="8" fill="#92400e"/>
  <ellipse cx="104" cy="106" rx="56" ry="22" fill="#22c55e"/>
  <rect x="520" y="122" width="20" height="130" rx="8" fill="#92400e"/>
  <ellipse cx="530" cy="116" rx="52" ry="20" fill="#22c55e"/>
  <!-- Golden Chest -->
  <g transform="translate(245,176)">
    <rect x="0" y="34" width="150" height="82" rx="12" fill="#b45309" stroke="#0b1633" stroke-width="5"/>
    <rect x="-8" y="0" width="166" height="44" rx="14" fill="#f59e0b" stroke="#0b1633" stroke-width="5"/>
    <rect x="58" y="26" width="34" height="34" rx="6" fill="#fef08a" stroke="#0b1633" stroke-width="4"/>
  </g>
  <polygon points="186,188 206,154 226,188 206,222" fill="#f43f5e" stroke="#0b1633" stroke-width="4"/>
  <circle cx="445" cy="212" r="22" fill="#facc15" stroke="#0b1633" stroke-width="4"/>
</svg>
`);

const GIANT_SOCCER_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="gssky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f172a"/><stop offset="55%" stop-color="#1e3a8a"/><stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#gssky)"/>
  <rect x="0" y="200" width="640" height="160" fill="#16a34a"/>
  <rect x="0" y="242" width="640" height="44" fill="#15803d"/>
  <rect x="0" y="328" width="640" height="32" fill="#15803d"/>
  <line x1="0" y1="262" x2="640" y2="262" stroke="#ffffff" stroke-width="5"/>
  <ellipse cx="320" cy="262" rx="95" ry="30" fill="none" stroke="#ffffff" stroke-width="5"/>
  <!-- Giant Soccer Ball -->
  <circle cx="320" cy="186" r="76" fill="#ffffff" stroke="#0b1633" stroke-width="6"/>
  <polygon points="320,142 350,164 338,198 302,198 290,164" fill="#0f172a"/>
  <polygon points="248,186 278,176 286,214 256,226" fill="#0f172a"/>
  <polygon points="392,186 362,176 354,214 384,226" fill="#0f172a"/>
  <!-- Teams -->
  <g stroke="#0b1633" stroke-width="4">
    <rect x="132" y="220" width="38" height="44" rx="14" fill="#2563eb"/><circle cx="151" cy="206" r="17" fill="#60a5fa"/>
    <rect x="470" y="220" width="38" height="44" rx="14" fill="#f97316"/><circle cx="489" cy="206" r="17" fill="#fdba74"/>
  </g>
</svg>
`);

const SQUID_DORM_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs><linearGradient id="sqd" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs>
  <rect width="640" height="360" fill="url(#sqd)"/>
  <rect x="0" y="250" width="640" height="110" fill="#0f766e" opacity="0.35"/>
  <rect x="260" y="130" width="120" height="150" rx="10" fill="#334155" stroke="#ec4899" stroke-width="6"/>
  <circle cx="320" cy="82" r="46" fill="rgba(254,243,199,0.22)" stroke="#facc15" stroke-width="5"/>
  <polygon points="320,52 344,82 320,112 296,82" fill="#facc15"/>
  <rect x="44" y="120" width="84" height="145" rx="6" fill="#1e293b" stroke="#14b8a6" stroke-width="4"/>
  <rect x="512" y="120" width="84" height="145" rx="6" fill="#1e293b" stroke="#ec4899" stroke-width="4"/>
  <circle cx="205" cy="210" r="24" fill="#e11d74"/><circle cx="205" cy="210" r="14" fill="#0f172a"/><rect x="197" y="202" width="16" height="16" fill="none" stroke="#fff" stroke-width="3"/>
  <circle cx="435" cy="210" r="24" fill="#e11d74"/><circle cx="435" cy="210" r="14" fill="#0f172a"/><polygon points="435,200 445,217 425,217" fill="none" stroke="#fff" stroke-width="3"/>
</svg>
`);

const SQUID_RED_GREEN_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs><linearGradient id="sqrg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="55%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#d4a373"/></linearGradient></defs>
  <rect width="640" height="360" fill="url(#sqrg)"/>
  <rect x="0" y="210" width="640" height="150" fill="#d4a373"/>
  <rect x="0" y="218" width="640" height="12" fill="#10b981"/>
  <circle cx="320" cy="112" r="40" fill="#fde68a" stroke="#0f172a" stroke-width="5"/>
  <polygon points="282,216 320,148 358,216" fill="#ea580c" stroke="#0f172a" stroke-width="5"/>
  <circle cx="306" cy="110" r="7" fill="#10b981"/><circle cx="334" cy="110" r="7" fill="#10b981"/>
  <circle cx="150" cy="70" r="24" fill="#ef4444" stroke="#0f172a" stroke-width="4"/>
  <circle cx="490" cy="70" r="24" fill="#10b981" stroke="#0f172a" stroke-width="4"/>
  <rect x="210" y="268" width="28" height="44" rx="10" fill="#14b8a6" stroke="#0f172a" stroke-width="4"/>
  <rect x="396" y="256" width="28" height="44" rx="10" fill="#ec4899" stroke="#0f172a" stroke-width="4"/>
</svg>
`);

const SQUID_CANDY_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <rect width="640" height="360" fill="#1e293b"/>
  <circle cx="320" cy="180" r="126" fill="#d97706" stroke="#fef3c7" stroke-width="8"/>
  <circle cx="145" cy="180" r="56" fill="none" stroke="#14b8a6" stroke-width="10"/>
  <polygon points="320,104 390,224 250,224" fill="none" stroke="#fef08a" stroke-width="10"/>
  <polygon points="495,120 510,162 554,162 518,188 532,232 495,206 458,232 472,188 436,162 480,162" fill="none" stroke="#ec4899" stroke-width="7"/>
</svg>
`);

const SQUID_TUG_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <rect width="640" height="360" fill="#0f172a"/>
  <rect x="20" y="185" width="205" height="175" fill="#10b981"/>
  <rect x="415" y="185" width="205" height="175" fill="#ec4899"/>
  <line x1="20" y1="158" x2="620" y2="158" stroke="#d97706" stroke-width="18" stroke-linecap="round"/>
  <rect x="308" y="158" width="24" height="58" fill="#facc15"/>
  <circle cx="120" cy="140" r="22" fill="#f8fafc"/><circle cx="520" cy="140" r="22" fill="#f8fafc"/>
</svg>
`);

const SQUID_MARBLES_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <defs><linearGradient id="sqmb" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7c2d12"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs>
  <rect width="640" height="360" fill="url(#sqmb)"/>
  <ellipse cx="320" cy="252" rx="190" ry="62" fill="#78350f" stroke="#fde68a" stroke-width="6"/>
  <circle cx="245" cy="196" r="46" fill="#38bdf8" stroke="#e0f2fe" stroke-width="5"/>
  <circle cx="332" cy="212" r="40" fill="#ec4899" stroke="#fce7f3" stroke-width="5"/>
  <circle cx="404" cy="186" r="36" fill="#facc15" stroke="#fef9c3" stroke-width="5"/>
  <circle cx="232" cy="182" r="10" fill="#ffffff" opacity="0.8"/>
</svg>
`);

const SQUID_BRIDGE_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <rect width="640" height="360" fill="#090d24"/>
  <line x1="150" y1="360" x2="265" y2="60" stroke="#ec4899" stroke-width="10"/>
  <line x1="490" y1="360" x2="375" y2="60" stroke="#22d3ee" stroke-width="10"/>
  <polygon points="180,295 305,295 305,248 205,248" fill="rgba(186,230,253,0.45)" stroke="#22d3ee" stroke-width="4"/>
  <polygon points="335,295 460,295 435,248 335,248" fill="rgba(244,114,182,0.28)" stroke="#ec4899" stroke-width="4"/>
  <polygon points="212,232 308,232 308,190 232,190" fill="rgba(186,230,253,0.52)" stroke="#22d3ee" stroke-width="4"/>
  <polygon points="332,232 428,232 408,190 332,190" fill="rgba(186,230,253,0.52)" stroke="#ec4899" stroke-width="4"/>
  <polygon points="242,174 308,174 308,136 258,136" fill="rgba(186,230,253,0.52)" stroke="#facc15" stroke-width="4"/>
</svg>
`);

const SQUID_FINAL_ART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
  <rect width="640" height="360" fill="#090d24"/>
  <circle cx="320" cy="182" r="134" fill="none" stroke="#14b8a6" stroke-width="10"/>
  <polygon points="320,58 432,254 208,254" fill="none" stroke="#ec4899" stroke-width="10"/>
  <rect x="256" y="138" width="128" height="128" fill="rgba(250,204,21,0.12)" stroke="#facc15" stroke-width="8"/>
  <circle cx="320" cy="202" r="24" fill="#facc15"/>
</svg>
`);

export const STAGE_ART_MAP: Record<StageId, string> = {
  hammers_hell: hammersHellImg,
  falling_path: FALLING_PATH_ART,
  crazy_vortex: CRAZY_VORTEX_ART,
  ice_race: iceRaceImg,
  volcano_fire: volcanoFireImg,
  heroes_tower: heroesTowerImg,
  mirror_team: MIRROR_TEAM_ART,
  chain_team: CHAIN_TEAM_ART,
  balloon_slide: balloonSlideImg,
  monster_mansion: monsterMansionImg,
  giant_kitchen: giantKitchenImg,
  space_escape: spaceEscapeImg,
  team_war: TEAM_WAR_ART,
  floor_is_lava: FLOOR_IS_LAVA_ART,
  monster_hide_seek: MONSTER_HIDE_SEEK_ART,
  hot_bomb: HOT_BOMB_ART,
  treasure_hunt: TREASURE_HUNT_ART,
  giant_soccer: GIANT_SOCCER_ART,
  squid_dorm: SQUID_DORM_ART,
  squid_red_green: squidRedGreenImg,
  squid_candy: squidCandyImg,
  squid_tug_war: squidTugWarImg,
  squid_marbles: squidMarblesImg,
  squid_glass_bridge: squidGlassBridgeImg,
  squid_final: squidFinalImg,
  cannon_arena: cannonArenaImg,
  squid_memory: memoryColorsImg,
  squid_buttons: buttonOrderImg,
  squid_aim: targetAimImg,
  squid_coop: coopRelayImg,
  giant_chaos: giantChaosImg,
  dpb_bridges: dpbBridgesImg,
  dpb_barriers: dpbBarriersImg,
  dpb_snowballs: dpbSnowballsImg,
  dpb_logs: dpbLogsImg,
  dpb_wind: dpbWindImg,
  dpb_cannons: dpbCannonsImg,
  dpb_final: dpbFinalImg,
};

export function getStageArt(id: StageId): string {
  return STAGE_ART_MAP[id] ?? hammersHellImg;
}
