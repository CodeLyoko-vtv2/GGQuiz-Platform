// Khẩu súng góc nhìn thứ nhất: nhịp thở, giật khi bắn, ống ngắm, hạ súng và thay đạn.

// Điểm trên ảnh súng đã cắt viền (tỉ lệ theo rộng, cao)
const MUZZLE = [0.22, 0.095];
// Kính ngắm, để đưa vào giữa khi bật ADS
const OPTIC = 0.544;

const lerp = (a, b, t) => a + (b - a) * t;

/** Vị trí khẩu súng trong khung hình; `pose`: { time, sway, ads, recoil, lower, reload, lift }. */
export function placeGun(sprite, width, height, pose) {
  const aspect = sprite.width / sprite.height;
  const wide = Math.min(width * (width < height ? 0.85 : 0.44), height * 0.51 * aspect);
  const gunWidth = wide * (1 + 0.1 * pose.ads);
  const gunHeight = gunWidth / aspect;
  const breathe = 1 - pose.ads * 0.8;
  const reload = Math.sin(Math.PI * pose.reload);

  // Ảnh súng bị cắt ở mép phải và dưới: luôn để hai mép đó nằm ngoài khung
  const hipX = width - gunWidth * 0.92;
  const hipY = height - gunHeight * 0.95;
  const adsX = width / 2 - OPTIC * gunWidth;
  const adsY = height - gunHeight * 0.5;

  const x =
    lerp(hipX, adsX, pose.ads) + Math.sin(pose.time * 1.3) * 6 * breathe + pose.sway * width * 0.015 + pose.recoil * 22;
  const y =
    lerp(hipY, adsY, pose.ads) +
    Math.sin(pose.time * 2.6) * 4 * breathe +
    pose.recoil * 16 +
    pose.lower * gunHeight * 1.15 +
    reload * gunHeight * 0.32 -
    pose.lift;
  const angle = pose.recoil * 0.035 + pose.lower * 0.35 - reload * 0.28 + pose.ads * 0.1;

  // Xoay quanh góc dưới phải (vai người cầm súng)
  const pivot = [x + gunWidth, y + gunHeight];
  const point = ([u, v]) => {
    const dx = x + u * gunWidth - pivot[0];
    const dy = y + v * gunHeight - pivot[1];
    return [pivot[0] + dx * Math.cos(angle) - dy * Math.sin(angle), pivot[1] + dx * Math.sin(angle) + dy * Math.cos(angle)];
  };
  return { pivot, angle, width: gunWidth, height: gunHeight, muzzle: point(MUZZLE) };
}

export function drawGun(ctx, sprite, gun) {
  ctx.save();
  ctx.translate(...gun.pivot);
  ctx.rotate(gun.angle);
  ctx.drawImage(sprite, -gun.width, -gun.height, gun.width, gun.height);
  ctx.restore();
}

export function drawMuzzleFlash(ctx, [x, y], size, power) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = power;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size);
  glow.addColorStop(0, "#fffbe0");
  glow.addColorStop(0.35, "rgba(255,170,60,0.85)");
  glow.addColorStop(1, "rgba(255,80,20,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(x, y);
  ctx.rotate(Math.random() * Math.PI);
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 ? size * 0.18 : size * (0.6 + Math.random() * 0.5);
    const turn = (i / 10) * Math.PI * 2;
    ctx.lineTo(Math.cos(turn) * radius, Math.sin(turn) * radius);
  }
  ctx.fill();
  ctx.restore();
}
