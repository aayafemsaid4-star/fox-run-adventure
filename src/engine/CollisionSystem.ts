import { Coin, Rect } from '../types/game';

export const CollisionSystem = {
  rectsOverlap(a: Rect, b: Rect): boolean {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  },

  rectOverlapsCircle(rect: Rect, cx: number, cy: number, radius: number): boolean {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= radius * radius;
  },

  checkCoinPickup(playerHitbox: Rect, coin: Coin): boolean {
    if (coin.collected) return false;
    // Generous pickup radius so collecting coins feels joyful and snappy
    return this.rectOverlapsCircle(
      playerHitbox,
      coin.x,
      coin.y,
      coin.radius + 9
    );
  },
};
