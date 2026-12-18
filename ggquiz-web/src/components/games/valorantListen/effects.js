// Hiệu ứng ngắn hạn trên sân: đường đạn, tia lửa, địch gục, thẻ bay về tay và các lớp phủ toàn màn.

export function createEffects() {
  let tracers = [];
  let sparks = [];
  let ghosts = [];
  let flyers = [];
  let rings = [];

  return {
    /** Loạt `count` viên từ `from` tới `to`, viên sau trễ hơn viên trước. */
    burst(from, to, color, count = 3) {
      for (let i = 0; i < count; i += 1) {
        const jitter = () => (Math.random() - 0.5) * 14;
        tracers.push({ from, to: [to[0] + jitter(), to[1] + jitter()], color, t: -i * 0.085, life: 0.13 });
      }
    },
    impact([x, y], color, count = 20) {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 280;
        sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 80, t: 0, life: 0.35 + Math.random() * 0.35, color });
      }
    },
    ghost(data) {
      ghosts.push({ ...data, t: 0, life: 0.75, tilt: Math.random() < 0.5 ? -1 : 1 });
    },
    /** Lá bài bay từ chỗ địch gục về bộ bài ở góc dưới phải. */
    flyCard(sprite, from, to, height) {
      flyers.push({ sprite, from, to, height, t: -0.15, life: 0.85 });
    },
    sonarPing() {
      for (let i = 0; i < 4; i += 1) rings.push({ t: -i * 0.18, life: 1.2 });
    },

    update(delta) {
      const step = (list) => list.filter((item) => (item.t += delta) < item.life);
      tracers = step(tracers);
      ghosts = step(ghosts);
      flyers = step(flyers);
      rings = step(rings);
      sparks = step(sparks);
      for (const spark of sparks) {
        spark.vy += 620 * delta;
        spark.x += spark.vx * delta;
        spark.y += spark.vy * delta;
      }
    },

    drawGhosts(ctx) {
      for (const ghost of ghosts) {
        const p = ghost.t / ghost.life;
        const width = (ghost.height * ghost.sprite.width) / ghost.sprite.height;
        ctx.save();
        ctx.translate(ghost.x, ghost.y + p * p * ghost.height * 0.18);
        ctx.rotate(ghost.tilt * p * p * 0.7);
        ctx.globalAlpha = 1 - p * p;
        ctx.drawImage(ghost.sprite, -width / 2, -ghost.height, width, ghost.height);
        if (ghost.t < 0.14) {
          ctx.globalAlpha = 1 - ghost.t / 0.14;
          ctx.drawImage(ghost.white, -width / 2, -ghost.height, width, ghost.height);
        }
        ctx.restore();
      }
    },

    drawRings(ctx, width, height) {
      for (const ring of rings) {
        if (ring.t < 0) continue;
        const p = ring.t / ring.life;
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.strokeStyle = "#7c8cff";
        ctx.shadowColor = "#52e5ff";
        ctx.shadowBlur = 18;
        ctx.lineWidth = 3 + (1 - p) * 8;
        ctx.beginPath();
        ctx.arc(width / 2, height * 0.75, 30 + p * Math.hypot(width, height) * 0.75, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    },

    drawShots(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (const tracer of tracers) {
        if (tracer.t < 0) continue;
        const head = Math.min(1, tracer.t / (tracer.life * 0.7));
        const tail = Math.max(0, head - 0.45);
        const at = (p) => [
          tracer.from[0] + (tracer.to[0] - tracer.from[0]) * p,
          tracer.from[1] + (tracer.to[1] - tracer.from[1]) * p,
        ];
        ctx.beginPath();
        ctx.moveTo(...at(tail));
        ctx.lineTo(...at(head));
        ctx.strokeStyle = tracer.color;
        ctx.lineWidth = 7;
        ctx.globalAlpha = 0.55;
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 1;
        ctx.stroke();
      }
      for (const spark of sparks) {
        ctx.globalAlpha = 1 - spark.t / spark.life;
        ctx.fillStyle = spark.color;
        ctx.fillRect(spark.x - 2.5, spark.y - 2.5, 5, 5);
      }
      ctx.restore();
    },

    drawCards(ctx) {
      for (const flyer of flyers) {
        const p = Math.max(0, flyer.t / flyer.life);
        const eased = p * p * (3 - 2 * p);
        const lift = Math.sin(Math.PI * p) * 120;
        const x = flyer.from[0] + (flyer.to[0] - flyer.from[0]) * eased;
        const y = flyer.from[1] + (flyer.to[1] - flyer.from[1]) * eased - lift;
        const height = flyer.height * (1 - 0.35 * eased);
        const width = (height * flyer.sprite.width) / flyer.sprite.height;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(eased * Math.PI * 2);
        // Lật quanh trục đứng
        ctx.scale(Math.cos(p * Math.PI * 4) * 0.35 + 0.65, 1);
        ctx.shadowColor = "#ff6ec7";
        ctx.shadowBlur = 16;
        ctx.drawImage(flyer.sprite, -width / 2, -height / 2, width, height);
        ctx.restore();
      }
    },
  };
}

/** Phủ toàn khung: choáng trắng, viền đỏ khi trúng đạn, viền xanh khi đang có khiên. */
export function drawScreenEffects(ctx, width, height, { white, hurt, shield }) {
  ctx.save();
  if (hurt > 0 || shield) {
    const color = hurt > 0 ? `rgba(255,40,60,${Math.min(0.75, hurt)})` : "rgba(60,220,255,0.35)";
    const rim = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.hypot(width, height) / 2);
    rim.addColorStop(0, "rgba(0,0,0,0)");
    rim.addColorStop(1, color);
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, width, height);
  }
  if (white > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.96, white)})`;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}
