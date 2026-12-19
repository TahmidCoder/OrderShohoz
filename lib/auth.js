import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { SUBSCRIPTION_CONFIG } from "./subscriptionConfig";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        try {
          const dbConnect = (await import("./mongodb")).default;
          const User = (await import("@/models/User")).default;
          
          await dbConnect();
          const user = await User.findOne({ email: credentials.email }).select('+password');

          if (!user) return null;

          const isPasswordValid = await user.comparePassword(credentials.password);
          if (!isPasswordValid) return null;

          if (!user.trialStartedAt || !user.trialExpiresAt) {
            const trialStartedAt = new Date();
            user.trialStartedAt = trialStartedAt;
            user.trialExpiresAt = new Date(
              trialStartedAt.getTime() +
                SUBSCRIPTION_CONFIG.TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000
            );
            await user.save();
          }

          return {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            plan: user.plan,
            shopName: user.shopName,
            branding: user.branding
          };
        } catch (error) {
          console.error("Auth Error:", error);
          return null;
        }
      }
    })
  ],
  // V5 requires these to be explicitly set in the main constructor sometimes
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  trustHost: true,
  debug: process.env.NODE_ENV !== "production",
});
