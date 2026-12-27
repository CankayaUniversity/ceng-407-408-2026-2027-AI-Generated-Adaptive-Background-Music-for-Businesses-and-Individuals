const letters = [
  'M636 262H780L632 433H778',
  'M820 371a69 67 0 1 0 138 0a69 67 0 1 0-138 0',
  'M1011 436V371a57.5 67 0 0 1 115 0V436',
  'M1184 368H1310A63 66 0 1 0 1303 406',
  'M1363 371a68 66 0 1 0 136 0a68 66 0 1 0-136 0M1499 251V436',
  'M1566 309V436',
  'M1627 371a69 67 0 1 0 138 0a69 67 0 1 0-138 0',
]

export function drawLogoWord() {
  return (
    <g>
      <path
        d={letters.join('')}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="43"
      />

      <circle cx="1568" cy="245" r="31" fill="currentColor" />
    </g>
  )
}
