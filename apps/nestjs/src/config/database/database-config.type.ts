export type DatabaseSslConfig = {
  rejectUnauthorized?: boolean;
  ca?: string;
  key?: string;
  cert?: string;
};

export enum DatabaseSSLMode {
  require = 'require',
  disable = 'disable',
}

export type DatabaseConfig = {
  host: string;
  port: number;
  password: string;
  database: string;
  username: string;
  logging: boolean;
  poolSize: number;
  ssl?: DatabaseSslConfig;
};
