const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const https = require('https');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage (replace with database in production)
let groups = {};
let expenses = {};
let users = {};

// ============ EXPENSE SPLIT PLANNING ============
function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function splitEqually(amount, members) {
  const cents = Math.round(Number(amount) * 100);
  const base = Math.floor(cents / members.length);
  let remainder = cents - base * members.length;

  return members.reduce((splits, member) => {
    const extraCent = remainder > 0 ? 1 : 0;
    splits[member.id] = (base + extraCent) / 100;
    remainder -= extraCent;
    return splits;
  }, {});
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findMentionedMembers(text, members) {
  return members.filter(member => {
    const name = member.name.toLowerCase();
    return new RegExp(`\\b${escapeRegExp(name)}\\b`, 'i').test(text);
  });
}

function normalizeSplits(rawSplits, amount, members) {
  const memberIds = members.map(member => member.id);
  const splits = {};
  let total = 0;

  memberIds.forEach(memberId => {
    const value = Math.max(0, roundMoney(rawSplits?.[memberId]));
    splits[memberId] = value;
    total += value;
  });

  const diff = roundMoney(Number(amount) - total);
  if (Math.abs(diff) >= 0.01 && memberIds.length > 0) {
    const targetId = memberIds.reduce((largestId, memberId) => (
      splits[memberId] > splits[largestId] ? memberId : largestId
    ), memberIds[0]);
    splits[targetId] = Math.max(0, roundMoney(splits[targetId] + diff));
  }

  return splits;
}

function createFallbackSplitPlan(prompt, amount, members) {
  const text = String(prompt || '').toLowerCase();
  const mentionedMembers = findMentionedMembers(text, members);
  const isLimitedSplit = /\b(only|just|between|among|with)\b/i.test(text) && mentionedMembers.length > 0;
  const splitMembers = isLimitedSplit ? mentionedMembers : members;
  const splits = {
    ...members.reduce((emptySplits, member) => {
      emptySplits[member.id] = 0;
      return emptySplits;
    }, {}),
    ...splitEqually(amount, splitMembers)
  };

  members.forEach(member => {
    const name = escapeRegExp(member.name.toLowerCase());
    const amountPattern = new RegExp(`${name}\\D+(?:\\$|rs\\.?|inr\\s*)?(\\d+(?:\\.\\d{1,2})?)`, 'i');
    const percentPattern = new RegExp(`${name}\\D+(\\d+(?:\\.\\d+)?)\\s*%`, 'i');
    const amountMatch = text.match(amountPattern);
    const percentMatch = text.match(percentPattern);

    if (percentMatch) {
      splits[member.id] = roundMoney(Number(amount) * Number(percentMatch[1]) / 100);
    } else if (amountMatch) {
      splits[member.id] = roundMoney(Number(amountMatch[1]));
    }
  });

  return {
    splits: normalizeSplits(splits, amount, members),
    explanation: isLimitedSplit
      ? `Split between ${mentionedMembers.map(member => member.name).join(' and ')} only.`
      : text.includes('equal')
      ? 'Split equally between all group members.'
      : 'Created a split plan from the request. You can edit any amount before adding it.',
    confidence: isLimitedSplit || text.includes('equal') ? 'high' : 'medium',
    source: 'fallback'
  };
}

function postJson(url, payload, headers = {}) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const request = https.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        ...headers
      }
    }, response => {
      let data = '';
      response.on('data', chunk => {
        data += chunk;
      });
      response.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          if (response.statusCode >= 400) {
            reject(new Error(parsed.error?.message || `OpenAI request failed with ${response.statusCode}`));
            return;
          }
          resolve(parsed);
        } catch (error) {
          reject(error);
        }
      });
    });

    request.on('error', reject);
    request.write(body);
    request.end();
  });
}

function extractResponseText(response) {
  if (response.output_text) return response.output_text;

  const message = response.output?.find(item => item.type === 'message');
  const content = message?.content?.find(item => item.type === 'output_text');
  return content?.text || '';
}

async function createAiSplitPlan({ prompt, amount, members, currency }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const schema = {
    type: 'object',
    additionalProperties: false,
    properties: {
      splits: {
        type: 'object',
        additionalProperties: false,
        properties: members.reduce((properties, member) => {
          properties[member.id] = { type: 'number' };
          return properties;
        }, {}),
        required: members.map(member => member.id)
      },
      explanation: { type: 'string' },
      confidence: { type: 'string', enum: ['low', 'medium', 'high'] }
    },
    required: ['splits', 'explanation', 'confidence']
  };

  const response = await postJson('https://api.openai.com/v1/responses', {
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    input: [
      {
        role: 'system',
        content: 'You create expense split plans. Return JSON only. Use only the provided member IDs. The split amounts must be non-negative and sum exactly to the expense amount after rounding to two decimals. If the user says only, just, between, among, or with specific people, split only across those named people and set every other member to 0.'
      },
      {
        role: 'user',
        content: JSON.stringify({
          request: prompt,
          amount: roundMoney(amount),
          currency,
          members: members.map(member => ({ id: member.id, name: member.name }))
        })
      }
    ],
    text: {
      format: {
        type: 'json_schema',
        name: 'expense_split_plan',
        strict: true,
        schema
      }
    }
  }, {
    Authorization: `Bearer ${apiKey}`
  });

  const parsed = JSON.parse(extractResponseText(response));
  return {
    splits: normalizeSplits(parsed.splits, amount, members),
    explanation: parsed.explanation,
    confidence: parsed.confidence,
    source: 'ai'
  };
}

