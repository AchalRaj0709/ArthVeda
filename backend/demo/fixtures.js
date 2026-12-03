export const demoEmail = 'achal@gmail.com';
export const demoPassword = 'achal';
export const seedVersion = 2;
export const demoProfile = {
    name: 'ArthVeda Demo', monthlySalary: 82500, savingsGoal: 25000,
    occupation: 'Software Developer', currency: 'INR', isProfileComplete: true,
};
export const demoBudgets = [
    ['Food & Dining', 12500], ['Transportation', 4500],
    ['Utilities & Bills', 26500], ['Shopping', 5000],
    ['Entertainment', 1900], ['Health & Wellness', 3500], ['Education', 2500],
];

// Dates are relative to the current month so the public demo stays useful after a redeploy.
export const buildDemoTransactions = (userId, now = new Date()) => {
    const documents = [];
    for (const offset of [-2, -1, 0]) {
        const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
        const monthKey = month.toISOString().slice(0, 7);
        const lastDay = offset === 0 ? now.getUTCDate() : new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
        const monthPattern = month.getUTCMonth() % 3;
        const variation = monthPattern * 160;
        const rows = [
            [1, 'salary', 'Monthly salary credit', demoProfile.monthlySalary, 'income', 'Income'],
            [2, 'rent', 'Apartment rent', 21500, 'expense', 'Utilities & Bills'],
            [3, 'groceries-1', 'DMart weekly groceries', 2318.50 + variation, 'expense', 'Food & Dining'],
            [4, 'metro', 'Namma Metro card top-up', 900, 'expense', 'Transportation'],
            [5, 'internet', 'Airtel home broadband', 943.82, 'expense', 'Utilities & Bills'],
            [6, 'gym', 'Gym membership', 1499, 'expense', 'Health & Wellness'],
            [7, 'dining-1', 'Breakfast at local darshini', 285 + variation, 'expense', 'Food & Dining'],
            [8, 'electricity', 'BESCOM electricity bill', 1310 + variation, 'expense', 'Utilities & Bills'],
            [10, 'streaming', 'Spotify Premium', 139, 'expense', 'Entertainment'],
            [11, 'groceries-2', 'Vegetables and fruit at local market', 882 + variation, 'expense', 'Food & Dining'],
            [12, 'ride', 'Cab home after work', 368 + variation, 'expense', 'Transportation'],
            [14, 'mobile', 'Mobile plan recharge', 349, 'expense', 'Utilities & Bills'],
            [15, 'dining-2', 'Office lunch with teammates', 635 + variation, 'expense', 'Food & Dining'],
            [17, 'household', 'Household supplies and toiletries', 1249 + variation, 'expense', 'Shopping'],
            [18, 'fuel', 'Scooter fuel refill', 780 + variation, 'expense', 'Transportation'],
            [19, 'pharmacy', 'Pharmacy essentials', 416 + variation, 'expense', 'Health & Wellness'],
            [21, 'groceries-3', 'DMart weekly groceries', 2576.75 - variation, 'expense', 'Food & Dining'],
            [23, 'dining-3', 'Weekend dinner with friends', 1425 + variation, 'expense', 'Food & Dining'],
            [25, 'books', 'Technical book purchase', 699, 'expense', 'Education'],
            [26, 'movies', 'Cinema tickets', 720, 'expense', 'Entertainment'],
            [27, 'groceries-4', 'Milk, eggs and pantry refill', 745 + variation, 'expense', 'Food & Dining'],
        ];
        const extras = [
            [[16, 'freelance', 'Freelance landing page payment', 6800, 'income', 'Income'],
                [24, 'shopping', 'Replacement backpack', 2799, 'expense', 'Shopping']],
            [[16, 'freelance', 'Website maintenance payment', 4800, 'income', 'Income'],
                [22, 'course', 'Frontend accessibility course', 2199, 'expense', 'Education'],
                [24, 'live-show', 'Live comedy show tickets', 1580, 'expense', 'Entertainment']],
            [[16, 'checkup', 'Dental checkup and cleaning', 2150, 'expense', 'Health & Wellness'],
                [24, 'service', 'Scooter service and brake pads', 2675, 'expense', 'Transportation']],
        ];
        rows.push(...extras[monthPattern]);
        for (const [day, id, text, amount, type, category] of rows) {
            if (day > lastDay) continue;
            documents.push({
                user: userId, importKey: `demo-v${seedVersion}:${userId}:${monthKey}:${id}`,
                date: new Date(`${monthKey}-${String(day).padStart(2, '0')}T00:00:00.000Z`),
                text, amount, type, category,
            });
        }
    }
    return documents;
};
