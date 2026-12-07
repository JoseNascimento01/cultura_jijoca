import React from 'react';
import carnaubasUrl from '../assets/carnaubas.svg';

/** Motivo de sol/espiral inspirado na renda e nas dunas (decorativo). */
export function SunMotif({ className = '' }) {
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg className={`sun-motif ${className}`} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
        {rays.map((deg) => (
          <line key={deg} x1="60" y1="8" x2="60" y2="20" transform={`rotate(${deg} 60 60)`} />
        ))}
        <path d="M60 36c13 0 23 10 23 24s-10 22-22 22-19-8-19-18 8-16 17-16 14 6 14 13-5 11-11 11-8-4-8-8" />
      </g>
    </svg>
  );
}

const DUNE_INNER_EDGE =
  'L1440,133 C1375,116 1285,94 1165,92 C1025,90 880,132 740,134 C620,136 535,110 405,106 C280,102 165,116 0,150 Z';

const DUNE_BOTTOM_EDGE =
  'L1440,139 C1375,123 1285,101 1165,99 C1025,97 880,139 740,141 C620,143 535,117 405,113 C280,109 165,123 0,157 Z';

/** Transição completa entre o Hero creme (com carnaúbas) e a foto de fundo da seção seguinte. */
export function DuneHeroTransition({ showPalms = true }) {
  return (
    <div className="dune-hero-transition" aria-hidden="true">
      <svg
        className="dune-hero-transition__cap"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        focusable="false"
      >
        <path d={`M0,0 H1440 ${DUNE_INNER_EDGE}`} fill="#f6ead2" />
      </svg>

      {showPalms && <PalmDune className="dune-hero-transition__palms" />}

      <svg
        className="dune-hero-transition__ribbons"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        focusable="false"
      >
        <path
          d={`M0,100 C140,40 250,18 360,30 C490,44 590,96 720,94 C860,92 1010,34 1150,38 C1270,42 1365,84 1440,112 ${DUNE_INNER_EDGE}`}
          fill="#e5d1a7"
          opacity=".76"
        />
        <path
          d={`M0,122 C150,72 260,52 380,62 C510,73 600,110 730,108 C870,106 1015,52 1155,54 C1275,56 1368,94 1440,118 ${DUNE_INNER_EDGE}`}
          fill="#9aaf83"
          opacity=".92"
        />
        <path
          d={`M0,140 C160,98 270,82 395,88 C525,94 610,122 735,120 C875,118 1020,70 1160,72 C1280,74 1370,104 1440,126 ${DUNE_BOTTOM_EDGE}`}
          fill="#C2E2F0"
        />
      </svg>
    </div>
  );
}

/** Ondas orgânicas (dunas) sobrepostas ao topo da seção de cadastro. */
export function DuneWave({ className = '' }) {
  const bottomEdge =
    'L1440,80 C1370,66 1265,62 1140,82 C945,114 760,116 570,90 C385,64 205,60 0,92 Z';

  return (
    <svg
      className={`dune-wave dune-wave--top ${className}`}
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={`M0,18 C190,-6 370,-2 550,32 C740,68 930,70 1130,30 C1255,6 1365,10 1440,28 ${bottomEdge}`}
        fill="#e5d1a7"
        opacity=".85"
      />
      <path
        d={`M0,44 C195,12 375,16 560,46 C750,78 935,78 1135,42 C1260,20 1368,24 1440,40 ${bottomEdge}`}
        fill="#9aaf83"
        opacity=".94"
      />
      <path
        d={`M0,68 C205,38 385,42 570,68 C760,94 945,92 1140,60 C1265,40 1370,44 1440,58 ${bottomEdge}`}
        fill="#285835"
      />
    </svg>
  );
}

/** Ilustração botânica de carnaúbas no campo (canto inferior esquerdo do banner). */
export function PalmDune({ className = '' }) {
  return (
    <img
      className={`palm-dune ${className}`}
      src={carnaubasUrl}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
    />
  );
}

