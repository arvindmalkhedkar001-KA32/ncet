import React, { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Button, Card, Modal } from '../components/UI';
import { ArrowRight, Bot, Calculator, CheckCircle2, QrCode, Share2, Sparkles, Users, WalletCards } from 'lucide-react';

const featureDetails = {
  ai: {
    icon: Bot,
    title: 'AI-assisted custom splits',
    body: 'Describe the split in plain language, like "Alex paid rent, Sarah skips internet, split pizza between everyone." SettleSmart turns that into clear shares before you save the expense.',
    actionLabel: 'Try it in a new group',
    href: '/create',
  },
  onboarding: {
    icon: Users,
    title: 'Zero onboarding',
    body: 'Invitees can open a group link and start adding expenses without creating an account. It keeps quick trips, roommate bills, and one-off plans lightweight.',
    actionLabel: 'Create invite link',
    href: '/create',
  },
  sharing: {
    icon: Share2,
    title: 'Instant sharing',
    body: 'Share by link, invite code, or QR flow so people can join from any device. The home shortcut can also open the native share sheet when your browser supports it.',
    actionLabel: 'Open join page',
    href: '/join',
  },
  settlement: {
    icon: Calculator,
    title: 'Smart settlement',
    body: 'Balances are reduced into the fewest practical payments, so a messy group ledger becomes a short list of who pays whom.',
    actionLabel: 'Start calculating',
    href: '/create',
  },
  qr: {
    icon: QrCode,
    title: 'QR and invite codes',
    body: 'Every group can be shared in the format that fits the moment: scan nearby, send a link remotely, or type a short code when sharing apps are awkward.',
    actionLabel: 'Join with a code',
    href: '/join',
  },
  payments: {
    icon: WalletCards,
    title: 'Clear final payments',
    body: 'The settlement view keeps final payments separate from raw expenses, making it easier to finish the trip, move-out, or dinner tab cleanly.',
    actionLabel: 'Create a group',
    href: '/create',
  },
};

const howItWorks = [
  ['Create a Group', 'Name it, set currency, and get a shareable invite link.', Users],
  ['Invite Friends', 'Share link, QR code, or invite code. No account needed.', QrCode],
  ['Add Expenses', 'Ask AI to split equally, custom by name, or only between selected people.', Bot],
  ['See Settlements', 'Algorithm finds minimum payments needed to settle all debts.', CheckCircle2],
];

