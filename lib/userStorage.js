"use client";

const USER_DATA_KEY = 'order_sohoj_user_data';

export const getUserData = () => {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem(USER_DATA_KEY);
  return data ? JSON.parse(data) : null;
};

export const saveUserData = (userData) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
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
        return user;
    }
  } catch (error) {
    console.error('Failed to sync user data:', error);
  }
  return getUserData();
};
