import { say } from '../lang/say';
import { callWithSignIn, SignedOut } from '../auth/callWithSignIn';

export type MergedVideo = { mp4_url: string; gif_url: string | null };

/** Merging is for signed-in people only: the upload carries the sign-in, and a refusal says what to do. */
export async function mergeVideos(endpoint: string, form: FormData, totalMb: number): Promise<MergedVideo> {
  let response: Response;
  try {
    response = await callWithSignIn(endpoint, { method: 'POST', body: form });
  } catch (error) {
    if (error instanceof SignedOut) throw new Error(say('請重新登入，再合併影片。', 'Please sign in again, then merge the videos.'));
    throw error;
  }
  if (response.ok) return response.json();
  if (response.status === 413) {
    throw new Error(say(`上傳太大（${totalMb.toFixed(1)} MB），請剪短或壓縮影片後再試。`, `Upload too large (${totalMb.toFixed(1)} MB). Please trim or compress your videos and try again.`));
  }
  // The backend answers { message }, FastAPI itself { detail }.
  const refusal = await response.json().catch(() => null);
  throw new Error(refusal?.message || refusal?.detail || say(`合成失敗（HTTP ${response.status}）`, `Synthesis failed (HTTP ${response.status})`));
}
