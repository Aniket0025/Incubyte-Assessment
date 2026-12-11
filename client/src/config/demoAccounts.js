/**
 * Non-production demo sign-in presets read from Vite environment variables,
 * merged seamlessly with backend-advertised demo roles so 1-click demo login
 * works even without exposing passwords in frontend env vars.
 */
export const getDemoAccounts = () => {
  const accounts = [];

  const userName = import.meta.env.VITE_DEMO_USER_NAME?.trim();
  const userEmail = import.meta.env.VITE_DEMO_USER_EMAIL?.trim();
  const userPassword = import.meta.env.VITE_DEMO_USER_PASSWORD;
  if (userEmail && userPassword) {
    accounts.push({
      id: 'patron',
      role: 'USER',
      label: userName || 'Aniket',
      subtitle: 'Browse shows, book seats, apply promos & view QR passes',
      email: userEmail,
      password: userPassword,
    });
  }

  const adminEmail = import.meta.env.VITE_DEMO_ADMIN_EMAIL?.trim();
  const adminPassword = import.meta.env.VITE_DEMO_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    accounts.push({
      id: 'admin',
      role: 'ADMIN',
      label: 'Box Office Admin',
      subtitle: 'Analytics studio, event inventory, coupons & Gate QR verifier',
      email: adminEmail,
      password: adminPassword,
    });
  }

  return accounts;
};

/**
 * Merge client env presets with server `/auth/demo-accounts` metadata.
 */
export const mergeDemoAccounts = (localAccounts = [], remoteAccounts = []) => {
  const byId = new Map();
  for (const item of remoteAccounts) {
    if (item?.id) byId.set(item.id, item);
  }
  for (const item of localAccounts) {
    if (item?.id) {
      const existing = byId.get(item.id) || {};
      byId.set(item.id, { ...existing, ...item });
    }
  }
  return Array.from(byId.values());
};
