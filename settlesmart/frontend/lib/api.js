const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const api = {
  createGroup: async (name, currency = 'USD', categories = []) => {
    const res = await fetch(`${API_BASE_URL}/api/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, currency, categories }),
    });
    return res.json();
  },

  getGroup: async (groupId) => {
    const res = await fetch(`${API_BASE_URL}/api/groups/${groupId}`);
    return res.json();
  },

  joinGroup: async (inviteCode, name) => {
    const res = await fetch(`${API_BASE_URL}/api/groups/join/${inviteCode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    return res.json();
  },

  addExpense: async (groupId, description, amount, paidBy, splits, category = 'Other') => {
    const res = await fetch(`${API_BASE_URL}/api/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        group_id: groupId,
        description,
        amount,
        paid_by: paidBy,
        splits,
        category,
      }),
    });
    return res.json();
  },

  createSplitPlan: async (groupId, amount, prompt) => {
    const res = await fetch(`${API_BASE_URL}/api/expenses/split-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        group_id: groupId,
        amount,
        prompt,
      }),
    });
    return res.json();
  },

  getExpenses: async (groupId) => {
    const res = await fetch(`${API_BASE_URL}/api/groups/${groupId}/expenses`);
    return res.json();
  },

  getSettlements: async (groupId) => {
    const res = await fetch(`${API_BASE_URL}/api/groups/${groupId}/settlements`);
    return res.json();
  },

  getBalance: async (groupId, userId) => {
    const res = await fetch(`${API_BASE_URL}/api/groups/${groupId}/balance/${userId}`);
    return res.json();
  },

  updateExpense: async (expenseId, data) => {
    const res = await fetch(`${API_BASE_URL}/api/expenses/${expenseId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  deleteExpense: async (expenseId) => {
    const res = await fetch(`${API_BASE_URL}/api/expenses/${expenseId}`, {
      method: 'DELETE',
    });
    return res.json();
  },
};

export const storage = {
  setUser: (userId, guestToken, groupId) => {
    localStorage.setItem('userId', userId);
    localStorage.setItem('guestToken', guestToken);
    localStorage.setItem('groupId', groupId);
  },

  getUser: () => ({
    userId: localStorage.getItem('userId'),
    guestToken: localStorage.getItem('guestToken'),
    groupId: localStorage.getItem('groupId'),
  }),

  clearUser: () => {
    localStorage.removeItem('userId');
    localStorage.removeItem('guestToken');
    localStorage.removeItem('groupId');
  },

  setGroup: (groupId) => {
    localStorage.setItem('groupId', groupId);
  },

  getGroupId: () => localStorage.getItem('groupId'),
};