// ============ DEBT MINIMIZATION ALGORITHM ============
function calculateDebts(groupId) {
  const groupExpenses = Object.values(expenses).filter(e => e.group_id === groupId);
  const groupUsers = Object.values(users).filter(u => u.group_id === groupId);

  // Calculate net balance for each user
  const balances = {};
  groupUsers.forEach(user => {
    balances[user.id] = 0;
  });

  // Add expenses paid
  groupExpenses.forEach(expense => {
    if (!balances[expense.paid_by]) balances[expense.paid_by] = 0;
    balances[expense.paid_by] += expense.amount;
  });

  // Subtract amounts owed
  groupExpenses.forEach(expense => {
    const splits = expense.splits || {};
    Object.keys(splits).forEach(userId => {
      if (!balances[userId]) balances[userId] = 0;
      balances[userId] -= splits[userId];
    });
  });

  // Separate creditors and debtors
  const creditors = [];
  const debtors = [];

  Object.entries(balances).forEach(([userId, balance]) => {
    const user = users[userId];
    if (!user) return;

    if (balance > 0.01) {
      creditors.push({ id: userId, name: user.name, amount: balance });
    } else if (balance < -0.01) {
      debtors.push({ id: userId, name: user.name, amount: balance });
    }
  });

  // Sort by amount (largest first)
  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => a.amount - b.amount);

  // Greedy settlement algorithm
  const settlements = [];
  while (creditors.length > 0 && debtors.length > 0) {
    const creditor = creditors[0];
    const debtor = debtors[0];

    const settleAmount = Math.min(creditor.amount, Math.abs(debtor.amount));
    
    settlements.push({
      from: debtor.id,
      from_name: debtor.name,
      to: creditor.id,
      to_name: creditor.name,
      amount: parseFloat(settleAmount.toFixed(2))
    });

    creditor.amount -= settleAmount;
    debtor.amount += settleAmount;

    if (creditor.amount < 0.01) creditors.shift();
    if (debtor.amount > -0.01) debtors.shift();
  }

  return settlements;
}

// ============ ROUTES ============

// Create a new group
app.post('/api/groups', (req, res) => {
  const { name, currency = 'USD', categories = [] } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Group name required' });
  }

  const groupId = uuidv4();
  const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  groups[groupId] = {
    id: groupId,
    name,
    currency,
    categories,
    invite_code: inviteCode,
    created_at: new Date().toISOString()
  };

  res.json({
    id: groupId,
    name,
    currency,
    invite_code: inviteCode,
    invite_link: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/join/${inviteCode}`
  });
});

// Get group details
app.get('/api/groups/:groupId', (req, res) => {
  const { groupId } = req.params;
  const group = groups[groupId];

  if (!group) {
    return res.status(404).json({ error: 'Group not found' });
  }

  const groupMembers = Object.values(users).filter(u => u.group_id === groupId);
  const groupExpenses = Object.values(expenses).filter(e => e.group_id === groupId);
  const settlements = calculateDebts(groupId);

  res.json({
    ...group,
    members: groupMembers,
    expenses: groupExpenses,
    settlements
  });
});

// Join group with invite code
app.post('/api/groups/join/:inviteCode', (req, res) => {
  const { inviteCode } = req.params;
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Name required' });
  }

  const group = Object.values(groups).find(g => g.invite_code === inviteCode);
  if (!group) {
    return res.status(404).json({ error: 'Invalid invite code' });
  }

  const userId = uuidv4();
  const guestToken = uuidv4();

  users[userId] = {
    id: userId,
    name,
    group_id: group.id,
    guest_token: guestToken,
    avatar: `https://i.pravatar.cc/150?u=${userId}`,
    created_at: new Date().toISOString()
  };

  res.json({
    user_id: userId,
    guest_token: guestToken,
    group_id: group.id,
    name
  });
});

