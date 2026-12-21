function toDateString(year, monthIndex, day) {
  const d = new Date(year, monthIndex, Math.min(day, new Date(year, monthIndex + 1, 0).getDate()));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function createSeedTransactions() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const today = now.getDate();

  const items = [
    // Current month
    { title: 'Monthly Salary', amount: 85000, type: 'income', category: 'salary', paymentMethod: 'Bank Transfer', day: 1, note: 'Tech Corp payroll' },
    { title: 'Apartment Rent', amount: 22000, type: 'expense', category: 'housing', paymentMethod: 'Bank Transfer', day: 2, note: 'Monthly rent' },
    { title: 'Supermarket Run', amount: 3450, type: 'expense', category: 'groceries', paymentMethod: 'UPI', day: Math.min(3, today), note: 'Fresh veggies & pantry' },
    { title: 'Electricity & Fiber Bill', amount: 2890, type: 'expense', category: 'utilities', paymentMethod: 'UPI', day: Math.min(5, today), note: 'Monthly utilities' },
    { title: 'UI Design Freelance', amount: 14500, type: 'income', category: 'freelance', paymentMethod: 'Bank Transfer', day: Math.min(7, today), note: 'Landing page project' },
    { title: 'Coffee & Lunch', amount: 980, type: 'expense', category: 'food', paymentMethod: 'Credit Card', day: Math.min(8, today), note: 'Team lunch' },
    { title: 'Fuel Refill', amount: 2600, type: 'expense', category: 'transport', paymentMethod: 'Credit Card', day: Math.min(10, today), note: 'Full tank' },
    { title: 'Streaming Bundle', amount: 1299, type: 'expense', category: 'subscriptions', paymentMethod: 'Credit Card', day: Math.min(11, today), note: 'Music + Video' },
    { title: 'Running Shoes', amount: 4299, type: 'expense', category: 'shopping', paymentMethod: 'Credit Card', day: Math.min(13, today), note: 'Weekend sale' },
    { title: 'Dental Checkup', amount: 1500, type: 'expense', category: 'health', paymentMethod: 'UPI', day: Math.min(15, today), note: 'Routine cleaning' },
    { title: 'Movie Night', amount: 1120, type: 'expense', category: 'entertainment', paymentMethod: 'UPI', day: Math.min(17, today), note: 'Tickets & popcorn' },
    { title: 'Dividend Payout', amount: 3200, type: 'income', category: 'investments', paymentMethod: 'Bank Transfer', day: Math.min(18, today), note: 'Index fund' },
    { title: 'Weekly Groceries', amount: 2740, type: 'expense', category: 'groceries', paymentMethod: 'Debit Card', day: Math.min(19, today), note: 'Organic market' },
    { title: 'Dinner Out', amount: 1850, type: 'expense', category: 'food', paymentMethod: 'Credit Card', day: Math.min(today, 20), note: 'Thai restaurant' },
  ];

  const txns = items.map((item, idx) => ({
    id: `seed-cur-${idx + 1}`,
    title: item.title,
    amount: item.amount,
    type: item.type,
    category: item.category,
    paymentMethod: item.paymentMethod,
    date: toDateString(y, m, item.day),
    note: item.note,
  }));

  // Previous 3 months for rich trend charts
  const pastMonths = [
    { offset: 1, salary: 85000, extra: 9000, rent: 22000, food: 6800, groceries: 7100, transport: 3400, utilities: 2700, shopping: 5200, entertainment: 2100 },
    { offset: 2, salary: 82000, extra: 12000, rent: 22000, food: 5400, groceries: 6500, transport: 4100, utilities: 2950, shopping: 3100, entertainment: 1650 },
    { offset: 3, salary: 82000, extra: 5500, rent: 22000, food: 6100, groceries: 6900, transport: 2900, utilities: 2600, shopping: 6400, entertainment: 2400 },
    { offset: 4, salary: 80000, extra: 7800, rent: 21000, food: 5900, groceries: 6200, transport: 3200, utilities: 2500, shopping: 4200, entertainment: 1900 },
    { offset: 5, salary: 80000, extra: 4000, rent: 21000, food: 5200, groceries: 6400, transport: 3500, utilities: 2650, shopping: 2800, entertainment: 1500 },
  ];

  pastMonths.forEach((pm) => {
    const d = new Date(y, m - pm.offset, 1);
    const py = d.getFullYear();
    const pmIdx = d.getMonth();
    const rows = [
      { title: 'Monthly Salary', amount: pm.salary, type: 'income', category: 'salary', paymentMethod: 'Bank Transfer', day: 1, note: 'Payroll' },
      { title: 'Side Income', amount: pm.extra, type: 'income', category: 'freelance', paymentMethod: 'Bank Transfer', day: 14, note: 'Consulting & bonus' },
      { title: 'Apartment Rent', amount: pm.rent, type: 'expense', category: 'housing', paymentMethod: 'Bank Transfer', day: 2, note: 'Monthly rent' },
      { title: 'Restaurants & Cafes', amount: pm.food, type: 'expense', category: 'food', paymentMethod: 'Credit Card', day: 9, note: 'Monthly dining' },
      { title: 'Groceries', amount: pm.groceries, type: 'expense', category: 'groceries', paymentMethod: 'UPI', day: 12, note: 'Pantry & produce' },
      { title: 'Commute & Fuel', amount: pm.transport, type: 'expense', category: 'transport', paymentMethod: 'Credit Card', day: 15, note: 'Travel costs' },
      { title: 'Bills & Utilities', amount: pm.utilities, type: 'expense', category: 'utilities', paymentMethod: 'UPI', day: 6, note: 'Power & internet' },
      { title: 'Shopping', amount: pm.shopping, type: 'expense', category: 'shopping', paymentMethod: 'Debit Card', day: 20, note: 'Apparel & home' },
      { title: 'Entertainment', amount: pm.entertainment, type: 'expense', category: 'entertainment', paymentMethod: 'UPI', day: 24, note: 'Movies & outings' },
    ];
    rows.forEach((r, idx) => {
      txns.push({
        id: `seed-m${pm.offset}-${idx + 1}`,
        title: r.title,
        amount: r.amount,
        type: r.type,
        category: r.category,
        paymentMethod: r.paymentMethod,
        date: toDateString(py, pmIdx, r.day),
        note: r.note,
      });
    });
  });

  return txns;
}

export const DEFAULT_BUDGETS = {
  housing: 24000,
  groceries: 9000,
  food: 6000,
  transport: 4500,
  utilities: 3500,
  shopping: 4000,
  health: 3000,
  entertainment: 2500,
  subscriptions: 2000,
  travel: 5000,
  education: 3000,
  other: 2500,
};

export const DEFAULT_SETTINGS = {
  currency: 'INR',
  theme: 'light',
  monthlySavingsGoal: 25000,
};
