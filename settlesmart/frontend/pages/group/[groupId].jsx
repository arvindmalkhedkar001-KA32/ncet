import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { Button, Card, StatBox } from '../../components/UI';
import { api, storage } from '../../lib/api';
import { Plus, DollarSign, TrendingDown, Users, ArrowRight, Trash2, Sparkles } from 'lucide-react';

export default function GroupDashboard() {
  const router = useRouter();
  const { groupId } = router.query;

  const [group, setGroup] = useState(null);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [userBalance, setUserBalance] = useState(null);
  const [splitPrompt, setSplitPrompt] = useState('Split equally between everyone');
  const [splitLoading, setSplitLoading] = useState(false);
  const [splitExplanation, setSplitExplanation] = useState('');

  const [expenseForm, setExpenseForm] = useState({
    description: '',
    amount: '',
    paid_by: '',
    splits: {},
    category: 'Other',
  });

  useEffect(() => {
    if (!groupId) return;

    const userData = storage.getUser();
    setUser(userData);

    loadGroupData();
    const interval = setInterval(loadGroupData, 5000); // Auto-refresh every 5s

    return () => clearInterval(interval);
  }, [groupId]);

  const loadGroupData = async () => {
    try {
      const groupData = await api.getGroup(groupId);
      setGroup(groupData);

      const userData = storage.getUser();
      if (userData.userId) {
        const balance = await api.getBalance(groupId, userData.userId);
        setUserBalance(balance);
      }
    } catch (error) {
      console.error('Error loading group:', error);
    }
    setLoading(false);
  };

  const getEqualSplits = () => {
    if (!group?.members?.length || !expenseForm.amount) return {};

    const cents = Math.round(parseFloat(expenseForm.amount) * 100);
    const base = Math.floor(cents / group.members.length);
    let remainder = cents - base * group.members.length;

    return group.members.reduce((splits, member) => {
      const extraCent = remainder > 0 ? 1 : 0;
      splits[member.id] = ((base + extraCent) / 100).toFixed(2);
      remainder -= extraCent;
      return splits;
    }, {});
  };

  const handleGenerateSplit = async () => {
    if (!expenseForm.amount || parseFloat(expenseForm.amount) <= 0) {
      alert('Enter an amount before asking AI to split it');
      return;
    }

    setSplitLoading(true);
    setSplitExplanation('');

    try {
      const plan = await api.createSplitPlan(
        groupId,
        parseFloat(expenseForm.amount),
        splitPrompt || 'Split equally between everyone'
      );

      if (plan.error) {
        throw new Error(plan.error);
      }

      const formattedSplits = {};
      group.members?.forEach(member => {
        formattedSplits[member.id] = Number(plan.splits?.[member.id] || 0).toFixed(2);
      });

      setExpenseForm({ ...expenseForm, splits: formattedSplits });
      setSplitExplanation(plan.explanation || 'Split plan ready. You can edit it before adding the expense.');
    } catch (error) {
      alert('Could not create split plan: ' + error.message);
    }

    setSplitLoading(false);
  };

  const handleSplitChange = (memberId, value) => {
    const currentSplits = Object.keys(expenseForm.splits).length > 0 ? expenseForm.splits : getEqualSplits();

    setExpenseForm({
      ...expenseForm,
      splits: {
        ...currentSplits,
        [memberId]: value,
      },
    });
  };

  const activeSplits = Object.keys(expenseForm.splits).length > 0 ? expenseForm.splits : getEqualSplits();
  const splitTotal = Object.values(activeSplits).reduce((total, value) => total + (parseFloat(value) || 0), 0);
  const splitDiff = (parseFloat(expenseForm.amount) || 0) - splitTotal;

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expenseForm.description || !expenseForm.amount || !expenseForm.paid_by) {
      alert('Please fill in required fields');
      return;
    }

    const splits = {};
    group.members?.forEach(member => {
      splits[member.id] = parseFloat(activeSplits[member.id]) || 0;
    });

    const totalSplit = Object.values(splits).reduce((total, value) => total + value, 0);
    if (Math.abs(totalSplit - parseFloat(expenseForm.amount)) > 0.01) {
      alert('Split amounts must add up to the expense total');
      return;
    }

    try {
      await api.addExpense(
        groupId,
        expenseForm.description,
        parseFloat(expenseForm.amount),
        expenseForm.paid_by,
        splits,
        expenseForm.category
      );

      setShowExpenseForm(false);
      setExpenseForm({ description: '', amount: '', paid_by: '', splits: {}, category: 'Other' });
      setSplitPrompt('Split equally between everyone');
      setSplitExplanation('');
      loadGroupData();
    } catch (error) {
      alert('Error adding expense: ' + error.message);
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (!confirm('Delete this expense?')) return;

    try {
      await api.deleteExpense(expenseId);
      loadGroupData();
    } catch (error) {
      alert('Error deleting expense');
    }
  };

  if (loading || !group) {
    return (
      <div className="app-shell flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-highlight"></div>
          <p className="text-muted">Loading group...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{group?.name} - SettleSmart</title>
      </Head>

      <div className="app-shell pb-20">
        {/* Header */}
        <div className="app-nav">
          <div className="container-mobile py-6">
            <h1 className="text-3xl font-bold text-textwhite">{group.name}</h1>
            {userBalance && (
              <p className={`mt-2 font-semibold ${userBalance.balance > 0 ? 'text-green-300' : userBalance.balance < 0 ? 'text-red-300' : 'text-muted'}`}>
                {userBalance.balance > 0
                  ? `You should receive $${Math.abs(userBalance.balance).toFixed(2)}`
                  : userBalance.balance < 0
                  ? `You owe $${Math.abs(userBalance.balance).toFixed(2)}`
                  : 'All settled up!'}
              </p>
            )}
          </div>
        </div>

        <div className="container-mobile py-6">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <StatBox
              label="Total Paid"
              value={`$${userBalance?.total_paid.toFixed(2) || '0.00'}`}
              icon={DollarSign}
              color="indigo"
            />
            <StatBox
              label="You Owe"
              value={`$${userBalance?.total_owed.toFixed(2) || '0.00'}`}
              icon={TrendingDown}
              color="red"
            />
            <StatBox
              label="Members"
              value={group.members?.length || 0}
              icon={Users}
              color="green"
            />
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6 overflow-x-auto">
            {['overview', 'expenses', 'members', 'settlements'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`app-tab whitespace-nowrap ${activeTab === tab ? 'app-tab-active' : ''}`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <Button onClick={() => setShowExpenseForm(true)} className="w-full flex items-center justify-center gap-2">
                <Plus size={20} />
                Add Expense
              </Button>

              {showExpenseForm && (
                <Card className="border-primary/70">
                  <h3 className="mb-4 text-lg font-bold text-textwhite">Add New Expense</h3>

                  <form onSubmit={handleAddExpense} className="space-y-4">
                    <div>
                      <label className="mb-1 block text-sm font-semibold text-textwhite">Description *</label>
                      <input
                        type="text"
                        value={expenseForm.description}
                        onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                        placeholder="e.g., Dinner at restaurant"
                        className="app-input px-3 py-2"
                        required
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-textwhite">Amount ({group.currency}) *</label>
                      <input
                        type="number"
                        value={expenseForm.amount}
                        onChange={(e) => {
                          setExpenseForm({ ...expenseForm, amount: e.target.value, splits: {} });
                          setSplitExplanation('');
                        }}
                        placeholder="0.00"
                        step="0.01"
                        className="app-input px-3 py-2"
                        required
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-textwhite">Paid By *</label>
                      <select
                        value={expenseForm.paid_by}
                        onChange={(e) => setExpenseForm({ ...expenseForm, paid_by: e.target.value })}
                        className="app-select px-3 py-2"
                        required
                      >
                        <option value="">Select a person</option>
                        {group.members?.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-semibold text-textwhite">Category</label>
                      <select
                        value={expenseForm.category}
                        onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                        className="app-select px-3 py-2"
                      >
                        <option value="Food">Food</option>
                        <option value="Transport">Transport</option>
                        <option value="Accommodation">Accommodation</option>
                        <option value="Entertainment">Entertainment</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="space-y-3 rounded-lg border border-highlight/30 bg-highlight/10 p-4">
                      <div className="flex items-center gap-2 font-semibold text-highlight">
                        <Sparkles size={18} />
                        AI Split
                      </div>

                      <textarea
                        value={splitPrompt}
                        onChange={(e) => setSplitPrompt(e.target.value)}
                        placeholder="Try: Split equally, or Alex pays 50%, Sarah 25%, Mike 25%"
                        className="app-input min-h-[88px] px-3 py-2 text-sm"
                      />

                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleGenerateSplit}
                        disabled={splitLoading}
                        className="flex w-full items-center justify-center gap-2"
                      >
                        <Sparkles size={18} />
                        {splitLoading ? 'Creating Split...' : 'Create Split Plan'}
                      </Button>

                      {splitExplanation && (
                        <p className="text-sm text-cyan-100">{splitExplanation}</p>
                      )}
                    </div>

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label className="block text-sm font-semibold text-textwhite">Split Amounts</label>
                        {expenseForm.amount && (
                          <span className={`text-xs font-semibold ${Math.abs(splitDiff) <= 0.01 ? 'text-green-400' : 'text-red-400'}`}>
                            {Math.abs(splitDiff) <= 0.01
                              ? 'Balanced'
                              : `${splitDiff > 0 ? '$' : '-$'}${Math.abs(splitDiff).toFixed(2)} left`}
                          </span>
                        )}
                      </div>

                      <div className="space-y-2">
                        {group.members?.map((member) => (
                          <div key={member.id} className="flex items-center gap-3">
                            <span className="flex-1 truncate text-sm text-muted">{member.name}</span>
                            <input
                              type="number"
                              value={activeSplits[member.id] || ''}
                              onChange={(e) => handleSplitChange(member.id, e.target.value)}
                              step="0.01"
                              min="0"
                              className="app-input w-32 px-3 py-2 text-right"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button type="submit" className="flex-1">
                        Add Expense
                      </Button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowExpenseForm(false);
                          setExpenseForm({ description: '', amount: '', paid_by: '', splits: {}, category: 'Other' });
                          setSplitPrompt('Split equally between everyone');
                          setSplitExplanation('');
                        }}
                        className="flex-1 rounded-lg border border-white/10 px-4 py-2 font-semibold text-muted transition hover:border-highlight hover:text-textwhite"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </Card>
              )}

              {/* Recent Activity */}
              <div>
                <h3 className="mb-4 text-lg font-bold text-textwhite">Recent Activity</h3>
                <div className="space-y-3">
                  {group.expenses?.slice(-5).reverse().map((expense) => {
                    const paidByMember = group.members?.find((m) => m.id === expense.paid_by);
                    return (
                      <Card key={expense.id} className="flex justify-between items-center">
                        <div>
                          <p className="font-semibold text-textwhite">{expense.description}</p>
                          <p className="text-sm text-muted">
                            {paidByMember?.name} paid ${expense.amount.toFixed(2)}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteExpense(expense.id)}
                          className="rounded p-2 text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                        >
                          <Trash2 size={18} />
                        </button>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Expenses Tab */}
          {activeTab === 'expenses' && (
            <div className="space-y-4">
              {group.expenses?.length === 0 ? (
                <Card className="text-center py-12">
                  <p className="text-muted">No expenses yet. Add one to get started!</p>
                </Card>
              ) : (
                group.expenses?.map((expense) => {
                  const paidByMember = group.members?.find((m) => m.id === expense.paid_by);
                  return (
                    <Card key={expense.id}>
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-bold text-textwhite">{expense.description}</p>
                          <p className="text-sm text-muted">{paidByMember?.name} paid</p>
                          <p className="mt-1 text-xs text-muted">{expense.category}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-highlight">${expense.amount.toFixed(2)}</p>
                          <button
                            onClick={() => handleDeleteExpense(expense.id)}
                            className="mt-1 text-sm text-red-400 hover:text-red-300"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          )}

          {/* Members Tab */}
          {activeTab === 'members' && (
            <div className="space-y-4">
              {group.members?.map((member) => {
                const memberBalance = group.settlements?.reduce((acc, s) => {
                  if (s.from === member.id) acc -= s.amount;
                  if (s.to === member.id) acc += s.amount;
                  return acc;
                }, 0) || 0;

                return (
                  <Card key={member.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={member.avatar}
                        alt={member.name}
                        className="w-10 h-10 rounded-full"
                      />
                      <div>
                        <p className="font-semibold text-textwhite">{member.name}</p>
                        {memberBalance !== 0 && (
                          <p
                            className={`text-sm ${memberBalance > 0 ? 'text-green-400' : 'text-red-400'}`}
                          >
                            {memberBalance > 0 ? '+' : ''} ${Math.abs(memberBalance).toFixed(2)}
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Settlements Tab */}
          {activeTab === 'settlements' && (
            <div>
              {group.settlements && group.settlements.length > 0 ? (
                <div className="space-y-4">
                  <div className="mb-6 rounded-lg border border-green-500/30 bg-green-500/10 p-4">
                    <p className="text-center font-semibold text-green-300">
                      {group.settlements.length} payment{group.settlements.length > 1 ? 's' : ''} needed to settle
                    </p>
                  </div>

                  {group.settlements.map((settlement, idx) => (
                    <Card
                      key={idx}
                      className="flex items-center justify-between border-l-4 border-l-accent"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex-1">
                          <p className="font-semibold text-textwhite">{settlement.from_name}</p>
                          <p className="text-sm text-muted">pays</p>
                        </div>
                        <ArrowRight className="text-highlight" size={24} />
                        <div className="flex-1 text-right">
                          <p className="font-semibold text-textwhite">{settlement.to_name}</p>
                          <p className="text-lg font-bold text-highlight">
                            ${settlement.amount.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </Card>
                  ))}

                  {/* Print Summary */}
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => window.print()}
                  >
                    Print Summary
                  </Button>
                </div>
              ) : (
                <Card className="text-center py-12">
                  <p className="text-lg text-textwhite">All settled up!</p>
                  <p className="mt-2 text-muted">No payments needed.</p>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