/** Dunas e coqueiros no canto inferior direito da seção de cadastro. */
export function RegisterEmbroideryCorner({ className = '' }) {
  return (
    <svg
      className={`register-embroidery-corner ${className}`}
      viewBox="0 0 240 150"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* Caule principal em ponto haste */}
      <path
        d="M228 140 C192 118 156 104 114 96 C82 90 54 96 26 112"
        stroke="#1D4B2C"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="6 3"
      />
      <path
        d="M174 112 C164 86 154 64 136 42"
        stroke="#1D4B2C"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="5 3"
      />
      {/* Folhinhas em ponto cheio verde-musgo */}
      <g fill="#2F5D3A" stroke="#1D4B2C" strokeWidth="1.2">
        <path d="M188 122 C176 110 176 96 190 92 C198 104 198 114 188 122 Z" />
        <path d="M158 106 C142 98 138 84 148 76 C160 84 164 96 158 106 Z" />
        <path d="M124 98 C108 86 106 72 118 66 C128 76 130 88 124 98 Z" />
        <path d="M90 96 C78 82 80 68 92 66 C100 76 98 88 90 96 Z" />
        <path d="M152 72 C138 64 136 50 146 44 C156 52 158 64 152 72 Z" />
        <path d="M166 84 C178 72 192 70 198 80 C188 90 176 90 166 84 Z" />
        <path d="M110 104 C98 116 84 120 76 112 C86 102 98 100 110 104 Z" />
        <path d="M150 114 C140 128 126 134 118 126 C128 114 140 110 150 114 Z" />
      </g>
      {/* Nervuras sutis em ponto alinhavo */}
      <g stroke="#F3E9D8" strokeWidth="1" strokeLinecap="round" opacity="0.75">
        <path d="M188 116 L189 98" />
        <path d="M154 100 L149 83" />
        <path d="M122 92 L119 73" />
        <path d="M90 90 L91 73" />
      </g>
      {/* Pequenas flores bordadas em terracota */}
      <g fill="#A64B2A">
        {/* Flor superior */}
        <circle cx="132" cy="34" r="5" />
        <circle cx="141" cy="39" r="5" />
        <circle cx="137" cy="48" r="5" />
        <circle cx="127" cy="48" r="5" />
        <circle cx="123" cy="39" r="5" />
        <circle cx="132" cy="42" r="3.4" fill="#F3E9D8" />
        {/* Flor esquerda */}
        <circle cx="24" cy="108" r="4.2" />
        <circle cx="31" cy="113" r="4.2" />
        <circle cx="28" cy="121" r="4.2" />
        <circle cx="19" cy="121" r="4.2" />
        <circle cx="16" cy="113" r="4.2" />
        <circle cx="24" cy="115" r="2.8" fill="#F3E9D8" />
        {/* Botões terracota */}
        <circle cx="206" cy="106" r="4" />
        <circle cx="174" cy="54" r="3.5" />
        <circle cx="64" cy="86" r="3.2" />
      </g>
    </svg>
  );
}

export const RegisterDuneCorner = RegisterEmbroideryCorner;

/**
 * Arte em estilo Xilogravura / Cordel (papel envelhecido) para o banner superior de Oportunidades.
 */
