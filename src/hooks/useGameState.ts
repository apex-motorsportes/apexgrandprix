import { useCallback, useEffect, useState } from 'react';
import { AVAILABLE_STAFF, TECH_TREE } from '../data/universe';
import {
  CustomDriverSpec,
  NewTeamConfig,
  applyEventChoice,
  createCustomDriver,
  createNewGameCustom,
  createNewGameFromRealTeam,
  finalizeRaceAndAdvance,
  getFacilityLabel,
  getFacilityUpgradeCost,
  getMaxConcurrentUpgrades,
  getPlayerTeam,
  startNextSeason,
} from '../engine/career';
import { addLedgerEntry, formatDateBR, formatMoney } from '../engine/economy';
import { saveRepo } from '../engine/storage';
import { AIMeetingOutcome, AIRecommendation } from '../types/ai';
import {
  AppMode,
  CareerSlotMeta,
  CurrencyCode,
  EventChoice,
  Facilities,
  GameEvent,
  InterviewRecord,
  NavSection,
  RaceCarResult,
  SaveState,
  SponsorOffer,
  TeamLivery,
} from '../types/game';

export interface ToastNotice {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warn';
}

export function useGameState() {
  const [slots, setSlots] = useState<CareerSlotMeta[]>(() => saveRepo.listSlots());
  const [mode, setMode] = useState<AppMode>('TITLE');
  const [section, setSection] = useState<NavSection>('headquarters');
  const [save, setSave] = useState<SaveState | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const refreshSlots = useCallback(() => {
    setSlots(saveRepo.listSlots());
  }, []);

  const notify = useCallback((text: string, tone: ToastNotice['tone'] = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 4200);
  }, []);

  const commit = useCallback((updater: (prev: SaveState) => SaveState) => {
    setSave((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      if (next.settings.autoSave) {
        saveRepo.save(next);
        setSlots(saveRepo.listSlots());
      }
      return next;
    });
  }, []);

  useEffect(() => {
    refreshSlots();
  }, [refreshSlots]);

  const startCareerSelect = useCallback(() => setMode('CAREER_SELECT'), []);
  const startCreation = useCallback(() => setMode('CREATION'), []);
  const backToTitle = useCallback(() => {
    refreshSlots();
    setMode('TITLE');
  }, [refreshSlots]);

  const createCareerFromRealTeam = useCallback(
    (teamId: string, currency: CurrencyCode = 'BRL') => {
      const slotId = saveRepo.createSlotId();
      const fresh = createNewGameFromRealTeam(teamId, slotId, currency);
      saveRepo.save(fresh);
      setSave(fresh);
      setSection('headquarters');
      setMode('GAME');
      refreshSlots();
      notify(`Carreira iniciada com ${getPlayerTeam(fresh).name}!`, 'success');
    },
    [notify, refreshSlots]
  );

  const createCareerCustom = useCallback(
    (config: NewTeamConfig, currency: CurrencyCode = 'BRL') => {
      const slotId = saveRepo.createSlotId();
      const fresh = createNewGameCustom(config, slotId, currency);
      saveRepo.save(fresh);
      setSave(fresh);
      setSection('headquarters');
      setMode('GAME');
      refreshSlots();
      notify(`${config.name} entrou no grid mundial de 2026!`, 'success');
    },
    [notify, refreshSlots]
  );

  const loadSlot = useCallback(
    (slotId: string) => {
      const loaded = saveRepo.loadSlot(slotId);
      if (!loaded) {
        notify('Não foi possível carregar este salvamento.', 'warn');
        return;
      }
      setSave(loaded);
      setSection('headquarters');
      setMode('GAME');
      notify(`Carreira carregada: ${getPlayerTeam(loaded).name}`, 'info');
    },
    [notify]
  );

  const deleteSlot = useCallback(
    (slotId: string) => {
      saveRepo.deleteSlot(slotId);
      if (save?.slotId === slotId) {
        setSave(null);
        setMode('TITLE');
      }
      refreshSlots();
      notify('Carreira removida com segurança.', 'info');
    },
    [save, refreshSlots, notify]
  );

  const toggleCurrency = useCallback(() => {
    commit((prev) => {
      const nextCurr: CurrencyCode = prev.currency === 'BRL' ? 'USD' : 'BRL';
      return {
        ...prev,
        currency: nextCurr,
        settings: { ...prev.settings, currency: nextCurr },
      };
    });
  }, [commit]);

  const updateLivery = useCallback(
    (livery: TeamLivery) => {
      commit((prev) => ({
        ...prev,
        teams: prev.teams.map((t) => (t.id === prev.playerTeamId ? { ...t, livery } : t)),
      }));
      notify('Pintura 3D atualizada no carro da equipe.', 'success');
    },
    [commit, notify]
  );

  const saveLiveryPreset = useCallback(
    (name: string, livery: TeamLivery) => {
      commit((prev) => ({
        ...prev,
        savedLiveries: [
          { id: `liv_${Date.now()}`, name: name.trim() || 'Pintura Salva', livery: { ...livery }, createdAt: formatDateBR() },
          ...prev.savedLiveries,
        ].slice(0, 14),
      }));
      notify(`Preset "${name}" salvo na biblioteca.`, 'success');
    },
    [commit, notify]
  );

  const deleteLiveryPreset = useCallback(
    (presetId: string) => {
      commit((prev) => ({
        ...prev,
        savedLiveries: prev.savedLiveries.filter((p) => p.id !== presetId),
      }));
      notify('Preset removido.', 'info');
    },
    [commit, notify]
  );

  const addCustomDriver = useCallback(
    (spec: CustomDriverSpec) => {
      commit((prev) => createCustomDriver(prev, spec));
      notify(`Piloto ${spec.name} registrado com sucesso!`, 'success');
    },
    [commit, notify]
  );

  const startUpgrade = useCallback(
    (techId: string) => {
      commit((prev) => {
        const pt = getPlayerTeam(prev);
        const node = TECH_TREE.find((n) => n.id === techId);
        if (!node) return prev;
        if (pt.activeUpgrades.length >= getMaxConcurrentUpgrades(pt)) {
          notify('Capacidade máxima de projetos simultâneos atingida.', 'warn');
          return prev;
        }
        if (pt.budget < node.cost) {
          notify(`Orçamento insuficiente para ${node.name}.`, 'warn');
          return prev;
        }
        let next = addLedgerEntry(prev, {
          label: `P&D: ${node.name}`,
          category: 'rd',
          amount: -node.cost,
        });
        next = {
          ...next,
          teams: next.teams.map((t) =>
            t.id === next.playerTeamId
              ? {
                  ...t,
                  activeUpgrades: [
                    ...t.activeUpgrades,
                    {
                      nodeId: node.id,
                      department: node.department,
                      name: node.name,
                      remainingRaces: node.durationRaces,
                      totalRaces: node.durationRaces,
                      cost: node.cost,
                      effects: node.effects,
                    },
                  ],
                }
              : t
          ),
        };
        notify(`Desenvolvimento iniciado: ${node.name}`, 'success');
        return next;
      });
    },
    [commit, notify]
  );

  const upgradeFacility = useCallback(
    (key: keyof Facilities) => {
      commit((prev) => {
        const pt = getPlayerTeam(prev);
        const lvl = pt.facilities[key];
        if (lvl >= 5) return prev;
        const cost = getFacilityUpgradeCost(lvl);
        if (pt.budget < cost) {
          notify(`Orçamento insuficiente (${formatMoney(cost, prev.currency)}).`, 'warn');
          return prev;
        }
        let next = addLedgerEntry(prev, {
          label: `Expansão: ${getFacilityLabel(key)} (Nível ${lvl + 1})`,
          category: 'facility',
          amount: -cost,
        });
        next = {
          ...next,
          teams: next.teams.map((t) =>
            t.id === next.playerTeamId
              ? { ...t, facilities: { ...t.facilities, [key]: lvl + 1 } }
              : t
          ),
        };
        notify(`${getFacilityLabel(key)} elevado para Nível ${lvl + 1}!`, 'success');
        return next;
      });
    },
    [commit, notify]
  );

  const hireStaff = useCallback(
    (staffId: string) => {
      commit((prev) => {
        const pt = getPlayerTeam(prev);
        const member = AVAILABLE_STAFF.find((s) => s.id === staffId);
        if (!member) return prev;
        if (pt.budget < member.salary * 2) {
          notify('Caixa insuficiente para pagar taxa de assinatura.', 'warn');
          return prev;
        }
        let next = addLedgerEntry(prev, {
          label: `Contratação técnica: ${member.name}`,
          category: 'salary',
          amount: -member.salary * 2,
        });
        next = {
          ...next,
          teams: next.teams.map((t) =>
            t.id === next.playerTeamId
              ? { ...t, staff: [...t.staff.filter((s) => s.role !== member.role), member] }
              : t
          ),
        };
        notify(`${member.name} contratado!`, 'success');
        return next;
      });
    },
    [commit, notify]
  );

  const signDriver = useCallback(
    (
      driverId: string,
      seatIdx: 0 | 1,
      salary: number,
      years: number,
      role: 'Primeiro Piloto' | 'Segundo Piloto' | 'Igualitário' = 'Igualitário'
    ) => {
      commit((prev) => {
        const pt = getPlayerTeam(prev);
        const drv = prev.drivers.find((d) => d.id === driverId);
        if (!drv) return prev;
        const buyout = drv.contract && drv.contract.teamId !== pt.id ? drv.contract.buyoutFee : 0;
        const oldDriverId = pt.driverIds[seatIdx];
        const signCost = buyout + salary;
        if (pt.budget < signCost) {
          notify(`Orçamento insuficiente para rescisão/assinatura (${formatMoney(signCost, prev.currency)}).`, 'warn');
          return prev;
        }

        let next = addLedgerEntry(prev, {
          label: `Contrato: ${drv.name}${buyout > 0 ? ' (inclui multa)' : ''}`,
          category: 'contract',
          amount: -signCost,
        });

        const oldTeamId = drv.contract?.teamId;
        const drivers = next.drivers.map((d) => {
          if (d.id === oldDriverId) return { ...d, contract: null };
          if (d.id === driverId) {
            return {
              ...d,
              morale: Math.min(100, d.morale + 10),
              contract: {
                teamId: pt.id,
                salaryPerRace: salary,
                yearsRemaining: years,
                buyoutFee: Math.round(salary * 5),
                bonusPerPodium: Math.round(salary * 0.3),
                role,
              },
            };
          }
          return d;
        });

        const teams = next.teams.map((t) => {
          if (t.id === pt.id) {
            const seats: [string | null, string | null] = [...t.driverIds] as [string | null, string | null];
            seats[seatIdx] = driverId;
            return { ...t, driverIds: seats };
          }
          if (oldTeamId && t.id === oldTeamId) {
            const seats = t.driverIds.map((id) => (id === driverId ? null : id)) as [string | null, string | null];
            return { ...t, driverIds: seats };
          }
          return t;
        });

        notify(`${drv.name} assinou contrato com a ${pt.name}!`, 'success');
        return {
          ...next,
          drivers,
          teams,
          news: [
            {
              id: `news_sign_${Date.now()}`,
              season: next.season,
              round: next.currentRound,
              category: 'transfer' as const,
              headline: `Mercado: ${drv.name} fecha com a ${pt.name}`,
              summary: `Acordo de ${years} temporada(s) como ${role}.`,
              body: `${drv.name} é oficialmente confirmado no cockpit da ${pt.name} para a sequência da temporada ${next.season}.`,
              dateLabel: next.calendar[next.currentRound - 1]?.dateLabel || formatDateBR(),
              read: false,
              isFiction: true,
            },
            ...next.news,
          ].slice(0, 60),
        };
      });
    },
    [commit, notify]
  );

  const renewDriver = useCallback(
    (driverId: string, salary: number, years: number) => {
      commit((prev) => {
        const drv = prev.drivers.find((d) => d.id === driverId);
        if (!drv || !drv.contract) return prev;
        notify(`Contrato de ${drv.name} renovado por ${years} temporada(s).`, 'success');
        return {
          ...prev,
          drivers: prev.drivers.map((d) =>
            d.id === driverId && d.contract
              ? {
                  ...d,
                  morale: Math.min(100, d.morale + 8),
                  relationshipScore: Math.min(100, d.relationshipScore + 8),
                  contract: { ...d.contract, salaryPerRace: salary, yearsRemaining: years },
                }
              : d
          ),
        };
      });
    },
    [commit, notify]
  );

  const signSponsor = useCallback(
    (offer: SponsorOffer) => {
      commit((prev) => {
        if (prev.sponsors.length >= 3) {
          notify('Limite de 3 patrocinadores ativos atingido.', 'warn');
          return prev;
        }
        let next = addLedgerEntry(prev, {
          label: `Assinatura de Patrocínio: ${offer.name}`,
          category: 'sponsor',
          amount: offer.signingBonus,
        });
        notify(`Patrocínio ${offer.name} fechado! +${formatMoney(offer.signingBonus, prev.currency)}`, 'success');
        return {
          ...next,
          sponsors: [
            ...next.sponsors,
            { offer, racesRemaining: offer.durationRaces, earnedTotal: offer.signingBonus, objectivesMet: 0 },
          ],
          availableSponsors: next.availableSponsors.filter((s) => s.id !== offer.id),
        };
      });
    },
    [commit, notify]
  );

  const cancelSponsor = useCallback(
    (offerId: string) => {
      commit((prev) => {
        const sp = prev.sponsors.find((s) => s.offer.id === offerId);
        if (!sp) return prev;
        notify(`Contrato com ${sp.offer.name} rescindido.`, 'info');
        return {
          ...prev,
          sponsors: prev.sponsors.filter((s) => s.offer.id !== offerId),
          availableSponsors: [sp.offer, ...prev.availableSponsors],
        };
      });
    },
    [commit, notify]
  );

  const recordInterview = useCallback(
    (record: Omit<InterviewRecord, 'id' | 'season' | 'round' | 'dateLabel'>, articleBody: string) => {
      commit((prev) => {
        const dateLabel = prev.calendar[prev.currentRound - 1]?.dateLabel || formatDateBR();
        const full: InterviewRecord = {
          ...record,
          id: `int_${Date.now()}`,
          season: prev.season,
          round: prev.currentRound,
          dateLabel,
        };
        return {
          ...prev,
          interviews: [full, ...prev.interviews].slice(0, 40),
          teams: prev.teams.map((t) =>
            t.id === prev.playerTeamId
              ? {
                  ...t,
                  reputation: Math.max(5, Math.min(100, t.reputation + record.reputationDelta)),
                  boardConfidence: Math.max(10, Math.min(100, t.boardConfidence + record.boardDelta)),
                  fanbase: Math.max(5, Math.min(100, t.fanbase + record.fanbaseDelta)),
                }
              : t
          ),
          drivers: prev.drivers.map((d) =>
            d.contract?.teamId === prev.playerTeamId
              ? { ...d, morale: Math.max(15, Math.min(100, d.morale + record.moraleDelta)) }
              : d
          ),
          news: [
            {
              id: `news_int_${Date.now()}`,
              season: prev.season,
              round: prev.currentRound,
              category: 'interview' as const,
              headline: record.headline,
              summary: `${record.outlet} (${record.reporter}) — entrevista simulada.`,
              body: articleBody,
              dateLabel,
              read: false,
              isFiction: true,
            },
            ...prev.news,
          ].slice(0, 60),
        };
      });
    },
    [commit]
  );

  const saveAIRecommendations = useCallback(
    (items: AIRecommendation[]) => {
      commit((prev) => ({
        ...prev,
        aiHistory: [...items, ...(prev.aiHistory || [])].slice(0, 60),
      }));
      notify(`${items.length} recomendação(ões) salva(s) na Central IA.`, 'success');
    },
    [commit, notify]
  );

  const setAIRecommendationStatus = useCallback(
    (id: string, status: AIRecommendation['status']) => {
      commit((prev) => ({
        ...prev,
        aiHistory: (prev.aiHistory || []).map((rec) =>
          rec.id === id ? { ...rec, status } : rec
        ),
      }));
      notify(status === 'aceita' ? 'Recomendação marcada como aceita.' : 'Recomendação dispensada.', 'info');
    },
    [commit, notify]
  );

  const applyMeetingOutcome = useCallback(
    (outcome: AIMeetingOutcome, participant: string) => {
      commit((prev) => {
        const dateLabel = prev.calendar[prev.currentRound - 1]?.dateLabel || formatDateBR();
        return {
          ...prev,
          rememberedDecisions: [`${participant}: ${outcome.headline}`, ...prev.rememberedDecisions].slice(0, 12),
          teams: prev.teams.map((t) =>
            t.id === prev.playerTeamId
              ? {
                  ...t,
                  reputation: Math.max(5, Math.min(100, t.reputation + outcome.reputationDelta)),
                  boardConfidence: Math.max(10, Math.min(100, t.boardConfidence + outcome.boardDelta)),
                  fanbase: Math.max(5, Math.min(100, t.fanbase + outcome.fanbaseDelta)),
                }
              : t
          ),
          drivers: prev.drivers.map((d) =>
            d.contract?.teamId === prev.playerTeamId
              ? { ...d, morale: Math.max(15, Math.min(100, d.morale + outcome.moraleDelta)) }
              : d
          ),
          news: [
            {
              id: `news_mtg_${Date.now()}`,
              season: prev.season,
              round: prev.currentRound,
              category: 'interview' as const,
              headline: outcome.headline,
              summary: `Reunião interna com ${participant} (simulação ficcional).`,
              body: outcome.response,
              dateLabel,
              read: false,
              isFiction: true,
            },
            ...prev.news,
          ].slice(0, 60),
        };
      });
      notify(`Reunião concluída: ${outcome.headline}`, 'success');
    },
    [commit, notify]
  );

  const chooseEvent = useCallback(
    (event: GameEvent, choice: EventChoice) => {
      commit((prev) => applyEventChoice(prev, event, choice));
      notify(choice.outcomeText, 'info');
    },
    [commit, notify]
  );

  const finishRace = useCallback(
    (results: RaceCarResult[], poleDriverId?: string) => {
      commit((prev) => finalizeRaceAndAdvance(prev, results, poleDriverId));
      notify('Fim de semana encerrado! Classificação e finanças atualizadas.', 'success');
      setSection('headquarters');
    },
    [commit, notify]
  );

  const advanceSeason = useCallback(() => {
    commit((prev) => startNextSeason(prev));
    notify('Nova temporada iniciada! Boa sorte no campeonato.', 'success');
    setSection('headquarters');
  }, [commit, notify]);

  const readNews = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        news: prev.news.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [commit]
  );

  const toggleSound = useCallback(() => {
    commit((prev) => ({
      ...prev,
      settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
    }));
  }, [commit]);

  const exportSaveJson = useCallback(() => {
    if (!save) return;
    const blob = new Blob([saveRepo.exportJson(save)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apex_${save.slotId}_t${save.season}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Arquivo JSON da carreira exportado.', 'success');
  }, [save, notify]);

  return {
    slots,
    mode,
    section,
    setSection,
    save,
    toasts,
    notify,
    startCareerSelect,
    startCreation,
    backToTitle,
    createCareerFromRealTeam,
    createCareerCustom,
    loadSlot,
    deleteSlot,
    toggleCurrency,
    updateLivery,
    saveLiveryPreset,
    deleteLiveryPreset,
    addCustomDriver,
    startUpgrade,
    upgradeFacility,
    hireStaff,
    signDriver,
    renewDriver,
    signSponsor,
    cancelSponsor,
    recordInterview,
    saveAIRecommendations,
    setAIRecommendationStatus,
    applyMeetingOutcome,
    chooseEvent,
    finishRace,
    advanceSeason,
    readNews,
    toggleSound,
    exportSaveJson,
  };
}
