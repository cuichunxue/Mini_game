// お客様。mood: 0 落胆 1 微妙 2 満足 3 驚嘆 4 査定中
const GUESTS = [
  { skin: '#e9b48c', sh: '#cf9069', suit: '#1f3a44', shirt: '#f3ead9', tie: '#a02e25', hair: '#241513', style: 'side' },
  { skin: '#f0c3a0', sh: '#d89b78', suit: '#7b1f2b', shirt: '#7b1f2b', tie: null, hair: '#1a1012', style: 'bob' },
  { skin: '#dfa980', sh: '#c18660', suit: '#3c4a3f', shirt: '#e9dcc0', tie: null, hair: '#d9d4cb', style: 'old' }
];
const LINES = [
  ['……これは、氷だったのですか。', 'うーん、ちょっと残念。', '出直してきなさい。'],
  ['悪くはないですね。', 'もう少し磨けたかも。', '筋はいい。まだ若いな。'],
  ['見事です。音まで美しい。', 'きれい……ずっと見ていたい。', 'ほう。良い仕事をする。'],
  ['信じられない……! 言い値で払いましょう。', '嘘でしょう、これが氷!?', '長生きはするものだ。参った!'],
  ['では、拝見します。', 'わあ、これが……。', 'どれ、見せてごらん。']
];
function guestSVG(i, mood) {
  const g = GUESTS[i], w = mood === 3, bad = mood === 0;
  const by = [6, 1, -1, -13, 0][mood], tilt = [7, -3, -2, -6, 0][mood]; // 眉
  const eye = x => mood === 2
    ? `<path d="M${x - 13} 122q13-13 26 0" fill="none" stroke="#2a1512" stroke-width="5" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="120" rx="${w ? 15 : 12}" ry="${w ? 17 : bad ? 6 : 9}" fill="#fffaf0"/><circle cx="${x}" cy="${mood === 4 ? 123 : 120}" r="${w ? 6 : 6.5}" fill="#2a1512"/><circle cx="${x + 2.5}" cy="${117}" r="2" fill="#fff"/>` + (bad || mood === 1 ? `<path d="M${x - 15} 113h30v-9h-30z" fill="${g.skin}"/><path d="M${x - 13} 114h26" stroke="${g.sh}" stroke-width="3"/>` : '');
  const mouth = ['<path d="M132 176q18-12 36 0" fill="none" stroke="#7c2f26" stroke-width="5" stroke-linecap="round"/>', '<path d="M134 173h32" stroke="#7c2f26" stroke-width="5" stroke-linecap="round"/>', '<path d="M126 166q24 26 48 0z" fill="#7c2f26"/><path d="M133 168h34q-3 6-17 6t-17-6z" fill="#fff"/>', '<ellipse cx="150" cy="176" rx="14" ry="19" fill="#5c1d18"/><ellipse cx="150" cy="188" rx="9" ry="6" fill="#d8695c"/>', '<path d="M138 172q12 5 24 0" fill="none" stroke="#7c2f26" stroke-width="5" stroke-linecap="round"/>'][mood];
  const back = { side: '', bob: `<path d="M80 110C74 40 226 40 220 110l8 92q-20 10-40 4H112q-20 6-40-4z" fill="${g.hair}"/>`, old: '' }[g.style];
  const hair = {
    side: `<path d="M88 112C76 44 128 28 162 34c44 2 60 34 50 80-6-22-14-34-26-40-30 8-58 6-76-2-12 8-18 22-22 40z" fill="${g.hair}"/>`,
    bob: `<path d="M86 122C82 56 118 38 150 38s68 18 64 84c-8-20-16-38-30-46-26 12-58 12-74 8-12 10-20 24-24 38z" fill="${g.hair}"/>`,
    old: `<path d="M86 126c-10-20-4-44 8-52-2 20 0 34-2 52zM214 126c10-20 4-44-8-52 2 20 0 34 2 52z" fill="${g.hair}"/><path d="M122 158q28-14 56 0-6 10-28 4-22 6-28-4z" fill="${g.hair}"/>`
  }[g.style];
  const glasses = g.style === 'old' ? '<g fill="none" stroke="#caa45a" stroke-width="3"><circle cx="124" cy="121" r="19"/><circle cx="176" cy="121" r="19"/><path d="M143 119q7-5 14 0"/></g>' : '';
  const hands = w ? `<path d="M62 262C58 214 84 196 100 196q12 8 2 20l-8 46z" fill="${g.skin}"/><path d="M238 262c4-48-22-66-38-66q-12 8-2 20l8 46z" fill="${g.skin}"/>` : '';
  return `<svg viewBox="30 14 240 248" style="display:block;width:100%" aria-hidden="true">${back}
  <path d="M40 262c4-44 34-52 82-58h56c48 6 78 14 82 58z" fill="${g.suit}"/><path d="M178 204c48 6 78 14 82 58h-50c0-28-12-46-32-58z" fill="#0004"/>
  <path d="M126 200l24 40 24-40z" fill="${g.shirt}"/>${g.tie ? `<path d="M143 214h14l6 48h-26z" fill="${g.tie}"/>` : ''}
  <path d="M130 176h40v28q-20 18-40 0z" fill="${g.sh}"/>
  <path d="M88 108c0-76 124-76 124 0 0 58-28 96-62 96s-62-38-62-96z" fill="${g.skin}"/><path d="M186 58c18 10 26 28 26 50 0 58-28 96-62 96 34-30 48-82 36-146z" fill="${g.sh}" opacity=".45"/>
  ${eye(124)}${eye(176)}<path d="M150 126q-8 20 2 22" fill="none" stroke="${g.sh}" stroke-width="4" stroke-linecap="round"/>${glasses}
  <g stroke="${g.style === 'old' ? '#b9b2a6' : g.hair}" stroke-width="6" stroke-linecap="round"><path d="M110 ${100 + by - tilt * .0 + (bad ? 4 : 0)}L138 ${100 + by - (bad ? 6 : -tilt * .4)}"/><path d="M190 ${100 + by + (bad ? 4 : 0)}L162 ${100 + by - (bad ? 6 : -tilt * .4)}"/></g>
  ${mouth}${hair}${hands}</svg>`;
}