export function CordelBannerArt({ title = 'OPORTUNIDADES', className = '' }) {
  return (
    <svg
      className={`cordel-banner__svg ${className}`}
      viewBox="0 0 1440 200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="cordelPaper" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#efe0b9" />
          <stop offset="35%" stopColor="#f4e6c2" />
          <stop offset="68%" stopColor="#ebd8ad" />
          <stop offset="100%" stopColor="#efe0b9" />
        </linearGradient>
        <radialGradient id="cordelGlow" cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor="#fbf2d8" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#e5cf9c" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Fundo de papel envelhecido */}
      <rect width="1440" height="200" fill="url(#cordelPaper)" />
      <rect width="1440" height="200" fill="url(#cordelGlow)" />

      {/* Textura rústica de xilogravura (traços e grãos sutis) */}
      <g stroke="#cbb482" strokeWidth="1" opacity="0.45">
        <line x1="60" y1="24" x2="180" y2="24" />
        <line x1="250" y1="44" x2="340" y2="44" />
        <line x1="1080" y1="30" x2="1210" y2="30" />
        <line x1="1260" y1="58" x2="1360" y2="58" />
        <line x1="420" y1="158" x2="520" y2="158" />
        <line x1="910" y1="164" x2="1010" y2="164" />
      </g>

      {/* Nuvens em estilo xilogravura (azul petróleo escuro #1a4768) */}
      <g fill="#1a4768">
        {/* Nuvem esquerda 1 */}
        <path d="M168 88c0-10 11-17 24-15 6-10 22-14 35-8 12-5 27 0 31 11 11 2 18 9 16 17-3 5-12 7-24 7H182c-9 0-14-5-14-12Z" />
        <path d="M150 98h134" stroke="#1a4768" strokeWidth="3" strokeLinecap="round" />
        {/* Nuvem esquerda 2 */}
        <path d="M292 42c0-7 8-12 18-10 4-7 16-10 25-5 9-3 19 0 22 8 7 1 13 6 11 11-2 4-9 5-17 5h-49c-6 0-10-4-10-9Z" opacity="0.9" />
        {/* Nuvem centro-direita */}
        <path d="M982 68c0-9 10-15 22-13 5-9 20-12 31-7 11-4 24 0 27 10 10 1 16 8 14 15-2 4-10 6-21 6h-60c-8 0-13-4-13-11Z" />
        <path d="M966 77h116" stroke="#1a4768" strokeWidth="2.8" strokeLinecap="round" />
        {/* Nuvem direita alta */}
        <path d="M1230 46c0-8 9-13 19-11 5-8 17-11 27-6 9-4 21 0 24 8 8 2 14 7 12 13-2 4-9 5-18 5h-53c-7 0-11-3-11-9Z" />
        {/* Nuvem baixa central-direita */}
        <path d="M895 144c0-7 8-12 18-10 5-7 16-9 25-5 9-3 19 0 22 7 7 2 12 6 11 11-2 3-8 5-17 5h-49c-6 0-10-3-10-8Z" />
      </g>

      {/* Sol em xilogravura no topo central (atrás do letreiro) */}
      <g transform="translate(720, 32)">
        {/* Raios triangulares */}
        <g fill="#1a4768">
          <polygon points="0,-54 -8,-28 8,-28" />
          <polygon points="24,-48 10,-25 24,-20" />
          <polygon points="44,-33 22,-16 32,-6" />
          <polygon points="56,-12 28,-6 32,6" />
          <polygon points="-24,-48 -10,-25 -24,-20" />
          <polygon points="-44,-33 -22,-16 -32,-6" />
          <polygon points="-56,-12 -28,-6 -32,6" />
        </g>
        <circle cx="0" cy="0" r="27" fill="#f4e6c2" stroke="#1a4768" strokeWidth="4" />
        <circle cx="0" cy="0" r="20" fill="#1a4768" />
        <path d="M-14 -3 A14 14 0 0 1 14 -3" stroke="#f4e6c2" strokeWidth="2.5" fill="none" />
        <path d="M-10 4 A10 10 0 0 1 10 4" stroke="#f4e6c2" strokeWidth="2" fill="none" />
      </g>

      {/* Arcos superiores e inferiores do letreiro central */}
      <g stroke="#1a4768" fill="none" strokeLinecap="round">
        <path d="M535 46 Q720 26 905 46" strokeWidth="3.5" />
        <path d="M565 52 Q720 35 875 52" strokeWidth="2" />
        <path d="M548 118 Q720 136 892 118" strokeWidth="3.5" />
        <path d="M580 124 Q720 139 860 124" strokeWidth="2" />
      </g>

      {/* Raios laterais do letreiro OPORTUNIDADES */}
      <g fill="#1a4768">
        {/* Esquerda */}
        <path d="M510 66 L534 60 L536 68 L512 74 Z" />
        <path d="M503 83 L532 81 L532 90 L503 92 Z" />
        <path d="M510 102 L536 97 L534 106 L508 110 Z" />
        {/* Direita */}
        <path d="M930 66 L906 60 L904 68 L928 74 Z" />
        <path d="M937 83 L908 81 L908 90 L937 92 Z" />
        <path d="M930 102 L904 97 L906 106 L932 110 Z" />
      </g>

      {/* Título central em estilo xilogravura */}
      <text
        x="720"
        y="107"
        textAnchor="middle"
        fill="#133b5c"
        fontFamily="Impact, 'Arial Black', 'Playfair Display', sans-serif"
        fontSize="58"
        fontWeight="900"
        letterSpacing="2.5"
        style={{ textTransform: 'uppercase' }}
      >
        {title}
      </text>

      {/* Vegetação e figuras em xilogravura preta (#181715) e azul (#1a4768) */}
      {/* Lado Esquerdo: Coqueiro na borda, mandacarus, carnaúba e agave */}
      <g fill="#181715">
        {/* Duna/solo esquerdo */}
        <path d="M0 170 Q95 162 195 182 T390 194 L390 200 L0 200 Z" />

        {/* Coqueiro extremo esquerdo */}
        <path d="M18 188 Q28 118 46 52 L56 54 Q39 120 30 190 Z" />
        <path d="M48 54 C20 36 -2 42 -12 56 C8 50 28 50 48 54 Z" />
        <path d="M48 54 C18 56 -4 72 -10 92 C10 76 28 64 48 54 Z" />
        <path d="M48 54 C36 22 44 2 58 -8 C52 12 48 32 48 54 Z" />
        <path d="M48 54 C74 30 102 30 120 42 C96 42 72 46 48 54 Z" />
        <path d="M48 54 C78 48 104 62 116 82 C94 68 72 58 48 54 Z" />
        <path d="M48 54 C68 64 82 86 84 108 C72 88 60 70 48 54 Z" />

        {/* Cacto Mandacaru esquerdo 1 */}
        <path d="M78 185 L78 118 C78 112 86 112 86 118 L86 185 Z" />
        <path d="M78 148 L66 148 C62 148 60 144 60 138 L60 126 C60 122 66 122 66 126 L66 141 L78 141 Z" />
        <path d="M86 140 L98 140 C102 140 104 136 104 130 L104 120 C104 116 98 116 98 120 L98 133 L86 133 Z" />

        {/* Cacto Mandacaru esquerdo 2 (próximo à carnaúba) */}
        <path d="M276 192 L276 132 C276 126 284 126 284 132 L284 192 Z" />
        <path d="M276 164 L264 164 C260 164 258 160 258 154 L258 140 C258 136 264 136 264 140 L264 157 L276 157 Z" />
        <path d="M284 156 L296 156 C300 156 302 152 302 146 L302 134 C302 130 296 130 296 134 L296 149 L284 149 Z" />

        {/* Cacto menor */}
        <path d="M318 194 L318 152 C318 147 325 147 325 152 L325 194 Z" />
        <path d="M318 174 L309 174 C306 174 305 170 305 166 L305 157 C305 154 310 154 310 157 L310 168 L318 168 Z" />
        <path d="M325 168 L334 168 C337 168 338 164 338 160 L338 150 C338 147 333 147 333 150 L333 162 L325 162 Z" />

        {/* Carnaúba central-esquerda */}
        <path d="M388 196 Q386 135 380 78 L390 78 Q396 135 398 196 Z" />
        {/* Copa em leque da carnaúba */}
        <path d="M385 80 C345 78 318 92 304 112 C328 98 355 88 385 80 Z" />
        <path d="M385 80 C340 62 312 64 294 78 C322 72 352 74 385 80 Z" />
        <path d="M385 80 C348 44 326 32 306 34 C332 44 358 60 385 80 Z" />
        <path d="M385 80 C366 36 358 14 352 -2 C364 22 374 50 385 80 Z" />
        <path d="M385 80 C386 34 394 12 404 -4 C396 22 390 50 385 80 Z" />
        <path d="M385 80 C412 40 434 26 456 26 C432 40 408 58 385 80 Z" />
        <path d="M385 80 C425 56 454 56 474 68 C446 64 416 70 385 80 Z" />
        <path d="M385 80 C426 74 454 88 468 108 C444 94 416 86 385 80 Z" />

        {/* Tufos de capim / agave na base esquerda */}
        <path d="M135 194 L118 162 L138 184 L136 154 L146 182 L156 156 L154 185 L172 166 L156 194 Z" />
        <path d="M210 196 L196 172 L212 188 L214 166 L220 188 L234 170 L224 196 Z" />
      </g>

      {/* Agaves azuis em xilogravura (flanqueando os capoeiristas) */}
      <g fill="#1a4768">
        <path d="M495 198 L452 168 L486 184 L462 146 L494 176 L488 134 L504 174 L514 132 L512 176 L536 144 L518 182 L548 164 L516 198 Z" />
        <path d="M975 198 L948 172 L970 186 L956 154 L976 178 L976 146 L984 178 L1000 152 L990 184 L1014 168 L992 198 Z" />
        <path d="M1135 198 L1116 176 L1132 188 L1126 164 L1138 184 L1146 162 L1144 186 L1160 172 L1146 198 Z" />
      </g>

      {/* Silhuetas centrais: Dupla de Capoeira + Violeiro à direita (#181715) */}
      <g fill="#181715">
        {/* Capoeirista 1 (esquerda, em ginga/esquiva baixa) */}
        <circle cx="668" cy="146" r="10" />
        <path d="M660 140 C650 136 642 140 638 146 C646 144 654 144 660 140 Z" />
        <path d="M664 156 C650 160 634 170 624 184 L610 198 L624 198 L638 184 C648 176 660 174 672 178 L692 198 L704 198 L684 172 C692 162 706 150 720 142 L716 134 C700 142 684 152 674 158 Z" />
        <path d="M642 162 C628 154 614 154 600 162 L604 170 C616 164 628 164 640 170 Z" />

        {/* Capoeirista 2 (centro-direita, aplicando armada/meia-lua) */}
        <circle cx="848" cy="146" r="10" />
        <path d="M842 156 C830 162 818 172 812 186 L806 198 L820 198 L828 182 C838 176 848 176 858 184 L870 198 L882 198 L866 176 C862 166 856 158 848 156 Z" />
        {/* Perna chutando no alto */}
        <path d="M826 168 C796 152 764 136 734 124 L728 134 C758 146 788 162 818 178 Z" />
        {/* Braços de equilíbrio */}
        <path d="M846 160 C862 152 878 152 892 160 L888 168 C876 162 862 162 848 168 Z" />

        {/* Violeiro / Músico sentado à direita (antes do botão) */}
        <circle cx="1056" cy="136" r="9.5" />
        {/* Chapéu de couro nordestino */}
        <path d="M1040 132 Q1056 118 1072 132 Z" />
        <path d="M1035 132 Q1056 127 1077 132" stroke="#181715" strokeWidth="3" fill="none" />
        {/* Corpo e violão */}
        <path d="M1048 146 C1036 154 1030 170 1032 188 L1026 198 L1076 198 L1072 176 C1072 160 1064 148 1048 146 Z" />
        {/* Violão em destaque claro com contorno escuro */}
        <path
          d="M1044 166 C1036 164 1030 170 1032 178 C1034 185 1042 188 1050 184 C1056 181 1062 182 1068 178 C1072 174 1072 166 1066 164 C1060 162 1052 167 1044 166 Z"
          fill="#efe0b9"
          stroke="#181715"
          strokeWidth="2.5"
        />
        <circle cx="1054" cy="173" r="3.2" fill="#181715" />
        <path d="M1066 168 L1094 152" stroke="#181715" strokeWidth="3.5" strokeLinecap="round" />

        {/* Dunas, rochedos e folhagens no canto extremo direito */}
        <path d="M1160 198 C1225 184 1295 162 1365 136 L1440 112 L1440 200 L1160 200 Z" />
        {/* Linhas de entalhe branco na duna direita */}
        <path d="M1235 190 Q1320 168 1425 136" stroke="#efe0b9" strokeWidth="2.5" fill="none" />
        <path d="M1285 194 Q1360 176 1435 154" stroke="#efe0b9" strokeWidth="2" fill="none" />
        {/* Folhagem tropical no canto direito */}
        <path d="M1395 132 C1382 96 1364 66 1342 42 C1368 58 1388 86 1404 126 Z" />
        <path d="M1406 128 C1404 88 1396 54 1384 24 C1402 48 1412 82 1414 124 Z" />
        <path d="M1416 126 C1424 92 1432 64 1442 40 C1436 70 1428 98 1422 126 Z" />
      </g>

      {/* Moldura fina superior e inferior de xilogravura */}
      <line x1="0" y1="1.5" x2="1440" y2="1.5" stroke="#cbb482" strokeWidth="3" />
      <line x1="0" y1="198.5" x2="1440" y2="198.5" stroke="#181715" strokeWidth="3" />
    </svg>
  );
}

