// Original hand-plotted silhouettes. All coordinates describe the same visible fleet.
export const INK = {
  bg: '#081a2b', deep: '#0c2942', sea: '#13465b', teal: '#1c6170', wave: '#2e7e87',
  foam: '#7bb7ad', cream: '#f4e6bf', gold: '#f2bb59', orange: '#ef8957', red: '#d56156',
  muted: '#8dabb0', line: '#315465', panel: '#102b3d', dark: '#061523', green: '#9fc9a2',
};

export function drawPalm(p, x, y, size = 1) {
  p.line(x, y, x + 3 * size, y - 19 * size, '#825e49', 3 * size);
  const crown = [x + 3 * size, y - 19 * size];
  for (const [dx, dy] of [[-15, -2], [-11, -9], [1, -13], [13, -8], [16, 2]]) {
    p.poly([crown, [crown[0] + dx * size, crown[1] + dy * size], [crown[0] + dx * .7 * size, crown[1] + (dy + 7) * size]], '#79a58a');
  }
}

export function drawChest(p, x, y, s = 1, open = true) {
  const q = (a, b) => [x + a * s, y + b * s];
  p.ellipse(x + 4 * s, y + 25 * s, 48 * s, 11 * s, INK.dark);
  if (open) {
    p.poly([q(-37, -7), q(-33, -42), q(31, -46), q(38, -10)], '#835645');
    p.poly([q(-29, -11), q(-26, -34), q(25, -37), q(29, -12)], '#182e39');
    p.line(...q(-32, -40), ...q(31, -44), INK.gold, 3 * s);
    p.poly([q(-35, -8), q(34, -11), q(46, 0), q(-42, 4)], '#efc264');
    for (let i = 0; i < 9; i++) p.ellipse(x + (-26 + i * 7) * s, y + (-8 + (i % 3) * 3) * s, 6 * s, 3 * s, i % 2 ? INK.cream : INK.gold);
  }
  p.poly([q(-42, 0), q(43, -3), q(38, 28), q(-35, 29)], '#a76a42');
  p.poly([q(43, -3), q(53, -11), q(48, 18), q(38, 28)], '#624637');
  p.line(...q(-35, 11), ...q(38, 10), '#754932', 2 * s);
  for (const xx of [-26, 24]) p.poly([q(xx, -1), q(xx + 7, -1), q(xx + 7, 28), q(xx, 28)], INK.gold);
  p.rect(x - 4 * s, y + 4 * s, 12 * s, 13 * s, INK.gold);
  p.rect(x + 1 * s, y + 8 * s, 3 * s, 6 * s, INK.dark);
  if (open) {
    p.poly([q(-4, -18), q(9, -38), q(19, -23), q(6, -6)], '#9bdece');
    p.line(...q(8, -34), ...q(6, -10), INK.cream, 2 * s);
  }
}

