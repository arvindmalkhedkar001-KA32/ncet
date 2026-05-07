import React, { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { Button, Card } from '../components/UI';
import { api, storage } from '../lib/api';
import QRCode from 'qrcode';
import { Copy, Check, ArrowLeft, Share2, PlusCircle } from 'lucide-react';

export default function CreateGroup() {
  const router = useRouter();
  const [groupName, setGroupName] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [loading, setLoading] = useState(false);
  const [groupCreated, setGroupCreated] = useState(null);
  const [copied, setCopied] = useState(false);
  const [qrCode, setQrCode] = useState('');

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return;

    setLoading(true);
    try {
      const result = await api.createGroup(groupName, currency);
      const qrUrl = await QRCode.toDataURL(result.invite_link);
      setQrCode(qrUrl);
      setGroupCreated(result);
      storage.setGroup(result.id);
    } catch (error) {
      alert('Error creating group: ' + error.message);
    }
    setLoading(false);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(groupCreated.invite_link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const goToGroup = () => {
    router.push(`/group/${groupCreated.id}`);
  };

  return (
    <>
      <Head>
        <title>Create Group - SettleSmart</title>
      </Head>

      <div className="app-shell">
        <nav className="app-nav">
          <div className="container-mobile flex items-center gap-4 py-4">
            <button onClick={() => router.push('/')} className="rounded-lg p-2 text-muted transition hover:bg-surface hover:text-textwhite">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-2xl font-bold text-textwhite">Settle<span className="text-highlight">Smart</span></h1>
          </div>
        </nav>

        <div className="container-mobile py-8">
          {!groupCreated ? (
            <Card className="mx-auto max-w-md">
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-lg bg-primary/15 p-3 text-primary">
                  <PlusCircle size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-textwhite">Create a New Group</h2>
                  <p className="text-sm text-muted">Start a shared expense space.</p>
                </div>
              </div>

              <form onSubmit={handleCreateGroup} className="space-y-6">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-textwhite">
                    Group Name *
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="e.g., Goa Trip 2026"
                    className="app-input"
                    disabled={loading}
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-textwhite">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="app-select"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (EUR)</option>
                    <option value="GBP">GBP (GBP)</option>
                    <option value="INR">INR (INR)</option>
                    <option value="AUD">AUD (A$)</option>
                    <option value="CAD">CAD (C$)</option>
                  </select>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Creating...' : 'Create Group'}
                </Button>
              </form>
            </Card>
          ) : (
            <div className="mx-auto max-w-md">
              <div className="mb-8 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <Check size={32} />
                </div>
                <h2 className="text-2xl font-bold text-textwhite">Group Created</h2>
                <p className="mt-2 text-muted">{groupCreated.name}</p>
              </div>

              <Card className="mb-6">
                <h3 className="mb-4 text-center font-semibold text-textwhite">Share with Friends</h3>

                {qrCode && (
                  <div className="mb-6 text-center">
                    <div className="mx-auto w-44 rounded-lg bg-white p-2">
                      <img src={qrCode} alt="QR Code" className="h-40 w-40" />
                    </div>
                    <p className="mt-2 text-xs text-muted">Scan this QR code to join</p>
                  </div>
                )}

                <div className="mb-4">
                  <p className="mb-2 text-xs text-muted">Invite Link</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={groupCreated.invite_link}
                      readOnly
                      className="app-input flex-1 px-3 py-2 text-sm"
                    />
                    <button
                      onClick={copyToClipboard}
                      className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-semibold text-white transition hover:bg-[#0f5be0]"
                    >
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="mb-4 rounded-lg border border-highlight/30 bg-highlight/10 p-3">
                  <p className="mb-2 text-xs text-muted">Invite Code</p>
                  <p className="text-center text-lg font-bold tracking-widest text-highlight">{groupCreated.invite_code}</p>
                </div>
              </Card>

              <Button onClick={goToGroup} className="w-full">
                Go to Group
              </Button>

              <button
                onClick={() => {
                  navigator.share?.({
                    title: `Join ${groupCreated.name} on SettleSmart`,
                    text: 'Split expenses with zero onboarding!',
                    url: groupCreated.invite_link,
                  });
                }}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-accent px-4 py-3 font-semibold text-accent transition hover:bg-accent/10"
              >
                <Share2 size={18} />
                Share
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
