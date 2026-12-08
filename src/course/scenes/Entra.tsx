import { SeqScene, type StepMsg } from '../../kit/SeqScene'
import { rrect, text, mono } from '../../kit/Canvas'
import type { SceneProps } from '../../kit/types'

const ACTORS = [
  { name: 'Browser', sub: 'Priya signing in' },
  { name: 'Web app', sub: 'shop-admin' },
  { name: 'Entra ID', sub: 'identity provider' },
  { name: 'API', sub: 'orders API' },
]
const MSGS: StepMsg[] = [
  { s: 0, from: 0, to: 1, label: 'GET /dashboard', color: 'c1' },
  { s: 0, from: 1, to: 0, label: '302 → sign in with Entra ID', color: 'c2' },
  { s: 0, from: 0, to: 2, label: 'username + password', color: 'c1' },
  { s: 1, from: 2, to: 0, label: 'MFA: approve on your phone', color: 'warn' },
  { s: 1, from: 0, to: 2, label: 'approved ✓ (number match)', color: 'good' },
  { s: 2, from: 2, to: 0, label: 'redirect back with authorization code', color: 'c2' },
  { s: 2, from: 0, to: 1, label: 'code', color: 'c1' },
  { s: 2, from: 1, to: 2, label: 'exchange code (+ app credential)', color: 'c1' },
  { s: 2, from: 2, to: 1, label: 'ID token + access token (signed JWTs)', color: 'good' },
  { s: 3, from: 1, to: 3, label: 'GET /orders  Authorization: Bearer eyJ0eXAi…', color: 'c1' },
  { s: 3, from: 3, to: 3, label: 'check signature, audience, expiry, role', color: 'warn', note: true },
  { s: 3, from: 3, to: 1, label: '200 OK [orders…]', color: 'good' },
  { s: 4, from: 0, to: 2, label: 'sign-in: new country, unmanaged laptop', color: 'c1' },
  { s: 4, from: 2, to: 2, label: 'Conditional Access: risk = high', color: 'warn', note: true },
  { s: 4, from: 2, to: 0, label: 'blocked: use a compliant device', color: 'bad' },
]
const MI_ACTORS = [
  { name: 'App on a VM', sub: 'has a managed identity' },
  { name: 'IMDS', sub: '169.254.169.254' },
  { name: 'Entra ID', sub: 'issues tokens' },
  { name: 'Key Vault', sub: 'holds the DB password' },
]
const MI_MSGS: StepMsg[] = [
  { s: 5, from: 0, to: 1, label: 'GET token for vault.azure.net (no secret!)', color: 'c1' },
  { s: 5, from: 1, to: 2, label: 'token for this VM’s identity', color: 'c2' },
  { s: 5, from: 2, to: 0, label: 'access token (expires in ~24 h)', color: 'good' },
  { s: 5, from: 0, to: 3, label: 'GET /secrets/db-password  Bearer …', color: 'c1' },
  { s: 5, from: 3, to: 3, label: 'RBAC: Key Vault Secrets User ✓', color: 'warn', note: true },
  { s: 5, from: 3, to: 0, label: 'secret value', color: 'good' },
]

const CLAIMS = [
  ['iss', 'https://login.microsoftonline.com/{tenant}/v2.0', 'who issued it'],
  ['aud', 'api://orders-api', 'which API it is for'],
  ['oid', '6f1c…a42', 'the user’s object ID'],
  ['roles', '["Orders.Read"]', 'app roles granted'],
  ['exp', '1765300000', 'expiry (about an hour)'],
]

export default function Entra({ step }: SceneProps) {
  if (step === 5) {
    return (
      <SeqScene
        step={step}
        actors={MI_ACTORS}
        msgs={MI_MSGS}
        fresh={(s) => s === 5}
        label="Sequence diagram of a managed identity fetching a token from the instance metadata service and reading a Key Vault secret"
        footer={<span className="text-xs text-muted">No password or key is stored in the code or on the VM: Azure rotates the identity’s credentials for you.</span>}
      />
    )
  }
  return (
    <SeqScene
      step={step}
      actors={ACTORS}
      msgs={MSGS}
      fresh={(s) => s === 4}
      label="Sequence diagram of an OpenID Connect sign-in with Microsoft Entra ID, MFA, tokens and an API call"
      extra={({ ctx, w, h, p }) => {
        if (step !== 4) return
        const bw = Math.min(400, w * 0.46)
        const bh = step === 4 ? 92 : 120
        const x = w - bw - 10
        const y = h - bh - 8
        ctx.fillStyle = p.surface
        ctx.strokeStyle = step === 4 ? p.warn : p.good
        ctx.lineWidth = 1.5
        rrect(ctx, x, y, bw, bh, 10)
        ctx.fill()
        ctx.stroke()
        if (step === 4) {
          text(ctx, 'Conditional Access policy “Admins: strong sign-in”', x + 12, y + 16, p.text, 11, 'left', 700)
          mono(ctx, 'IF  user in Admins AND sign-in risk ≥ medium', x + 12, y + 38, p.muted, 10, 'left')
          mono(ctx, 'THEN require MFA AND compliant device', x + 12, y + 56, p.muted, 10, 'left')
          mono(ctx, 'result: device not compliant → BLOCK', x + 12, y + 76, p.bad, 10, 'left')
          return
        }
      }}
      footer={
        step === 2 || step === 3 ? (
          <div className="min-w-0 flex-1 overflow-x-auto">
            <div className="mb-1 text-xs font-semibold text-ink">Decoded access token (JWT payload)</div>
            <table className="font-mono text-[11px] leading-5">
              <tbody>
                {CLAIMS.map(([k, v, d]) => (
                  <tr key={k}>
                    <td className="pr-3 text-accent-2">{k}</td>
                    <td className="pr-4 text-ink">{v}</td>
                    <td className="font-sans text-muted">{d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <span className="text-xs text-muted">The app never sees Priya’s password: only Entra ID does. Apps and APIs trust signed tokens instead.</span>
        )
      }
    />
  )
}
