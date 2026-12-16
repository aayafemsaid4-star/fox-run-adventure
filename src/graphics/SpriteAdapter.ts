import {
  Coin,
  GAME_CONSTANTS,
  Obstacle,
  PlayerState,
  SpriteRendererAdapter,
} from '../types/game';

/**
 * Clean Canvas 2D Cartoon Renderer implementing SpriteRendererAdapter.
 * Organized so individual draw methods can later delegate to loaded sprite sheets
 * without modifying physics or game loop logic.
 */
export class ProceduralCartoonRenderer implements SpriteRendererAdapter {
  private readonly motes: { x: number; y: number; r: number; speed: number; phase: number }[];

  constructor() {
    this.motes = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 79) % GAME_CONSTANTS.WIDTH,
      y: 90 + ((i * 113) % (GAME_CONSTANTS.GROUND_Y - 120)),
      r: 1.5 + (i % 3) * 0.9,
      speed: 12 + (i % 4) * 7,
      phase: i * 1.1,
    }));
  }

  public drawBackground(
    ctx: CanvasRenderingContext2D,
    scrollDistance: number,
    time: number
  ): void {
    const W = GAME_CONSTANTS.WIDTH;
    const H = GAME_CONSTANTS.HEIGHT;
    const groundY = GAME_CONSTANTS.GROUND_Y;

    // 1. Sunlit Forest Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, '#5ec8e5');
    skyGrad.addColorStop(0.45, '#a7e8f2');
    skyGrad.addColorStop(0.82, '#e2f6d5');
    skyGrad.addColorStop(1, '#fef3c7');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, groundY);

    // Warm sun & diagonal canopy light shafts
    ctx.save();
    const sunGrad = ctx.createRadialGradient(365, 105, 8, 365, 105, 130);
    sunGrad.addColorStop(0, 'rgba(255, 251, 214, 0.95)');
    sunGrad.addColorStop(0.35, 'rgba(254, 240, 138, 0.38)');
    sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(365, 105, 130, 0, Math.PI * 2);
    ctx.fill();

    // Diagonal sunbeams
    ctx.fillStyle = 'rgba(255, 253, 224, 0.14)';
    for (let i = 0; i < 3; i++) {
      const bx = 130 + i * 115;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 55, 0);
      ctx.lineTo(bx - 120, groundY);
      ctx.lineTo(bx - 195, groundY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Soft Cartoon Clouds (0.05x speed)
    this.drawClouds(ctx, scrollDistance * 0.05);

    // 3. Far Misty Forest Mountains (0.12x speed)
    this.drawMountainLayer(ctx, scrollDistance * 0.12, groundY);

    // 4. Midground Layered Pines & Canopy (0.30x speed)
    this.drawMidForestLayer(ctx, scrollDistance * 0.3, groundY);

    // 5. Near Forest Trunks, Bushes & Toadstools (0.58x speed)
    this.drawNearForestLayer(ctx, scrollDistance * 0.58, groundY, time);

    // 6. Floating Sunlit Pollen / Firefly Motes
    ctx.save();
    for (const m of this.motes) {
      const mx =
        ((m.x - scrollDistance * 0.22 - time * m.speed) % (W + 20) + (W + 20)) %
          (W + 20) -
        10;
      const my = m.y + Math.sin(time * 1.8 + m.phase) * 10;
      const pulse = 0.45 + 0.45 * Math.sin(time * 3 + m.phase);
      ctx.fillStyle = `rgba(254, 249, 195, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 7. Foreground Forest Trail & Lush Grass (1.0x speed)
    this.drawGroundLayer(ctx, scrollDistance, groundY, W, H);
  }

  private drawClouds(ctx: CanvasRenderingContext2D, offset: number): void {
    const wrapW = GAME_CONSTANTS.WIDTH + 180;
    const clouds = [
      { x: 60, y: 78, s: 0.9 },
      { x: 240, y: 122, s: 0.72 },
      { x: 430, y: 66, s: 1.05 },
    ];

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (const c of clouds) {
      const x = (((c.x - offset) % wrapW) + wrapW) % wrapW - 90;
      const y = c.y;
      const s = c.s;
      ctx.beginPath();
      ctx.arc(x, y, 18 * s, 0, Math.PI * 2);
      ctx.arc(x + 18 * s, y - 8 * s, 22 * s, 0, Math.PI * 2);
      ctx.arc(x + 40 * s, y - 2 * s, 17 * s, 0, Math.PI * 2);
      ctx.arc(x + 20 * s, y + 6 * s, 18 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMountainLayer(
    ctx: CanvasRenderingContext2D,
    offset: number,
    groundY: number
  ): void {
    const tileW = 240;
    const startX = -((offset % tileW + tileW) % tileW);

    ctx.save();
    ctx.fillStyle = '#6db193';
    for (let x = startX; x < GAME_CONSTANTS.WIDTH + tileW; x += tileW) {
      ctx.beginPath();
      ctx.moveTo(x, groundY);
      ctx.quadraticCurveTo(x + 60, groundY - 210, x + 125, groundY - 150);
      ctx.quadraticCurveTo(x + 185, groundY - 235, x + tileW, groundY - 110);
      ctx.lineTo(x + tileW, groundY);
      ctx.closePath();
      ctx.fill();
    }

    // Second closer ridge
    const tileW2 = 200;
    const startX2 = -(((offset * 1.25) % tileW2 + tileW2) % tileW2);
    ctx.fillStyle = '#479474';
    for (let x = startX2; x < GAME_CONSTANTS.WIDTH + tileW2; x += tileW2) {
      ctx.beginPath();
      ctx.moveTo(x, groundY);
      ctx.quadraticCurveTo(x + 45, groundY - 155, x + 105, groundY - 120);
      ctx.quadraticCurveTo(x + 155, groundY - 175, x + tileW2, groundY - 95);
      ctx.lineTo(x + tileW2, groundY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMidForestLayer(
    ctx: CanvasRenderingContext2D,
    offset: number,
    groundY: number
  ): void {
    const tileW = 110;
    const startIdx = Math.floor(offset / tileW) - 1;
    const count = Math.ceil(GAME_CONSTANTS.WIDTH / tileW) + 3;

    ctx.save();
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * tileW - offset;
      const seed = Math.abs(Math.sin(idx * 12.9898) * 43758.5453) % 1;
      const treeH = 145 + seed * 70;
      const trunkW = 14 + seed * 6;

      // Trunk
      ctx.fillStyle = '#3b5242';
      ctx.fillRect(x + 40 - trunkW / 2, groundY - treeH * 0.55, trunkW, treeH * 0.55);

      // Layered pine triangles
      ctx.fillStyle = idx % 2 === 0 ? '#2b7054' : '#327c5b';
      for (let tier = 0; tier < 3; tier++) {
        const tierY = groundY - treeH * (0.35 + tier * 0.22);
        const halfW = 42 - tier * 8;
        const tipY = tierY - 62 + tier * 6;
        ctx.beginPath();
        ctx.moveTo(x + 40, tipY);
        ctx.lineTo(x + 40 + halfW, tierY);
        ctx.lineTo(x + 40 - halfW, tierY);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawNearForestLayer(
    ctx: CanvasRenderingContext2D,
    offset: number,
    groundY: number,
    time: number
  ): void {
    const tileW = 160;
    const startIdx = Math.floor(offset / tileW) - 1;
    const count = Math.ceil(GAME_CONSTANTS.WIDTH / tileW) + 3;

    ctx.save();
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const x = idx * tileW - offset;
      const seed = Math.abs(Math.sin(idx * 78.233) * 19341.12) % 1;

      // Background tree trunk rising into top canopy
      if (idx % 2 === 0) {
        const tx = x + 32;
        ctx.fillStyle = '#4e3422';
        ctx.fillRect(tx, 0, 26, groundY);
        ctx.fillStyle = '#62432d';
        ctx.fillRect(tx + 4, 0, 7, groundY);

        // Top overhanging leafy canopy silhouettes
        ctx.fillStyle = '#1f5c3e';
        ctx.beginPath();
        ctx.arc(tx + 12, 22, 48, 0, Math.PI * 2);
        ctx.arc(tx + 54, 10, 38, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lush rounded foreground bushes
      const bushX = x + 95 + seed * 20;
      const sway = Math.sin(time * 2.2 + idx) * 1.5;
      ctx.fillStyle = '#256b3a';
      ctx.beginPath();
      ctx.arc(bushX - 18, groundY - 12, 22, Math.PI, 0);
      ctx.arc(bushX + 4, groundY - 22 + sway * 0.4, 28, Math.PI, 0);
      ctx.arc(bushX + 26, groundY - 10, 20, Math.PI, 0);
      ctx.fill();

      // Highlight foliage
      ctx.fillStyle = '#3c8c48';
      ctx.beginPath();
      ctx.arc(bushX + 2, groundY - 24 + sway * 0.4, 18, Math.PI, 0);
      ctx.fill();

      // Cute tiny red toadstool beside bush occasionally
      if (idx % 3 === 1) {
        const mx = bushX - 38;
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(mx - 3, groundY - 11, 6, 11);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(mx, groundY - 11, 9, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(mx - 3, groundY - 14, 1.8, 0, Math.PI * 2);
        ctx.arc(mx + 3, groundY - 15, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawGroundLayer(
    ctx: CanvasRenderingContext2D,
    scrollDistance: number,
    groundY: number,
    width: number,
    height: number
  ): void {
    // Rich earth base
    const dirtGrad = ctx.createLinearGradient(0, groundY, 0, height);
    dirtGrad.addColorStop(0, '#7c4d2b');
    dirtGrad.addColorStop(0.28, '#5b371e');
    dirtGrad.addColorStop(1, '#331e10');
    ctx.fillStyle = dirtGrad;
    ctx.fillRect(0, groundY, width, height - groundY);

    // Top turf band
    ctx.fillStyle = '#4ea12b';
    ctx.fillRect(0, groundY, width, 18);
    ctx.fillStyle = '#6ec23b';
    ctx.fillRect(0, groundY, width, 8);

    // Scrolling grass tufts & pebbles
    const tuftSpacing = 36;
    const tuftStart = Math.floor(scrollDistance / tuftSpacing) - 1;
    const tuftCount = Math.ceil(width / tuftSpacing) + 3;

    ctx.save();
    for (let i = 0; i < tuftCount; i++) {
      const idx = tuftStart + i;
      const gx = idx * tuftSpacing - scrollDistance;

      // Grass blades hanging over dirt edge
      ctx.fillStyle = '#4ea12b';
      ctx.beginPath();
      ctx.moveTo(gx, groundY + 14);
      ctx.lineTo(gx + 9, groundY + 26);
      ctx.lineTo(gx + 18, groundY + 14);
      ctx.closePath();
      ctx.fill();

      // Top highlight grass blade
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.moveTo(gx + 6, groundY + 2);
      ctx.lineTo(gx + 11, groundY - 7);
      ctx.lineTo(gx + 16, groundY + 2);
      ctx.closePath();
      ctx.fill();

      // Pebbles & roots in soil
      const pebbleY = groundY + 40 + ((Math.abs(idx) * 29) % 58);
      ctx.fillStyle = idx % 2 === 0 ? '#4a2b17' : '#8a5a36';
      ctx.beginPath();
      ctx.ellipse(
        gx + 14,
        pebbleY,
        9 + (Math.abs(idx) % 5),
        4.5,
        0.1,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();

    // Subtle dark crisp ground horizon line
    ctx.fillStyle = '#2d5e19';
    ctx.fillRect(0, groundY, width, 2.5);
  }

  public drawPlayer(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    time: number
  ): void {
    const groundY = GAME_CONSTANTS.GROUND_Y;
    const heightAboveGround = Math.max(0, groundY - player.y);
    const shadowScale = Math.max(0.35, 1 - heightAboveGround / 170);

    // Ground shadow beneath fox
    ctx.save();
    ctx.fillStyle = `rgba(20, 38, 18, ${(0.34 * shadowScale).toFixed(2)})`;
    const shadowWidth = (player.isSliding ? 34 : 25) * shadowScale;
    ctx.beginPath();
    ctx.ellipse(player.x, groundY + 4, shadowWidth, 6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(player.x, player.y);

    // Flash slightly if hit
    if (player.action === 'hit' && Math.floor(time * 20) % 2 === 0) {
      ctx.globalAlpha = 0.72;
    }

    ctx.scale(player.squashX, player.squashY);

    if (player.isSliding) {
      this.drawSlidingFox(ctx, time);
    } else {
      this.drawUprightFox(ctx, player, time);
    }

    ctx.restore();
  }

  private drawUprightFox(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    time: number
  ): void {
    const cycle = player.runCycle;
    const isAir = !player.isGrounded;
    const bob = isAir ? 0 : Math.abs(Math.sin(cycle)) * -5;
    const tilt =
      player.action === 'hit'
        ? -0.28
        : player.action === 'jump'
          ? -0.16
          : player.action === 'fall'
            ? 0.14
            : 0.06;

    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(tilt);

    const outline = '#3b1706';
    const furMain = '#f97316';
    const furDark = '#c2410c';
    const furLight = '#ffedd5';
    const pawColor = '#431407';

    // Leg angles
    const legSwing = isAir
      ? player.action === 'jump'
        ? 0.55
        : -0.35
      : Math.sin(cycle) * 0.75;
    const legSwingOpp = isAir ? -legSwing * 0.7 : -legSwing;

    // 1. Bushy tail (behind body)
    const tailWag = Math.sin(cycle * 0.9 + time * 4) * 0.16;
    ctx.save();
    ctx.translate(-14, -22);
    ctx.rotate(-0.35 + tailWag);
    ctx.fillStyle = furMain;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-18, -14, -36, -6, -34, 8);
    ctx.bezierCurveTo(-30, 18, -12, 14, 0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream tail tip
    ctx.fillStyle = furLight;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.bezierCurveTo(-33, -3, -35, 6, -31, 11);
    ctx.bezierCurveTo(-25, 13, -18, 9, -20, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Back limbs (darker)
    this.drawLeg(ctx, -8, -16, legSwingOpp, furDark, pawColor, outline);
    this.drawLeg(ctx, 8, -16, legSwing, furDark, pawColor, outline);

    // 3. Torso
    ctx.fillStyle = furMain;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-1, -24, 17, 13, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream chest belly patch
    ctx.fillStyle = furLight;
    ctx.beginPath();
    ctx.ellipse(7, -23, 8, 9, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // 4. Front limbs
    this.drawLeg(ctx, -6, -15, legSwing, furMain, pawColor, outline);
    this.drawLeg(ctx, 10, -15, legSwingOpp, furMain, pawColor, outline);

    // 5. Explorer Emerald Bandana & fluttering tails
    const scarfWave = Math.sin(time * 14) * 3;
    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 2;
    // Fluttering scarf ribbons
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.quadraticCurveTo(-15, -36 + scarfWave, -24, -30 + scarfWave);
    ctx.lineTo(-19, -25 + scarfWave);
    ctx.quadraticCurveTo(-10, -29, 0, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Neck collar
    ctx.beginPath();
    ctx.ellipse(5, -32, 10, 4.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 6. Fox Head
    ctx.save();
    ctx.translate(9, -42);

    // Back ear
    ctx.fillStyle = furDark;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(-10, -24);
    ctx.lineTo(3, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front ear
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-16, -22);
    ctx.lineTo(-1, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ear inner pink-cream
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.moveTo(-9, -8);
    ctx.lineTo(-13, -18);
    ctx.lineTo(-4, -12);
    ctx.closePath();
    ctx.fill();

    // Head base + snout
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cheek cream fur
    ctx.fillStyle = furLight;
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.quadraticCurveTo(6, 1, 17, 2);
    ctx.quadraticCurveTo(14, 12, 2, 12);
    ctx.quadraticCurveTo(-6, 11, -4, 2);
    ctx.closePath();
    ctx.fill();

    // Snout bridge
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.moveTo(4, -4);
    ctx.lineTo(19, 1);
    ctx.lineTo(17, 5);
    ctx.lineTo(4, 3);
    ctx.closePath();
    ctx.fill();

    // Cute dark nose
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(18.5, 2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eye
    if (player.action === 'hit') {
      // Surprised >< eye
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(3, -5);
      ctx.lineTo(8, -2);
      ctx.lineTo(3, 1);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.ellipse(6, -2.5, 2.7, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6.8, -3.7, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore(); // head
    ctx.restore(); // body
  }

  private drawLeg(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    angle: number,
    furColor: string,
    pawColor: string,
    outline: string
  ): void {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(angle);
    ctx.fillStyle = furColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-3.5, 0, 7, 13, 3.5);
    ctx.fill();
    ctx.stroke();

    // Dark paw tip
    ctx.fillStyle = pawColor;
    ctx.beginPath();
    ctx.ellipse(1, 13, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawSlidingFox(ctx: CanvasRenderingContext2D, time: number): void {
    const outline = '#3b1706';
    const furMain = '#f97316';
    const furLight = '#ffedd5';

    ctx.save();
    ctx.translate(0, -13);

    // Trailing bushy tail straight back
    const wag = Math.sin(time * 18) * 2.5;
    ctx.fillStyle = furMain;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.bezierCurveTo(-34, -8 + wag, -46, -2 + wag, -44, 6 + wag);
    ctx.bezierCurveTo(-40, 12 + wag, -26, 9, -18, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = furLight;
    ctx.beginPath();
    ctx.arc(-40, 2 + wag, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Low crouched body
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.ellipse(-2, 2, 22, 10, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Outstretched front paws
    ctx.fillStyle = '#431407';
    ctx.beginPath();
    ctx.ellipse(22, 9, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Scarf streaming back
    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, -5);
    ctx.quadraticCurveTo(-14, -12 + wag, -28, -9 + wag);
    ctx.lineTo(-24, -4 + wag);
    ctx.quadraticCurveTo(-10, -6, 6, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Low tucked head with swept-back ears
    ctx.save();
    ctx.translate(15, -4);
    ctx.fillStyle = furMain;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    // Swept ear
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(-21, -13);
    ctx.lineTo(-9, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 10.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream cheek
    ctx.fillStyle = furLight;
    ctx.beginPath();
    ctx.ellipse(5, 4, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(14, 1, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Focused squinting eye
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.ellipse(5, -2, 2.8, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5.8, -2.5, 0.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  public drawObstacle(
    ctx: CanvasRenderingContext2D,
    obstacle: Obstacle,
    time: number
  ): void {
    switch (obstacle.kind) {
      case 'crate':
        this.drawCrate(ctx, obstacle);
        break;
      case 'rock':
        this.drawRock(ctx, obstacle);
        break;
      case 'trunk_ground':
        this.drawGroundTrunk(ctx, obstacle);
        break;
      case 'trunk_low':
        this.drawLowTrunk(ctx, obstacle, time);
        break;
    }
  }

  private drawCrate(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
    const { x, y, width: w, height: h } = obs;
    ctx.save();

    // Drop shadow
    ctx.fillStyle = 'rgba(20, 35, 16, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h + 2, w * 0.48, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main crate body
    ctx.fillStyle = '#c8813a';
    ctx.strokeStyle = '#4a280d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();
    ctx.stroke();

    // Inner recessed panel
    ctx.fillStyle = '#a36224';
    ctx.fillRect(x + 7, y + 7, w - 14, h - 14);

    // Diagonal wooden brace
    ctx.strokeStyle = '#d49048';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 9, y + h - 9);
    ctx.lineTo(x + w - 9, y + 9);
    ctx.stroke();

    // Plank lines
    ctx.strokeStyle = '#6f3e15';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);

    // Corner nails
    ctx.fillStyle = '#e7e5e4';
    const nailOffsets = [
      [x + 4.5, y + 4.5],
      [x + w - 4.5, y + 4.5],
      [x + 4.5, y + h - 4.5],
      [x + w - 4.5, y + h - 4.5],
    ];
    for (const [nx, ny] of nailOffsets) {
      ctx.beginPath();
      ctx.arc(nx, ny, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawRock(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
    const { x, y, width: w, height: h } = obs;
    ctx.save();

    // Ground shadow
    ctx.fillStyle = 'rgba(20, 35, 16, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h + 2, w * 0.48, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Faceted cartoon boulder
    ctx.fillStyle = '#78716c';
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + h);
    ctx.lineTo(x + 8, y + h * 0.45);
    ctx.lineTo(x + w * 0.34, y + 4);
    ctx.lineTo(x + w * 0.72, y + 7);
    ctx.lineTo(x + w - 4, y + h * 0.52);
    ctx.lineTo(x + w - 3, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shaded right facet
    ctx.fillStyle = '#57534e';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.54, y + h);
    ctx.lineTo(x + w * 0.48, y + h * 0.42);
    ctx.lineTo(x + w * 0.72, y + 8);
    ctx.lineTo(x + w - 5, y + h * 0.53);
    ctx.lineTo(x + w - 4, y + h);
    ctx.closePath();
    ctx.fill();

    // Moss cap on boulder top
    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.22, y + h * 0.28);
    ctx.quadraticCurveTo(x + w * 0.48, y + 1, x + w * 0.72, y + h * 0.22);
    ctx.quadraticCurveTo(x + w * 0.52, y + h * 0.35, x + w * 0.22, y + h * 0.28);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawGroundTrunk(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
    const { x, y, width: w, height: h } = obs;
    ctx.save();

    // Ground shadow
    ctx.fillStyle = 'rgba(20, 35, 16, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h + 2, w * 0.46, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fallen log body
    ctx.fillStyle = '#7c4a26';
    ctx.strokeStyle = '#3b1e0b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(x, y + 6, w - 12, h - 6, 12);
    ctx.fill();
    ctx.stroke();

    // Bark streaks
    ctx.strokeStyle = '#573217';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 18);
    ctx.lineTo(x + 32, y + 18);
    ctx.moveTo(x + 8, y + 31);
    ctx.lineTo(x + 28, y + 31);
    ctx.stroke();

    // Cut log cross-section on right side
    ctx.fillStyle = '#e7c288';
    ctx.strokeStyle = '#3b1e0b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(x + w - 14, y + h * 0.56, 11, h * 0.41, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#b9894d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x + w - 14, y + h * 0.56, 6, h * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Little green leaf sprout on top
    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.ellipse(x + 22, y + 3, 7, 4, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 30, y + 4, 6, 3.5, 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawLowTrunk(
    ctx: CanvasRenderingContext2D,
    obs: Obstacle,
    time: number
  ): void {
    const { x, y, width: w, height: h } = obs;
    const bottomY = y + h; // GROUND_Y - 36

    ctx.save();

    // Canopy support trunk descending from the top of the screen
    ctx.fillStyle = '#573319';
    ctx.strokeStyle = '#311a0a';
    ctx.lineWidth = 2.5;
    ctx.fillRect(x + w * 0.34, 0, w * 0.32, y + 20);
    ctx.strokeRect(x + w * 0.34, -4, w * 0.32, y + 24);

    // Dense overhanging foliage cluster above the log
    ctx.fillStyle = '#256b3a';
    ctx.beginPath();
    ctx.arc(x + w * 0.25, y + 18, 26, 0, Math.PI * 2);
    ctx.arc(x + w * 0.55, y + 10, 30, 0, Math.PI * 2);
    ctx.arc(x + w * 0.8, y + 22, 24, 0, Math.PI * 2);
    ctx.fill();

    // Main horizontal low-hanging mossy log beam
    ctx.fillStyle = '#7c4a26';
    ctx.strokeStyle = '#3b1e0b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(x, bottomY - 46, w, 46, 14);
    ctx.fill();
    ctx.stroke();

    // Bark highlight & stripes
    ctx.fillStyle = '#965c32';
    ctx.beginPath();
    ctx.roundRect(x + 6, bottomY - 40, w - 12, 10, 5);
    ctx.fill();

    // Hanging moss & vine strands swaying slightly
    const sway = Math.sin(time * 4 + obs.id) * 2.5;
    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.moveTo(x + 10, bottomY - 46);
    ctx.quadraticCurveTo(x + w * 0.5, bottomY - 30, x + w - 10, bottomY - 46);
    ctx.closePath();
    ctx.fill();

    // Small glowing amber warning chevron under log edges? Subtle downward slide arrow badge on bark!
    ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5 - 8, bottomY - 24);
    ctx.lineTo(x + w * 0.5 + 8, bottomY - 24);
    ctx.lineTo(x + w * 0.5, bottomY - 12);
    ctx.closePath();
    ctx.fill();

    // Little leaf tip at bottom of vine
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.ellipse(x + 12 + sway * 0.3, bottomY + 3, 4, 6, 0.2, 0, Math.PI * 2);
    ctx.ellipse(x + w - 12 - sway * 0.3, bottomY + 2, 4, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  public drawCoin(
    ctx: CanvasRenderingContext2D,
    coin: Coin,
    time: number
  ): void {
    ctx.save();

    const bob = Math.sin(coin.phase * 0.75 + time * 2) * 3;
    const scaleX = Math.max(0.24, Math.abs(Math.cos(coin.phase)));

    if (coin.collected) {
      const s = 1 + coin.collectAnim * 0.75;
      ctx.globalAlpha = Math.max(0, 1 - coin.collectAnim);
      ctx.translate(coin.x, coin.y - coin.collectAnim * 24);
      ctx.scale(s, s);
    } else {
      ctx.translate(coin.x, coin.y + bob);
    }

    // Soft golden outer glow
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, coin.radius + 9);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, coin.radius + 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(scaleX, 1);

    // Outer rim
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, coin.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bright gold face
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, coin.radius * 0.76, 0, Math.PI * 2);
    ctx.fill();

    // Inner shine slit / star mark
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.roundRect(-2.2, -5.5, 4.4, 11, 2);
    ctx.fill();

    // Specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(-3.5, -4.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
