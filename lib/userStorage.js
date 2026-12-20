"use client";

const USER_DATA_KEY = 'order_sohoj_user_data';

const publicUserData = (userData = {}) => ({
  name: userData.name,
  shopName: userData.shopName,
  plan: userData.plan,
  lowStockThreshold: userData.lowStockThreshold,
  branding: userData.branding ? {
    businessName: userData.branding.businessName,
    logo: userData.branding.logo,
    primaryColor: userData.branding.primaryColor,
  } : undefined,
});

export const getUserData = () => {
  if (typeof window === 'undefined') return null;
  try {
    const data = localStorage.getItem(USER_DATA_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const saveUserData = (userData) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_DATA_KEY, JSON.stringify(publicUserData(userData)));
  window.dispatchEvent(new CustomEvent('order-sohoj:user-updated'));
};

export const clearUserData = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(USER_DATA_KEY);
};

export const syncUserWithServer = async () => {
  if (typeof window === 'undefined') return null;
  
  try {
    const res = await fetch('/api/user/profile');
    if (res.ok) {
        const { user } = await res.json();
        saveUserData(user);
        return publicUserData(user);
    }
  } catch (error) {
    console.error('Failed to sync user data:', error);
  }
  return getUserData();
};
