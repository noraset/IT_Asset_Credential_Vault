import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

class InvalidCredentials extends CredentialsSignin {
  code = "invalid_credentials";
}

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) throw new InvalidCredentials();

        const { username, password } = parsed.data;

        const user = await prisma.user.findFirst({
          where: {
            OR: [{ username }, { email: username }],
            status: "ACTIVE",
          },
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        });

        if (!user) throw new InvalidCredentials();

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) throw new InvalidCredentials();

        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });

        const permissions = user.role.rolePermissions.map(
          (rp) => rp.permission.permissionKey
        );

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          username: user.username,
          role: user.role.roleName,
          permissions,
        };
      },
    }),
  ],

  session: { strategy: "jwt", maxAge: Number(process.env.SESSION_TIMEOUT_SECONDS ?? 3600) },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.role = user.role;
        token.permissions = user.permissions;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.username = token.username;
      session.user.role = token.role;
      session.user.permissions = token.permissions;
      return session;
    },
  },

  events: {
    async signIn({ user }) {
      await writeAuditLog({
        userId: user.id ?? undefined,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        username: (user as any).username ?? user.name ?? user.email ?? "unknown",
        action: "LOGIN",
        afterData: { name: user.name, email: user.email },
      });
    },
    async signOut(message) {
      const token = "token" in message ? message.token : null;
      if (!token) return;
      await writeAuditLog({
        userId: (token?.sub) ?? undefined,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        username: (token as any)?.username ?? (token as any)?.name ?? "unknown",
        action: "LOGOUT",
      });
    },
  },

  pages: {
    signIn: "/login",
    error: "/login",
  },
});
