/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppShell } from './components/layout/AppShell';
import { CalendarView } from './components/screens/CalendarView';
import { CarDevView } from './components/screens/CarDevView';
import { CareerStart } from './components/screens/CareerStart';
import { CircuitInspector } from './components/screens/CircuitInspector';
import { DriversView } from './components/screens/DriversView';
import { FinanceView } from './components/screens/FinanceView';
import { Headquarters } from './components/screens/Headquarters';
import { HistoryView } from './components/screens/HistoryView';
import { IntelligenceCenter } from './components/screens/IntelligenceCenter';
import { MediaCenterView } from './components/screens/MediaCenterView';
import { NewsView } from './components/screens/NewsView';
import { RaceWeekend } from './components/screens/RaceWeekend';
import { StandingsView } from './components/screens/StandingsView';
import { TeamCreation } from './components/screens/TeamCreation';
import { TeamView } from './components/screens/TeamView';
import { TitleScreen } from './components/screens/TitleScreen';
import { DriverStudio } from './components/studio/DriverStudio';
import { LiveryStudio } from './components/studio/LiveryStudio';
import { getPlayerTeam } from './engine/career';
import { useGameState } from './hooks/useGameState';

export default function App() {
  const game = useGameState();

  return (
    <>
      {game.mode === 'TITLE' && (
        <TitleScreen
          slots={game.slots}
          onNewCareer={game.startCareerSelect}
          onCreateCustom={game.startCreation}
          onLoadSlot={game.loadSlot}
          onDeleteSlot={game.deleteSlot}
        />
      )}

      {game.mode === 'CAREER_SELECT' && (
        <CareerStart
          currency={game.save?.currency || 'BRL'}
          onSelectRealTeam={game.createCareerFromRealTeam}
          onCreateCustomTeam={game.startCreation}
          onBack={game.backToTitle}
        />
      )}

      {game.mode === 'CREATION' && (
        <TeamCreation
          currency={game.save?.currency || 'BRL'}
          onComplete={game.createCareerCustom}
          onBack={game.backToTitle}
        />
      )}

      {game.mode === 'GAME' && game.save && (
        <AppShell
          save={game.save}
          section={game.section}
          onSelectSection={game.setSection}
          onToggleCurrency={game.toggleCurrency}
          onToggleSound={game.toggleSound}
          onBackToTitle={game.backToTitle}
        >
          {game.section === 'headquarters' && (
            <Headquarters
              save={game.save}
              onNavigate={game.setSection}
              onChooseEvent={game.chooseEvent}
              onAdvanceSeason={game.advanceSeason}
            />
          )}

          {game.section === 'intel_center' && (
            <IntelligenceCenter
              save={game.save}
              onNavigate={game.setSection}
              onSaveRecommendations={game.saveAIRecommendations}
              onUpdateStatus={game.setAIRecommendationStatus}
            />
          )}

          {game.section === 'circuits' && (
            <CircuitInspector save={game.save} />
          )}

          {game.section === 'team' && (
            <TeamView
              save={game.save}
              onUpgradeFacility={game.upgradeFacility}
              onHireStaff={game.hireStaff}
              onNavigate={game.setSection}
            />
          )}

          {game.section === 'studio_3d' && (() => {
            const pt = getPlayerTeam(game.save);
            const firstDrv = game.save.drivers.find((d) => d.contract?.teamId === pt.id);
            return (
              <LiveryStudio
                livery={pt.livery}
                teamName={pt.name}
                teamShort={pt.shortName}
                carNumber={firstDrv?.number || 1}
                savedPresets={game.save.savedLiveries}
                onApply={game.updateLivery}
                onSavePreset={game.saveLiveryPreset}
                onDeletePreset={game.deleteLiveryPreset}
              />
            );
          })()}

          {game.section === 'driver_studio' && (
            <DriverStudio
              playerTeam={getPlayerTeam(game.save)}
              onCreateDriver={(spec) => {
                game.addCustomDriver(spec);
                game.setSection('drivers');
              }}
            />
          )}

          {game.section === 'drivers' && (
            <DriversView
              save={game.save}
              onSignDriver={game.signDriver}
              onRenewDriver={game.renewDriver}
              onNavigate={game.setSection}
            />
          )}

          {game.section === 'development' && (
            <CarDevView save={game.save} onStartUpgrade={game.startUpgrade} />
          )}

          {game.section === 'finance' && (
            <FinanceView
              save={game.save}
              onSignSponsor={game.signSponsor}
              onCancelSponsor={game.cancelSponsor}
            />
          )}

          {game.section === 'calendar' && <CalendarView save={game.save} />}

          {game.section === 'race' && (
            <RaceWeekend
              save={game.save}
              onFinishRace={game.finishRace}
              onRecordInterview={game.recordInterview}
            />
          )}

          {game.section === 'media' && (
            <MediaCenterView
              save={game.save}
              onRecordInterview={game.recordInterview}
              onApplyMeetingOutcome={game.applyMeetingOutcome}
            />
          )}

          {game.section === 'standings' && <StandingsView save={game.save} />}

          {game.section === 'news' && (
            <NewsView save={game.save} onReadNews={game.readNews} />
          )}

          {game.section === 'history' && (
            <HistoryView
              save={game.save}
              onExportJson={game.exportSaveJson}
              onDeleteCurrentSlot={() => game.deleteSlot(game.save!.slotId)}
              onAdvanceSeason={game.advanceSeason}
            />
          )}
        </AppShell>
      )}

      {/* Toast Notifications */}
      {game.toasts.length > 0 && (
        <div className="fixed bottom-20 lg:bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
          {game.toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-2.5 rounded-md border text-xs font-medium shadow-xl ${
                t.tone === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'
                  : t.tone === 'warn'
                  ? 'bg-amber-950/95 border-amber-500/40 text-amber-100'
                  : 'bg-[#171B24]/95 border-white/15 text-zinc-100'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
