export type AuthConfig = {
  authSecret: string;
  basicAuth: {
    username: string;
    password: string;
  };
};
