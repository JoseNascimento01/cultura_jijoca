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

/** Ondas orgânicas (dunas) que fecham o banner da Home. */
export function DuneWave({ className = '' }) {
  return (
    <svg
      className={`dune-wave ${className}`}
      viewBox="0 0 1440 140"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M0 70C140 30 250 30 380 62s250 58 420 36 280-62 430-50c80 6 150 26 210 44V140H0Z"
        fill="#e8d3ac"
        opacity=".75"
      />
      <path
        d="M0 92C120 62 230 58 360 80s240 38 410 20 300-52 450-40c90 7 160 30 220 48V140H0Z"
        fill="#a7b58a"
        opacity=".85"
      />
      <path
        d="M0 112C150 88 260 92 400 104s260 22 430 4 300-34 450-26c60 4 110 16 160 28V140H0Z"
        fill="#2f5d3a"
      />
      <path
        d="M0 128C160 112 300 116 450 124s300 8 470-4 330-20 520-8V140H0Z"
        fill="#fbf3e4"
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
export function RegisterDuneCorner({ className = '' }) {
  return (
    <svg
      className={`register-dune-corner ${className}`}
      viewBox="0 0 680 180"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* Dunas suaves subindo para a direita */}
      <path
        d="M0 180 C180 175 340 120 490 95 C570 82 635 88 680 105 L680 180 Z"
        fill="#d6bc8b"
        opacity="0.85"
      />
      <path
        d="M80 180 C250 165 410 112 555 88 C610 79 652 84 680 96 L680 180 Z"
        fill="#708948"
        opacity="0.9"
      />
      <path
        d="M210 180 C360 155 495 110 610 92 C642 87 665 90 680 98 L680 180 Z"
        fill="#396032"
      />
      {/* Coqueiros estilizados à direita */}
      <g stroke="#2d5027" strokeWidth="3.5" strokeLinecap="round" fill="none">
        <path d="M555 128 C553 108 550 92 544 76" />
        <path d="M606 112 C608 86 614 64 622 42" />
        <path d="M648 118 C650 98 655 82 662 66" />
      </g>
      <g fill="#3f6a34">
        {/* Copa 1 (esquerda) */}
        <path d="M544 76c-14-6-26-4-34 2 11-2 22-1 34-2Zm0 0c12-9 24-11 33-6-10 1-21 2-33 6Zm0 0c-6-12-4-22 3-28-2 9-2 18-3 28Zm0 0c-14 2-24 9-28 17 8-6 17-12 28-17Zm0 0c12 2 22 8 27 16-8-6-16-11-27-16Z" />
        {/* Copa 2 (central maior) */}
        <path d="M622 42c-18-8-34-5-44 3 14-3 29-2 44-3Zm0 0c16-11 31-13 42-6-13 1-27 2-42 6Zm0 0c-7-15-4-28 5-35-3 12-4 23-5 35Zm0 0c-18 3-31 12-36 22 10-8 22-16 36-22Zm0 0c15 3 28 10 34 20-10-8-21-14-34-20Zm0 0c4-14 14-24 25-27-9 7-17 16-25 27Z" />
        {/* Copa 3 (direita) */}
        <path d="M662 66c-13-6-24-4-31 2 10-2 20-1 31-2Zm0 0c11-8 22-10 30-5-9 1-19 2-30 5Zm0 0c-5-11-3-20 3-25-2 8-2 16-3 25Zm0 0c-12 2-21 8-25 15 7-5 15-10 25-15Z" />
      </g>
    </svg>
  );
}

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

