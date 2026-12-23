import { CareerSlotMeta, SaveState } from '../types/game';
import { getPlayerTeam } from './career';

const SLOTS_INDEX_KEY = 'apex_motorsport_slots_v2';
const SLOT_PREFIX = 'apex_motorsport_slot_v2_';
const LEGACY_V1_KEY = 'apex_motorsport_manager_save_v1';
const SAVE_VERSION = 2;

export const MAX_SLOTS = 5;

export function listCareerSlots(): CareerSlotMeta[] {
  try {
    const raw = localStorage.getItem(SLOTS_INDEX_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as CareerSlotMeta[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeSlotsIndex(slots: CareerSlotMeta[]): void {
  try {
    localStorage.setItem(SLOTS_INDEX_KEY, JSON.stringify(slots.slice(0, MAX_SLOTS)));
  } catch {
    // Ignore storage quota errors
  }
}

export const saveRepo = {
  listSlots(): CareerSlotMeta[] {
    return listCareerSlots();
  },

  loadSlot(slotId: string): SaveState | null {
    try {
      const raw = localStorage.getItem(SLOT_PREFIX + slotId);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveState;
      if (!parsed || !parsed.teams || !parsed.drivers || !parsed.calendar) return null;
      return parsed;
    } catch {
      return null;
    }
  },

  save(state: SaveState): void {
    try {
      const slotId = state.slotId || 'slot_1';
      const payload: SaveState = {
        ...state,
        slotId,
        version: SAVE_VERSION,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(SLOT_PREFIX + slotId, JSON.stringify(payload));

      const pt = getPlayerTeam(payload);
      const meta: CareerSlotMeta = {
        slotId,
        teamName: pt.name,
        teamShort: pt.shortName,
        primaryColor: pt.livery.primaryColor,
        secondaryColor: pt.livery.secondaryColor,
        accentColor: pt.livery.accentColor,
        logo: pt.logo,
        season: payload.season,
        round: payload.currentRound,
        totalRounds: payload.calendar.length,
        budget: pt.budget,
        savedAt: payload.savedAt,
        isRealTeam: pt.verification?.isReal ?? false,
      };

      const existing = listCareerSlots().filter((s) => s.slotId !== slotId);
      writeSlotsIndex([meta, ...existing]);
    } catch {
      // Ignore quota errors gracefully
    }
  },

  deleteSlot(slotId: string): void {
    try {
      localStorage.removeItem(SLOT_PREFIX + slotId);
      const next = listCareerSlots().filter((s) => s.slotId !== slotId);
      writeSlotsIndex(next);
    } catch {
      // Ignore
    }
  },

  hasLegacyV1(): boolean {
    try {
      return Boolean(localStorage.getItem(LEGACY_V1_KEY));
    } catch {
      return false;
    }
  },

  exportJson(state: SaveState): string {
    return JSON.stringify(
      {
        ...state,
        version: SAVE_VERSION,
        savedAt: new Date().toISOString(),
      },
      null,
      2
    );
  },

  createSlotId(): string {
    return `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  },
};