// Create an AI-assisted split plan for an expense
app.post('/api/expenses/split-plan', async (req, res) => {
  const { group_id, amount, prompt = '' } = req.body;
  const numericAmount = parseFloat(amount);

  if (!group_id || !numericAmount || numericAmount <= 0) {
    return res.status(400).json({ error: 'Group and valid amount required' });
  }

  const group = groups[group_id];
  if (!group) {
    return res.status(404).json({ error: 'Group not found' });
  }

  const groupMembers = Object.values(users).filter(u => u.group_id === group_id);
  if (groupMembers.length === 0) {
    return res.status(400).json({ error: 'Add members before splitting an expense' });
  }

  const fallbackPlan = createFallbackSplitPlan(prompt, numericAmount, groupMembers);

  try {
    const aiPlan = await createAiSplitPlan({
      prompt,
      amount: numericAmount,
      members: groupMembers,
      currency: group.currency
    });

    res.json(aiPlan || fallbackPlan);
  } catch (error) {
    console.error('AI split planning failed:', error.message);
    res.json({
      ...fallbackPlan,
      explanation: `${fallbackPlan.explanation} AI was unavailable, so a local split was used.`
    });
  }
});

// Add expense
app.post('/api/expenses', (req, res) => {
  const { group_id, description, amount, paid_by, splits, category } = req.body;
  const numericAmount = parseFloat(amount);

  if (!group_id || !description || !numericAmount || numericAmount <= 0 || !paid_by || !splits) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const groupMembers = Object.values(users).filter(u => u.group_id === group_id);
  const memberIds = groupMembers.map(member => member.id);
  if (!memberIds.includes(paid_by)) {
    return res.status(400).json({ error: 'Paid by must be a group member' });
  }

  const normalizedSplits = normalizeSplits(splits, numericAmount, groupMembers);
  const splitTotal = Object.values(normalizedSplits).reduce((total, value) => total + value, 0);
  if (Math.abs(splitTotal - numericAmount) > 0.01) {
    return res.status(400).json({ error: 'Splits must add up to expense amount' });
  }

  const expenseId = uuidv4();
  expenses[expenseId] = {
    id: expenseId,
    group_id,
    description,
    amount: numericAmount,
    paid_by,
    splits: normalizedSplits, // { user_id: amount }
    category: category || 'Other',
    created_at: new Date().toISOString()
  };

  // Recalculate settlements
  const settlements = calculateDebts(group_id);

  res.json({
    id: expenseId,
    ...expenses[expenseId],
    settlements
  });
});

// Get expenses for group
app.get('/api/groups/:groupId/expenses', (req, res) => {
  const { groupId } = req.params;
  const groupExpenses = Object.values(expenses).filter(e => e.group_id === groupId);

  res.json(groupExpenses);
});

// Get settlements for group
app.get('/api/groups/:groupId/settlements', (req, res) => {
  const { groupId } = req.params;
  const settlements = calculateDebts(groupId);
  res.json(settlements);
});

// Get balance summary for user
app.get('/api/groups/:groupId/balance/:userId', (req, res) => {
  const { groupId, userId } = req.params;
  const groupExpenses = Object.values(expenses).filter(e => e.group_id === groupId);

  let totalPaid = 0;
  let totalOwed = 0;

  groupExpenses.forEach(expense => {
    if (expense.paid_by === userId) {
      totalPaid += expense.amount;
    }
    if (expense.splits[userId]) {
      totalOwed += expense.splits[userId];
    }
  });

  const balance = totalPaid - totalOwed;

  res.json({
    user_id: userId,
    total_paid: parseFloat(totalPaid.toFixed(2)),
    total_owed: parseFloat(totalOwed.toFixed(2)),
    balance: parseFloat(balance.toFixed(2)),
    status: balance > 0.01 ? 'creditor' : balance < -0.01 ? 'debtor' : 'settled'
  });
});

// Update expense
app.put('/api/expenses/:expenseId', (req, res) => {
  const { expenseId } = req.params;
  const { description, amount, splits } = req.body;

  if (!expenses[expenseId]) {
    return res.status(404).json({ error: 'Expense not found' });
  }

  const groupId = expenses[expenseId].group_id;
  if (description) expenses[expenseId].description = description;
  if (amount) expenses[expenseId].amount = parseFloat(amount);
  if (splits) expenses[expenseId].splits = splits;

  const settlements = calculateDebts(groupId);

  res.json({
    ...expenses[expenseId],
    settlements
  });
});

// Delete expense
app.delete('/api/expenses/:expenseId', (req, res) => {
  const { expenseId } = req.params;

  if (!expenses[expenseId]) {
    return res.status(404).json({ error: 'Expense not found' });
  }

  const groupId = expenses[expenseId].group_id;
  delete expenses[expenseId];

  const settlements = calculateDebts(groupId);

  res.json({ success: true, settlements });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK' });
});

app.listen(PORT, () => {
  console.log(`🚀 SettleSmart API running on port ${PORT}`);
});
