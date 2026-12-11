// Discord Embedded App SDK bootstrap. Inside a Discord Activity the page is
// loaded with ?frame_id=…; anywhere else we fall back to local play.
export const inDiscord = () => new URLSearchParams(location.search).has('frame_id');

export async function connectDiscord(onStatus = () => {}) {
  const { DiscordSDK } = await import('@discord/embedded-app-sdk');
  const clientId = import.meta.env.VITE_DISCORD_CLIENT_ID;
  if (!clientId) throw new Error('VITE_DISCORD_CLIENT_ID is not set.');
  const sdk = new DiscordSDK(clientId);
  onStatus('Connecting to Discord…');
  await sdk.ready();
  onStatus('Authorizing…');
  const { code } = await sdk.commands.authorize({ client_id: clientId, response_type: 'code', state: '', prompt: 'none', scope: ['identify', 'guilds'] });
  onStatus('Signing in…');
  const r = await fetch('/api/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
  const j = await r.json();
  if (!j.access_token) throw new Error(j.error || 'Sign-in failed.');
  const auth = await sdk.commands.authenticate({ access_token: j.access_token });
  if (!auth) throw new Error('Authenticate failed.');
  return { sdk, token: j.access_token, user: auth.user };
}
