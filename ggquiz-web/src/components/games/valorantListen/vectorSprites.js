// Hình vẽ dự phòng khi thiếu ảnh trong public/games/valorant-listen/.

function canvas(width, height, paint) {
  const node = document.createElement("canvas");
  node.width = width;
  node.height = height;
  paint(node.getContext("2d"), width, height);
  return node;
}

function shape(ctx, points, fill, stroke = "#05080c") {
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

const soldier = (glow) =>
  canvas(300, 600, (ctx) => {
    const armor = "#3a404a";
    const cloth = "#22262d";
    shape(ctx, [[95, 330], [140, 330], [110, 590], [55, 590]], cloth);
    shape(ctx, [[165, 330], [215, 330], [255, 590], [200, 590]], cloth);
    shape(ctx, [[80, 150], [220, 150], [200, 345], [100, 345]], armor);
    shape(ctx, [[60, 160], [100, 150], [95, 300], [45, 290]], cloth);
    shape(ctx, [[200, 150], [240, 160], [258, 290], [208, 300]], cloth);
    shape(ctx, [[112, 50], [188, 50], [200, 110], [172, 150], [128, 150], [100, 110]], armor);
    shape(ctx, [[120, 88], [180, 88], [170, 108], [130, 108]], glow);
    shape(ctx, [[40, 270], [270, 245], [272, 275], [44, 305]], "#14181e");
    shape(ctx, [[145, 180], [160, 200], [150, 320], [135, 200]], glow);
  });

const rifle = () =>
  canvas(900, 540, (ctx) => {
    shape(ctx, [[360, 540], [470, 300], [580, 340], [520, 540]], "#171b22");
    shape(ctx, [[700, 540], [640, 420], [760, 390], [880, 540]], "#171b22");
    shape(ctx, [[180, 90], [260, 100], [860, 380], [900, 500], [720, 500], [600, 340], [240, 180]], "#3d434d");
    shape(ctx, [[210, 100], [330, 160], [320, 200], [200, 145]], "#b23a44");
    shape(ctx, [[120, 68], [190, 92], [180, 120], [112, 96]], "#2a2f37");
    shape(ctx, [[480, 320], [570, 360], [520, 500], [440, 470]], "#1d2128");
    shape(ctx, [[430, 110], [530, 110], [545, 230], [440, 210]], "#2a2f37");
    shape(ctx, [[450, 125], [512, 125], [520, 190], [458, 182]], "#f5a53a");
  });

const cardBack = () =>
  canvas(360, 504, (ctx, w, h) => {
    shape(ctx, [[8, 8], [w - 8, 8], [w - 8, h - 8], [8, h - 8]], "#1b1730", "#e857a8");
    shape(ctx, [[w / 2, 90], [w / 2 + 110, h / 2], [w / 2, h - 90], [w / 2 - 110, h / 2]], "#3a2152", "#ff7ac0");
    shape(ctx, [[w / 2, 170], [w / 2 + 46, h / 2], [w / 2, h - 170], [w / 2 - 46, h / 2]], "#ff66b3", "#ffd0ec");
  });

const avatar = () =>
  canvas(256, 256, (ctx) => {
    shape(ctx, [[40, 256], [70, 170], [186, 170], [216, 256]], "#2b313b");
    shape(ctx, [[78, 60], [178, 60], [172, 150], [128, 190], [84, 150]], "#d9a67e");
    shape(ctx, [[70, 80], [90, 24], [170, 20], [190, 70], [150, 58], [96, 66]], "#181b21");
    shape(ctx, [[96, 100], [120, 98], [118, 108], [98, 110]], "#3fb6ff");
    shape(ctx, [[136, 98], [160, 100], [158, 110], [138, 108]], "#3fb6ff");
  });

const sonar = () =>
  canvas(256, 256, (ctx) => {
    ctx.strokeStyle = "#6b7bff";
    ctx.lineWidth = 8;
    for (const radius of [110, 84, 58]) {
      ctx.beginPath();
      ctx.arc(128, 128, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    shape(ctx, [[128, 84], [160, 128], [128, 172], [96, 128]], "#58e6ff", "#d6fbff");
  });

const BUILDERS = {
  "enemy-striker": () => soldier("#ff4655"),
  "enemy-sentinel": () => soldier("#5dffa0"),
  "rifle-viewmodel": rifle,
  "card-back": cardBack,
  "agent-avatar": avatar,
  "skill-sonar": sonar,
};

/** Nền dự phòng: bầu trời, tường cát và sàn lát, cùng tỉ lệ 16:9 với ảnh thật. */
function arena() {
  return canvas(1600, 900, (ctx, w, h) => {
    ctx.fillStyle = "#bfe0df";
    ctx.fillRect(0, 0, w, h);
    shape(ctx, [[0, 140], [430, 250], [430, 610], [0, 640]], "#c99b77");
    shape(ctx, [[430, 270], [770, 240], [770, 580], [430, 600]], "#c27a62");
    shape(ctx, [[880, 320], [1330, 320], [1330, 560], [880, 560]], "#d9ac7c");
    shape(ctx, [[1310, 330], [1600, 0], [1600, 760], [1310, 580]], "#d6a472");
    shape(ctx, [[940, 450], [1070, 450], [1070, 555], [940, 555]], "#5b47d6");
    shape(ctx, [[0, 620], [430, 590], [770, 570], [1310, 570], [1600, 750], [1600, 900], [0, 900]], "#8d8a86");
    shape(ctx, [[470, 480], [640, 480], [640, 740], [470, 720]], "#9a6b44");
  });
}

export const vectorSprite = (name) => (name === "arena-bg" ? arena() : BUILDERS[name]());
