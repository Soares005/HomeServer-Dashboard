/**
 * All TypeScript types for the dashboard
 * Single source of truth for data shapes
 */

export type ContainerStatus = {
  name: string;
  status: 'online' | 'warning' | 'offline';
  image?: string;
  state?: string;
  statusText?: string;
  ports?: string;
};

export type ServiceStatus = {
  name: string;
  status: 'ok' | 'warn' | 'error';
  detail: string;
  icon?: string;
};

export type PingResult = {
  online: boolean;
  latencyMs: number;
};

export type InternetStatus = {
  online: boolean;
  latencyMs: number;
  target?: string;
  gateway?: PingResult;
};

export type SpeedtestResult = {
  available: boolean;
  downloadMbps?: number;
  uploadMbps?: number;
  pingMs?: number;
  serverName?: string | null;
  serverHost?: string | null;
  url?: string | null;
  createdAt?: string | null;
  failed?: boolean;
};

export type TorrentItem = {
  id: number;
  name: string;
  status: number;
  statusText: string;
  percent: number;
  downloadSpeedKBs: number;
  uploadSpeedKBs: number;
  sizeGB: number;
};

export type TransmissionStatus = {
  available: boolean;
  activeTorrents?: number;
  totalTorrents?: number;
  downloadSpeedKBs?: number;
  uploadSpeedKBs?: number;
  torrents?: TorrentItem[];
  error?: string;
};

export type JellyfinMediaItem = {
  id: string;
  name: string;
  type: string;
  year?: number | null;
  rating?: number | null;
  imageType?: string;
};

export type JellyfinStream = {
  user: string;
  client: string;
  title: string;
  seriesName?: string | null;
  episodeTitle?: string | null;
  isPaused: boolean;
  isDirectPlay: boolean;
};

export type JellyfinStatus = {
  available: boolean;
  totalSessions?: number;
  activeCount?: number;
  streams?: JellyfinStream[];
  latestMedia?: JellyfinMediaItem[];
  error?: string;
};

export type JellyseerrStatus = {
  available: boolean;
  total?: number;
  pending?: number;
};

export type MediaStatus = {
  transmission?: TransmissionStatus;
  jellyfin?: JellyfinStatus;
  jellyseerr?: JellyseerrStatus;
};

export type AdguardStatus = {
  available: boolean;
  protectionEnabled?: boolean;
  totalQueries?: number;
  blockedQueries?: number;
  allowedQueries?: number;
  safeSearchBlocked?: number;
  blockedPercent?: number;
  avgProcessingTimeMs?: number;
  version?: string;
  donut?: { blocked: number; allowed: number; safeSearch: number; parental: number };
  chart?: { timeUnits: string; queries: number[]; blocked: number[] };
  topBlocked?: { domain: string; count: number }[];
  topQueried?: { domain: string; count: number }[];
  reason?: string;
};

export type HAEntityItem = {
  entity_id: string;
  name: string;
  state: string;
};

export type HALight = {
  total: number;
  on: number;
  list: string[];
  items?: HAEntityItem[];
};

export type HASwitches = {
  total: number;
  on: number;
  items?: HAEntityItem[];
};

export type HAPersons = { total: number; home: number; list: string[] };
export type HAAutomations = { total: number; on: number };
export type HATempSensor = { name: string; temp: number; unit: string };
export type HAPowerSensor = { name: string; watts: number };

export type HomeAssistantStatus = {
  available: boolean;
  status?: string;
  version?: string;
  location?: string;
  totalEntities?: number;
  lights?: HALight;
  switches?: HASwitches;
  persons?: HAPersons;
  automations?: HAAutomations;
  cameras?: number;
  mediaPlaying?: string[];
  tempSensors?: HATempSensor[];
  powerSensors?: HAPowerSensor[];
  alerts?: string[];
  reason?: string;
};

export type TempSensor = {
  label: string;
  temp: number;
  chip?: string;
  source: string;
};

export type SystemAlert = {
  id: string;
  level: 'info' | 'warning' | 'critical';
  type: 'storage' | 'thermal' | 'system';
  title: string;
  message: string;
  metric?: string;
  action?: 'prune-docker' | string;
  actionLabel?: string;
};

export type ThermalStatus = {
  level: 'normal' | 'warning' | 'critical';
  label: string;
  badge: string;
  maxTemp?: number | null;
  cpuTemp?: number | null;
};

export type DockerStorageInfo = {
  imagesTotalGB: number;
  imagesReclaimableGB: number;
  containersTotalGB: number;
  imageCount: number;
  containerCount: number;
};

export type SystemHealth = {
  status: 'healthy' | 'warning' | 'critical';
  alerts: SystemAlert[];
  thermal: ThermalStatus;
  dockerStorage?: DockerStorageInfo | null;
};

export type DiskMount = {
  mount: string;
  label: string;
  totalGB: number;
  usedGB: number;
  freeGB: number;
  percent: number;
};

export type DashboardData = {
  hostname: string;
  uptimeText: string;
  status: string;
  systemHealth?: SystemHealth;
  cpu: {
    percent: number;
    trend: number[];
    cores: number;
    model: string;
    tempC?: number | null;
  };
  temperatures?: TempSensor[];
  memory: {
    percent: number;
    totalGB: number;
    usedGB: number;
    freeGB: number;
    availableGB?: number;
    swapTotalGB?: number;
    swapUsedGB?: number;
    trend: number[];
  };
  disk: {
    percent: number;
    totalGB: number;
    usedGB: number;
    freeGB: number;
    mounts?: DiskMount[];
    trend: number[];
  };
  network: {
    percent: number;
    throughput: string;
    tx: number;
    rx: number;
    trend: number[];
  };
  internet?: InternetStatus;
  speedtest?: SpeedtestResult;
  media?: MediaStatus;
  adguard?: AdguardStatus | null;
  homeassistant?: HomeAssistantStatus | null;
  containers: ContainerStatus[];
  services: ServiceStatus[];
  totals: {
    running: number;
    warning: number;
    offline: number;
  };
  notifications: Notification[];
  notificationsUnreadCount: number;
};

export type Notification = {
  id: string;
  type: 'container_state_change';
  container: string;
  previousStatus: 'online' | 'warning' | 'offline' | null;
  status: 'online' | 'warning' | 'offline';
  state?: string | null;
  statusText?: string | null;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  readAt?: string | null;
};

export type ActiveTab = 'overview' | 'media' | 'containers' | 'adguard' | 'homeassistant' | 'notifications';
export type ContainerFilter = 'all' | 'online' | 'stopped';