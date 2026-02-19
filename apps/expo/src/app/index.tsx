import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Stack } from "expo-router";
import { LegendList } from "@legendapp/list";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "solito/link";

import type { PostDto } from "@acme/contracts";

import { postQueryKeys } from "~/utils/api";
import { authClient } from "~/utils/auth";
import { tsr } from "~/utils/tsr";

function getErrorMessage(error: unknown, fallback: string) {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number"
  ) {
    if (error.status === 401) {
      return "You need to be logged in to perform this action";
    }
    return fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

type AuthClientWithUsernameSignUp = {
  signUp: {
    email: (payload: {
      email: string;
      password: string;
      name: string;
      username: string;
    }) => Promise<unknown>;
  };
};

function PostCard(props: { post: PostDto; onDelete: () => void }) {
  return (
    <View className="bg-muted flex flex-row rounded-lg p-4">
      <View className="grow">
        <Link href={`/post/${props.post.id}`}>
          <Pressable className="">
            <Text className="text-primary text-xl font-semibold">
              {props.post.title}
            </Text>
            <Text className="text-foreground mt-2">{props.post.content}</Text>
          </Pressable>
        </Link>
      </View>
      <Pressable onPress={props.onDelete}>
        <Text className="text-primary font-bold uppercase">Delete</Text>
      </Pressable>
    </View>
  );
}

function CreatePost() {
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const { mutate, error } = tsr.create.useMutation({
    async onSuccess() {
      setTitle("");
      setContent("");
      await queryClient.invalidateQueries({ queryKey: postQueryKeys.all });
    },
  });

  return (
    <View className="mt-4 flex gap-2">
      <TextInput
        className="border-input bg-background text-foreground items-center rounded-md border px-3 text-lg leading-tight"
        value={title}
        onChangeText={setTitle}
        placeholder="Title"
      />
      {error && (
        <Text className="text-destructive mb-2">
          {getErrorMessage(error, "Failed to create post")}
        </Text>
      )}
      <TextInput
        className="border-input bg-background text-foreground items-center rounded-md border px-3 text-lg leading-tight"
        value={content}
        onChangeText={setContent}
        placeholder="Content"
      />
      <Pressable
        className="bg-primary flex items-center rounded-sm p-2"
        onPress={() => {
          mutate({
            body: {
              title,
              content,
            },
          });
        }}
      >
        <Text className="text-foreground">Create</Text>
      </Pressable>
      {getErrorMessage(error, "").includes("logged in") && (
        <Text className="text-destructive mt-2">
          You need to be logged in to create a post
        </Text>
      )}
    </View>
  );
}

function MobileAuth() {
  const { data: session } = authClient.useSession();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");

  async function onSubmit() {
    if (mode === "sign-up") {
      const usernameClient =
        authClient as unknown as AuthClientWithUsernameSignUp;

      await usernameClient.signUp.email({
        email,
        password,
        name,
        username,
      });
      return;
    }

    await authClient.signIn.email({
      email,
      password,
    });
  }

  if (session) {
    return (
      <>
        <Text className="text-foreground pb-2 text-center text-base">
          Signed in as {session.user.name}
        </Text>
        <Pressable
          onPress={() => authClient.signOut()}
          className="bg-secondary flex items-center rounded-sm p-2"
        >
          <Text className="text-secondary-foreground text-sm">Sign Out</Text>
        </Pressable>
      </>
    );
  }

  return (
    <>
      <Text className="text-foreground pb-2 text-center text-base">
        Username/password login
      </Text>
      {mode === "sign-up" && (
        <>
          <TextInput
            className="border-input bg-background text-foreground mb-2 items-center rounded-md border px-3 text-lg leading-tight"
            value={name}
            onChangeText={setName}
            placeholder="Name"
          />
          <TextInput
            className="border-input bg-background text-foreground mb-2 items-center rounded-md border px-3 text-lg leading-tight"
            value={username}
            onChangeText={setUsername}
            placeholder="Username"
          />
        </>
      )}
      <TextInput
        className="border-input bg-background text-foreground mb-2 items-center rounded-md border px-3 text-lg leading-tight"
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        autoCapitalize="none"
      />
      <TextInput
        className="border-input bg-background text-foreground mb-2 items-center rounded-md border px-3 text-lg leading-tight"
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
      />
      <Pressable
        onPress={() => void onSubmit()}
        className="bg-secondary flex items-center rounded-sm p-2"
      >
        <Text className="text-secondary-foreground text-sm">
          {mode === "sign-in" ? "Sign In" : "Sign Up"}
        </Text>
      </Pressable>
      <Pressable
        onPress={() =>
          setMode((current) => (current === "sign-in" ? "sign-up" : "sign-in"))
        }
        className="mt-2 flex items-center rounded-sm p-2"
      >
        <Text className="text-primary text-sm">
          {mode === "sign-in" ? "Create account" : "Have an account?"}
        </Text>
      </Pressable>
    </>
  );
}

export default function Index() {
  const queryClient = useQueryClient();

  const postQuery = tsr.list.useQuery({
    queryKey: postQueryKeys.all,
    queryData: {},
  });

  const deletePostMutation = tsr.remove.useMutation({
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: postQueryKeys.all }),
  });

  return (
    <SafeAreaView className="bg-background">
      {/* Changes page title visible on the header */}
      <Stack.Screen options={{ title: "Home Page" }} />
      <View className="bg-background h-full w-full p-4">
        <Text className="text-foreground pb-2 text-center text-5xl font-bold">
          Acme <Text className="text-primary">Stack</Text>
        </Text>

        <MobileAuth />

        <View className="py-2">
          <Text className="text-primary font-semibold italic">
            Press on a post
          </Text>
        </View>

        <LegendList
          data={postQuery.data?.body ?? []}
          estimatedItemSize={20}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => <View className="h-2" />}
          renderItem={(p) => (
            <PostCard
              post={p.item}
              onDelete={() =>
                deletePostMutation.mutate({ params: { id: p.item.id } })
              }
            />
          )}
        />

        <CreatePost />
      </View>
    </SafeAreaView>
  );
}
