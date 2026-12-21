import type { StageId } from './stages.ts';
import balloonSlideImg from '../assets/images/stage_balloon_slide_1797862608056.jpg';
import monsterMansionImg from '../assets/images/stage_monster_mansion_1797862608271.jpg';
import hammersHellImg from '../assets/images/stage_hammers_hell_1797862608434.jpg';
import iceRaceImg from '../assets/images/stage_ice_race_1797862607841.jpg';
import volcanoFireImg from '../assets/images/stage_volcano_fire_1797862608139.jpg';
import heroesTowerImg from '../assets/images/stage_heroes_tower_1797862609758.jpg';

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
};

export function getStageArt(id: StageId): string {
  return STAGE_ART_MAP[id] ?? hammersHellImg;
}