export function drawShipSilhouette(p, x, y, scale = 1, kind = 'finch', angle = 0, flash = 0) {
  const friendly = kind === 'finch';
  const galleon = kind === 'galleon';
  const cutter = kind === 'cutter';
  const mirror = Math.cos(angle) < 0 ? -1 : 1;
  const q = (a, b) => [x + a * scale * mirror, y + (b + a * Math.sin(angle) * .15) * scale];
  const polygon = (points, c) => p.poly(points.map(([a, b]) => q(a, b)), c);
  const rope = (a, b, c, d, color = '#8aa6a1', w = 1) => p.line(...q(a, b), ...q(c, d), color, Math.max(1, w * scale));
  p.ellipse(x + 5, y + 19 * scale, 70 * scale, 13 * scale, '#0a2d40');
  for (let i = 0; i < 4; i++) p.line(x - mirror * (62 + i * 8) * scale, y + (8 + i * 4) * scale, x - mirror * (90 + i * 10) * scale, y + (12 + i * 3) * scale, i % 2 ? '#447c85' : '#6da29e', 2 * scale);
  const hull = galleon ? [[-68,-4],[-60,-19],[-38,-16],[49,-14],[73,-7],[52,24],[-43,24],[-58,14]] : [[-65,-5],[-54,-15],[-39,-12],[46,-10],[72,-20],[55,12],[36,23],[-42,21]];
  polygon(hull, friendly ? '#873f40' : '#403d50');
  polygon([[-59,1],[59,-3],[45,12],[-43,14]], friendly ? '#b75b48' : '#79606a');
  polygon([[-48,14],[45,13],[34,22],[-39,20]], friendly ? '#52313a' : '#2b3446');
  rope(-60, -5, 64, -9, INK.gold, 3);
  rope(-47, 9, 50, 6, friendly ? '#efad62' : '#b19a8e', 2);
  polygon([[-53,-16],[-40,-16],[-38,-6],[-55,-4]], '#d1a266');
  polygon([[-47,-22],[-34,-22],[-34,-13],[-49,-12]], '#5a3c38');
  for (const a of [-29, -7, 15, 36]) {
    polygon([[a,-3],[a+9,-3],[a+8,3],[a,3]], INK.dark);
    rope(a+4, -2, a+7, -13, '#233543', 4);
  }
  rope(-2, -10, -2, -110, '#c9aa78', 3);
  rope(36, -10, 36, cutter ? -73 : -92, '#c9aa78', 2);
  rope(-1, -110, -52, -12); rope(-1, -110, 61, -15);
  rope(36, -91, -26, -12); rope(-1, -94, 36, -90);
  rope(-38, -89, 27, -89, '#bd9e78', 3);
  rope(-44, -43, 27, -43, '#bd9e78', 3);
  const sail = friendly ? INK.cream : cutter ? '#db8a76' : '#d9d8bd';
  polygon([[-37,-86],[25,-86],[19,-67],[23,-48],[-35,-48],[-29,-66]], sail);
  polygon([[-42,-40],[26,-40],[20,-21],[-35,-22]], friendly ? '#d4c899' : '#b1baa5');
  polygon([[38,-86],[67,-30],[39,-31]], friendly ? '#f7edcf' : '#becfc0');
  rope(-4, -85, -4, -50, '#a9b094');
  rope(-34, -63, 21, -64, '#c1bf9b');
  if (!friendly) {
    p.circle(...q(-7, -70), 6 * scale, '#465064');
    p.rect(...q(-12, -68), 10 * scale, 3 * scale, '#465064');
    rope(-18, -58, 3, -49, '#465064', 2);
    rope(-18, -49, 3, -58, '#465064', 2);
  } else {
    polygon([[-11,-77],[-1,-81],[8,-73],[-3,-63]], '#b15b44');
    polygon([[-5,-78],[0,-75],[-3,-68],[-8,-72]], '#f0c174');
  }
  polygon([[-1,-111],[24,-109],[19,-101],[-1,-104]], friendly ? '#efaa58' : '#cc5f56');
  polygon([[37,-93],[58,-92],[52,-85],[37,-87]], friendly ? '#9bd0b5' : '#cc5f56');
  if (galleon) {
    rope(-35, -15, -35, -73, '#c9aa78', 2);
    polygon([[-38,-70],[-62,-70],[-57,-39],[-37,-37]], '#bbceb9');
    polygon([[-67,-20],[-53,-20],[-53,-34],[-65,-35]], '#644b55');
  }
  if (flash) {
    for (const a of [-24, 0, 26]) {
      polygon([[a,-8],[a-6,-23],[a+1,-19],[a+5,-32],[a+9,-18],[a+19,-21],[a+13,-6]], INK.orange);
      p.circle(...q(a+5, -12), 5 * scale, INK.cream);
    }
  }
}

export function drawHarborTown(p, x, y, scale = 1) {
  const q = (a, b) => [x + a * scale, y + b * scale];
  p.ellipse(x, y + 9 * scale, 132 * scale, 32 * scale, '#2b6b6d');
  p.poly([q(-133,10),q(-113,-4),q(-89,-20),q(-34,-13),q(17,-34),q(80,-25),q(128,1),q(97,29),q(-74,36)], '#b49e70');
  p.poly([q(-118,7),q(-84,-13),q(-37,-8),q(16,-24),q(75,-18),q(109,0),q(81,17),q(-66,24)], '#46695e');
  for (let i = 0; i < 6; i++) {
    const xx = -90 + i * 30, yy = -8 + (i % 2) * 5;
    p.poly([q(xx,yy),q(xx+23,yy),q(xx+23,yy-25),q(xx,yy-25)], i % 2 ? '#e1bc80' : '#e8d5a4');
    p.poly([q(xx-3,yy-25),q(xx+11,yy-38),q(xx+27,yy-25)], i % 2 ? '#a85849' : '#c27a50');
    p.rect(...q(xx+8,yy-17), 6 * scale, 9 * scale, '#233c42');
  }
  p.poly([q(64,-20),q(69,-73),q(81,-73),q(87,-21)], '#e5dab4');
  p.rect(...q(67,-61), 15 * scale, 7 * scale, '#92544b');
  p.poly([q(64,-73),q(75,-86),q(87,-73)], '#d38b54');
  p.rect(...q(69,-75), 12 * scale, 5 * scale, '#f2bd5d');
  p.poly([q(3,12),q(20,10),q(35,54),q(20,58)], '#8f674c');
  for (let i = 0; i < 5; i++) p.line(...q(7+i*3,18+i*7), ...q(23+i*3,17+i*7), '#c7a67a', 2 * scale);
  drawPalm(p, x - 107 * scale, y + 1 * scale, scale * 1.25);
  drawPalm(p, x + 106 * scale, y - 2 * scale, scale * 1.1);
}