/** Três pétalas/folhas decorativas azul-claro no canto superior direito do card de Oportunidades. */
export function CardCornerPetals({ className = '' }) {
  return (
    <svg
      className={`opp-panel-card__petals ${className}`}
      viewBox="0 0 150 95"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="#d9e5f2" opacity="0.82">
        <path d="M62 82 C36 68 12 46 6 28 C4 20 12 16 22 22 C40 33 56 56 62 82 Z" />
        <path d="M98 76 C82 52 72 26 74 10 C75 2 84 2 90 10 C101 26 104 52 98 76 Z" />
        <path d="M128 84 C122 60 122 34 128 18 C131 11 140 13 142 22 C145 38 138 62 128 84 Z" />
      </g>
    </svg>
  );
}

/** Ondas azuis e silhueta botânica na base da página de Oportunidades. */
export function OpportunitiesBottomWave({ className = '' }) {
  return (
    <svg
      className={`opp-bottom-wave ${className}`}
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* Silhueta de planta/agave no canto inferior esquerdo */}
      <g fill="#0b315e">
        <path d="M38 104 C26 78 10 58 -4 48 C14 52 30 68 44 98 Z" />
        <path d="M44 102 C36 70 28 44 20 26 C34 40 44 66 50 98 Z" />
        <path d="M50 100 C50 66 52 38 56 18 C60 38 58 66 56 98 Z" />
        <path d="M54 102 C64 72 78 48 92 34 C80 54 68 76 60 102 Z" />
        <path d="M58 104 C74 84 94 68 114 60 C96 74 78 88 62 106 Z" />
        <path d="M34 106 C18 90 2 80 -10 76 C8 78 24 88 38 106 Z" />
      </g>

      {/* Camadas de ondas em tons de azul */}
      <path
        d="M0 90 C120 68 250 74 390 92 C540 110 710 112 890 92 C1060 72 1210 56 1340 68 C1385 72 1418 80 1440 88 L1440 120 L0 120 Z"
        fill="#2b6cb0"
        opacity="0.88"
      />
      <path
        d="M0 98 C150 78 290 84 450 100 C620 116 790 114 960 94 C1120 75 1260 64 1375 78 C1405 82 1426 88 1440 94 L1440 120 L0 120 Z"
        fill="#154980"
      />
      <path
        d="M0 106 C180 90 340 96 520 108 C700 120 880 116 1050 98 C1195 82 1320 76 1440 96 L1440 120 L0 120 Z"
        fill="#082850"
      />
    </svg>
  );
}

