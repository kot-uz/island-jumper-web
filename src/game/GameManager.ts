import { noHaptics, silentMusic, silentSfx, type Haptics, type Music, type Sfx } from '../audio/Feedback';
import { achievementTitle, stringsFor, type AppStrings } from '../data/AppStrings';
import type { Achievement } from '../data/Achievement';
import type { GameSettings, SaveManager } from '../data/SaveManager';
import { Skins, type Skin } from '../data/Skin';
import { ACH_HIT_CLOSE, AchievementsUi } from '../graphics/AchievementsUi';
import { CharacterSprite } from '../graphics/CharacterSprite';
import { IconFont } from '../graphics/IconFont';
import { SettingsUi } from '../graphics/SettingsUi';
import { SHOP_HIT_CLOSE, SHOP_HIT_NONE, ShopUi } from '../graphics/ShopUi';
import { FloatingTextSystem } from '../graphics/FloatingTextSystem';
import { ParallaxBackground, levelIndexForScore } from '../graphics/ParallaxBackground';
import { ParticleSystem } from '../graphics/ParticleSystem';
import { Renderer } from '../graphics/Renderer';
import { ThemeManager } from '../graphics/Theme';
import { TrajectoryPreview } from '../graphics/TrajectoryPreview';
import type { GameState } from '../engine/GameState';
import { InputHandler } from '../input/InputHandler';
import { CollisionDetector } from '../physics/CollisionDetector';
import { JumpPhysics } from '../physics/JumpPhysics';
import { ObjectPool } from '../pool/ObjectPool';
import { Constants } from '../util/Constants';
import { randInt } from '../util/math';
import { AchievementManager } from './AchievementManager';
import { Camera } from './Camera';
import { randomCollectible } from './CollectibleType';
import { Platform } from './Platform';
import { PlatformGenerator } from './PlatformGenerator';
import { Player } from './Player';
import { PowerBar } from './PowerBar';
import { ScoreManager } from './ScoreManager';

const randFruitLandings = () => randInt(Constants.FRUIT_SPAWN_LANDINGS_MIN, Constants.FRUIT_SPAWN_LANDINGS_MAX + 1);
/** Which menu button was pressed on DOWN, resolved on UP. */
type UiTarget = 'none' | 'gear' | 'shop' | 'achievements';

const randMushroomLandings = () => randInt(Constants.MUSHROOM_SPAWN_LANDINGS_MIN, Constants.MUSHROOM_SPAWN_LANDINGS_MAX + 1);

/** Orchestrates gameplay: state machine, scoring, generation, rendering. */
export interface GameDeps {
  save: SaveManager;
  /** Base URL for static assets (Vite BASE_URL). */
  assetBase: string;
  sfx?: Sfx;
  music?: Music;
  haptics?: Haptics;
}

export class GameManager {
  private readonly save: SaveManager;
  private readonly sfx: Sfx;
  private readonly music: Music;
  private readonly haptics: Haptics;
  private readonly scoreManager: ScoreManager;
  private readonly themeManager = new ThemeManager();
  private readonly parallax: ParallaxBackground;
  private readonly renderer = new Renderer();
  private readonly particles = new ParticleSystem();
  private readonly floatingText = new FloatingTextSystem();
  private readonly settings: GameSettings;
  private strings: AppStrings;
  private readonly icons: IconFont;
  private readonly settingsUi = new SettingsUi();
  private readonly shopUi = new ShopUi();
  private readonly achievementsUi = new AchievementsUi();
  private settingsOpen = false;
  private shopOpen = false;
  private achievementsOpen = false;
  private uiTouchConsumed = false;
  private pendingUiTarget: UiTarget = 'none';
  private ownedSkins: Set<string>;
  private readonly input = new InputHandler();
  private readonly powerBar = new PowerBar();
  private readonly player = new Player();
  private readonly camera = new Camera();
  private readonly achievements: AchievementManager;

  private readonly platformPool = new ObjectPool<Platform>(
    Constants.PLATFORM_POOL_SIZE,
    () => new Platform(),
    (p) => p.reset(),
  );
  private readonly platformGenerator = new PlatformGenerator(this.platformPool);
  private readonly renderBuffer: Platform[] = [];
  private readonly fallenBuffer: Platform[] = [];
  private readonly recycleBuffer: Platform[] = [];

