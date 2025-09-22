export async function getRecommendations(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { date, preferences, budget } = req.body || {};
    // Deterministic mock set
    const items = [
      { meal: 'breakfast', title: 'Oatmeal with yogurt', reason: 'Balanced macros' },
      { meal: 'lunch', title: 'Grilled chicken with salad', reason: 'High protein' },
      { meal: 'dinner', title: 'Vegetable dal with rice', reason: 'Cultural fit and fiber' },
    ];
    return res.json({ success: true, data: { date: date || null, recommendations: items } });
  } catch (err) {
    next(err);
  }
}

export async function autoGeneratePlan(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { startDate, days = 7, constraints } = req.body || {};
    const plan = [];
    for (let i = 0; i < Number(days); i++) {
      plan.push({
        date: startDate || null,
        breakfast: 'Paratha with omelette',
        lunch: 'Chicken pulao',
        dinner: 'Mixed vegetable curry with chapati',
      });
    }
    return res.status(201).json({ success: true, data: { startDate: startDate || null, days, plan } });
  } catch (err) {
    next(err);
  }
}
