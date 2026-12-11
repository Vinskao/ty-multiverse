import type { APIRoute } from 'astro';
import { assignAssistant } from '../../../services/server/assistantAssignment';
import { resolveAvatarImageBaseUrl } from '../../../services/server/avatarImage';

export const POST: APIRoute = ({ request }) => {
  const authBase = process.env.TYMG_INTERNAL_URL || process.env.PUBLIC_TYMG_URL ||
    import.meta.env.PUBLIC_TYMG_URL || process.env.PUBLIC_API_BASE_URL || import.meta.env.PUBLIC_API_BASE_URL;
  return assignAssistant(request, {
    authUrl: authBase ? authBase.replace(/\/+$/, '') + '/auth/admin' : undefined,
    imageBaseUrl: resolveAvatarImageBaseUrl({
      privateUrl: process.env.PEOPLE_IMAGE_INTERNAL_URL,
      publicUrl: process.env.PUBLIC_PEOPLE_IMAGE_URL || import.meta.env.PUBLIC_PEOPLE_IMAGE_URL,
      inCluster: !!process.env.KUBERNETES_SERVICE_HOST,
    }),
    credentials: {
      client_id: process.env.ASSISTANT_DRIVE_CLIENT_ID,
      client_secret: process.env.ASSISTANT_DRIVE_CLIENT_SECRET,
      refresh_token: process.env.ASSISTANT_DRIVE_REFRESH_TOKEN,
    },
  });
};