  private coins: number;
  private selectedSkin: Skin;

  private gameState: GameState = 'ready';
  private touchUpFlag = false;

  private screenWidth = 1080;
  private screenHeight = 1920;
  private groundY = 1000;
  private elapsedTime = 0;
  private lastScoredLandX = 0;
  private newBestThisRun = false;
  private ready = false;

  private landingsUntilNextFruit = 0;
  private attachFruitToNextPlatform = false;
  private hasUncollectedFruitOnMap = false;
  private fruitCooldownRemaining = 0;

  private landingsUntilNextMushroom = 0;
  private attachMushroomToNextPlatform = false;
  private hasUncollectedMushroomOnMap = false;
  private mushroomCooldownRemaining = 0;

  private levelUpOverlayTimer = 0;
  private perfectOverlayTimer = 0;
  private perfectOverlayCombo = 0;

  private standingPlatform: Platform | null = null;

  private hintText: string | null = null;
  private hintTimer = 0;
  private readonly achievementQueue: string[] = [];
  private achievementBannerText: string | null = null;
  private achievementBannerTimer = 0;

  /** Backing-store pixels per logical unit (for pre-scaled backgrounds). */
  private pixelScale = 1;

  constructor(deps: GameDeps) {
    this.save = deps.save;
    this.sfx = deps.sfx ?? silentSfx();
    this.music = deps.music ?? silentMusic();
    this.haptics = deps.haptics ?? noHaptics();
    this.parallax = new ParallaxBackground(deps.assetBase);
    this.icons = new IconFont(deps.assetBase);
    this.ownedSkins = this.save.getOwnedSkins();
    this.scoreManager = new ScoreManager(this.save);
    this.achievements = new AchievementManager(this.save);
    this.coins = this.save.getCoins();
    this.selectedSkin = Skins.byId(this.save.getSelectedSkin());
    this.settings = this.save.loadSettings();
    this.strings = stringsFor(this.settings.language);
    this.sfx.enabled = this.settings.sound;
    this.haptics.enabled = this.settings.vibration;
    this.music.setEnabled(this.settings.music);
  }

  setPixelScale(scale: number): void {
    this.pixelScale = scale;
  }

  /** Shows a one-time contextual hint (persisted so it never repeats). */
  private triggerHint(id: string, text: string): void {
    if (this.save.isHintSeen(id)) return;
    this.save.markHintSeen(id);
    this.hintText = text;
    this.hintTimer = Constants.HINT_DURATION;
  }

  // --- Lifecycle / input -------------------------------------------------

