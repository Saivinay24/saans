/** The breathing figure's face parts that change with the air: its eyes and its N95. */

/** Closed eyes for clean air, open eyes for smog; CSS shows one pair from data-air. */
export function Eyes() {
  return (
    <>
      <g
        className="f-eyes-closed"
        fill="none"
        stroke="#0f3138"
        strokeWidth="9"
        strokeLinecap="round"
      >
        <path d="M 144 198 Q 162 184 180 198" />
        <path d="M 220 198 Q 238 184 256 198" />
      </g>
      <g className="f-eyes-open" fill="#0f3138">
        <circle cx="162" cy="196" r="17" />
        <circle cx="238" cy="196" r="17" />
      </g>
    </>
  );
}

/** The N95 and its straps, faded in by CSS from Poor upward. */
export function N95() {
  return (
    <g className="f-mask">
      <path
        d="M 128 226 C 160 214, 240 214, 272 226 C 276 252, 252 288, 200 296 C 148 288, 124 252, 128 226 Z"
        fill="#eef3f5"
      />
      <path d="M 200 218 L 200 294" stroke="#c7d2d7" strokeWidth="3" />
      <path
        d="M 132 232 L 98 204 M 268 232 L 302 204"
        stroke="#eef3f5"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </g>
  );
}
