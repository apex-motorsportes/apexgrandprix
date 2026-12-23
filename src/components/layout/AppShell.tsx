import { ReactNode, useState } from 'react';
import {
  Archive,
  Brain,
  Calendar,
  Car,
  DollarSign,
  Flag,
  LayoutDashboard,
  MapPin,
  Menu,
  Mic,
  Newspaper,
  Palette,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { getPlayerTeam } from '../../engine/career';
import { formatMoney } from '../../engine/economy';
import { NavSection, SaveState } from '../../types/game';
import { TeamLogoSvg } from '../ui/TeamLogoSvg';

interface AppShellProps {
  save: SaveState;
  section: NavSection;
  onSelectSection: (s: NavSection) => void;
  onToggleCurrency: () => void;
  onToggleSound: () => void;
  onBackToTitle: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard; group: string }[] = [
  { id: 'headquarters', label: 'Quartel-General', icon: LayoutDashboard, group: 'Gestão' },
  { id: 'intel_center', label: 'Central IA', icon: Brain, group: 'Gestão' },
  { id: 'team', label: 'Equipe & Fábrica', icon: Car, group: 'Gestão' },
  { id: 'studio_3d', label: 'Estúdio 3D', icon: Palette, group: 'Estúdio' },
  { id: 'driver_studio', label: 'Criar Piloto', icon: UserPlus, group: 'Estúdio' },
  { id: 'drivers', label: 'Pilotos & Mercado', icon: Users, group: 'Esportivo' },
  { id: 'development', label: 'Engenharia & P&D', icon: Wrench, group: 'Esportivo' },
  { id: 'race', label: 'Fim de Semana', icon: Flag, group: 'Esportivo' },
  { id: 'circuits', label: 'Circuitos 3D', icon: MapPin, group: 'Esportivo' },
  { id: 'finance', label: 'Finanças', icon: DollarSign, group: 'Negócios' },
  { id: 'calendar', label: 'Calendário 2026', icon: Calendar, group: 'Temporada' },
  { id: 'standings', label: 'Classificação', icon: Trophy, group: 'Temporada' },
  { id: 'media', label: 'Sala de Mídia', icon: Mic, group: 'Mídia' },
  { id: 'news', label: 'Notícias', icon: Newspaper, group: 'Mídia' },
  { id: 'history', label: 'Histórico & Saves', icon: Archive, group: 'Carreira' },
];

const MOBILE_QUICK_NAV: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'headquarters', label: 'QG', icon: LayoutDashboard },
  { id: 'race', label: 'Corrida', icon: Flag },
  { id: 'intel_center', label: 'IA', icon: Brain },
  { id: 'studio_3d', label: 'Estúdio', icon: Palette },
  { id: 'circuits', label: 'Pistas', icon: MapPin },
];

export function AppShell({
  save,
  section,
  onSelectSection,
  onToggleCurrency,
  onToggleSound,
  onBackToTitle,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pt = getPlayerTeam(save);
  const unreadCount = save.news.filter((n) => !n.read).length;

  const handleNav = (id: NavSection) => {
    onSelectSection(id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-zinc-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-white/10 bg-[#0D1016] lg:sticky lg:top-0 lg:h-screen">
        <button
          type="button"
          onClick={onBackToTitle}
          className="px-5 py-4 border-b border-white/10 flex items-center gap-3 text-left hover:bg-white/5 transition-colors"
          title="Voltar para o menu de carreiras"
        >
          <TeamLogoSvg emblem={pt.logo} primaryColor={pt.livery.primaryColor} accentColor={pt.livery.accentColor} size={36} />
          <div className="min-w-0">
            <div className="font-display text-xl font-bold uppercase text-white truncate leading-none">
              {pt.name}
            </div>
            <div className="text-[10px] font-mono text-zinc-400 mt-1">
              T{save.season} · ETAPA {save.currentRound}/{save.calendar.length}
            </div>
          </div>
        </button>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#E11D2E] text-white'
                    : 'text-zinc-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'news' && unreadCount > 0 && (
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${active ? 'bg-white text-[#E11D2E]' : 'bg-[#E11D2E] text-white'}`}>
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3.5 space-y-2.5 bg-[#0B0D10]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 font-mono uppercase">Caixa</span>
            <span className={`font-mono font-bold ${pt.budget < 2000000 ? 'text-amber-400' : 'text-white'}`}>
              {formatMoney(pt.budget, save.currency)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleCurrency}
              className="flex-1 py-1.5 text-[11px] font-mono rounded border border-white/15 hover:bg-white/10 text-zinc-200"
            >
              {save.currency === 'BRL' ? 'R$ BRL' : 'US$ USD'}
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              className="p-1.5 rounded border border-white/15 hover:bg-white/10 text-zinc-300"
              title={save.settings.soundEnabled ? 'Desativar áudio' : 'Ativar áudio'}
            >
              {save.settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#0D1016]/95 border-b border-white/10 px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button type="button" onClick={() => setDrawerOpen(true)} className="p-1.5 rounded border border-white/15 text-zinc-200">
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="font-display text-lg font-bold uppercase text-white truncate leading-none">{pt.name}</div>
            <div className="text-[10px] font-mono text-zinc-400">T{save.season} · R{save.currentRound}/{save.calendar.length}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleCurrency}
            className="text-[11px] font-mono font-bold text-white bg-[#171B24] border border-white/15 px-2.5 py-1 rounded"
          >
            {formatMoney(pt.budget, save.currency)}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-[#0D1016] border-r border-white/10 h-full flex flex-col">
            <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
              <span className="font-display text-xl uppercase font-bold text-white">APEX MOTORSPORT</span>
              <button type="button" onClick={() => setDrawerOpen(false)} className="p-1 text-zinc-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded text-sm font-medium ${
                      active ? 'bg-[#E11D2E] text-white' : 'text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.id === 'news' && unreadCount > 0 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#E11D2E] text-white">{unreadCount}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10 flex gap-2">
              <button type="button" onClick={onToggleCurrency} className="flex-1 py-2 text-xs font-mono border border-white/15 rounded text-zinc-200">
                {save.currency === 'BRL' ? 'Moeda: R$' : 'Moeda: US$'}
              </button>
              <button type="button" onClick={onBackToTitle} className="flex-1 py-2 text-xs border border-white/15 rounded text-zinc-300">
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
        {children}
      </main>

      {/* Mobile Bottom Quick Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0D1016]/98 border-t border-white/10 safe-pb">
        <div className="grid grid-cols-5">
          {MOBILE_QUICK_NAV.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-2.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono uppercase transition-colors ${
                  active ? 'text-[#E11D2E]' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
