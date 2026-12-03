import type { APIRoute } from 'astro';
import { getTopicTechnical } from '../../../services/server/topicTechnical';

export const GET: APIRoute = async () => {
  try {
    return Response.json(await getTopicTechnical());
  } catch {
    return Response.json({ error: 'Topic technical data unavailable' }, { status: 503 });
  }
};