  onResize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    const firstTime = !this.ready;
    this.screenWidth = width;
    this.screenHeight = height;
    this.groundY = height * 0.58;
    // Android restarted the run on every surface change; in the browser only the first
    // layout starts a run - later resizes keep the world (ground line stays put).
    if (firstTime) this.restart();
    this.ready = true;
  }

  /** Safe-area insets (logical units) for the corner buttons. */
  setInsets(top: number, left: number): void {
    for (const ui of [this.settingsUi, this.shopUi, this.achievementsUi]) ui.inset = { top, left };
  }

  onTouchDown(x: number, y: number): void {
    if (this.anyPanelOpen()) {
      this.uiTouchConsumed = true;
      this.pendingUiTarget = 'none';
      return;
    }
    const fullMenu = this.menuButtonsVisible();
    if ((fullMenu || this.isPlaying()) && this.settingsUi.hitGear(x, y)) {
      this.consumeUi('gear');
      return;
    }
    if (fullMenu) {
      if (this.shopUi.hitButton(x, y)) {
        this.consumeUi('shop');
        return;
      }
      if (this.achievementsUi.hitButton(x, y)) {
        this.consumeUi('achievements');
        return;
      }
    }
    this.uiTouchConsumed = false;
    if (this.gameState === 'gameOver') return;
    this.input.onTouchDown();
  }

  onTouchUp(x: number, y: number): void {
    if (this.uiTouchConsumed) {
      this.uiTouchConsumed = false;
      this.handleUiTap(x, y);
      return;
    }
    this.input.onTouchUp();
    this.touchUpFlag = true;
  }

  /** Keyboard jump (space): never hits UI buttons, ignored while a panel is open. */
  onJumpKeyDown(): void {
    if (this.anyPanelOpen() || this.gameState === 'gameOver') return;
    this.input.onTouchDown();
  }

  onJumpKeyUp(): void {
    if (this.anyPanelOpen()) return;
    this.input.onTouchUp();
    this.touchUpFlag = true;
  }

  /** Esc: closes an open panel, otherwise opens settings (pauses a run). */
  onEscape(): void {
    if (this.anyPanelOpen()) {
      this.closePanels();
    } else if (this.menuButtonsVisible() || this.isPlaying()) {
      this.input.reset();
      this.settingsOpen = true;
    }
  }

  /** Window lost focus / tab hidden: drop any charge without jumping and pause a run. */
  onFocusLost(): void {
    this.input.reset();
    this.uiTouchConsumed = false;
    this.pendingUiTarget = 'none';
    if (this.gameState === 'charging') this.gameState = 'ready';
    if (this.isPlaying() && !this.anyPanelOpen()) {
      this.settingsOpen = true;
    }
  }

  private consumeUi(target: UiTarget): void {
    this.uiTouchConsumed = true;
    this.pendingUiTarget = target;
  }

  private closePanels(): void {
    this.settingsOpen = false;
    this.shopOpen = false;
    this.achievementsOpen = false;
  }

  private menuButtonsVisible(): boolean {
    return this.gameState === 'gameOver' || (this.gameState === 'ready' && this.scoreManager.currentScore === 0);
  }

  /** A run is in progress (not the start screen, not game over). */
  private isPlaying(): boolean {
    return this.gameState !== 'gameOver' && !(this.gameState === 'ready' && this.scoreManager.currentScore === 0);
  }

  private anyPanelOpen(): boolean {
    return this.settingsOpen || this.shopOpen || this.achievementsOpen;
  }

  private handleUiTap(x: number, y: number): void {
    const w = this.screenWidth;
    const h = this.screenHeight;
    if (this.settingsOpen) {
      this.handleSettingsTap(x, y);
      return;
    }
    if (this.shopOpen) {
      const hit = this.shopUi.hitPanel(x, y, w, h);
      if (hit === SHOP_HIT_CLOSE) this.shopOpen = false;
      else if (hit !== SHOP_HIT_NONE) this.selectOrBuySkin(hit);
      return;
    }
    if (this.achievementsOpen) {
      if (this.achievementsUi.hitPanel(x, y, w, h) === ACH_HIT_CLOSE) this.achievementsOpen = false;
      return;
    }
    switch (this.pendingUiTarget) {
      case 'gear':
        this.settingsOpen = true;
        break;
      case 'shop':
        this.shopOpen = true;
        break;
      case 'achievements':
        this.achievementsOpen = true;
        break;
      case 'none':
        break;
    }
    this.pendingUiTarget = 'none';
  }

  private selectOrBuySkin(index: number): void {
    const skin = Skins.ALL[index];
    if (!skin) return;
    if (this.ownedSkins.has(skin.id)) {
      this.save.setSelectedSkin(skin.id);
      this.selectedSkin = skin;
    } else if (this.coins >= skin.cost) {
      this.save.addCoins(-skin.cost);
      this.save.addOwnedSkin(skin.id);
      this.save.setSelectedSkin(skin.id);
      this.coins = this.save.getCoins();
      this.ownedSkins = this.save.getOwnedSkins();
      this.selectedSkin = skin;
      this.sfx.playCoin();
      this.haptics.medium();
    }
    // Not enough coins → no-op.
  }

  private handleSettingsTap(x: number, y: number): void {
    const s = this.settings;
    switch (this.settingsUi.hitPanel(x, y, this.screenWidth, this.screenHeight)) {
      case 'close':
        this.settingsOpen = false;
        return;
      case 'sound':
        s.sound = !s.sound;
        this.sfx.enabled = s.sound;
        break;
      case 'music':
        s.music = !s.music;
        this.music.setEnabled(s.music);
        break;
      case 'vibration':
        s.vibration = !s.vibration;
        this.haptics.enabled = s.vibration;
        if (s.vibration) this.haptics.medium();
        break;
      case 'trajectory':
        s.trajectory = !s.trajectory;
        break;
      case 'language':
        s.language = s.language === 'en' ? 'ru' : 'en';
        this.strings = stringsFor(s.language);
        document.documentElement.lang = s.language;
        break;
      case 'none':
        return;
    }
    this.save.saveSettings(s);
  }

  // --- Simulation --------------------------------------------------------

  update(dt: number): void {
    if (!this.ready) return;
    // While a settings/shop/achievements panel is open, the world is frozen.
    if (this.anyPanelOpen()) return;

    if (this.touchUpFlag) {
      this.touchUpFlag = false;
      if (this.gameState === 'gameOver') {
        this.restart();
        return;
      }
    }

    if (this.gameState === 'landed') this.gameState = 'ready';
    if (this.gameState !== 'ready' && this.gameState !== 'charging') this.input.discardPendingJump();

    this.elapsedTime += dt;
    this.particles.update(dt);
    this.floatingText.update(dt);
    if (this.hintTimer > 0) {
      this.hintTimer = Math.max(0, this.hintTimer - dt);
      if (this.hintTimer === 0) this.hintText = null;
    }
    if (this.achievementBannerTimer > 0) {
      this.achievementBannerTimer = Math.max(0, this.achievementBannerTimer - dt);
      if (this.achievementBannerTimer === 0) this.achievementBannerText = null;
    }
    if (this.achievementBannerText === null && this.achievementQueue.length > 0) {
      this.achievementBannerText = this.achievementQueue.shift()!;
      this.achievementBannerTimer = Constants.ACHIEVEMENT_BANNER_DURATION;
    }
    if (this.levelUpOverlayTimer > 0) this.levelUpOverlayTimer = Math.max(0, this.levelUpOverlayTimer - dt);
    if (this.perfectOverlayTimer > 0) this.perfectOverlayTimer = Math.max(0, this.perfectOverlayTimer - dt);

    this.updatePlatforms(dt);

    const followVertical = this.scoreManager.currentScore >= Constants.LEVEL_UP_SCORE_INTERVAL;
    const body = this.player.body;
    this.camera.setTarget(body.position.x, body.position.y + body.height * 0.5, this.groundY, this.screenHeight, followVertical);
    this.camera.update(dt);

    const grounded = this.gameState === 'ready' || this.gameState === 'charging';
    const jumpCharge = grounded ? this.input.consumePendingJump() : -1;
    if (jumpCharge >= 0 && grounded) {
      this.applyJump(jumpCharge);
      this.gameState = 'jumping';
    } else if (this.gameState === 'ready' && this.input.isTouching) {
      this.gameState = 'charging';
    }

    if (this.gameState === 'charging') this.powerBar.update(this.input.getChargePercent(), true);
    else this.powerBar.update(0, false);

    if (this.gameState === 'jumping') this.updateJump(dt);

    this.ensurePlatformsAhead();
    this.recyclePlatforms();
  }

  private updateJump(dt: number): void {
    this.player.update(dt);
    const landed = CollisionDetector.findLandingPlatform(this.player.body, this.platformPool.getActiveObjects());
    if (landed) {
      this.onLanded(landed);
      this.gameState = 'landed';
    } else if (this.player.body.position.y > this.camera.y + this.screenHeight + Constants.FALL_DEATH_MARGIN) {
      this.sfx.playFail();
      this.haptics.heavy();
      this.gameState = 'gameOver';
    }
  }

  private onLanded(landed: Platform): void {
    const player = this.player;
    player.landOn(landed);
    this.standingPlatform = landed;
    landed.startCrumble();
    if (landed.crumbling) this.triggerHint('crumble', this.strings.hintCrumble);
    else if (landed.moving) this.triggerHint('moving', this.strings.hintMoving);
    if (landed.moving) this.notifyAchievements(this.achievements.recordMovingRide());
    this.sfx.playLand();
    this.haptics.light();

    let atePickup = false;
    switch (landed.consumePickupIfPlayerOverlaps(player.body)) {
      case 'fruit':
        this.hasUncollectedFruitOnMap = false;
        atePickup = true;
        this.sfx.playSizeIncrease();
        this.haptics.medium();
        if (this.isPlayerMushroomDebuffed()) {
          this.setPlayerSizeScale(1);
          this.resetPickupProgression();
        } else {
          this.setPlayerSizeScale(Constants.PLAYER_COLLECTIBLE_SCALE);
          this.fruitCooldownRemaining = Constants.FRUIT_COOLDOWN_ISLANDS;
          this.landingsUntilNextFruit = randFruitLandings();
        }
        break;
      case 'mushroom':
        this.hasUncollectedMushroomOnMap = false;
        atePickup = true;
        this.sfx.playSizeDecrease();
        this.haptics.medium();
        if (this.isPlayerFruitBuffed()) {
          this.setPlayerSizeScale(1);
          this.resetPickupProgression();
        } else {
          this.setPlayerSizeScale(Constants.PLAYER_MUSHROOM_SCALE);
          this.mushroomCooldownRemaining = Constants.MUSHROOM_COOLDOWN_ISLANDS;
          this.landingsUntilNextMushroom = randMushroomLandings();
        }
        break;
      case 'none':
        break;
    }

    if (landed.consumeCoinIfOverlaps(player.body)) {
      this.save.addCoins(1);
      this.coins = this.save.getCoins();
      this.sfx.playCoin();
      this.haptics.light();
      this.floatingText.emit(
        '◉+1',
        landed.body.position.x + landed.body.width * 0.5,
        landed.body.position.y - Constants.COIN_FLOAT_ABOVE_PLATFORM,
        0xffffd54f,
      );
      this.notifyAchievements(this.achievements.recordCoin());
    }

    const px = landed.body.position.x;
    if (px <= this.lastScoredLandX + Constants.LAND_SCORE_EPSILON) return;

    const playerCenterX = player.body.position.x + player.body.width * 0.5;
    const platCenterX = landed.body.position.x + landed.body.width * 0.5;
    const accuracy = JumpPhysics.landingAccuracy(playerCenterX, platCenterX, landed.body.width * 0.5);
    const perfect = accuracy >= Constants.PERFECT_LANDING_THRESHOLD;

    let points: number;
    if (perfect) {
      const combo = this.scoreManager.incrementCombo();
      points = 1 + Math.min(combo, Constants.COMBO_MAX_BONUS);
      this.perfectOverlayCombo = combo;
      this.perfectOverlayTimer = Constants.PERFECT_OVERLAY_DURATION;
      this.sfx.playPerfect();
      this.haptics.medium();
      this.notifyAchievements(this.achievements.recordPerfect());
      this.notifyAchievements(this.achievements.recordCombo(combo));
    } else {
      this.scoreManager.resetCombo();
      points = 1;
    }

    if (this.scoreManager.addPoints(points)) this.newBestThisRun = true;
    const sc = this.scoreManager.currentScore;
    if (sc > 0 && sc % Constants.LEVEL_UP_SCORE_INTERVAL === 0) {
      this.levelUpOverlayTimer = Constants.LEVEL_UP_OVERLAY_DURATION;
      this.sfx.playLevelUp();
      this.haptics.medium();
    }
    this.lastScoredLandX = px;
    this.notifyAchievements(this.achievements.recordScore(sc));
    this.platformGenerator.onScoreChanged(sc);
    this.themeManager.updateForScore(sc);
    this.camera.triggerShake();
    const footX = player.body.position.x + player.body.width * 0.5;
    const footY = landed.body.position.y;
    const theme = this.themeManager.currentTheme;
    this.particles.emit(footX, footY, perfect ? Constants.LAND_PARTICLE_COUNT * 2 : Constants.LAND_PARTICLE_COUNT, theme.platformTopColor);
    this.floatingText.emit(
      perfect ? `+${points}!` : `+${points}`,
      footX,
      footY - player.body.height * 0.6,
      perfect ? 0xffffd700 : theme.textColor,
    );

    if (!atePickup) this.advancePickupCounters();
  }

  private advancePickupCounters(): void {
    if (this.fruitCooldownRemaining > 0) {
      this.fruitCooldownRemaining--;
      if (this.fruitCooldownRemaining === 0 && this.isPlayerFruitBuffed()) this.setPlayerSizeScale(1);
    } else if (!this.hasUncollectedFruitOnMap && !this.attachFruitToNextPlatform) {
      this.landingsUntilNextFruit--;
      if (this.landingsUntilNextFruit <= 0) this.attachFruitToNextPlatform = true;
    }
    if (this.mushroomCooldownRemaining > 0) {
      this.mushroomCooldownRemaining--;
      if (this.mushroomCooldownRemaining === 0 && this.isPlayerMushroomDebuffed()) this.setPlayerSizeScale(1);
    } else if (!this.hasUncollectedMushroomOnMap && !this.attachMushroomToNextPlatform) {
      this.landingsUntilNextMushroom--;
      if (this.landingsUntilNextMushroom <= 0) this.attachMushroomToNextPlatform = true;
    }
  }

  private notifyAchievements(unlocked: Achievement[]): void {
    if (unlocked.length === 0) return;
    for (const a of unlocked) {
      this.save.addCoins(a.reward);
      this.achievementQueue.push(`★ ${achievementTitle(this.strings, a.id)}  +${a.reward}`);
    }
    this.coins = this.save.getCoins();
    this.sfx.playLevelUp();
    this.haptics.medium();
  }

  private applyJump(charge: number): void {
    if (this.standingPlatform?.crumbling) this.notifyAchievements(this.achievements.recordCrumbleSurvive());
    this.standingPlatform = null;
    const body = this.player.body;
    body.velocity.x = JumpPhysics.horizontalForce(charge);
    body.velocity.y = -Constants.JUMP_VERTICAL_FORCE;
    body.isGrounded = false;
    this.player.state = 'jumping';
    this.particles.emit(
      body.position.x + body.width * 0.5,
      body.position.y + body.height,
      Constants.JUMP_TRAIL_PARTICLE_COUNT,
      this.themeManager.currentTheme.platformTopColor,
    );
    this.sfx.playJump();
  }

  /** Advances island motion/crumble and carries (or drops) the standing player. */
  private updatePlatforms(dt: number): void {
    this.fallenBuffer.length = 0;
    for (const p of this.platformPool.getActiveObjects()) {
      if (p.isActive && p.update(dt)) this.fallenBuffer.push(p);
    }
    const standing = this.standingPlatform;
    const grounded = this.gameState === 'ready' || this.gameState === 'charging' || this.gameState === 'landed';
    if (standing && grounded) {
      if (!standing.isActive) {
        // The island crumbled out from under the player - start falling.
        this.player.body.isGrounded = false;
        this.player.state = 'jumping';
        this.gameState = 'jumping';
        this.standingPlatform = null;
      } else if (standing.moving && standing.lastDeltaX !== 0) {
        this.player.body.position.x += standing.lastDeltaX;
      }
    }
    for (const p of this.fallenBuffer) this.platformPool.release(p);
  }

  private countPlatformsAhead(): number {
    let n = 0;
    for (const p of this.platformPool.getActiveObjects()) {
      if (p.isActive && p.body.position.x > this.player.body.position.x) n++;
    }
    return n;
  }

  /** Keeps at least PLATFORMS_AHEAD_MIN islands ahead and the visible width filled (wide screens). */
  private ensurePlatformsAhead(): void {
    const viewRight = this.camera.x + this.screenWidth + Constants.PLATFORM_MAX_GAP;
    while (this.countPlatformsAhead() < Constants.PLATFORMS_AHEAD_MIN || this.platformGenerator.rightEdge < viewRight) {
      const p = this.platformGenerator.generateNext();
      // Pickups always sit on a stable island (and replace any coin) so they stay reachable.
      if (this.attachFruitToNextPlatform || this.attachMushroomToNextPlatform) {
        p.makeStatic();
        p.coin = false;
      }
      const fruit = this.attachFruitToNextPlatform && (!this.attachMushroomToNextPlatform || Math.random() < 0.5);
      if (fruit) {
        p.collectible = randomCollectible();
        p.flyAgaric = false;
        this.attachFruitToNextPlatform = false;
        this.hasUncollectedFruitOnMap = true;
      } else if (this.attachMushroomToNextPlatform) {
        p.flyAgaric = true;
        p.collectible = null;
        this.attachMushroomToNextPlatform = false;
        this.hasUncollectedMushroomOnMap = true;
      }
    }
  }

  private recyclePlatforms(): void {
    const camX = this.camera.x;
    this.recycleBuffer.length = 0;
    for (const p of this.platformPool.getActiveObjects()) {
      if (p.isActive && p.body.position.x + p.body.width < camX - Constants.PLATFORM_RECYCLE_MARGIN) this.recycleBuffer.push(p);
    }
    for (const p of this.recycleBuffer) this.platformPool.release(p);
  }

  private isPlayerFruitBuffed(): boolean {
    return this.player.body.width > Constants.PLAYER_SIZE * Constants.PLAYER_SCALE_FRUIT_BUFF_THRESHOLD;
  }

  private isPlayerMushroomDebuffed(): boolean {
    return this.player.body.width < Constants.PLAYER_SIZE * Constants.PLAYER_SCALE_MUSHROOM_DEBUFF_THRESHOLD;
  }

  private resetPickupProgression(): void {
    this.landingsUntilNextFruit = randFruitLandings();
    this.landingsUntilNextMushroom = randMushroomLandings();
    this.attachFruitToNextPlatform = false;
    this.attachMushroomToNextPlatform = false;
    this.hasUncollectedFruitOnMap = false;
    this.hasUncollectedMushroomOnMap = false;
    this.fruitCooldownRemaining = 0;
    this.mushroomCooldownRemaining = 0;
  }

  private setPlayerSizeScale(scale: number): void {
    const b = this.player.body;
    const oldBottom = b.position.y + b.height;
    b.width = Constants.PLAYER_SIZE * scale;
    b.height = Constants.PLAYER_SIZE * scale;
    b.position.y = oldBottom - b.height;
  }

  private restart(): void {
    this.input.reset();
    this.platformPool.releaseAll();
    this.particles.clear();
    this.floatingText.clear();
    this.scoreManager.reset();
    this.themeManager.resetTheme();
    this.newBestThisRun = false;
    this.elapsedTime = 0;
    this.gameState = 'ready';
    this.levelUpOverlayTimer = 0;
    this.perfectOverlayTimer = 0;
    this.perfectOverlayCombo = 0;
    this.standingPlatform = null;
    this.hintText = null;
    this.hintTimer = 0;
    // First-ever run: teach the charge-jump control.
    if (this.scoreManager.bestScore === 0) this.triggerHint('jump', this.strings.hintJump);
    this.resetPickupProgression();

    const firstLeft = Math.min(this.screenWidth * 0.12, 1080 * 0.12);
    const firstW = Constants.PLATFORM_WIDTH;
    const first = this.platformPool.obtain();
    first.init(firstLeft, this.groundY, firstW, Constants.PLATFORM_HEIGHT);
    this.platformGenerator.init(firstLeft + firstW, this.groundY);
    this.platformGenerator.onScoreChanged(0);
    for (let i = 0; i < Constants.INITIAL_PLATFORMS_BEHIND_SPAWN - 1; i++) this.platformGenerator.generateNext();

    const b = this.player.body;
    b.isGrounded = true;
    b.velocity.set(0, 0);
    b.width = Constants.PLAYER_SIZE;
    b.height = Constants.PLAYER_SIZE;
    b.position.x = firstLeft + (firstW - b.width) * 0.5;
    b.position.y = this.groundY - b.height;
    this.player.state = 'idle';
    this.lastScoredLandX = first.body.position.x;

    this.camera.resetToPlayer(b.position.x, b.position.y + b.height * 0.5, this.groundY, this.screenHeight, false);
  }

  // --- Rendering ---------------------------------------------------------

  render(ctx: CanvasRenderingContext2D): void {
    if (!this.ready) return;
    const w = this.screenWidth;
    const h = this.screenHeight;
    const theme = this.themeManager.currentTheme;
    const score = this.scoreManager.currentScore;
    const vox = this.camera.viewOriginX();
    const voy = this.camera.viewOriginY();

    this.parallax.draw(ctx, w, h, this.pixelScale, vox, levelIndexForScore(score), theme);

    const buf = this.renderBuffer;
    buf.length = 0;
    for (const p of this.platformPool.getActiveObjects()) if (p.isActive) buf.push(p);
    buf.sort((a, b) => a.body.position.x - b.body.position.x);
    for (const p of buf) {
      p.render(ctx, vox, voy, theme.platformColor, theme.platformTopColor, Constants.PLATFORM_CORNER_RADIUS);
      p.renderCollectible(ctx, vox, voy);
      p.renderFlyAgaric(ctx, vox, voy);
      p.renderCoin(ctx, vox, voy);
    }

    this.renderPlayer(ctx, vox, voy);

    const body = this.player.body;
    if (this.gameState === 'charging' && this.settings.trajectory) {
      TrajectoryPreview.draw(
        ctx,
        body.position.x + body.width * 0.5,
        body.position.y + body.height,
        this.input.getChargePercent(),
        vox,
        voy,
      );
    }

    this.particles.render(ctx, vox, voy);
    this.floatingText.render(ctx, vox, voy);
    this.powerBar.render(ctx, body.position.x - vox, body.position.y - voy, body.width);

    const r = this.renderer;
    r.drawHud(ctx, score, theme, this.strings, w, h);
    r.drawCombo(ctx, this.scoreManager.combo, w, h);
    r.drawCoins(ctx, this.coins, w, h);
    if (this.hintText) {
      const onStart = this.gameState === 'ready' && score === 0;
      r.drawHint(ctx, this.hintText, w, h, this.hintTimer, Constants.HINT_DURATION, onStart);
    }
    if (this.achievementBannerText) {
      r.drawAchievementBanner(ctx, this.achievementBannerText, w, h, this.achievementBannerTimer, Constants.ACHIEVEMENT_BANNER_DURATION);
    }
    if (this.levelUpOverlayTimer > 0) {
      r.drawLevelUp(ctx, theme, this.strings, w, h, this.levelUpOverlayTimer, Constants.LEVEL_UP_OVERLAY_DURATION);
    }
    if (this.perfectOverlayTimer > 0) {
      r.drawPerfect(ctx, this.perfectOverlayCombo, this.strings, w, h, this.perfectOverlayTimer, Constants.PERFECT_OVERLAY_DURATION);
    }
    if (this.gameState === 'ready' && score === 0) r.drawStartScreen(ctx, theme, this.strings, this.elapsedTime, w, h);
    if (this.gameState === 'gameOver') {
      r.drawGameOver(
        ctx,
        theme,
        this.strings,
        score,
        this.scoreManager.bestScore,
        this.elapsedTime,
        w,
        h,
        this.newBestThisRun && score > 0,
      );
    }

    // The gear doubles as a pause button during play; shop + trophy only on menu screens.
    const fullMenu = this.menuButtonsVisible();
    if (fullMenu || this.isPlaying()) this.settingsUi.drawGear(ctx, theme, this.icons);
    if (fullMenu) {
      this.shopUi.drawButton(ctx, this.icons);
      this.achievementsUi.drawButton(ctx, this.icons);
    }
    if (this.settingsOpen) this.settingsUi.drawPanel(ctx, theme, this.settings, this.strings, w, h);
    if (this.shopOpen) this.shopUi.drawPanel(ctx, this.coins, this.ownedSkins, this.selectedSkin.id, this.strings, w, h);
    if (this.achievementsOpen) {
      this.achievementsUi.drawPanel(
        ctx,
        w,
        h,
        this.strings,
        (a) => this.achievements.progressOf(a),
        (a) => this.achievements.isUnlocked(a),
      );
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D, vox: number, voy: number): void {
    let sx = 1;
    let sy = 1;
    if (this.gameState === 'charging') {
      const c = this.input.getChargePercent();
      sx = 1 + c * 0.04;
      sy = 1 - c * 0.28;
    } else if (this.gameState === 'jumping') {
      sx = 1.06;
      sy = 1.1;
    }
    const b = this.player.body;
    const drawW = b.width * sx;
    const drawH = b.height * sy;
    const x = b.position.x - vox + (b.width - drawW) * 0.5;
    const y = b.position.y - voy + (b.height - drawH);
    CharacterSprite.draw(ctx, x, y, drawW, drawH, this.selectedSkin);
  }
}
