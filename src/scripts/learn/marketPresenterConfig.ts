export type MarketPresenter = {
  id: 'maya' | 'chin' | 'uiobbeci' | 'duo';
  displayName: string;
  videoFile: string;
  voice: string;
};

export type MarketPresenterSettings = {
  chin?: { id: 'chin'; name: string; videoFile: string; voice: string };
  maya: { id: 'maya'; name: string; videoFile: string; voice: string };
  uiobbeci: { id: 'uiobbeci'; name: string; videoFile: string; voice: string };
  duo?: { id: 'duo'; name: string; videoFile: string; speaker: 'uiobbeci'; mayaStatus: string };
  weeklyPresenterIds: string[];
};

export const MARKET_PRESENTER_CONFIG: Record<'maya' | 'chin' | 'uiobbeci' | 'duo', MarketPresenter> = {
  chin: { id: 'chin', displayName: '陳子晴', videoFile: '', voice: '' },
  maya: { id: 'maya', displayName: 'Maya', videoFile: '', voice: '' },
  uiobbeci: { id: 'uiobbeci', displayName: 'Uiobbeci', videoFile: '', voice: '' },
  duo: { id: 'duo', displayName: 'Maya & Uiobbeci', videoFile: '', voice: '' },
};
export const WEEKLY_PRESENTER_IDS: string[] = [];

export function applyMarketPresenterSettings(settings?: MarketPresenterSettings): void {
  if (!settings || settings.weeklyPresenterIds.length !== 7
      || !settings.weeklyPresenterIds.every(id => id in MARKET_PRESENTER_CONFIG)) return;
  for (const id of ['maya', 'uiobbeci'] as const) {
    Object.assign(MARKET_PRESENTER_CONFIG[id], { displayName: settings[id].name, videoFile: settings[id].videoFile, voice: settings[id].voice });
  }
  if (settings.chin) Object.assign(MARKET_PRESENTER_CONFIG.chin, { displayName: settings.chin.name, videoFile: settings.chin.videoFile, voice: settings.chin.voice });
  if (settings.duo) Object.assign(MARKET_PRESENTER_CONFIG.duo, { displayName: settings.duo.name, videoFile: settings.duo.videoFile, voice: settings.uiobbeci.voice });
  WEEKLY_PRESENTER_IDS.splice(0, WEEKLY_PRESENTER_IDS.length, ...settings.weeklyPresenterIds);
}

export function marketPresenterForDate(date: Date): MarketPresenter {
  const day = date.getDay();
  const id = WEEKLY_PRESENTER_IDS[day];
  return MARKET_PRESENTER_CONFIG[id as keyof typeof MARKET_PRESENTER_CONFIG];
}

export function marketPresenterForVoice(voice: string | undefined): MarketPresenter {
  if (voice === MARKET_PRESENTER_CONFIG.uiobbeci.voice) return MARKET_PRESENTER_CONFIG.uiobbeci;
  return MARKET_PRESENTER_CONFIG.chin.voice ? MARKET_PRESENTER_CONFIG.chin : MARKET_PRESENTER_CONFIG.maya;
}
