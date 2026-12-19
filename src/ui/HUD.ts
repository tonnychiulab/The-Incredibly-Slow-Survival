import { BRAND } from '../brand';
import { CONFIG } from '../config';
import type { LevelEntry } from '../levels';
import { Sloth } from '../player/Sloth';
import type { SimulationState } from '../types';

export interface HUDCallbacks {
  onRestart?: () => void;
  onSelectLevel?: (index: number) => void;
  onNextLevel?: () => void;
}

export class HUD {
  private root: HTMLDivElement;
  private statsEl: HTMLDivElement;
  private levelLabelEl: HTMLDivElement;
  private levelButtonsEl: HTMLDivElement;
  private levelBtns: HTMLButtonElement[] = [];
  private chargeLabelEl: HTMLDivElement;
  private chargeHintEl: HTMLDivElement;
  private chargeBarFillEl: HTMLDivElement;
  private sonarBarFillEl: HTMLDivElement;
  private sonarLabelEl: HTMLDivElement;
  private bannerEl: HTMLDivElement;
  private resultModalEl: HTMLDivElement;
  private levels: LevelEntry[];
  private currentLevelIndex = 0;
  private callbacks: HUDCallbacks;

  constructor(container: HTMLElement, levels: LevelEntry[], callbacks: HUDCallbacks = {}) {
    this.levels = levels;
    this.callbacks = callbacks;
    this.root = document.createElement('div');
    this.root.style.cssText = [
      'position:fixed',
      'inset:0',
      'pointer-events:none',
      'font-family:"Sarasa Mono TC",ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace',
      'color:#F3F4F6',
      'padding:16px 20px',
      'display:flex',
      'flex-direction:column',
      'justify-content:space-between',
      'user-select:none',
      'z-index:10',
    ].join(';');

    const topBar = document.createElement('div');
    topBar.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-start;gap:16px;';

    const titleBlock = document.createElement('div');
    titleBlock.innerHTML = `
      <div style="font-size:18px;font-weight:700;color:#FBBF24;">${BRAND.GAME_TITLE}</div>
      <div style="font-size:12px;opacity:0.75;">${BRAND.SUBTITLE} · ${BRAND.STUDIO}</div>
      <div style="font-size:12px;opacity:0.85;margin-top:4px;">[A/D 或 ←/→] 長按蓄力放開出步 ｜ [E/Space/S] 聲納凍結 ｜ [R] 重試</div>
    `;

    this.levelLabelEl = document.createElement('div');
    this.levelLabelEl.style.cssText = 'font-size:13px;font-weight:700;color:#34D399;margin-top:6px;';
    titleBlock.appendChild(this.levelLabelEl);

    const rightPanel = document.createElement('div');
    rightPanel.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end;gap:8px;';

    this.levelButtonsEl = document.createElement('div');
    this.levelButtonsEl.style.cssText = 'display:flex;gap:6px;pointer-events:auto;';
    this.levels.forEach((lvl, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = lvl.shortLabel;
      btn.title = lvl.title;
      btn.style.cssText =
        'font-family:inherit;font-size:12px;font-weight:700;padding:4px 10px;border-radius:6px;border:1px solid #4B5563;background:#1F2937;color:#E5E7EB;cursor:pointer;';
      btn.addEventListener('click', () => {
        this.callbacks.onSelectLevel?.(idx);
      });
      this.levelBtns.push(btn);
      this.levelButtonsEl.appendChild(btn);
    });

    this.statsEl = document.createElement('div');
    this.statsEl.style.cssText =
      'background:rgba(17,24,39,0.82);border:1px solid #374151;border-radius:8px;padding:10px 14px;font-size:13px;line-height:1.6;min-width:240px;';

    rightPanel.appendChild(this.levelButtonsEl);
    rightPanel.appendChild(this.statsEl);

    topBar.appendChild(titleBlock);
    topBar.appendChild(rightPanel);

    this.bannerEl = document.createElement('div');
    this.bannerEl.style.cssText =
      'align-self:center;background:rgba(185,28,28,0.92);border:2px solid #FCA5A5;color:#FEF2F2;padding:12px 24px;border-radius:8px;font-size:20px;font-weight:700;display:none;';

    this.resultModalEl = document.createElement('div');
    this.resultModalEl.style.cssText =
      'align-self:center;background:rgba(17,24,39,0.95);border:2px solid #34D399;color:#ECFDF5;padding:24px 32px;border-radius:12px;text-align:center;pointer-events:auto;display:none;box-shadow:0 12px 32px rgba(0,0,0,0.6);';

    const bottomBar = document.createElement('div');
    bottomBar.style.cssText = 'display:flex;gap:16px;align-items:flex-end;';

    const chargeCard = document.createElement('div');
    chargeCard.style.cssText =
      'flex:1;background:rgba(17,24,39,0.82);border:1px solid #374151;border-radius:8px;padding:10px 14px;';

    const chargeHeader = document.createElement('div');
    chargeHeader.style.cssText = 'display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:6px;';
    this.chargeLabelEl = document.createElement('div');
    this.chargeLabelEl.style.cssText = 'font-size:13px;';
    this.chargeHintEl = document.createElement('div');
    this.chargeHintEl.style.cssText = 'font-size:12px;font-weight:700;';
    chargeHeader.appendChild(this.chargeLabelEl);
    chargeHeader.appendChild(this.chargeHintEl);

    const smallPct = (CONFIG.windupTicks / CONFIG.charge2Ticks) * 100;
    const medPct = (CONFIG.charge1Ticks / CONFIG.charge2Ticks) * 100;

    const chargeTrack = document.createElement('div');
    chargeTrack.style.cssText =
      'height:14px;background:#1F2937;border-radius:6px;overflow:hidden;position:relative;';
    this.chargeBarFillEl = document.createElement('div');
    this.chargeBarFillEl.style.cssText = 'height:100%;width:0%;background:#60A5FA;transition:background 0.05s;';
    chargeTrack.appendChild(this.chargeBarFillEl);

    // 蓄力條分段刻度線（取消 / 小步 1 / 中步 2 / 大步 3）
    for (const tickPct of [smallPct, medPct]) {
      const marker = document.createElement('div');
      marker.style.cssText = `position:absolute;top:0;bottom:0;left:${tickPct.toFixed(1)}%;width:2px;background:rgba(255,255,255,0.65);pointer-events:none;`;
      chargeTrack.appendChild(marker);
    }

    const scaleRow = document.createElement('div');
    scaleRow.style.cssText =
      'display:grid;grid-template-columns:36.4% 31.8% 31.8%;font-size:11px;opacity:0.75;margin-top:4px;';
    scaleRow.innerHTML = `
      <div>0s 取消</div>
      <div>0.8s 小步1</div>
      <div style="display:flex;justify-content:space-between;"><span>1.5s 中步2</span><span>2.2s 大步3</span></div>
    `;

    chargeCard.appendChild(chargeHeader);
    chargeCard.appendChild(chargeTrack);
    chargeCard.appendChild(scaleRow);

    const sonarCard = document.createElement('div');
    sonarCard.style.cssText =
      'width:260px;background:rgba(17,24,39,0.82);border:1px solid #374151;border-radius:8px;padding:10px 14px;';
    this.sonarLabelEl = document.createElement('div');
    this.sonarLabelEl.style.cssText = 'font-size:13px;margin-bottom:6px;';
    const sonarTrack = document.createElement('div');
    sonarTrack.style.cssText = 'height:14px;background:#1F2937;border-radius:6px;overflow:hidden;';
    this.sonarBarFillEl = document.createElement('div');
    this.sonarBarFillEl.style.cssText = 'height:100%;width:100%;background:#A78BFA;';
    sonarTrack.appendChild(this.sonarBarFillEl);
    sonarCard.appendChild(this.sonarLabelEl);
    sonarCard.appendChild(sonarTrack);

    bottomBar.appendChild(chargeCard);
    bottomBar.appendChild(sonarCard);

    this.root.appendChild(topBar);
    this.root.appendChild(this.bannerEl);
    this.root.appendChild(this.resultModalEl);
    this.root.appendChild(bottomBar);
    container.appendChild(this.root);

    this.setLevelIndex(0);
  }