export default function Home() {
  const router = useRouter();
  const [activePopup, setActivePopup] = useState(null);
  const popup = activePopup ? featureDetails[activePopup] : null;

  const openNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SettleSmart',
          text: 'Split group expenses quickly with SettleSmart.',
          url: window.location.origin,
        });
        return;
      } catch {
        setActivePopup('sharing');
      }
    }
    setActivePopup('sharing');
  };

  return (
    <>
      <Head>
        <title>SettleSmart - Group Expense Splitter</title>
        <meta name="description" content="Zero-onboarding group expense splitter" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="app-shell">
        <nav className="app-nav">
          <div className="container-mobile py-4">
            <h1 className="text-2xl font-bold text-textwhite">
              Settle<span className="text-highlight">Smart</span>
            </h1>
          </div>
        </nav>

        <main className="container-mobile py-12">
          <section className="mb-16 mt-8 text-center">
            <button
              type="button"
              className="soft-pulse mx-auto mb-6 inline-flex items-center gap-2 rounded-lg border border-highlight/40 bg-highlight/10 px-4 py-2 text-sm font-semibold text-highlight transition hover:-translate-y-0.5 hover:bg-highlight/15"
              onClick={() => setActivePopup('ai')}
            >
              <Sparkles size={16} />
              AI-assisted custom splits
            </button>
            <h2 className="mb-6 text-4xl font-bold text-textwhite md:text-6xl">
              Split Expenses. Settle Debts. Fast.
            </h2>
            <p className="mx-auto mb-8 max-w-2xl text-lg text-muted md:text-xl">
              Share a link, add expenses, ask AI for equal or custom splits, and get the minimum payments needed to settle up.
            </p>
            <div className="flex flex-col justify-center gap-4 md:flex-row">
              <Button className="flex w-full items-center justify-center gap-2 md:w-auto" onClick={() => router.push('/create')}>
                Create New Group
                <ArrowRight size={18} />
              </Button>
              <Button variant="outline" className="w-full md:w-auto" onClick={() => router.push('/join')}>
                Join Existing Group
              </Button>
            </div>
          </section>

          <section className="mb-16 grid grid-cols-1 gap-6 md:grid-cols-3">
            <button type="button" className="text-left" onClick={() => setActivePopup('onboarding')}>
              <Card className="interactive-card h-full cursor-pointer">
                <div className="flex items-start gap-4">
                  <Users size={32} className="mt-1 flex-shrink-0 text-primary" />
                  <div>
                    <h3 className="text-lg font-bold text-textwhite">Zero Onboarding</h3>
                    <p className="mt-2 text-sm text-muted">No app install, no sign-up. Just a link and you're in.</p>
                  </div>
                </div>
              </Card>
            </button>

            <button type="button" className="text-left" onClick={openNativeShare}>
              <Card className="interactive-card h-full cursor-pointer">
                <div className="flex items-start gap-4">
                  <Share2 size={32} className="mt-1 flex-shrink-0 text-accent" />
                  <div>
                    <h3 className="text-lg font-bold text-textwhite">Instant Sharing</h3>
                    <p className="mt-2 text-sm text-muted">Share link, QR code, or invite code. Works on all devices.</p>
                  </div>
                </div>
              </Card>
            </button>

            <button type="button" className="text-left" onClick={() => setActivePopup('settlement')}>
              <Card className="interactive-card h-full cursor-pointer">
                <div className="flex items-start gap-4">
                  <Calculator size={32} className="mt-1 flex-shrink-0 text-green-500" />
                  <div>
                    <h3 className="text-lg font-bold text-textwhite">Smart Settlement</h3>
                    <p className="mt-2 text-sm text-muted">Optimized settlements with minimum transactions.</p>
                  </div>
                </div>
              </Card>
            </button>
          </section>

          <section className="mb-16 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              ['qr', QrCode, 'Invite Code', 'Use QR or short codes when links are inconvenient.'],
              ['ai', Bot, 'AI Split Prompt', 'Turn plain-language split notes into expense shares.'],
              ['payments', WalletCards, 'Payment Plan', 'Review final payments separately from every expense.'],
            ].map(([key, Icon, title, text]) => (
              <button key={key} type="button" className="rounded-lg border border-white/10 bg-surface/70 p-4 text-left transition hover:-translate-y-1 hover:border-highlight/60 hover:bg-highlight/10" onClick={() => setActivePopup(key)}>
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-highlight/10 text-highlight">
                  <Icon size={20} />
                </div>
                <h3 className="font-bold text-textwhite">{title}</h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </button>
            ))}
          </section>

          <section className="mx-auto max-w-3xl rounded-lg border border-white/10 bg-surface/80 p-8 shadow-xl shadow-black/20 md:p-12">
            <h3 className="mb-8 text-center text-2xl font-bold text-textwhite">How It Works</h3>

            <div className="space-y-5">
              {howItWorks.map(([title, text, Icon], index) => (
                <button key={title} type="button" className="flex w-full items-start gap-5 rounded-lg p-3 text-left transition hover:bg-highlight/10" onClick={() => setActivePopup(index === 0 ? 'onboarding' : index === 1 ? 'qr' : index === 2 ? 'ai' : 'settlement')}>
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-primary font-bold text-white shadow-lg shadow-primary/25">
                    <Icon size={20} />
                  </div>
                  <div>
                    <div className="mb-1 text-xs font-bold uppercase tracking-wide text-highlight">Step {index + 1}</div>
                    <h4 className="mb-1 font-bold text-textwhite">{title}</h4>
                    <p className="text-muted">{text}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="mx-auto mt-16 max-w-3xl rounded-lg border border-accent/30 bg-accent/10 p-8 md:p-12">
            <button type="button" className="mx-auto mb-6 flex items-center gap-2 rounded-lg text-xl font-bold text-textwhite transition hover:text-highlight" onClick={() => setActivePopup('payments')}>
              <WalletCards size={22} />
              Real Example
            </button>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              <div>
                <h4 className="mb-4 font-bold text-textwhite">Expenses Added</h4>
                <div className="space-y-3 text-sm">
                  <button type="button" className="flex w-full justify-between rounded-lg p-2 text-muted transition hover:bg-white/10" onClick={() => setActivePopup('ai')}><span>Rent - Alex paid</span><span className="font-bold text-textwhite">$1500</span></button>
                  <button type="button" className="flex w-full justify-between rounded-lg p-2 text-muted transition hover:bg-white/10" onClick={() => setActivePopup('ai')}><span>Pizza - Sarah paid</span><span className="font-bold text-textwhite">$30</span></button>
                  <button type="button" className="flex w-full justify-between rounded-lg p-2 text-muted transition hover:bg-white/10" onClick={() => setActivePopup('ai')}><span>Internet - Mike paid</span><span className="font-bold text-textwhite">$40</span></button>
                </div>
              </div>

              <div>
                <h4 className="mb-4 font-bold text-textwhite">Final Settlement</h4>
                <div className="space-y-2 text-sm">
                  <button type="button" className="w-full rounded border-l-4 border-green-500 bg-surface p-3 text-left transition hover:-translate-y-0.5 hover:bg-highlight/10" onClick={() => setActivePopup('payments')}>
                    <div className="font-semibold text-textwhite">Sarah to Alex: $490</div>
                    <div className="text-xs text-muted">1 payment</div>
                  </button>
                  <button type="button" className="w-full rounded border-l-4 border-green-500 bg-surface p-3 text-left transition hover:-translate-y-0.5 hover:bg-highlight/10" onClick={() => setActivePopup('payments')}>
                    <div className="font-semibold text-textwhite">Mike to Alex: $490</div>
                    <div className="text-xs text-muted">1 payment</div>
                  </button>
                </div>
              </div>
            </div>
          </section>

          <footer className="mt-16 text-center text-muted">
            <button type="button" className="transition hover:text-highlight" onClick={() => setActivePopup('sharing')}>
              Made for friends, roommates, and group travelers
            </button>
          </footer>
        </main>
      </div>

      <Modal
        open={Boolean(popup)}
        onClose={() => setActivePopup(null)}
        icon={popup?.icon}
        title={popup?.title}
        action={popup && (
          <Button className="w-full" onClick={() => router.push(popup.href)}>
            {popup.actionLabel}
          </Button>
        )}
      >
        {popup?.body}
      </Modal>
    </>
  );
}
