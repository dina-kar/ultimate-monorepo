import { SafeAreaView, Text, View } from "react-native";
import { Stack, useGlobalSearchParams } from "expo-router";

import { postQueryKeys } from "~/utils/api";
import { tsr } from "~/utils/tsr";

export default function Post() {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const { data } = tsr.byId.useQuery({
    queryKey: postQueryKeys.byId(id),
    queryData: {
      params: {
        id: id ?? "",
      },
    },
    enabled: Boolean(id),
  });

  const post = data?.body;

  if (!post) return null;

  return (
    <SafeAreaView className="bg-background">
      <Stack.Screen options={{ title: post.title }} />
      <View className="h-full w-full p-4">
        <Text className="text-primary py-2 text-3xl font-bold">
          {post.title}
        </Text>
        <Text className="text-foreground py-4">{post.content}</Text>
      </View>
    </SafeAreaView>
  );
}
