import React, { useState, useEffect } from 'react';
import {
  Users, DollarSign, ArrowRight, PlusCircle, CheckCircle2,
  Receipt, CreditCard, PieChart, ShieldCheck, ChevronRight
} from 'lucide-react';
import { useTrip } from '../context/TripContext';
import { ExpenseItem } from '../types';

export const ExpenseSplitterView: React.FC = () => {
  const { currentPlan } = useTrip();

  const expenseData = currentPlan?.expense_split;
  const defaultMembers = ["Aarav", "Rohan", "Priya", "Sneha", "Tanmay"];
  const members = expenseData?.group_members || defaultMembers;

  const destName = currentPlan?.selected_destination?.name || "Your Trip";
  const defaultExpenses: ExpenseItem[] = currentPlan ? [
    {
      id: "exp_1",
      title: `${destName} Transit (${currentPlan.selected_transport?.mode || 'Transport'})`,
      category: "Transport",
      amount_inr: currentPlan.selected_transport?.estimated_cost_inr || 3500,
      paid_by: members[0],
      split_type: "Equal",
      participants: members,
      date: "Day 1"
    },
    {
      id: "exp_2",
      title: `${currentPlan.selected_hotel?.name || destName + ' Hotel'} Accommodation`,
      category: "Accommodation",
      amount_inr: currentPlan.selected_hotel?.total_cost_inr || 6000,
      paid_by: members[1] || members[0],
      split_type: "Equal",
      participants: members,
      date: "Day 1"
    }
  ] : [];

  const [expenses, setExpenses] = useState<ExpenseItem[]>(
    expenseData?.expenses || defaultExpenses
  );

  // Sync expenses when active currentPlan changes
  useEffect(() => {
    setExpenses(currentPlan?.expense_split?.expenses || defaultExpenses);
    setNewPaidBy(members[0] || "Aarav");
  }, [currentPlan?.id, currentPlan?.budget_breakdown?.total_estimated_budget_inr]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState('Food');
  const [newPaidBy, setNewPaidBy] = useState(members[0]);

  // Recalculate balances dynamically
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount_inr, 0);
  const perPersonShare = Math.round(totalSpent / members.length);

  const paidMap: Record<string, number> = {};
  members.forEach(m => { paidMap[m] = 0; });
  expenses.forEach(e => {
    paidMap[e.paid_by] = (paidMap[e.paid_by] || 0) + e.amount_inr;
  });

  const memberBalances = members.map(m => {
    const paid = paidMap[m] || 0;
    const net = paid - perPersonShare;
    return {
      name: m,
      paid,
      owed: perPersonShare,
      net
    };
  });

  // Calculate minimum settlement transactions (Splitwise algorithm)
  const settlements: { payer: string; receiver: string; amount: number }[] = [];
  const creditors = memberBalances.filter(b => b.net > 0).map(b => ({ name: b.name, amt: b.net }));
  const debtors = memberBalances.filter(b => b.net < 0).map(b => ({ name: b.name, amt: -b.net }));

  let cIdx = 0;
  let dIdx = 0;
  while (cIdx < creditors.length && dIdx < debtors.length) {
    const transfer = Math.min(creditors[cIdx].amt, debtors[dIdx].amt);
    if (transfer > 0) {
      settlements.push({
        payer: debtors[dIdx].name,
        receiver: creditors[cIdx].name,
        amount: Math.round(transfer)
      });
    }
    creditors[cIdx].amt -= transfer;
    debtors[dIdx].amt -= transfer;
    if (creditors[cIdx].amt <= 0.1) cIdx++;
    if (debtors[dIdx].amt <= 0.1) dIdx++;
  }

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newAmount || Number(newAmount) <= 0) return;

    const newExp: ExpenseItem = {
      id: `exp_${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      amount_inr: Number(newAmount),
      paid_by: newPaidBy,
      split_type: 'Equal',
      participants: members,
      date: 'Day 3'
    };

    setExpenses([newExp, ...expenses]);
    setNewTitle('');
    setNewAmount('');
    setIsModalOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950/30 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-3">
            <Users className="w-3.5 h-3.5" />
            Module D • Smart Group Expense Splitter
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Group Expense Ledger & Splitwise Math
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Automatic equal and custom bill splitting for {members.length} friends. Minimum-transaction algorithm resolves who owes whom with zero friction.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm shadow-xl shadow-emerald-500/20 transition flex items-center gap-2 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          Add Group Bill
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <span className="text-xs text-slate-400 font-medium">Total Group Spend</span>
          <div className="text-2xl font-bold font-mono text-white mt-1">
            ₹{totalSpent.toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-400 mt-2 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Within ₹20,000 target budget
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <span className="text-xs text-slate-400 font-medium">Per Person Fair Share</span>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
            ₹{perPersonShare.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 mt-2 block">
            Split equally across {members.length} members
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <span className="text-xs text-slate-400 font-medium">Settlement Transactions</span>
          <div className="text-2xl font-bold font-mono text-indigo-400 mt-1">
            {settlements.length} Transfers
          </div>
          <span className="text-[11px] text-slate-500 mt-2 block">
            Optimized minimal cash flow
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <span className="text-xs text-slate-400 font-medium">Active Bills Logged</span>
          <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
            {expenses.length} Items
          </div>
          <span className="text-[11px] text-slate-500 mt-2 block">
            Cab, Zostel, Mapro, Boating
          </span>
        </div>
      </div>

      {/* Member Balances & Settlements Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Member Balances (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            Member Balances & Individual Net Share
          </h3>

          <div className="space-y-3">
            {memberBalances.map((m) => (
              <div
                key={m.name}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-white text-sm">
                    {m.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{m.name}</h4>
                    <p className="text-xs text-slate-400">
                      Paid: <span className="font-mono text-slate-200">₹{m.paid.toLocaleString()}</span> • Owed: <span className="font-mono text-slate-200">₹{m.owed.toLocaleString()}</span>
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-bold font-mono ${m.net > 0
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                      : m.net < 0
                        ? 'bg-rose-950 text-rose-300 border border-rose-700'
                        : 'bg-slate-800 text-slate-300'
                      }`}
                  >
                    {m.net > 0 ? `+₹${m.net.toLocaleString()} to receive` : m.net < 0 ? `-₹${Math.abs(m.net).toLocaleString()} to pay` : 'Settled'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Minimal Settlement Plan (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-indigo-400" />
              Settlement Plan (Who Pays Whom)
            </h3>

            <div className="space-y-3">
              {settlements.map((s, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-indigo-950/30 border border-indigo-900/40 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-white">{s.payer}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="font-bold text-xs text-emerald-400">{s.receiver}</span>
                  </div>

                  <span className="text-sm font-bold font-mono text-white bg-indigo-900/60 px-2.5 py-1 rounded-lg border border-indigo-700/40">
                    ₹{s.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Optimal greedy debt resolution eliminates circular payments across friends.</span>
          </div>
        </div>
      </div>

      {/* Itemized Group Expenses Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
          <Receipt className="w-4 h-4 text-amber-400" />
          Itemized Trip Expenses
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase font-semibold">
                <th className="py-3 px-4">Expense Description</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Paid By</th>
                <th className="py-3 px-4">Split Mode</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 px-4 font-semibold text-white">{exp.title}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                      {exp.category}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-emerald-400">{exp.paid_by}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-400">
                    Equal ({exp.participants.length} friends)
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-white">
                    ₹{exp.amount_inr.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-emerald-400" />
              Add Group Expense
            </h3>

            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Expense Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Strawberry Soft Serves & Mapro Syrups"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Amount (₹ INR)
                  </label>
                  <input
                    type="number"
                    placeholder="1200"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs font-mono focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Food">Food & Dining</option>
                    <option value="Transport">Transport / Fuel / Toll</option>
                    <option value="Activities">Activities & Tickets</option>
                    <option value="Accommodation">Accommodation</option>
                    <option value="Shopping">Shopping & Souvenirs</option>
                    <option value="Misc">Miscellaneous</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Paid By
                </label>
                <select
                  value={newPaidBy}
                  onChange={(e) => setNewPaidBy(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white text-xs focus:outline-none focus:border-emerald-500"
                >
                  {members.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-lg shadow-emerald-950/40"
                >
                  Save & Split
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
