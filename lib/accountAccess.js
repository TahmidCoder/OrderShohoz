async function getDbConnect() {
  const mongodb = await import('@/lib/mongodb');
  return mongodb.default;
}

async function getUserModel() {
  const userModule = await import('@/models/User');
  return userModule.default;
}

export async function requireActiveAccount(userId) {
  const inactive = (reason) => ({
    active: false,
    reason,
    trialActive: false,
    paidActive: false,
    user: null,
  });

  if (!userId) return inactive('Account not found');

  try {
    const dbConnect = await getDbConnect();
    await dbConnect();

    const User = await getUserModel();
    const user = await User.findById(userId)
      .select('_id plan trialStartedAt trialExpiresAt planExpiresAt')
      .lean();

    if (!user) return inactive('Account not found');

    const now = Date.now();
    const trialStart = user.trialStartedAt
      ? new Date(user.trialStartedAt).getTime()
      : null;
    const trialExpiry = user.trialExpiresAt
      ? new Date(user.trialExpiresAt).getTime()
      : null;
    const planExpiry = user.planExpiresAt
      ? new Date(user.planExpiresAt).getTime()
      : null;

    const trialActive = Boolean(
      trialExpiry > now &&
        (trialStart === null ||
          (Number.isFinite(trialStart) && trialStart <= now))
    );
    const paidActive = Boolean(
      user.plan === 'pro' &&
        Number.isFinite(planExpiry) &&
        planExpiry > now
    );
    const active = trialActive || paidActive;

    return {
      active,
      reason: active ? null : 'Subscription inactive',
      trialActive,
      paidActive,
      user: {
        plan: user.plan || 'free',
        trialStartedAt: user.trialStartedAt || null,
        trialExpiresAt: user.trialExpiresAt || null,
        planExpiresAt: user.planExpiresAt || null,
      },
    };
  } catch (error) {
    console.error('Account access check failed:', error);
    return inactive('Database unavailable');
  }
}