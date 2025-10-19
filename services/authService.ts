import type { User } from '../types';

const USERS_KEY = 'registeredUsers';
const CURRENT_USER_KEY = 'currentUser';
const REMEMBERED_USER_KEY = 'rememberedUser';

// Basic in-memory simulation of password hashing for demonstration.
// In a real app, use a robust library like bcrypt.
const FAKE_SALT = 'a_very_secret_salt_for_demo';
const fakeHash = (password: string) => {
  let hash = 0;
  const str = password + FAKE_SALT;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash.toString();
};

const getRegisteredUsers = (): Record<string, string> => {
  try {
    const users = localStorage.getItem(USERS_KEY);
    return users ? JSON.parse(users) : {};
  } catch (error) {
    console.error("Failed to parse users from localStorage:", error);
    return {};
  }
};

export const registerUser = (username: string, pass: string): boolean => {
  const users = getRegisteredUsers();
  const lowercasedUsername = username.toLowerCase();

  if (users[lowercasedUsername]) {
    return false; // User already exists
  }

  users[lowercasedUsername] = fakeHash(pass);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  
  // Automatically log in the user after registration
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify({ username: lowercasedUsername }));
  return true;
};

export const loginUser = (username: string, pass: string, rememberMe: boolean): boolean => {
  const users = getRegisteredUsers();
  const lowercasedUsername = username.toLowerCase();
  const storedHash = users[lowercasedUsername];

  if (storedHash && storedHash === fakeHash(pass)) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify({ username: lowercasedUsername }));
    if (rememberMe) {
        // NOTE: In a real-world app, storing plain-text passwords is a major security risk.
        // This is done for demonstration purposes only.
        localStorage.setItem(REMEMBERED_USER_KEY, JSON.stringify({ username: lowercasedUsername, password: pass }));
    } else {
        localStorage.removeItem(REMEMBERED_USER_KEY);
    }
    return true;
  }
  
  return false;
};

export const logout = (): void => {
  const remembered = getRememberedUser();
  const current = getCurrentUser();

  // Only clear remembered user if they didn't intend to be remembered on next login.
  // We can infer this if the currently logged-in user is the one that was remembered.
  // A simpler approach is to always clear on logout for security.
  localStorage.removeItem(REMEMBERED_USER_KEY);
  localStorage.removeItem(CURRENT_USER_KEY);
};

export const getCurrentUser = (): User | null => {
  try {
    const user = localStorage.getItem(CURRENT_USER_KEY);
    return user ? JSON.parse(user) : null;
  } catch (error) {
    console.error("Failed to parse current user from localStorage:", error);
    return null;
  }
};

export const getRememberedUser = (): {username: string, password: string} | null => {
    try {
        const remembered = localStorage.getItem(REMEMBERED_USER_KEY);
        return remembered ? JSON.parse(remembered) : null;
    } catch (error) {
        console.error("Failed to parse remembered user:", error);
        return null;
    }
};