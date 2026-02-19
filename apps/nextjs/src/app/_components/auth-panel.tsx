"use client";

import { useState } from "react";

import { Button } from "@acme/ui/button";
import { Field, FieldContent, FieldGroup, FieldLabel } from "@acme/ui/field";
import { Input } from "@acme/ui/input";
import { toast } from "@acme/ui/toast";

import { authClient } from "~/auth/client";

type AuthMode = "sign-in" | "sign-up";

interface UsernameSignUpResult {
  error?: {
    message?: string;
  };
}

interface AuthClientWithUsernameSignUp {
  signUp: {
    email: (payload: {
      email: string;
      password: string;
      name: string;
      username: string;
    }) => Promise<UsernameSignUpResult>;
  };
}

export function AuthPanel() {
  const { data: session } = authClient.useSession();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  if (session) {
    return (
      <div className="border-border flex items-center justify-between rounded-xl border p-4">
        <div>
          <p className="text-foreground text-sm font-medium">
            {session.user.name}
          </p>
          {(session.user as { username?: string }).username && (
            <p className="text-muted-foreground text-xs">
              @{(session.user as { username?: string }).username}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={async () => {
            await authClient.signOut();
            toast.success("Signed out");
          }}
        >
          Sign out
        </Button>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);

    try {
      if (mode === "sign-up") {
        const usernameClient =
          authClient as unknown as AuthClientWithUsernameSignUp;

        const result = await usernameClient.signUp.email({
          email,
          password,
          name,
          username,
        });

        if (result.error) {
          toast.error(result.error.message ?? "Failed to sign up");
          return;
        }

        toast.success("Account created");
      } else {
        const result = await authClient.signIn.email({
          email,
          password,
        });

        if (result.error) {
          toast.error(result.error.message ?? "Invalid credentials");
          return;
        }

        toast.success("Signed in");
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="border-border rounded-xl border p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-foreground text-sm font-semibold">Account</h2>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2"
          onClick={() =>
            setMode((current) =>
              current === "sign-in" ? "sign-up" : "sign-in",
            )
          }
        >
          {mode === "sign-in" ? "Create account" : "Have an account?"}
        </Button>
      </div>

      <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
        <FieldGroup>
          {mode === "sign-up" && (
            <>
              <Field>
                <FieldContent>
                  <FieldLabel htmlFor="name">Name</FieldLabel>
                </FieldContent>
                <Input
                  id="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  placeholder="John Doe"
                />
              </Field>
              <Field>
                <FieldContent>
                  <FieldLabel htmlFor="username">Username</FieldLabel>
                </FieldContent>
                <Input
                  id="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                  placeholder="johndoe"
                />
              </Field>
            </>
          )}

          <Field>
            <FieldContent>
              <FieldLabel htmlFor="email">Email</FieldLabel>
            </FieldContent>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              placeholder="you@example.com"
            />
          </Field>

          <Field>
            <FieldContent>
              <FieldLabel htmlFor="password">Password</FieldLabel>
            </FieldContent>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              placeholder="Your password"
            />
          </Field>
        </FieldGroup>

        <Button type="submit" size="sm" disabled={isLoading}>
          {isLoading
            ? "Please wait…"
            : mode === "sign-in"
              ? "Sign in"
              : "Sign up"}
        </Button>
      </form>
    </div>
  );
}
