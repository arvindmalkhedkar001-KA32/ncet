import React, { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { Button, Card } from '../components/UI';
import { api, storage } from '../lib/api';
import { ArrowLeft, Users } from 'lucide-react';

export default function Join() {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState('');
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!inviteCode.trim() || !userName.trim()) return;

    setLoading(true);
    setError('');
    try {
      const result = await api.joinGroup(inviteCode.toUpperCase(), userName);
      storage.setUser(result.user_id, result.guest_token, result.group_id);
      router.push(`/group/${result.group_id}`);
    } catch (err) {
      setError('Invalid invite code or network error');
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <>
      <Head>
        <title>Join Group - SettleSmart</title>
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
          <Card className="mx-auto max-w-md">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-lg bg-primary/15 p-3 text-primary">
                <Users size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-textwhite">Join a Group</h2>
                <p className="text-sm text-muted">Enter your name and invite code.</p>
              </div>
            </div>

            <form onSubmit={handleJoin} className="space-y-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-textwhite">
                  Your Name *
                </label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="e.g., John Doe"
                  className="app-input"
                  disabled={loading}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-textwhite">
                  Invite Code *
                </label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="ABC123"
                  className="app-input text-center text-lg font-bold tracking-widest"
                  disabled={loading}
                  required
                  maxLength="6"
                />
                <p className="mt-1 text-xs text-muted">Ask the group creator for the code</p>
              </div>

              {error && (
                <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Joining...' : 'Join Group'}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-muted">Don't have an invite code?</p>
              <button
                onClick={() => router.push('/create')}
                className="font-semibold text-highlight transition hover:text-cyan-200"
              >
                Create a new group
              </button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
