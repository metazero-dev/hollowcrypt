// [K] Skillbook Panel: view class skills, unlock levels, and select active skills for slots 1-4.
import type { ClassDef, ClassSkillDef, SkillSlotKey } from "../rpg/classes";

export interface SkillbookModal {
  toggle(force?: boolean): void;
  isOpen(): boolean;
  update(classDef: ClassDef, level: number, active: Record<SkillSlotKey, ClassSkillDef>): void;
  dispose(): void;
}

const SLOTS: Array<{ key: SkillSlotKey; label: string; hotkey: string }> = [
  { key: "melee", label: "Slot 1 · Primary", hotkey: "1" },
  { key: "cleave", label: "Slot 2 · Area / Volley", hotkey: "2" },
  { key: "bolt", label: "Slot 3 · Burst / Mobility", hotkey: "3" },
  { key: "heal", label: "Slot 4 · Utility / Ward", hotkey: "4" },
];

export function createSkillbookModal(
  parent: HTMLElement,
  onSelect: (slot: SkillSlotKey, skill: ClassSkillDef) => void
): SkillbookModal {
  const backdrop = document.createElement("div");
  backdrop.id = "skillbook-modal";
  backdrop.style.cssText =
    "position:fixed;inset:0;z-index:84;display:none;align-items:center;justify-content:center;background:rgba(8,6,12,0.68);font-family:system-ui,-apple-system,sans-serif;color:#f4efe6;";

  const box = document.createElement("div");
  box.style.cssText =
    "width:min(700px,92vw);max-height:84vh;overflow-y:auto;background:rgba(18,13,26,0.97);border:1px solid #8a6c3e;border-radius:12px;padding:18px 22px;box-shadow:0 16px 48px rgba(0,0,0,0.82);";
  backdrop.appendChild(box);
  parent.appendChild(backdrop);

  let open = false;
  let lastArgs: {
    classDef: ClassDef;
    level: number;
    active: Record<SkillSlotKey, ClassSkillDef>;
  } | null = null;

  function render(): void {
    if (!lastArgs) return;
    const { classDef, level, active } = lastArgs;

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(138,108,62,0.5);padding-bottom:10px;margin-bottom:14px;">
        <div>
          <div style="font-size:17px;font-weight:800;letter-spacing:0.12em;color:#f3d286;">${classDef.name.toUpperCase()} SKILLBOOK</div>
          <div style="font-size:12px;color:#b8ad9d;margin-top:2px;">Hero Level ${level} · Click any unlocked skill to equip it to your hotbar.</div>
        </div>
        <button data-close style="background:transparent;border:1px solid #6b5634;color:#f0d9a8;border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px;">[K / ESC] Close</button>
      </div>
      <div data-slots style="display:flex;flex-direction:column;gap:12px;"></div>
    `;

    const slotsEl = box.querySelector("[data-slots]") as HTMLDivElement;
    for (const sl of SLOTS) {
      const variants = classDef.skillBook[sl.key];
      const equipped = active[sl.key];
      const sec = document.createElement("div");
      sec.style.cssText =
        "background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:9px;padding:10px 12px;";
      sec.innerHTML = `<div style="font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#d6b26e;margin-bottom:8px;">${sl.label}</div>`;

      const grid = document.createElement("div");
      grid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;";

      for (const sk of variants) {
        const unlocked = level >= sk.unlockLevel;
        const isEquipped = unlocked && equipped.variantId === sk.variantId;
        const card = document.createElement("button");
        card.disabled = !unlocked;
        card.style.cssText = `display:flex;align-items:center;gap:10px;text-align:left;padding:9px 11px;border-radius:8px;cursor:${unlocked ? "pointer" : "not-allowed"};background:${isEquipped ? "rgba(126,240,156,0.12)" : unlocked ? "rgba(38,30,52,0.85)" : "rgba(22,18,30,0.65)"};border:1px solid ${isEquipped ? "#7ef09c" : unlocked ? "rgba(180,140,80,0.45)" : "rgba(255,255,255,0.08)"};opacity:${unlocked ? "1" : "0.58"};color:#f4efe6;`;
        card.innerHTML = `
          <img src="${sk.icon}" style="width:42px;height:42px;border-radius:6px;border:1px solid rgba(255,255,255,0.18);object-fit:cover;flex-shrink:0;" />
          <div style="flex:1;min-width:0;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="font-size:13px;font-weight:700;color:${isEquipped ? "#8ff5ab" : "#fff1d0"};">${sk.name}</span>
              <span style="font-size:10px;font-weight:700;padding:1px 6px;border-radius:4px;background:${isEquipped ? "rgba(126,240,156,0.22)" : unlocked ? "rgba(255,210,110,0.16)" : "rgba(255,100,100,0.16)"};color:${isEquipped ? "#8ff5ab" : unlocked ? "#ffd884" : "#ff9b9b"};">${isEquipped ? "ACTIVE" : unlocked ? `LV ${sk.unlockLevel}` : `LOCKED · LV ${sk.unlockLevel}`}</span>
            </div>
            <div style="font-size:11px;color:#c2b5a3;margin-top:2px;">${sk.desc}</div>
            <div style="font-size:10px;color:#93a9d6;margin-top:3px;">CD ${sk.cooldown.toFixed(1)}s · ${sk.mpCost > 0 ? `${sk.mpCost} MP` : "Free"}</div>
          </div>
        `;
        if (unlocked && !isEquipped) {
          card.addEventListener("click", () => {
            onSelect(sl.key, sk);
          });
        }
        grid.appendChild(card);
      }

      sec.appendChild(grid);
      slotsEl.appendChild(sec);
    }

    box.querySelector("[data-close]")?.addEventListener("click", () => toggle(false));
  }

  function toggle(force?: boolean): void {
    open = force !== undefined ? force : !open;
    backdrop.style.display = open ? "flex" : "none";
    if (open) render();
  }

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) toggle(false);
  });

  return {
    toggle,
    isOpen: () => open,
    update(classDef, level, active) {
      lastArgs = { classDef, level, active };
      if (open) render();
    },
    dispose: () => backdrop.remove(),
  };
}
