import Link from "next/link";

export default function UnauthorizedPage() {
  return <main className="auth-page"><section className="auth-card"><span className="auth-eyebrow">ACCESS RESTRICTED</span><h1>This area isn&apos;t<br /><em>for this account.</em></h1><p className="auth-intro">Your account does not have permission to view this page.</p><Link className="auth-submit auth-submit-link" href="/">Return to SmartShop</Link></section></main>;
}