/** Três traços/gotas orgânicas laterais que ladeiam o título 'Agentes' no banner. */
export function AgentsTitleRays({ side = 'left', className = '' }) {
  return (
    <svg
      className={`opp-agents-banner__rays opp-agents-banner__rays--${side} ${className}`}
      viewBox="0 0 68 48"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="#5c2202" transform={side === 'right' ? 'translate(68, 0) scale(-1, 1)' : undefined}>
        {/* Gota superior inclinada */}
        <path d="M22 6 C17 2 11 4 13 9 C16 14 34 21 50 24 C53 24 54 21 51 19 C39 13 28 9 22 6 Z" />
        {/* Gota central horizontal */}
        <path d="M7 22 C2 22 1 28 7 30 C16 32 35 31 53 29 C56 28 56 25 52 25 C36 24 17 22 7 22 Z" />
        {/* Gota inferior inclinada */}
        <path d="M24 43 C19 46 14 42 18 38 C24 34 38 31 52 32 C55 32 55 35 52 36 C41 39 30 41 24 43 Z" />
      </g>
    </svg>
  );
}

/** Folhagens decorativas em tom areia nas laterais do corpo da página de Agentes. */
export function AgentsSideBotanicals() {
  return (
    <>
      <svg
        className="opp-agents-botanical opp-agents-botanical--left"
        viewBox="0 0 180 280"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="#efe0ca" opacity="0.75">
          <path d="M-10 270 C10 210 28 150 42 92 C46 140 28 205 6 270 Z" />
          <path d="M18 168 C30 120 56 64 78 24 C86 10 102 18 94 38 C76 80 46 132 18 168 Z" />
          <path d="M22 198 C46 164 84 128 118 106 C132 98 142 112 128 126 C96 154 56 180 22 198 Z" />
          <path d="M14 232 C44 212 86 196 126 190 C140 188 144 204 128 212 C92 226 48 232 14 232 Z" />
        </g>
      </svg>

      <svg
        className="opp-agents-botanical opp-agents-botanical--right"
        viewBox="0 0 200 280"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="#efe0ca" opacity="0.78">
          <path d="M126 275 C120 220 122 168 134 114 C138 168 136 220 138 275 Z" />
          <path d="M130 220 C104 190 76 154 64 126 C58 114 70 106 80 118 C100 144 118 182 130 220 Z" />
          <path d="M132 195 C114 152 96 104 94 68 C93 54 106 52 112 68 C122 104 128 150 132 195 Z" />
          <path d="M134 190 C134 142 136 92 146 56 C150 42 162 46 160 62 C154 102 144 146 134 190 Z" />
          <path d="M136 206 C152 166 172 124 192 98 C200 88 210 98 202 112 C182 142 158 176 136 206 Z" />
          <path d="M136 232 C158 206 184 184 208 172 C216 168 220 180 210 188 C186 204 160 220 136 232 Z" />
        </g>
      </svg>
    </>
  );
}

/** Ondas em tons de terracota e laranja na base da página de Agentes. */
export function AgentsBottomWave({ className = '' }) {
  return (
    <svg
      className={`opp-bottom-wave opp-bottom-wave--agents ${className}`}
      viewBox="0 0 1440 110"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M0 32 C110 56 240 82 410 92 C610 104 820 96 1040 72 C1200 54 1335 30 1440 16 L1440 110 L0 110 Z"
        fill="#d86512"
      />
      <path
        d="M0 54 C140 74 290 92 470 98 C670 105 880 96 1090 74 C1235 58 1355 38 1440 28 L1440 110 L0 110 Z"
        fill="#b84d06"
      />
      <path
        d="M0 78 C180 92 360 102 560 104 C780 106 1010 94 1220 74 C1310 65 1385 55 1440 48 L1440 110 L0 110 Z"
        fill="#943902"
      />
    </svg>
  );
}

