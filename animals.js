// Fantasidjur som ritas som SVG. Varje djur = en grundform + färger + tillbehör.
(function () {
  'use strict';
  const INK = '#2B2240';
  const OL = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;

  const c = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const e = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const star = (x, y, s, fill) =>
    p(`M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`, fill);

  function eyes(y, dx = 20, r = 11) {
    let s = '';
    for (const x of [100 - dx, 100 + dx]) {
      s += c(x, y, r, INK) + c(x - r * 0.3, y - r * 0.35, r * 0.38, '#fff') + c(x + r * 0.35, y + r * 0.3, r * 0.16, '#fff');
    }
    return s;
  }
  const cheeks = (y, dx = 34) => e(100 - dx, y, 9, 5, '#FF8FB1', 'opacity=".6"') + e(100 + dx, y, 9, 5, '#FF8FB1', 'opacity=".6"');
  const smile = (y, w = 8) => p(`M${100 - w} ${y}Q100 ${y + w} ${100 + w} ${y}`, 'none', `stroke="${INK}" stroke-width="3" stroke-linecap="round"`);
  const catMouth = y => p(`M92 ${y}Q96 ${y + 6} 100 ${y}Q104 ${y + 6} 108 ${y}`, 'none', `stroke="${INK}" stroke-width="3" stroke-linecap="round"`) +
    p(`M96 ${y - 6}L104 ${y - 6}L100 ${y - 1}Z`, '#FF6F91');
  const beak = y => p(`M90 ${y}L110 ${y}L100 ${y + 12}Z`, '#FFA62B', OL);
  const feet = (fill, y = 182) => e(78, y, 15, 8, fill, OL) + e(122, y, 15, 8, fill, OL);
  const basicBody = col => e(100, 148, 48, 36, col.a, OL) + e(100, 156, 28, 22, col.b) + feet(col.a);

  // ---------- Grundformer ----------
  const BASES = {
    cat(col) {
      return {
        back: p('M140 160Q182 150 168 104', 'none', `stroke="${INK}" stroke-width="16" stroke-linecap="round"`) +
              p('M140 160Q182 150 168 104', 'none', `stroke="${col.a}" stroke-width="10" stroke-linecap="round"`),
        main: basicBody(col) +
          p('M60 74L64 26L96 52Z', col.a, OL) + p('M140 74L136 26L104 52Z', col.a, OL) +
          p('M67 62L68 38L86 52Z', col.b) + p('M133 62L132 38L114 52Z', col.b) +
          c(100, 90, 46, col.a, OL) + eyes(88) + cheeks(104) + catMouth(108) +
          p('M50 100L70 102M50 110L70 107M150 100L130 102M150 110L130 107', 'none', `stroke="${INK}" stroke-width="2" stroke-linecap="round"`),
        top: 44, eyeY: 88, eyeDx: 20,
      };
    },
    fox(col) {
      return {
        back: e(158, 140, 18, 40, col.a, OL + ' transform="rotate(35 158 140)"') + e(170, 118, 10, 14, col.b, 'transform="rotate(35 170 118)"'),
        main: basicBody(col) +
          p('M56 80L58 20L98 50Z', col.a, OL) + p('M144 80L142 20L102 50Z', col.a, OL) +
          p('M64 66L64 34L88 52Z', INK, 'opacity=".75"') + p('M136 66L136 34L112 52Z', INK, 'opacity=".75"') +
          c(100, 92, 46, col.a, OL) + e(100, 112, 30, 22, col.b) + eyes(86) + cheeks(104, 36) +
          e(100, 104, 7, 5, INK) + smile(112, 6),
        top: 46, eyeY: 86, eyeDx: 20,
      };
    },
    bunny(col) {
      return {
        back: c(146, 162, 14, '#fff', OL),
        main: e(80, 40, 13, 36, col.a, OL + ' transform="rotate(-8 80 40)"') + e(120, 40, 13, 36, col.a, OL + ' transform="rotate(8 120 40)"') +
          e(80, 42, 6, 26, col.c, 'transform="rotate(-8 80 42)"') + e(120, 42, 6, 26, col.c, 'transform="rotate(8 120 42)"') +
          basicBody(col) + c(100, 94, 44, col.a, OL) + eyes(90) + cheeks(106) +
          e(100, 104, 5, 4, '#FF6F91') + p('M100 108L100 112M92 112Q100 120 108 112', 'none', `stroke="${INK}" stroke-width="3" stroke-linecap="round"`) +
          p('M96 116h8v6h-8z', '#fff', `stroke="${INK}" stroke-width="1.5"`),
        top: 50, eyeY: 90, eyeDx: 20,
      };
    },
    bear(col) {
      return {
        back: '',
        main: basicBody(col) + c(62, 56, 17, col.a, OL) + c(138, 56, 17, col.a, OL) + c(62, 56, 9, col.b) + c(138, 56, 9, col.b) +
          c(100, 92, 46, col.a, OL) + e(100, 110, 20, 15, col.b) + e(100, 104, 8, 6, INK) + eyes(88) + cheeks(106, 36) + smile(114, 6),
        top: 46, eyeY: 88, eyeDx: 20,
      };
    },
    panda(col) {
      return {
        back: '',
        main: e(100, 148, 48, 36, col.a, OL) + e(56, 150, 13, 22, col.c, OL) + e(144, 150, 13, 22, col.c, OL) + feet(col.c) +
          c(62, 56, 17, col.c, OL) + c(138, 56, 17, col.c, OL) +
          c(100, 92, 46, col.a, OL) +
          e(80, 90, 14, 17, col.c, 'transform="rotate(25 80 90)"') + e(120, 90, 14, 17, col.c, 'transform="rotate(-25 120 90)"') +
          eyes(89, 20, 7) + e(100, 106, 7, 5, INK) + cheeks(108, 36) + smile(112, 6),
        top: 46, eyeY: 89, eyeDx: 20,
      };
    },
    lion(col) {
      let mane = '';
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        mane += c((100 + Math.cos(ang) * 50).toFixed(1), (92 + Math.sin(ang) * 50).toFixed(1), 20, col.c, OL);
      }
      return {
        back: p('M140 160Q180 160 172 130', 'none', `stroke="${INK}" stroke-width="9" stroke-linecap="round"`) + c(172, 126, 10, col.c, OL),
        main: basicBody(col) + mane + c(100, 92, 50, col.c) +
          c(66, 58, 12, col.a, OL) + c(134, 58, 12, col.a, OL) +
          c(100, 92, 42, col.a, OL) + e(100, 110, 20, 14, col.b) + e(100, 104, 8, 6, INK) + eyes(88) + cheeks(104, 32) + smile(114, 6),
        top: 40, eyeY: 88, eyeDx: 20,
      };
    },
    owl(col) {
      return {
        back: '',
        main: e(48, 128, 16, 36, col.c, OL + ' transform="rotate(15 48 128)"') + e(152, 128, 16, 36, col.c, OL + ' transform="rotate(-15 152 128)"') +
          p('M60 64L54 34L84 52Z', col.a, OL) + p('M140 64L146 34L116 52Z', col.a, OL) +
          e(100, 118, 56, 66, col.a, OL) + e(100, 142, 36, 38, col.b) +
          p('M86 136q6 6 12 0M102 136q6 6 12 0M94 150q6 6 12 0M86 164q6 6 12 0M102 164q6 6 12 0', 'none', `stroke="${col.c}" stroke-width="3" stroke-linecap="round"`) +
          c(78, 92, 20, '#fff', OL) + c(122, 92, 20, '#fff', OL) + eyes(92, 22, 11) + beak(104) + feet('#FFA62B', 186),
        top: 54, eyeY: 92, eyeDx: 22,
      };
    },
    penguin(col) {
      return {
        back: '',
        main: e(52, 128, 12, 30, col.a, OL + ' transform="rotate(20 52 128)"') + e(148, 128, 12, 30, col.a, OL + ' transform="rotate(-20 148 128)"') +
          feet('#FFA62B', 184) +
          e(100, 116, 52, 68, col.a, OL) + e(100, 136, 36, 44, col.b) + c(84, 90, 20, col.b) + c(116, 90, 20, col.b) +
          eyes(90, 18, 9) + cheeks(104, 30) + beak(100),
        top: 50, eyeY: 90, eyeDx: 18,
      };
    },
    frog(col) {
      return {
        back: '',
        main: e(100, 152, 50, 32, col.a, OL) + e(100, 158, 30, 20, col.b) + feet(col.a, 184) +
          c(70, 72, 20, col.a, OL) + c(130, 72, 20, col.a, OL) +
          e(100, 106, 58, 38, col.a, OL) + p('M58 92Q100 66 142 92', col.a) +
          c(70, 72, 13, '#fff') + c(130, 72, 13, '#fff') + eyes(73, 30, 9) +
          cheeks(112, 38) + p('M76 112Q100 132 124 112', 'none', `stroke="${INK}" stroke-width="3" stroke-linecap="round"`),
        top: 52, eyeY: 73, eyeDx: 30,
      };
    },
    dragon(col) {
      return {
        back: p('M138 160Q186 170 176 120L188 112L170 108Z', col.a, OL) +
              p('M70 122L18 78Q30 108 20 124Q40 118 42 136Q56 126 72 140Z', col.c, OL + ' opacity=".9"') +
              p('M130 122L182 78Q170 108 180 124Q160 118 158 136Q144 126 128 140Z', col.c, OL + ' opacity=".9"'),
        main: basicBody(col) +
          p('M84 160h32M86 150h28M88 170h24', 'none', `stroke="${col.c}" stroke-width="3" stroke-linecap="round" opacity=".6"`) +
          p('M72 56Q60 30 72 16Q74 36 86 48Z', col.c, OL) + p('M128 56Q140 30 128 16Q126 36 114 48Z', col.c, OL) +
          c(100, 92, 46, col.a, OL) +
          p('M90 48L100 34L110 48Z', col.c, OL) +
          e(100, 112, 24, 15, col.b) + c(93, 108, 2.5, INK) + c(107, 108, 2.5, INK) + eyes(88) + cheeks(104, 36) + smile(116, 7),
        top: 44, eyeY: 88, eyeDx: 20,
      };
    },
    turtle(col) {
      let hex = '';
      [[100, 132], [76, 144], [124, 144], [88, 160], [112, 160], [64, 160], [136, 160]].forEach(([x, y]) => { hex += c(x, y, 9, col.b, 'opacity=".55"'); });
      return {
        back: '',
        main: e(56, 176, 15, 10, col.a, OL) + e(144, 176, 15, 10, col.a, OL) +
          p('M38 168Q38 108 100 108Q162 108 162 168Z', col.c, OL) + hex +
          p('M34 168h132', 'none', `stroke="${INK}" stroke-width="6" stroke-linecap="round"`) +
          c(100, 74, 40, col.a, OL) + eyes(72, 17, 10) + cheeks(86, 28) + smile(92, 7),
        top: 34, eyeY: 72, eyeDx: 17,
      };
    },
    unicorn(col) {
      const mane = ['#FF6B8B', '#FFB347', '#FFE45C', '#7ED957', '#5CC8FF', '#A78BFA'];
      let m = '';
      mane.forEach((mc, i) => { m += c(58 - (i % 2) * 6, 52 + i * 14, 15, mc, OL); });
      return {
        back: p('M140 160Q186 150 170 108', 'none', `stroke="${INK}" stroke-width="18" stroke-linecap="round"`) +
              p('M140 160Q186 150 170 108', 'none', `stroke="${mane[4]}" stroke-width="12" stroke-linecap="round"`),
        main: basicBody(col) +
          p('M66 60L70 26L90 48Z', col.a, OL) + p('M134 60L130 26L110 48Z', col.a, OL) +
          e(100, 92, 44, 48, col.a, OL) + m +
          e(100, 120, 30, 18, col.b, OL) + c(91, 120, 3, INK) + c(109, 120, 3, INK) +
          eyes(86) + cheeks(102, 34) +
          p('M90 48L100 6L110 48Z', '#FFD23F', OL) + p('M93 36L107 32M95 24L105 21', 'none', `stroke="${INK}" stroke-width="2"`),
        top: 44, eyeY: 86, eyeDx: 20, hasHorn: true,
      };
    },
    axolotl(col) {
      let g = '';
      [[-1, 0], [1, 0]].forEach(([side]) => {
        [-18, 0, 18].forEach((dy, i) => {
          const x1 = 100 + side * 48, y1 = 92 + dy, x2 = 100 + side * 76, y2 = 74 + dy + i * 6;
          g += p(`M${x1} ${y1}Q${(x1 + x2) / 2} ${y1 - 14} ${x2} ${y2}`, 'none', `stroke="${INK}" stroke-width="13" stroke-linecap="round"`) +
               p(`M${x1} ${y1}Q${(x1 + x2) / 2} ${y1 - 14} ${x2} ${y2}`, 'none', `stroke="${col.c}" stroke-width="7" stroke-linecap="round"`);
        });
      });
      return {
        back: p('M136 160Q176 168 180 140Q168 150 150 146Z', col.a, OL),
        main: g + basicBody(col) + e(100, 96, 54, 42, col.a, OL) + eyes(92, 26, 8) + cheeks(106, 38) +
          p('M80 106Q100 120 120 106', 'none', `stroke="${INK}" stroke-width="3" stroke-linecap="round"`),
        top: 54, eyeY: 92, eyeDx: 26,
      };
    },
    octopus(col) {
      let t = '';
      [52, 72, 92, 108, 128, 148].forEach((x, i) => {
        const dir = i < 3 ? -1 : 1;
        const d = `M${x} 128Q${x + dir * 4} 158 ${x - dir * 8} 176Q${x - dir * 12} 186 ${x + dir * 2} 184`;
        t += p(d, 'none', `stroke="${INK}" stroke-width="18" stroke-linecap="round"`) + p(d, 'none', `stroke="${col.a}" stroke-width="12" stroke-linecap="round"`);
      });
      return {
        back: '',
        main: t + e(100, 92, 56, 58, col.a, OL) + c(72, 62, 7, col.c, 'opacity=".8"') + c(126, 56, 9, col.c, 'opacity=".8"') + c(112, 40, 5, col.c, 'opacity=".8"') +
          eyes(98, 20, 11) + cheeks(114, 34) + smile(118, 7),
        top: 34, eyeY: 98, eyeDx: 20,
      };
    },
    chick(col) {
      return {
        back: '',
        main: feet('#FFA62B', 184) + c(100, 118, 62, col.a, OL) +
          e(44, 128, 12, 22, col.a, OL + ' transform="rotate(25 44 128)"') + e(156, 128, 12, 22, col.a, OL + ' transform="rotate(-25 156 128)"') +
          e(100, 142, 34, 28, col.b) +
          p('M100 58Q92 40 100 34Q104 46 100 58Q110 42 118 44Q110 52 100 58', col.c, OL) +
          eyes(104, 22, 10) + cheeks(118, 36) + beak(112),
        top: 56, eyeY: 104, eyeDx: 22,
      };
    },
  };

  // ---------- Tillbehör ----------
  function extrasBack(x, col) {
    let s = '';
    if (x.includes('rainbow')) {
      ['#FF6B8B', '#FFB347', '#FFE45C', '#7ED957', '#5CC8FF', '#A78BFA'].forEach((rc, i) => {
        const r = 92 - i * 9;
        s += p(`M${100 - r} 140A${r} ${r} 0 0 1 ${100 + r} 140`, 'none', `stroke="${rc}" stroke-width="9" opacity=".85"`);
      });
    }
    if (x.includes('wings')) {
      s += e(52, 104, 34, 20, col.c, `opacity=".75" stroke="#fff" stroke-width="3" transform="rotate(-35 52 104)"`) +
           e(58, 136, 24, 14, col.c, `opacity=".75" stroke="#fff" stroke-width="3" transform="rotate(20 58 136)"`) +
           e(148, 104, 34, 20, col.c, `opacity=".75" stroke="#fff" stroke-width="3" transform="rotate(35 148 104)"`) +
           e(142, 136, 24, 14, col.c, `opacity=".75" stroke="#fff" stroke-width="3" transform="rotate(-20 142 136)"`);
    }
    if (x.includes('batwings')) {
      s += p('M72 122L16 76Q28 108 18 124Q38 118 40 136Q54 126 72 140Z', col.c, OL) +
           p('M128 122L184 76Q172 108 182 124Q162 118 160 136Q146 126 128 140Z', col.c, OL);
    }
    return s;
  }

  function extrasFront(x, col, b) {
    let s = '';
    const t = b.top;
    if (x.includes('spots')) {
      [[74, 140, 6], [124, 136, 5], [118, 166, 7], [80, 166, 4]].forEach(([sx, sy, r]) => { s += c(sx, sy, r, col.c, 'opacity=".7"'); });
    }
    if (x.includes('stripes')) {
      s += p('M70 130q8 6 0 14M130 130q-8 6 0 14M100 46q-6 10 0 20', 'none', `stroke="${col.c}" stroke-width="5" stroke-linecap="round"`);
    }
    if (x.includes('galaxy')) {
      [[70, 140], [128, 150], [112, 132], [84, 168], [134, 170], [64, 104], [138, 74], [80, 60]].forEach(([sx, sy], i) => {
        s += i % 3 === 0 ? star(sx, sy, 5, '#fff') : c(sx, sy, 2, '#fff');
      });
    }
    if (x.includes('glasses')) {
      const y = b.eyeY, dx = b.eyeDx;
      s += c(100 - dx, y, 15, 'none', `stroke="${INK}" stroke-width="3"`) + c(100 + dx, y, 15, 'none', `stroke="${INK}" stroke-width="3"`) +
           p(`M${100 - dx + 15} ${y}L${100 + dx - 15} ${y}`, 'none', `stroke="${INK}" stroke-width="3"`);
    }
    if (x.includes('horn') && !b.hasHorn) {
      s += p(`M91 ${t + 4}L100 ${t - 34}L109 ${t + 4}Z`, '#FFD23F', OL) +
           p(`M94 ${t - 8}L106 ${t - 11}M96 ${t - 20}L104 ${t - 22}`, 'none', `stroke="${INK}" stroke-width="2"`);
    }
    if (x.includes('crown')) {
      const y = t + 4;
      s += p(`M78 ${y}L76 ${y - 22}L88 ${y - 12}L100 ${y - 28}L112 ${y - 12}L124 ${y - 22}L122 ${y}Z`, '#FFD23F', OL) +
           c(100, y - 8, 4, '#FF5FA2') + c(86, y - 6, 3, '#5CC8FF') + c(114, y - 6, 3, '#7ED957');
    }
    if (x.includes('halo')) s += e(100, t - 18, 28, 8, 'none', 'stroke="#FFE45C" stroke-width="6"');
    if (x.includes('bow')) {
      const bx = 134, by = t + 10;
      s += p(`M${bx} ${by}L${bx - 18} ${by - 12}L${bx - 18} ${by + 12}Z`, '#FF5FA2', OL) +
           p(`M${bx} ${by}L${bx + 18} ${by - 12}L${bx + 18} ${by + 12}Z`, '#FF5FA2', OL) + c(bx, by, 6, '#FF8FB1', OL);
    }
    if (x.includes('flower')) {
      const fx = 66, fy = t + 10;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        s += c((fx + Math.cos(a) * 9).toFixed(1), (fy + Math.sin(a) * 9).toFixed(1), 7, col.c, OL);
      }
      s += c(fx, fy, 6, '#FFE45C', OL);
    }
    if (x.includes('sparkles')) {
      s += star(30, 40, 10, '#FFE45C') + star(172, 52, 8, '#FFE45C') + star(24, 150, 7, '#FFFFFF') + star(178, 160, 9, '#FFE45C');
    }
    return s;
  }

  function svg(animal) {
    const col = { a: animal.a, b: animal.b, c: animal.c };
    const base = BASES[animal.base](col);
    const x = animal.x || [];
    return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${animal.name}">` +
      e(100, 190, 56, 7, '#000', 'opacity=".12"') +
      extrasBack(x, col) + base.back + base.main + extrasFront(x, col, base) +
      '</svg>';
  }

  // ---------- Samlingen ----------
  const LIST = [
    // Nivå 1: Godisängen
    ['Molnkanin',         'bunny',   '#EAF4FF', '#FFFFFF', '#A7C8FF', ['wings']],
    ['Blixtgroda',        'frog',    '#B6F03C', '#F3FFC9', '#FFD23F', ['stripes']],
    ['Bubbelbläckfisk',   'octopus', '#FF7EB6', '#FFD3E6', '#FFFFFF', ['spots']],
    ['Sockervaddsbjörn',  'bear',    '#FFB3D9', '#FFF0F7', '#A6E3FF', ['bow']],
    ['Godispanda',        'panda',   '#FFF5FB', '#FFFFFF', '#FF5FA2', ['bow']],
    ['Molnlejon',         'lion',    '#FFD08A', '#FFF1D6', '#B8D8FF', []],
    ['Jordgubbsgroda',    'frog',    '#FF5B6E', '#FFE3E6', '#7ED957', ['spots']],
    ['Persikekanin',      'bunny',   '#FFB38A', '#FFE9DB', '#FF7E9D', ['flower']],
    ['Lakritsräv',        'fox',     '#4A4A5E', '#F2F2F2', '#FF6FB5', ['bow']],
    ['Citronkyckling',    'chick',   '#FFF06A', '#FFFBD0', '#9BE15D', ['flower']],
    // Nivå 2: Trollskogen
    ['Drakkatt',          'cat',     '#FF8A5B', '#FFE0C2', '#7A3EF0', ['batwings']],
    ['Glittersköldpadda', 'turtle',  '#7EDDB0', '#FFF4B8', '#36B5A2', ['sparkles']],
    ['Stjärnräv',         'fox',     '#FF9F43', '#FFF5E6', '#5B3BC4', ['sparkles']],
    ['Solrosaxolotl',     'axolotl', '#FFD35C', '#FFF2C2', '#FF8C42', ['flower']],
    ['Kometkyckling',     'chick',   '#FFE45C', '#FFF6B8', '#FF9F1C', ['sparkles']],
    ['Vulkandrake',       'dragon',  '#FF5B4A', '#FFD28A', '#8A2BE2', []],
    ['Blåbärsbjörn',      'bear',    '#5B6CFF', '#DDE1FF', '#A3F0C8', ['flower']],
    ['Mintuggla',         'owl',     '#7EE0C3', '#EFFFF8', '#2BB39A', ['glasses']],
    ['Stormuggla',        'owl',     '#7C8BA6', '#E3E9F2', '#FFD23F', ['stripes']],
    ['Tuggummiaxolotl',   'axolotl', '#7FD6FF', '#E3F6FF', '#FF7EB6', ['bow']],
    // Nivå 3: Regnbågsdalen
    ['Regnbågsuggla',     'owl',     '#8E7CF0', '#FFE9A8', '#FF8FB1', ['rainbow', 'sparkles']],
    ['Måndrake',          'dragon',  '#6C7BFF', '#D8DEFF', '#FFD95A', ['sparkles']],
    ['Havsenhörning',     'unicorn', '#9FE2FF', '#E6FAFF', '#3DA5FF', ['sparkles']],
    ['Rosenaxolotl',      'axolotl', '#FFB5D0', '#FFE6EF', '#FF5C93', ['crown']],
    ['Pepparkakslejon',   'lion',    '#D9863B', '#FFE0B8', '#8B4A1B', ['sparkles']],
    ['Mandarinpingvin',   'penguin', '#FF9F43', '#FFFDF2', '#FFE066', ['halo']],
    ['Neonbläckfisk',     'octopus', '#3BE8B0', '#C6FFF0', '#7C4DFF', ['sparkles']],
    ['Diskokatt',         'cat',     '#FF5FD2', '#FFD6F4', '#5CE1FF', ['glasses', 'sparkles']],
    ['Honungsbjörn',      'bear',    '#FFD45C', '#FFF4C9', '#FF7EB6', ['wings']],
    ['Fjärilsräv',        'fox',     '#FF7EB6', '#FFE6F1', '#7BD3FF', ['wings']],
    // Nivå 4: Stjärnriket
    ['Kristallpingvin',   'penguin', '#4A6CF7', '#F2F7FF', '#9FE8FF', ['crown']],
    ['Regnbågsenhörning', 'unicorn', '#FFFFFF', '#FFE6F2', '#FF7EB6', ['rainbow']],
    ['Galaxkatt',         'cat',     '#3B2A73', '#6A55C2', '#FFD95A', ['galaxy', 'sparkles']],
    ['Isdrake',           'dragon',  '#8FE3FF', '#E8FAFF', '#FFFFFF', ['sparkles', 'crown']],
    ['Kosmossköldpadda',  'turtle',  '#A58BFF', '#E7DEFF', '#3B2A73', ['galaxy', 'sparkles']],
    ['Smaragddrake',      'dragon',  '#2ECC71', '#C9F7DA', '#FFD23F', ['crown']],
    ['Månskenskanin',     'bunny',   '#C9C2FF', '#F2EFFF', '#FFF3A3', ['halo', 'horn']],
    ['Kungapanda',        'panda',   '#FFFFFF', '#FFFFFF', '#6C7BFF', ['crown']],
    ['Drömenhörning',     'unicorn', '#E8D9FF', '#FFF0FB', '#B388FF', ['wings', 'sparkles']],
    ['Prinsesskyckling',  'chick',   '#FFC2E0', '#FFF0F7', '#FF8FB1', ['wings', 'crown']],
  ];

  const slug = s => s.toLowerCase().replace(/å|ä/g, 'a').replace(/ö/g, 'o').replace(/[^a-z0-9]+/g, '-');
  window.ANIMALS = LIST.map(([name, base, a, b, cc, x], i) => ({ id: slug(name), name, base, a, b, c: cc, x, world: Math.floor(i / 10) + 1 }));
  // Fyra nivåer med tio djur var. min/max = ordsvårighet (1–10) inom nivån.
  window.WORLDS = [
    { n: 1, name: 'Godisängen',    min: 1, max: 3,  start: 2 },
    { n: 2, name: 'Trollskogen',   min: 3, max: 5,  start: 3 },
    { n: 3, name: 'Regnbågsdalen', min: 5, max: 8,  start: 5 },
    { n: 4, name: 'Stjärnriket',   min: 8, max: 10, start: 8 },
  ];
  window.animalSvg = id => {
    const a = window.ANIMALS.find(x => x.id === id);
    return a ? svg(a) : '';
  };
})();
