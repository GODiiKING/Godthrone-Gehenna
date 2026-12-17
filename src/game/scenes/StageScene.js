import Phaser from 'phaser';
import { EventBus, EVT, getLastStage } from '../EventBus.js';
import { BACKGROUNDS } from '../../data/characters/backgrounds.js';
import { ACTOR_TEXTURES, combatPlacement, dialoguePlacement } from '../../data/characters/placements.js';
import { MAP_EDGES, MAP_NODES } from '../../data/story/mapPath.js';

const FADE = 350;

// Draws everything that is "the world": backgrounds, character sprites, enemy art, the travel map.
// It is a dumb renderer: it never decides game rules, it only draws the state React sends.
export default class StageScene extends Phaser.Scene {
  constructor() { super('Stage'); }

  preload() {
    Object.entries(BACKGROUNDS).forEach(([k, b]) => this.load.image(`bg-${k}`, b.path));
    Object.entries(ACTOR_TEXTURES).forEach(([k, p]) => this.load.image(`actor-${k}`, p));
  }

  create() {
    this.bgImg = null; this.bgKey = null;
    this.actors = new Map();
    this.enemyImg = null; this.enemyKey = null;
    this.mapLayer = null; this.token = null; this.mapNode = null;
    this.view = 'none';

    this.onSet = (s) => this.apply(s);
    this.onFx = (fx) => this.fx(fx);
    EventBus.on(EVT.STAGE_SET, this.onSet);
    EventBus.on(EVT.STAGE_FX, this.onFx);
    this.events.once('shutdown', () => { EventBus.off(EVT.STAGE_SET, this.onSet); EventBus.off(EVT.STAGE_FX, this.onFx); });

    this.apply(getLastStage());
    EventBus.emit(EVT.SCENE_READY, this);
  }

  // ---- state application ---------------------------------------------------------------------------------
  apply(s) {
    const view = s.view ?? 'none';
    this.setBackground(view === 'map' || view === 'none' ? null : s.bg);
    this.setActors(view === 'scene' ? s.actors ?? [] : [], s.bg);
    this.setEnemy(view === 'combat' ? s.enemy : null);
    this.setMap(view === 'map' ? s : null);
    this.view = view;
  }

  setBackground(key) {
    if (key === this.bgKey) return;
    const old = this.bgImg; this.bgKey = key; this.bgImg = null;
    if (old) this.tweens.add({ targets: old, alpha: 0, duration: FADE, onComplete: () => old.destroy() });
    if (!key) return;
    const b = BACKGROUNDS[key];
    const img = this.add.image(b.x, b.y, `bg-${key}`).setOrigin(0, 0).setScale(b.scale).setDepth(0).setAlpha(old ? 0 : 1);
    if (old) this.tweens.add({ targets: img, alpha: 1, duration: FADE });
    this.bgImg = img;
  }

  setActors(ids, bg) {
    for (const [id, img] of this.actors) {
      if (!ids.includes(id)) {
        this.actors.delete(id);
        this.tweens.add({ targets: img, alpha: 0, duration: FADE, onComplete: () => img.destroy() });
      }
    }
    ids.forEach((id) => {
      const p = dialoguePlacement(id, bg);
      let img = this.actors.get(id);
      if (!img) {
        img = this.add.image(p.x, p.y, `actor-${id}`).setOrigin(0, 0).setScale(p.scale).setDepth(10).setAlpha(0);
        this.actors.set(id, img);
        this.tweens.add({ targets: img, alpha: 1, duration: FADE });
      } else {
        this.tweens.add({ targets: img, x: p.x, y: p.y, scale: p.scale, duration: FADE });
      }
    });
  }

  setEnemy(id) {
    if (id === this.enemyKey) return;
    this.enemyImg?.destroy(); this.enemyImg = null; this.enemyKey = id;
    if (!id) return;
    const p = combatPlacement(id);
    this.enemyBase = { x: p.x, y: p.y };
    this.enemyImg = this.add.image(p.x, p.y, `actor-${id}`).setOrigin(0, 0).setScale(p.scale).setDepth(10).setAlpha(0);
    this.tweens.add({ targets: this.enemyImg, alpha: 1, duration: FADE });
  }

  fx(kind) {
    if (kind === 'enemy-shake' && this.enemyImg) {
      const { x } = this.enemyBase; this.tweens.killTweensOf(this.enemyImg); this.enemyImg.x = x;
      this.tweens.add({ targets: this.enemyImg, x: x + 18, duration: 40, yoyo: true, repeat: 3, onComplete: () => this.enemyImg && (this.enemyImg.x = x) });
    } else if (kind === 'enemy-fall' && this.enemyImg) {
      this.tweens.add({ targets: this.enemyImg, y: this.enemyBase.y + 320, alpha: 0, duration: 500, ease: 'Quad.easeIn' });
    } else if (kind === 'flash') {
      this.cameras.main.shake(180, 0.006);
    }
  }

  // ---- travel map: a pathway of white road + nodes on black, with Joker's token --------------------------
  setMap(s) {
    if (!s) {
      if (this.mapLayer) { const l = this.mapLayer; this.mapLayer = null; this.token = null; this.mapNode = null; this.tweens.add({ targets: l, alpha: 0, duration: FADE, onComplete: () => l.destroy() }); }
      return;
    }
    if (!this.mapLayer) {
      const layer = this.add.container(0, 0).setDepth(5).setAlpha(0);
      const g = this.add.graphics();
      g.lineStyle(16, 0xffffff, 1);
      MAP_EDGES.forEach(([a, b]) => { g.lineBetween(MAP_NODES[a].x, MAP_NODES[a].y, MAP_NODES[b].x, MAP_NODES[b].y); });
      MAP_NODES.forEach((n) => { g.fillStyle(0xffffff, 1); g.fillCircle(n.x, n.y, n.label ? 26 : 18); });
      layer.add(g);
      MAP_NODES.filter((n) => n.label).forEach((n) => {
        const t = this.add.text(n.x, n.y + 56, n.label, { fontFamily: 'Poppins, sans-serif', fontSize: '24px', color: '#ffffff', padding: { x: 18, y: 8 } }).setOrigin(0.5);
        const box = this.add.graphics().lineStyle(3, 0xffffff, 0.8).strokeRoundedRect(t.x - t.width / 2, t.y - t.height / 2, t.width, t.height, 10);
        layer.add([box, t]);
      });
      // the token is the Joker sprite, scaled to a small marker
      const from = MAP_NODES[s.prevNode ?? s.node];
      this.token = this.add.image(from.x, from.y - 6, 'actor-joker').setOrigin(0.5, 1).setScale(0.075);
      layer.add(this.token);
      this.mapLayer = layer; this.mapNode = s.prevNode ?? s.node;
      this.tweens.add({ targets: layer, alpha: 1, duration: FADE });
    }
    this.moveToken(s.node);
  }

  moveToken(node) {
    if (this.mapNode === node) { EventBus.emit(EVT.MAP_ARRIVED, node); return; }
    const step = node > this.mapNode ? 1 : -1;
    const chain = []; for (let i = this.mapNode + step; step > 0 ? i <= node : i >= node; i += step) chain.push(i);
    this.mapNode = node;
    this.tweens.chain({
      targets: this.token,
      tweens: chain.map((i) => ({ x: MAP_NODES[i].x, y: MAP_NODES[i].y - 6, duration: 650, ease: 'Sine.easeInOut', onStart: () => EventBus.emit(EVT.MAP_STEP, i) })),
      onComplete: () => EventBus.emit(EVT.MAP_ARRIVED, node),
    });
  }
}