/** Ornamentos laterais do título 'Eventos' (folhagem + gotas à esquerda; gotas + ondas + concha à direita). */
export function EventsTitleOrnament({ side = 'left', className = '' }) {
  if (side === 'left') {
    return (
      <svg
        className={`opp-events-banner__ornament opp-events-banner__ornament--left ${className}`}
        viewBox="0 0 190 48"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="#163d26">
          {/* Pequena concha/folha rústica à esquerda */}
          <path d="M8 29 C4 23 8 15 16 15 C24 15 32 21 34 28 C35 32 30 35 23 35 C15 35 10 33 8 29 Z" />
          <path d="M12 24 C17 22 23 23 29 27 M14 29 C19 28 24 29 28 31" stroke="#c3d4a6" strokeWidth="1.4" fill="none" strokeLinecap="round" />

          {/* Ramo botânico com folhas */}
          <path d="M46 27 Q74 25 104 28" stroke="#163d26" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M62 25 C55 16 54 9 59 7 C64 6 69 14 67 25 Z" />
          <path d="M82 25 C77 16 78 9 83 8 C88 8 90 15 87 25 Z" />
          <path d="M66 27 C60 35 61 41 66 42 C71 42 74 35 71 27 Z" />
          <path d="M85 27 C82 35 84 41 89 41 C93 41 95 35 90 27 Z" />
          <path d="M98 26 C104 21 112 20 115 24 C117 28 108 31 98 28 Z" />

          {/* Três gotas apontando para o título */}
          <path d="M142 9 C137 5 132 8 135 13 C139 18 153 23 166 25 C169 25 170 22 167 20 C157 15 147 12 142 9 Z" />
          <path d="M128 24 C123 24 123 30 128 31 C136 33 153 32 168 30 C171 29 171 26 167 26 C153 25 137 24 128 24 Z" />
          <path d="M143 43 C139 46 134 42 138 38 C143 34 155 32 167 33 C170 33 170 36 167 37 C158 39 148 41 143 43 Z" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      className={`opp-events-banner__ornament opp-events-banner__ornament--right ${className}`}
      viewBox="0 0 190 48"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="#163d26">
        {/* Três gotas saindo do título */}
        <path d="M48 9 C53 5 58 8 55 13 C51 18 37 23 24 25 C21 25 20 22 23 20 C33 15 43 12 48 9 Z" />
        <path d="M62 24 C67 24 67 30 62 31 C54 33 37 32 22 30 C19 29 19 26 23 26 C37 25 53 24 62 24 Z" />
        <path d="M47 43 C51 46 56 42 52 38 C47 34 35 32 23 33 C20 33 20 36 23 37 C32 39 42 41 47 43 Z" />

        {/* Duas ondas do mar estilizadas */}
        <path
          d="M78 30 C86 28 92 21 98 16 C103 12 110 13 111 19 C112 24 106 27 103 23 C101 20 104 17 107 18 M96 31 C106 31 114 24 121 17 C126 12 134 14 135 20 C136 26 129 29 126 24 C124 21 127 18 130 19 M76 35 Q106 39 138 33"
          stroke="#163d26"
          strokeWidth="2.7"
          fill="none"
          strokeLinecap="round"
        />

        {/* Concha do mar (vieira) à direita */}
        <path d="M166 11 C154 11 146 20 148 31 L161 36 L171 36 L184 31 C186 20 178 11 166 11 Z" />
        <path d="M159 37 L173 37 L170 41 L162 41 Z" />
        <g stroke="#c3d4a6" strokeWidth="1.4" strokeLinecap="round">
          <line x1="166" y1="14" x2="166" y2="34" />
          <line x1="160" y1="15" x2="163" y2="34" />
          <line x1="154" y1="19" x2="160" y2="34" />
          <line x1="172" y1="15" x2="169" y2="34" />
          <line x1="178" y1="19" x2="172" y2="34" />
        </g>
      </g>
    </svg>
  );
}

/** Ondas suaves em tom areia nos cantos inferiores da página de Eventos. */
export function EventsBottomWave({ className = '' }) {
  return (
    <svg
      className={`opp-bottom-wave opp-bottom-wave--events ${className}`}
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M0 18 C110 42 230 68 380 82 L0 90 Z M1440 24 C1330 48 1210 70 1070 84 L1440 90 Z"
        fill="#ecd6b4"
        opacity="0.75"
      />
      <path
        d="M0 44 C95 62 195 78 310 88 L0 90 Z M1440 48 C1345 66 1245 80 1135 88 L1440 90 Z"
        fill="#e2c293"
        opacity="0.85"
      />
    </svg>
  );
}



/** Máscara curva inferior que integra a onda da ilustração de Agentes ao fundo creme da página. */
export function AgentsBannerBottomMask() {
  return (
    <svg
      className="opp-agents-banner__wave-mask"
      viewBox="0 0 2103 748"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2103 726c-2.1-1.2-5-1.2-7.4-1.7l-13.7-3q-26.3-5.9-53.1-10.1c-31.3-5.2-62.5-10.5-94-14.7q-31.7-4.1-63.4-7.9-13.4-1.3-26.6-3c-20-3-40.2-4.6-60.3-6.8l-9-.8c-2-.3-4.6-1-6.6-.7-1.1.2-3.2 2.1-3.5 3.2-2.4 0-7.7.5-9.7-.1a4 4 0 0 1-2-2c-.4-.8-.2-1.9-.2-2.7q-33.1-3.3-66.4-5.3c-3-.2-16.6-1.7-18.4-1-1.1.5-2 2-2.2 3.1 2.5 0 5-.3 7.5 0 1 .2 1.4 1 2.4 1 1.4-.2 2.4-1 3.7-1.4-.6 2.1-1.6 2-3.6 2v2.4h4v1.2c-1 0-2.3.3-3.3 0-1.5-.4-2.1-1.9-3.7-2.3v-1.8l-3.9-.1c-1 1.9-3.3 1-5.1.9l-.1-1.4c-3.5.2-3.9 1.3-3.9 4.5h-4v-4.2l-5-.3v-1.5l13.5-.2.3-2.4c-1.8-.3-9.2-1-10.6-.5q-.6.3-1 .8-1 .1-2 .4-1 .6-2 1.6c-1.3.9-3.7 1.2-5.2 1.2v-1.2c2.3-.1 4-1 4-3.5-6.1 0-12.2-.6-18.3-.9-21.4-.8-43-2.2-64.4-2.4-5.4 0-11-.8-16.5-.5-1 0-1 1-1.8 1.4q-1 .3-2.3.3c.1 1.5 1.1 2 1.3 3.4h-2.2l-.3-3.5c-1.6 0-3.6-.2-5.2-.7-.9-.3-1.2-1-2.2-1-12-.5-24 0-36 0l-.1 2.6 1.9-.2c.2 2.1-1.3 3.3-3.3 3.3l.3-2h-1.8c-.3-1.4-1-2.2-1.1-3.7h-7.7q.1 3.7 3.7 3.6l-.1 2.1h-6.9v-2h1.8l-.1-3.7q-17.2.2-34.3.8-20.2.5-40.4 1.3v2.1c1.6 0 2.6.8 4 1v1.1c-4.7-.4-2.9-3-7 .2.1-.9.3-1.1 1-1.8-1-.8-1-1.2-1-2.4-1.9 0-5.8-.5-7 .8l2 .3q-.8 1-1 2.3h3v1c-1.6 0-2.7-1-4.2-1-.9 0-1.3.8-2.1 1-1.4.2-2.8-.2-4.2 0-.8.1-1.2.8-1.9 1-1.8.3-3.8-.1-5.6.1l-.1 2.9-8.9-.1-.1-1.9c-3.6 0-3.8 2-4 5q-2.7.2-5.4 0c-1-.2-1.4-1-2.4-1s-1.6.8-2.6 1q-2 .1-4.1.1l-.1 3.9h-1.7c0-3 .5-5-3.5-5l-.1 1.9-5.9.1v2h-2.2v-2c-1.8 0-2.1-.8-3.4-1q-2.7-.2-5.5 0c0-1.8 1.7-3.3 1.1-5.3 0-.6-1-2-1.5-2-1.5-.5-10.5.4-12.6.6v2.7h10c0 1.2-.9 3.5-2.2 3.9-.5.2-1 0-1.6.2s-.9 1-1.7.9c-1.1-.2-1.6-1-2.9-1-1 .1-1.5 1.1-2.6 1s-.9-1-3.1-1c-1.7 0-2.5 1.1-3.7 1-1.1-.2-1.3-1-3.2-1v-3h7v-2c-1.5 0-2.4-1-3.6-1.1-2.7-.2-5.7.2-8.4.4 0 2.3 1.5 2.2 2 4.1-4.5-.3-4.6-3.1-6.4-3.6s-7.5.3-9.6.5v2.7h10v1.8c-1 0-2.7-.3-3.7.2-.8.5-1.4 1.8-2.4 2-1.2.2-1.5-.8-2.5-1-2.7-.4-9.2 1.4-10.4-1.9l4.9-.1c.2-1.4.4-2 1.1-3.3-2.4-.2-5 .3-7.4.4q-11.1.7-22.2 1.7l-56.4 4.4c0 2.4 1.4 2.3 2 4.1-1 0-3.3 0-4.2-.6-.7-.5-1.4-1.4-2.2-1.7-.5-.2-1.1 0-1.6-.3q-.6-.5-1.4-.8c-1.9-.4-4.4.3-6.4.4-.3 4.5 4.6 3.6 7.7 3.5v1.5c-1.8 0-3.6.3-5.4 0-.8-.2-1.3-1-2.2-1.1-.6 0-1 .6-1.6.7-1 .2-1.9 0-2.8.2q-2.4.5-4.9.6v-1.3c2.4 0 3.4-.7 5-2.5-1.7 0-2.1-.6-3.4-.8q-2.2-.2-4.5 0l-.2 2.9q-3-.2-5.7-1.2c-.7-.2-1.1-.8-1.9-.8-3-.1-6.4.4-9.4.7l-18.9 1.5v2.8l2-.1c0 1.5-.7 1.4-1 2.6q-.2 1.6 0 3.4c-1.8.2-3.2 1.4-4.7 1-.8-.1-1.5-.7-2.3-1v-2h3V687c-2 0-3.7-1.5-5.6-1.6-5.3 0-11.3 1-16.6 1.4l-42.7 3c-29.7 2.2-59.5 3-89.3 5-1.5 0-2 1.6-3.5 1.7-1.2 0-3 .3-4.2-.1-.7-.3-1-1.2-1.8-1.2-2.7-.3-5.7.1-8.4.2l-53.8 1.5c-1.4 0-1.7.8-2.8 1.4s-2.8.4-4 .4c-1.6 0-1.9-1.6-3.3-1.6-11.7-.3-23.4.2-35 .2-11 0-22-.6-33-.2v1.5c-2 0-5 .4-7-.2-1-.3-1.4-1.4-2.5-1.6-5.5-.6-11.3-.3-16.8-.4-1.5 0-8.7-.6-9.6 0-.7.4-1.4 1.5-2 2.1.6.7.8 1 .9 1.9h-9c.2-.9 1.2-2 .9-2.8a4 4 0 0 0-2.1-1.8c-1.6-.5-3.6-.2-5.2-.2l-15-.6a5003 5003 0 0 1-154.7-9.5l-31.8-2.7-45-3.8-12-1q-3.2-.5-6.5-.5c-1.1 0-2.2 1-3.6 1v2h3v1.5q-1.7-.2-3.5-.5-2.8.1-5.7.4c-.7 0-1.2-.6-2-.6q-1 0-2 .3-2.4 0-4.7-.1l-.1-2c-2 0-2.7 1-3.8 1-.7 0-1-.8-1.7-1-1.7-.3-3.7 0-5.5 0v-2c-1.2.2-1.3.7-2.3 1.3-1.7 1.2-4 0-5.7-.4v-.9h7v-2.8c-9.3 0-18.7-1.2-28-1.8q-18.7-1.4-37.6-2.1-18.7-1-37.5-1.2c-1 0-1.8.7-2.8.8q-3.9.1-7.7 0c-2.2 0-3-1.1-4.7-1.1q-18.2-.2-36.5.2-14.1 0-28.2.4l.1 2.6q1.7.2 3.5 0c1.6-.5 1.2-2 3.4 0 .7-.7 1-1 2-1v1c1 0 2.3.3 3.2-.3.4-.2.7-1 1.2-1 1.6-.4 3.4 0 5 0q2.6-.2 5.2-.4c1 0 3.2 0 4.1.4.7.3.9 1.1 1.8 1.3 4.2.6 10 0 14.5 0l.1 3.6 5.9-.1c0-1.4-.9-2.2-1-3.5h9c0 3.2-2.7 2.3-5 2.4v2.5q-3.3.5-6.6.5c-1 0-2.5-.2-3.4-.6q-.6-.5-1.4-.8c-1.7-.3-3.7 0-5.5 0l-.2 4c-.8-.2-1.6-1-2.4-1s-1 .7-1.6.9c-1 .3-2.8.3-3.7 0s-1.5-1.1-2.8-.8q-.7.1-1.2.7a8 8 0 0 1-4.5 1.2c-3.6 0-7.7.5-11.3 0-.8-.2-4.2-2-4.9-2s-1 .7-1.6.9-1.2 0-1.7.2c-1.5.4-1.5 1-3.3.8v-1.9c-.8 0-2-.2-2.9.2q-.6.5-1.4.8c-1 .1-2.2-.2-3.2 0-.7.2-1.2.9-1.9 1a11 11 0 0 1-4.4-.1q-.8-.6-1.7-.9-2.7-.1-5.4 0v-2c-2 0-2-.7-3.4-1-2.6-.4-5.4.2-8 0-.8 0-1.2-.8-1.9-1-1.6-.3-3.8 0-5.4 0-1 0-1.8.5-2.7.6q-1.2-.2-2.5 0c-.8.1-1.4.6-2.2.7-4.4.2-8.8-.6-13.2-.3-.9 0-1.3.8-2.1 1-2.3.3-4.7-.2-7 0-.8.1-1.3.9-2.1 1-2.8.3-5.7-.2-8.5-.5v-1h3l-.1-2.6-17.9 1.3c.8 3.5 4.2 2.6 7 2.9v1.7q-2.4 0-4.6-.2-1-.2-2.1-.4c-1.1 0-1.6 1.6-2.7 1.8-2.9.4-5.9 0-8.7 0q-1.5.2-2.9.5v-1.5h2v-3a42 42 0 0 0-7.2.4l-2.1.6-14.4 1.8q-5 1-9.9 1.4c.3 2.6 2.8 3.5 5.1 2.6.6-.2 1-.9 1.6-1l1.3.3-.4 1.4c-2 0-2.4 1.5-4 2.3-.8.4-1.7 0-2.6.3-.6 0-.9.7-1.5.9-1.1.2-1.3-.6-2.2-1-.8-.2-1.6.1-2.4 0-.8-.3-1.4-.9-2.3-1v-3.2c-5.6 0-11.3 1.3-16.7 2.2q-12.7 2-25.6 4.1-20.7 3.7-41.4 7c-1.8.2-3.7 1.2-5.7 1.5q-12.3 2.3-24.8 4.5-11.8 2.4-23.6 5c-2.6.5-5.2 1.4-7.8 1.8-2.4.3-8 2.3-9.9 1.6L0 749L2103 749Z" fill="#faf2e4" />
    </svg>
  );
}
