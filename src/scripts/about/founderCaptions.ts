// Founder video on /about: no controls, so the caption track is switched on here, in the page language.
// Files: public/assets/media/founder-message.{en,zh-Hant}.vtt. Skill: video-captions.

export function captionLanguage(pageLang: string): 'en' | 'zh-Hant' {
  return pageLang.toLowerCase().startsWith('zh') ? 'zh-Hant' : 'en';
}

export function showCaptions(video: HTMLVideoElement, pageLang: string) {
  const wanted = captionLanguage(pageLang);
  const tracks = video.textTracks;
  for (let i = 0; i < tracks.length; i++) {
    tracks[i].mode = tracks[i].language === wanted ? 'showing' : 'disabled';
  }
}
