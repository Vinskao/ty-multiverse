import { callWithSignIn, SignedOut } from '../auth/callWithSignIn';

export type MergedVideo = { mp4_url: string; gif_url: string | null };

/** Merging is for signed-in people only: the upload carries the sign-in, and a refusal says what to do. */
export async function mergeVideos(endpoint: string, form: FormData, totalMb: number): Promise<MergedVideo> {
  let response: Response;
  try {
    response = await callWithSignIn(endpoint, { method: 'POST', body: form });
  } catch (error) {
    if (error instanceof SignedOut) throw new Error('Please sign in again, then merge the videos.');
    throw error;
  }
  if (response.ok) return response.json();
  if (response.status === 413) {
    throw new Error(`Upload too large (${totalMb.toFixed(1)} MB). Please trim or compress your videos and try again.`);
  }
  // The backend answers { message }, FastAPI itself { detail }.
  const refusal = await response.json().catch(() => null);
  throw new Error(refusal?.message || refusal?.detail || `Synthesis failed (HTTP ${response.status})`);
}
