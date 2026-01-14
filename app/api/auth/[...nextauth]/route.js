import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials");
        }

        await dbConnect();

        const user = await User.findOne({ email: credentials.email }).select('+password');

        if (!user) {
          throw new Error("Invalid credentials");
        }

        const isPasswordValid = await user.comparePassword(credentials.password);

        if (!isPasswordValid) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          plan: user.plan,
          shopName: user.shopName,
          branding: user.branding
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.plan = user.plan;
        token.shopName = user.shopName;
        token.branding = user.branding;
      }
      
      // Fetch fresh data from DB on every refresh to ensure immediate plan sync
      if (trigger === "update" || !user) {
         await dbConnect();
         const freshUser = await User.findById(token.id);
         if (freshUser) {
            // Assign default shopName if missing (for old users)
            if (!freshUser.shopName) {
               const generatedShopName = (freshUser.name || 'shop').toLowerCase().replace(/\s+/g, '-') + '-' + Math.floor(Math.random() * 1000);
               freshUser.shopName = generatedShopName;
               await freshUser.save();
            }
            token.plan = freshUser.plan;
            token.shopName = freshUser.shopName;
            token.branding = freshUser.branding;
         }
      }

      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.plan = token.plan;
        session.user.shopName = token.shopName;
        session.user.branding = token.branding;
      }
      return session;
    }
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const { handlers, auth, signIn, signOut } = NextAuth(authOptions);

export { handlers, auth, signIn, signOut };

export const { GET, POST } = handlers;
