/** The breathing character in the backdrop: deep breaths in clean air, an N95 from Poor upward. */
import { Eyes, N95 } from "./FigureFace";

/** Shoulders in two blues, the collar bands and the neck. */
function FigureBody() {
  return (
    <>
      {/* Body with a darker diagonal half. */}
      <path
        d="M 30 460 C 46 392, 80 338, 140 318 L 260 318 C 320 338, 354 392, 370 460 Z"
        fill="#3a5bb0"
      />
      <g clipPath="url(#saans-figure-body)">
        <path d="M 220 300 L 420 300 L 420 470 L 220 470 Z" fill="#26397a" />
        <path
          d="M 236 470 C 250 420, 300 380, 380 360 L 380 392 C 312 410, 272 436, 262 470 Z"
          fill="#3a5bb0"
        />
      </g>
      {/* Collar bands and neck. */}
      <ellipse cx="200" cy="318" rx="128" ry="74" fill="#f2a65a" />
      <ellipse cx="200" cy="312" rx="104" ry="60" fill="#e8673a" />
      <ellipse cx="200" cy="304" rx="78" ry="46" fill="#1e5560" />
    </>
  );
}

/** Capsule head with a lit side; closed or open eyes and the N95 are shown by CSS on data-air. */
function FigureHead() {
  return (
    <g className="f-head">
      <circle cx="110" cy="196" r="30" fill="#2c7484" />
      <circle cx="290" cy="196" r="30" fill="#2c7484" />
      <rect x="108" y="58" width="184" height="244" rx="92" fill="#2c7484" />
      {/* Lit side of the face. */}
      <circle cx="168" cy="196" r="118" fill="#3c90a0" clipPath="url(#saans-figure-head)" />
      <Eyes />
      <N95 />
    </g>
  );
}

/**
 * A flat geometric character (original design, front facing): capsule head with a lit side, dot eyes,
 * orange collar, split-tone body. Clean air: eyes closed, head lifts with each deep breath, fresh-air curls.
 * Poor and above: eyes open, head lowered, an N95 on. Head pose and mask fade are driven by CSS on data-air.
 */
export function Figure({ masked }: { readonly masked: boolean }) {
  return (
    <svg
      className="figure"
      data-air={masked ? "masked" : "clean"}
      viewBox="0 0 400 460"
      preserveAspectRatio="xMidYMax meet"
      focusable="false"
    >
      <defs>
        <clipPath id="saans-figure-body">
          <path d="M 30 460 C 46 392, 80 338, 140 318 L 260 318 C 320 338, 354 392, 370 460 Z" />
        </clipPath>
        <clipPath id="saans-figure-head">
          <rect x="108" y="58" width="184" height="244" rx="92" />
        </clipPath>
      </defs>
      <g className="f-breath">
        <FigureBody />
        <FigureHead />
        <g className="f-air" fill="none" stroke="#7fe3c4" strokeWidth="5" strokeLinecap="round">
          <path d="M 120 300 C 104 276, 128 262, 116 240" />
          <path d="M 286 304 C 302 280, 276 266, 290 244" />
        </g>
      </g>
    </svg>
  );
}
