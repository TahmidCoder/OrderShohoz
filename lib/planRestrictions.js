/**
 * Plan restrictions and feature access control
 * SINGLE SOURCE OF TRUTH for all plan-related logic
 */

export const PLAN_LIMITS = {
  free: {
    maxOrders: 50, // per month
    maxForms: 2,
    maxImages: 1,
    features: {
      basicDashboard: true,
      pdfInvoice: true,
      brandedInvoice: true, // OrderShohoj branding
      emailSupport: true,
      customBranding: false,
      stockManagement: false,
      autoDeliveryCalculation: false,
      customerAnalytics: false, // Analytics tracked but NOT displayed
      advancedReports: false,
      prioritySupport: false,
      viewsTracking: true, // Track views internally
      viewsDisplay: false, // Don't show to user
      customerInsights: false, // Don't show customer insights
      onlinePayment: true,
      whatsappButton: true,
      singleOrderMode: true,
    }
  },
  pro: {
    maxOrders: Infinity,
    maxForms: Infinity,
    maxImages: 7,
    features: {
      basicDashboard: true,
      pdfInvoice: true,
      brandedInvoice: false, // Custom branding instead
      emailSupport: true,
      customBranding: true,
      stockManagement: true,
      autoDeliveryCalculation: true,
      customerAnalytics: true,
      advancedReports: true,
      prioritySupport: true,
      viewsTracking: true,
      viewsDisplay: true, // Show all analytics
      customerInsights: true, // Show customer insights
      onlinePayment: true,
      whatsappButton: true,
      singleOrderMode: true,
    }
  }
};

// Time constants for Pro plan logic (in milliseconds)
export const PRO_DURATION_HOURS = 24;
export const PRO_DURATION_MS = PRO_DURATION_HOURS * 60 * 60 * 1000;
export const UPGRADE_HIDDEN_MINUTES = 10;
export const UPGRADE_HIDDEN_MS = UPGRADE_HIDDEN_MINUTES * 60 * 1000;

/**
 * Check if user can create more forms
 */
export const canCreateForm = (userPlan, currentFormCount) => {
  const plan = userPlan || 'free';
  const limit = PLAN_LIMITS[plan].maxForms;
  return currentFormCount < limit;
};

/**
 * Get max forms allowed for a plan
 */
export const getMaxForms = (userPlan) => {
  const plan = userPlan || 'free';
  return PLAN_LIMITS[plan].maxForms;
};

/**
 * Check if user can accept more orders this month
 */
export const canAcceptOrder = (userPlan, monthlyOrderCount) => {
  const plan = userPlan || 'free';
  const limit = PLAN_LIMITS[plan].maxOrders;
  return monthlyOrderCount < limit;
};

/**
 * Get max orders allowed per month for a plan
 */
export const getMaxOrders = (userPlan) => {
  const plan = userPlan || 'free';
  return PLAN_LIMITS[plan].maxOrders;
};

/**
 * Get max images allowed per form for a plan
 */
export const getMaxImages = (userPlan) => {
  const plan = userPlan || 'free';
  return PLAN_LIMITS[plan].maxImages;
};

/**
 * Check if user has access to a specific feature
 */
export const hasFeatureAccess = (userPlan, featureName) => {
  const plan = userPlan || 'free';
  return PLAN_LIMITS[plan].features[featureName] || false;
};

/**
 * Get plan display information
 */
export const getPlanInfo = (userPlan) => {
  const plan = userPlan || 'free';
  return {
    name: plan === 'pro' ? 'Pro' : 'Free',
    limits: PLAN_LIMITS[plan],
    badge: plan === 'pro' ? 'PRO' : 'FREE',
    color: plan === 'pro' ? 'emerald' : 'slate'
  };
};

/**
 * Check if analytics should be displayed to user
 */
export const canViewAnalytics = (userPlan) => {
  return hasFeatureAccess(userPlan, 'viewsDisplay');
};

/**
 * Check if customer insights should be displayed
 */
export const canViewCustomerInsights = (userPlan) => {
  return hasFeatureAccess(userPlan, 'customerInsights');
};


