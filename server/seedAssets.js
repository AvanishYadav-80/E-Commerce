import fs from 'node:fs';
import path from 'node:path';

/**
 * Generates clean studio-style SVG product images in uploads/seed/ so seeded products
 * work 100% offline with crisp visuals.
 */
export function ensureSeedImages(uploadsDir) {
  const seedDir = path.join(uploadsDir, 'seed');
  fs.mkdirSync(seedDir, { recursive: true });

  const specs = [
    {
      file: 'headphones.svg',
      bg1: '#0f172a',
      bg2: '#1e293b',
      accent: '#38bdf8',
      title: 'AUDIO PRO',
      icon: `<path d="M120 220 C120 130, 280 130, 280 220" fill="none" stroke="#e2e8f0" stroke-width="18" stroke-linecap="round"/>
             <rect x="98" y="205" width="42" height="78" rx="18" fill="#38bdf8"/>
             <rect x="260" y="205" width="42" height="78" rx="18" fill="#38bdf8"/>
             <rect x="112" y="218" width="18" height="52" rx="9" fill="#0f172a" opacity="0.45"/>
             <rect x="270" y="218" width="18" height="52" rx="9" fill="#0f172a" opacity="0.45"/>`
    },
    {
      file: 'headphones-alt.svg',
      bg1: '#1e1b4b',
      bg2: '#312e81',
      accent: '#a78bfa',
      title: 'STUDIO CASE',
      icon: `<rect x="115" y="135" width="170" height="145" rx="44" fill="#312e81" stroke="#a78bfa" stroke-width="10"/>
             <line x1="200" y1="135" x2="200" y2="280" stroke="#c4b5fd" stroke-width="4" stroke-dasharray="8 8"/>
             <circle cx="200" cy="208" r="24" fill="#a78bfa" opacity="0.8"/>`
    },
    {
      file: 'keyboard.svg',
      bg1: '#18181b',
      bg2: '#27272a',
      accent: '#f97316',
      title: 'MECH 75%',
      icon: `<rect x="70" y="155" width="260" height="115" rx="14" fill="#3f3f46" stroke="#71717a" stroke-width="4"/>
             <rect x="86" y="172" width="32" height="22" rx="4" fill="#f97316"/>
             <rect x="124" y="172" width="28" height="22" rx="4" fill="#e4e4e7"/>
             <rect x="158" y="172" width="28" height="22" rx="4" fill="#e4e4e7"/>
             <rect x="192" y="172" width="28" height="22" rx="4" fill="#e4e4e7"/>
             <rect x="226" y="172" width="28" height="22" rx="4" fill="#e4e4e7"/>
             <rect x="260" y="172" width="54" height="22" rx="4" fill="#fb923c"/>
             <rect x="86" y="202" width="42" height="22" rx="4" fill="#e4e4e7"/>
             <rect x="134" y="202" width="120" height="22" rx="4" fill="#d4d4d8"/>
             <rect x="260" y="202" width="54" height="22" rx="4" fill="#e4e4e7"/>
             <rect x="124" y="232" width="142" height="20" rx="4" fill="#f4f4f5"/>`
    },
    {
      file: 'watch.svg',
      bg1: '#064e3b',
      bg2: '#0f766e',
      accent: '#34d399',
      title: 'CHRONO S4',
      icon: `<rect x="172" y="96" width="56" height="58" rx="10" fill="#1e293b"/>
             <rect x="172" y="266" width="56" height="58" rx="10" fill="#1e293b"/>
             <rect x="140" y="138" width="120" height="144" rx="34" fill="#0f172a" stroke="#34d399" stroke-width="6"/>
             <circle cx="200" cy="210" r="36" fill="none" stroke="#34d399" stroke-width="6" stroke-dasharray="170 50"/>
             <text x="200" y="218" text-anchor="middle" fill="#ecfdf5" font-family="sans-serif" font-size="20" font-weight="700">10:09</text>`
    },
    {
      file: 'kettle.svg',
      bg1: '#292524',
      bg2: '#44403c',
      accent: '#f59e0b',
      title: 'BREW CRAFT',
      icon: `<path d="M145 148 L255 148 L272 272 L128 272 Z" fill="#fafaf9" rx="10"/>
             <path d="M145 148 L255 148 L244 134 L156 134 Z" fill="#f59e0b"/>
             <path d="M258 174 C298 174, 298 242, 266 242" fill="none" stroke="#d6d3d1" stroke-width="14" stroke-linecap="round"/>
             <path d="M138 228 C104 205, 102 155, 120 135" fill="none" stroke="#e7e5e4" stroke-width="10" stroke-linecap="round"/>
             <rect x="116" y="274" width="168" height="14" rx="7" fill="#1c1917"/>`
    },
    {
      file: 'backpack.svg',
      bg1: '#3f2e21',
      bg2: '#5c4033',
      accent: '#fbbf24',
      title: 'NOMAD PACK',
      icon: `<rect x="128" y="128" width="144" height="168" rx="32" fill="#92400e" stroke="#fbbf24" stroke-width="5"/>
             <path d="M168 128 C168 100, 232 100, 232 128" fill="none" stroke="#d97706" stroke-width="10"/>
             <rect x="148" y="206" width="104" height="66" rx="14" fill="#78350f"/>
             <line x1="168" y1="176" x2="232" y2="176" stroke="#fde68a" stroke-width="6" stroke-linecap="round"/>`
    },
    {
      file: 'sneakers.svg',
      bg1: '#31102f',
      bg2: '#4c1d95',
      accent: '#f472b6',
      title: 'AERO RUN',
      icon: `<path d="M92 238 C100 185, 145 170, 178 148 L225 186 C255 202, 295 205, 310 236 L308 260 L92 260 Z" fill="#f472b6"/>
             <path d="M88 256 L312 256 L306 274 L92 274 Z" fill="#f8fafc"/>
             <line x1="176" y1="166" x2="208" y2="188" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
             <line x1="162" y1="178" x2="194" y2="200" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`
    },
    {
      file: 'lamp.svg',
      bg1: '#172554',
      bg2: '#1e3a8a',
      accent: '#facc15',
      title: 'HALO DESK',
      icon: `<rect x="145" y="276" width="110" height="16" rx="8" fill="#cbd5e1"/>
             <path d="M200 276 L156 184 L232 130" fill="none" stroke="#94a3b8" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
             <ellipse cx="242" cy="134" rx="44" ry="18" transform="rotate(-24 242 134)" fill="#e2e8f0"/>
             <polygon points="215,152 278,136 305,245 185,245" fill="#facc15" opacity="0.22"/>`
    },
    {
      file: 'espresso.svg',
      bg1: '#1c1917',
      bg2: '#334155',
      accent: '#fb7185',
      title: 'BARISTA M1',
      icon: `<rect x="122" y="112" width="156" height="180" rx="18" fill="#e2e8f0"/>
             <rect x="122" y="112" width="156" height="44" rx="14" fill="#0f172a"/>
             <rect x="148" y="176" width="104" height="84" rx="8" fill="#1e293b"/>
             <rect x="176" y="160" width="48" height="22" rx="4" fill="#94a3b8"/>
             <path d="M180 218 L220 218 L214 252 L186 252 Z" fill="#fb7185"/>
             <circle cx="200" cy="134" r="10" fill="#fb7185"/>`
    },
    {
      file: 'milk.svg',
      bg1: '#eff6ff',
      bg2: '#dbeafe',
      accent: '#1d4ed8',
      title: 'FARM FRESH',
      icon: `<path d="M150 130 L250 130 L264 162 L264 282 L136 282 L136 162 Z" fill="#ffffff" stroke="#1d4ed8" stroke-width="6" stroke-linejoin="round"/>
             <path d="M150 130 L164 102 L236 102 L250 130 Z" fill="#3b82f6"/>
             <rect x="150" y="182" width="100" height="62" rx="8" fill="#dbeafe"/>
             <circle cx="200" cy="213" r="18" fill="#1d4ed8"/>
             <path d="M192 213 C192 204, 208 204, 208 213 C208 222, 192 222, 192 213 Z" fill="#fff"/>`
    },
    {
      file: 'avocado.svg',
      bg1: '#ecfdf5',
      bg2: '#d1fae5',
      accent: '#047857',
      title: 'FRESH GREENS',
      icon: `<ellipse cx="200" cy="196" rx="64" ry="84" fill="#065f46"/>
             <ellipse cx="200" cy="200" rx="50" ry="68" fill="#a7f3d0"/>
             <circle cx="200" cy="218" r="24" fill="#92400e"/>
             <circle cx="194" cy="212" r="7" fill="#b45309" opacity="0.6"/>`
    },
    {
      file: 'coffee-pack.svg',
      bg1: '#fef3c7',
      bg2: '#fde68a',
      accent: '#92400e',
      title: 'COLD BREW',
      icon: `<rect x="148" y="114" width="104" height="170" rx="22" fill="#78350f"/>
             <rect x="162" y="100" width="76" height="18" rx="6" fill="#451a03"/>
             <rect x="160" y="156" width="80" height="72" rx="10" fill="#fef3c7"/>
             <circle cx="200" cy="192" r="18" fill="#92400e"/>`
    },
    {
      file: 'snacks.svg',
      bg1: '#fff1f2',
      bg2: '#ffe4e6',
      accent: '#be123c',
      title: 'CRUNCH PACK',
      icon: `<rect x="128" y="116" width="144" height="168" rx="16" fill="#e11d48"/>
             <path d="M128 116 L272 116 L262 134 L138 134 Z" fill="#fb7185"/>
             <path d="M128 284 L272 284 L262 266 L138 266 Z" fill="#fb7185"/>
             <circle cx="200" cy="198" r="42" fill="#fef08a"/>
             <text x="200" y="206" text-anchor="middle" fill="#be123c" font-family="sans-serif" font-size="22" font-weight="800">CRISPS</text>`
    },
    {
      file: 'charger.svg',
      bg1: '#f0fdf4',
      bg2: '#dcfce7',
      accent: '#15803d',
      title: '65W GAN',
      icon: `<rect x="148" y="140" width="104" height="120" rx="18" fill="#1e293b"/>
             <rect x="170" y="106" width="14" height="34" rx="4" fill="#94a3b8"/>
             <rect x="216" y="106" width="14" height="34" rx="4" fill="#94a3b8"/>
             <path d="M206 168 L184 202 L202 202 L194 234 L218 196 L200 196 Z" fill="#4ade80"/>`
    },
    {
      file: 'personal-care.svg',
      bg1: '#f5f3ff',
      bg2: '#ede9fe',
      accent: '#6d28d9',
      title: 'PURE CARE',
      icon: `<rect x="156" y="138" width="88" height="144" rx="20" fill="#7c3aed"/>
             <rect x="184" y="108" width="32" height="30" rx="6" fill="#ddd6fe"/>
             <path d="M180 108 L224 108 L224 98 L194 98" fill="none" stroke="#5b21b6" stroke-width="8" stroke-linecap="round"/>
             <rect x="172" y="176" width="56" height="64" rx="8" fill="#f5f3ff"/>`
    }
  ];

  for (const item of specs) {
    const filePath = path.join(seedDir, item.file);
    if (fs.existsSync(filePath)) continue;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${item.bg1}" />
      <stop offset="100%" stop-color="${item.bg2}" />
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="45%" r="50%">
      <stop offset="0%" stop-color="${item.accent}" stop-opacity="0.28" />
      <stop offset="100%" stop-color="${item.accent}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="400" height="400" fill="url(#g)" />
  <circle cx="200" cy="195" r="160" fill="url(#glow)" />
  ${item.icon}
  <text x="200" y="346" text-anchor="middle" fill="${item.accent}" font-family="Inter, system-ui, sans-serif" font-size="18" font-weight="700" letter-spacing="4">${item.title}</text>
</svg>`;
    fs.writeFileSync(filePath, svg, 'utf8');
  }
}
