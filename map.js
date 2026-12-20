import { places, place, dist } from './core.js';
import { shapes } from './icons.js';

// Original schematic illustration. Coordinates use our synthetic drive grid.
// Roads, parks and labels are visual context, never directions or GPS fixes.
function drawDistrict() {
  let seed = 77;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let grid = '';
  for (let i = 0; i < 4; i++) {
    let blocks = '';
    for (let x = 0; x < 320; x += 40)
      for (let y = 0; y < 320; y += 40) {
        const d = rand() > 0.5 ? 0 : 90;
        blocks += '<g transform="translate(' + x + ' ' + y + ') rotate(' + d + ' 18 18)">';
        const park = rand() > 0.955;
        blocks += '<rect width="37" height="37" rx="2" fill="' + (park ? '#d2e6c9' : '#eaeae5') + '"/>';
        if (!park) {
          for (let z = 0; z < 3; z++) {
            let y = 2 + z * 12,
              w = 9 + Math.floor(rand() * 17);
            blocks +=
              '<path fill="#e1e3de" d="M2 ' +
              y +
              'h' +
              w +
              'v9h-' +
              w +
              'zM' +
              (w + 4) +
              ' ' +
              y +
              'H35v9H' +
              (w + 4) +
              'Z"/>';
          }
        }
        blocks += '</g>';
      }
    grid +=
      '<pattern patternUnits="userSpaceOnUse" id="grid' +
      i +
      '" width="320" height="320" patternTransform="rotate(' +
      [-28, 14, 42, -7][i] +
      ')">' +
      blocks +
      '</pattern>';
  }
  const roads = [
    'M-10 65 C150 142 200 130 280 115 L441 85 Q483 72 545 115 L610 142 L730 112 L835 87',
    'M69 -20 L98 107 L194 196 Q244 242 301 245 L397 254 L435 303 L407 420 L334 553',
    'M249 -15 Q280 85 254 166 L209 234 L151 368 L46 565',
    'M462 -10 L436 86 L429 171 L401 253 L505 297 L593 400 L607 557',
    'M-20 315 L96 283 L206 236 L327 197 L427 172 Q523 141 583 185 L734 244 L858 257',
    'M-20 490 L150 368 L230 362 L350 336 L434 303 L554 269 L703 265 L858 319',
    'M-20 395 L152 425 L303 452 Q358 474 407 421 L511 389 L588 399 L773 361 L821 347',
    'M570 -20 L612 45 L608 142 L566 221 L555 269 L578 336 L650 420 L747 552',
    'M-20 184 L94 282 L165 307 L256 318 L353 335 L417 353 L509 392 L523 562',
    'M320 -20 L361 106 L404 121 L435 87 M323 196 L356 335 L260 515',
    'M50 550 L181 500 L310 493 L466 512 L601 481 L736 477 L824 451',
    'M-30 228 L79 215 L194 195 L295 141 L430 171 L557 270 M31 0 L22 157 L88 281 L58 350 L96 406 L153 529',
    'M-15 33 L95 61 L220 30 L350 66 L390 55 L502 14 L630 18 L803 5',
    'M148 -34 L176 93 L225 146 L282 257 L254 316 L222 364 L184 506',
    'M335 210 L423 200 L487 205 L549 229 L627 214 L714 174 L820 173',
  ];
  const greens = [
    'M-5 8L68 0L79 72L56 109L0 78Z',
    'M288 -10L321 0L358 104L323 144L297 193L255 211L271 155L301 97Z',
    'M604 0L686 0L646 112L617 124L623 58Z',
    'M28 495L104 442L147 452L117 538L6 530Z',
    'M461 351L508 320L554 359L521 386L487 379Z',
    'M610 180L675 180L705 218L664 242L574 211Z',
    'M152 204L168 186L203 203L186 231L159 228Z',
    'M294 350L331 348L321 410L282 422L261 393Z',
    'M567 280L633 277L683 312L653 350L589 319Z',
    'M439 446L480 415L508 444L497 487L448 480Z',
    'M50 238L97 224L129 263L98 275Z',
  ];
  const river = 'M777 -30C746 65 706 72 723 140S811 276 750 323S673 407 731 562';
  const rails =
    'M82 -20 Q240 162 396 192 T536 340 Q480 452 390 556 M-10 225 Q260 290 400 256 Q521 213 618 296 L829 411';
  const districts = [
    [150, 70, 'ROOP NAGAR'],
    [365, 78, 'CIVIL LINES'],
    [225, 272, 'SADAR BAZAAR'],
    [460, 359, 'OLD DELHI'],
    [137, 481, 'JHANDEWALAN'],
    [495, 487, 'NEW DELHI'],
    [644, 74, 'ISBT'],
  ];
  return (
    '<defs>' +
    grid +
    '</defs><rect width="800" height="530" fill="#f9f9f5"/><rect width="800" height="530" fill="url(#grid0)"/>' +
    '<path d="M0 315L197 227L330 192L420 240L320 530H0Z" fill="url(#grid1)"/><path d="M310 0H800V360L466 402L370 232Z" fill="url(#grid3)"/><path fill="url(#grid2)" d="M125 0L236 230L0 170V0ZM380 530L440 280L800 227V530Z"/>' +
    greens
      .map((d) => '<path d="' + d + '" fill="#c9e1c3" stroke="#c3ddbb" stroke-width="3"/>')
      .join('') +
    '<path d="' +
    river +
    '" stroke="#c3dfbb" stroke-width="96" fill="none"/><path d="' +
    river +
    '" stroke="#9ad6e4" stroke-width="54" fill="none"/>' +
    [0, 1]
      .map((layer) =>
        roads
          .map(
            (d, i) =>
              '<path d="' +
              d +
              '" stroke="' +
              (layer ? (i < 2 ? '#fff6cf' : '#fff') : i < 2 ? '#dfd6ad' : '#d9dbd6') +
              '" stroke-width="' +
              ((i < 7 ? 8 : 4) + (layer ? 0 : 2.5)) +
              '" fill="none" stroke-linejoin="round"/>',
          )
          .join(''),
      )
      .join('') +
    '<path d="' +
    rails +
    '" fill="none" stroke="#fff" stroke-width="5"/><path d="' +
    rails +
    '" fill="none" stroke="#aeb8b4" stroke-width="2.4"/><path d="' +
    rails +
    '" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="6 6"/>' +
    districts
      .map(
        ([x, y, n]) =>
          '<text x="' +
          x +
          '" y="' +
          y +
          '" fill="#77847e" text-anchor="middle" font-size="13" font-weight="700" letter-spacing="1.7">' +
          n +
          '</text>',
      )
      .join('') +
    '<text transform="translate(744 175) rotate(66)" fill="#387989" font-weight="600" font-style="italic" font-size="15" letter-spacing="2">Yamuna</text>'
  );
}
let art;
function pathBetween(from, to, index) {
  const a = place(from),
    b = place(to);
  const [x, y, X, Y] = [8 * a.x, 5.3 * a.y, 8 * b.x, 5.3 * b.y];
  const mx = x + (X - x) * 0.47,
    my = y + (Y - y) * 0.55;
  const path =
    Math.abs(X - x) > Math.abs(Y - y)
      ? 'M' +
        x +
        ' ' +
        y +
        ' L' +
        (x + (X - x) * 0.23) +
        ' ' +
        (y + 18) +
        ' Q' +
        (mx - 10) +
        ' ' +
        (y + 22) +
        ' ' +
        mx +
        ' ' +
        (my + 22) +
        ' L' +
        (X - (X - x) * 0.19) +
        ' ' +
        (Y + 30) +
        ' L' +
        X +
        ' ' +
        Y
      : 'M' +
        x +
        ' ' +
        y +
        ' L' +
        (x + 24) +
        ' ' +
        (y + (Y - y) * 0.29) +
        ' L' +
        (X + 22) +
        ' ' +
        (Y - (Y - y) * 0.36) +
        ' L' +
        X +
        ' ' +
        Y;
  return (
    '<path d="' +
    path +
    '" class="under"/><path d="' +
    path +
    '" class="line ' +
    (index ? 'second' : '') +
    '"/>'
  );
}
export function mapArt(route, focus) {
  art ??= drawDistrict();
  const selected = route.filter(Boolean);
  const lines = selected
    .slice(1)
    .map((id, i) => pathBetween(selected[i], id, i))
    .join('');
  const pins = places
    .map((p) => {
      const hub = !p.priority,
        active = selected.includes(p.id),
        label = active || focus === p.id;
      return (
        '<button type="button" data-place="' +
        p.id +
        '" aria-label="' +
        p.name +
        '" class="pin ' +
        (active ? 'on ' : '') +
        (hub ? 'hub' : 'shelter') +
        '" style="left:' +
        p.x +
        '%;top:' +
        p.y +
        '%"><span><svg viewBox="0 0 24 24" class="icon">' +
        shapes[hub ? 'package' : 'house-heart'] +
        '</svg></span>' +
        (label ? '<b>' + p.name + '</b>' : '') +
        '</button>'
      );
    })
    .join('');
  return (
    '<div id="atlas"><svg class="city" viewBox="0 0 800 530" preserveAspectRatio="none" aria-hidden="true">' +
    art +
    lines +
    '</svg>' +
    pins +
    '</div>'
  );
}
