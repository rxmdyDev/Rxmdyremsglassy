import { renderHook, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';

describe('AuthContext', () => {
  it('should allow a user to log in with correct credentials', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );
    const { result } = renderHook(() => useAuth(), { wrapper });

    let success = false;
    await act(async () => {
      success = await result.current.login('admin', 'admin123');
    });

    expect(success).toBe(true);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should not allow a user to log in with incorrect credentials', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );
    const { result } = renderHook(() => useAuth(), { wrapper });

    let success = true;
    await act(async () => {
      success = await result.current.login('wrong', 'credentials');
    });

    expect(success).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should not be vulnerable to timing attacks', async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    const measureLoginTime = async (username, password) => {
      const start = performance.now();
      for (let i = 0; i < 100; i++) {
        await act(async () => {
          await result.current.login(username, password);
        });
      }
      const end = performance.now();
      return end - start;
    };

    const correctUsername = 'admin';
    const incorrectUsername = 'notadmin';
    const incorrectPassword = 'password';

    const timeWithCorrectUsername = await measureLoginTime(correctUsername, incorrectPassword);
    const timeWithIncorrectUsername = await measureLoginTime(incorrectUsername, incorrectPassword);

    console.log(`Time with correct username: ${timeWithCorrectUsername}ms`);
    console.log(`Time with incorrect username: ${timeWithIncorrectUsername}ms`);

    const ratio = timeWithCorrectUsername / timeWithIncorrectUsername;
    console.log(`Timing ratio: ${ratio}`);
    expect(ratio).toBeLessThan(2.0);
  });
});