  public setLevelIndex(index: number): void {
    this.currentLevelIndex = index;
    const entry = this.levels[index];
    this.levelLabelEl.textContent = entry ? `${entry.title} — ${entry.goalHint}` : '';
    this.resultModalEl.style.display = 'none';
    this.levelBtns.forEach((btn, idx) => {
      if (idx === index) {
        btn.style.background = '#10B981';
        btn.style.color = '#064E3B';
        btn.style.borderColor = '#34D399';
      } else {
        btn.style.background = '#1F2937';
        btn.style.color = '#E5E7EB';
        btn.style.borderColor = '#4B5563';
      }
    });
  }

  public update(state: SimulationState): void {
    const entry = this.levels[this.currentLevelIndex];
    const worldSec = (state.worldTick / CONFIG.tickRate).toFixed(1);

    const hasVineSwitch = (entry?.data.vineSwitches?.length ?? 0) > 0;
    const targetCanopyId = entry?.data.vineSwitches?.[0]?.targetCanopyId;
    const vineUnlocked = targetCanopyId ? state.unlockedCanopyIds.includes(targetCanopyId) : false;

    const statusLine = hasVineSwitch
      ? `<div style="color:${vineUnlocked ? '#34D399' : '#FBBF24'};">深坑樹藤：<strong>${vineUnlocked ? '已展開（大步可倒掛攀爬）' : '未展開（先往左至 X=-3 啟動石碑）'}</strong></div>`
      : `<div style="color:#93C5FD;">終點座標：<strong>X=${entry?.data.goalX ?? 0}</strong></div>`;

    this.statsEl.innerHTML = `
      <div>步數：<strong>${state.steps}</strong> ｜ 座標 X：<strong>${state.sloth.x.toFixed(1)}</strong></div>
      <div>世界時間：<strong>${worldSec}s</strong> / 600.0s</div>
      <div>死亡次數：<strong>${state.deaths}</strong></div>
      ${statusLine}
    `;

    const hold = state.sloth.holdTicks;
    const maxHold = CONFIG.charge2Ticks;
    const pct = Math.min(100, (hold / maxHold) * 100);
    this.chargeBarFillEl.style.width = `${pct}%`;

    let tierName = '閒置（按住方向鍵開始前搖 0.8s）';
    let barColor = '#6B7280';
    if (state.sloth.phase === 'turning') {
      tierName = `轉身中 (${(state.sloth.turnTicks / CONFIG.tickRate).toFixed(2)}s / 0.40s)`;
      barColor = '#F59E0B';
    } else if (state.sloth.phase === 'stepping') {
      tierName = state.sloth.isClimbingCanopy
        ? `三趾爪倒掛攀爬樹藤中！(碰撞盒 ×${state.sloth.hitboxMultiplier.toFixed(1)})`
        : `出步移動中 (碰撞盒 ×${state.sloth.hitboxMultiplier.toFixed(1)})`;
      barColor = '#10B981';
    } else if (state.sloth.phase === 'windup') {
      const holdSec = (hold / CONFIG.tickRate).toFixed(2);
      const tier = Sloth.evaluateHoldTier(hold);
      if (tier === 'cancel') {
        tierName = `前搖中 ${holdSec}s（放開＝取消，不會扣步）`;
        barColor = '#9CA3AF';
      } else if (tier === 'small') {
        tierName = `蓄力：小步 1 格 / ×1.0 (${holdSec}s)`;
        barColor = '#3B82F6';
      } else if (tier === 'medium') {
        tierName = `蓄力：中步 2 格 / ×1.2 (${holdSec}s)`;
        barColor = '#F59E0B';
      } else {
        tierName = `蓄力：大步 3 格 / ×1.4 (${holdSec}s)`;
        barColor = '#EF4444';
      }
    }
    this.chargeLabelEl.textContent = tierName;
    this.chargeBarFillEl.style.background = barColor;

    if (state.landingPreview) {
      const p = state.landingPreview;
      if (p.mode === 'danger') {
        this.chargeHintEl.style.color = '#FCA5A5';
        this.chargeHintEl.textContent = `⚠ X=${p.targetX.toFixed(0)} ${p.reason}`;
      } else if (p.mode === 'canopy') {
        this.chargeHintEl.style.color = '#34D399';
        this.chargeHintEl.textContent = `→ X=${p.targetX.toFixed(0)} ${p.reason}`;
      } else {
        this.chargeHintEl.style.color = '#7DD3FC';
        this.chargeHintEl.textContent = `→ X=${p.targetX.toFixed(0)} ${p.reason}`;
      }
    } else {
      this.chargeHintEl.textContent = '';
    }

    if (state.isFrozen) {
      const freezeSec = (state.sonarFreezeRemaining / CONFIG.tickRate).toFixed(1);
      this.sonarLabelEl.textContent = `聲納凍結中：剩餘 ${freezeSec}s（顯示未來 2s 軌跡）`;
      this.sonarBarFillEl.style.width = `${(state.sonarFreezeRemaining / CONFIG.sonarFreezeTicks) * 100}%`;
      this.sonarBarFillEl.style.background = '#F3F4F6';
    } else if (state.sonarCooldownRemaining > 0) {
      const cdSec = (state.sonarCooldownRemaining / CONFIG.tickRate).toFixed(1);
      this.sonarLabelEl.textContent = `聲納冷卻中：${cdSec}s`;
      const readyPct =
        ((CONFIG.sonarCooldownTicks - state.sonarCooldownRemaining) / CONFIG.sonarCooldownTicks) * 100;
      this.sonarBarFillEl.style.width = `${readyPct}%`;
      this.sonarBarFillEl.style.background = '#6B7280';
    } else {
      this.sonarLabelEl.textContent = '聲納就緒 [Space / S]（凍結 3s / 冷卻 8s）';
      this.sonarBarFillEl.style.width = '100%';
      this.sonarBarFillEl.style.background = '#A78BFA';
    }

    if (state.sloth.phase === 'dead' && state.lastDeathCause) {
      this.bannerEl.style.display = 'block';
      this.bannerEl.textContent = `死亡原因：${state.lastDeathCause}（回溯至最近檢查點…）`;
    } else {
      this.bannerEl.style.display = 'none';
    }

    if (state.isVictory) {
      if (this.resultModalEl.style.display !== 'block') {
        const hasNext = this.currentLevelIndex < this.levels.length - 1;
        this.resultModalEl.style.display = 'block';
        this.resultModalEl.innerHTML = `
          <div style="font-size:22px;font-weight:700;color:#34D399;margin-bottom:12px;">${entry?.title ?? '通關'} 通關成功！</div>
          <div style="font-size:15px;line-height:1.8;margin-bottom:20px;">
            <div>總步數：<strong>${state.steps}</strong> 步</div>
            <div>通關世界時間：<strong>${worldSec}</strong> 秒</div>
            <div>死亡次數：<strong>${state.deaths}</strong> 次</div>
          </div>
          <div style="display:flex;gap:10px;justify-content:center;">
            <button id="slo-mo-restart-btn" style="font-family:inherit;font-size:14px;font-weight:700;padding:8px 18px;border-radius:6px;border:1px solid #4B5563;background:#1F2937;color:#F3F4F6;cursor:pointer;">重玩本關</button>
            <button id="slo-mo-next-btn" style="font-family:inherit;font-size:14px;font-weight:700;padding:8px 20px;border-radius:6px;border:none;background:#10B981;color:#064E3B;cursor:pointer;">${hasNext ? '下一關 →' : '全破！回到第 1 關'}</button>
          </div>
        `;
        this.resultModalEl.querySelector('#slo-mo-restart-btn')?.addEventListener('click', () => {
          this.resultModalEl.style.display = 'none';
          this.callbacks.onRestart?.();
        });
        this.resultModalEl.querySelector('#slo-mo-next-btn')?.addEventListener('click', () => {
          this.resultModalEl.style.display = 'none';
          this.callbacks.onNextLevel?.();
        });
      }
    } else {
      this.resultModalEl.style.display = 'none';
    }
  }
}
