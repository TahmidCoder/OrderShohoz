export const authConfig = {
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isDashboard = nextUrl.pathname.startsWith('/dashboard');
      const isUpgrade = nextUrl.pathname === '/upgrade' || nextUrl.pathname.startsWith('/upgrade/');
      if (isDashboard || isUpgrade) {
        if (isLoggedIn) return true;
        return false; 
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.plan = user.plan;
        token.shopName = user.shopName;
        token.branding = user.branding;
      }
      if (trigger === "update" && session) {
        return { ...token, ...session.user };
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id;
        session.user.plan = token.plan;
        session.user.shopName = token.shopName;
        session.user.branding = token.branding;
      }
      return session;
    }
  },
  providers: [], 
};
