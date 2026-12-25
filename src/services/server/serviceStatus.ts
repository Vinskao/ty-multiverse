import { shareInFlight } from '../../scripts/net/shareInFlight';

// Is everything behind this server answering? Asked by the reader's page when a read failed, and once more when a report is mailed.
const MAYA_SAWA_URL = process.env.MAYA_SAWA_INTERNAL_URL || import.meta.env.MAYA_SAWA_INTERNAL_URL || 'http://maya-sawa/maya-sawa';
// Only inside the cluster is there a gateway to ask by this name.
const GATEWAY_URL = process.env.GATEWAY_INTERNAL_URL || (MAYA_SAWA_URL.startsWith('http://maya-sawa') ? 'http://ty-multiverse-gateway-service:8082' : '');
const share = shareInFlight(5_000);

export function servicesAnswer(get: typeof fetch = fetch): Promise<boolean> {
  return share('status', async () => {
    const probes = [`${MAYA_SAWA_URL}/healthz`, ...(GATEWAY_URL ? [`${GATEWAY_URL}/actuator/health/readiness`] : [])];
    const answers = await Promise.all(probes.map(url => get(url, { signal: AbortSignal.timeout(4_000) }).then(response => response.ok, () => false)));
    return answers.every(Boolean);
  });
}
