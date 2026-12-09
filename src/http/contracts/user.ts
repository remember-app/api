export type Language = "en" | "ru";

export type ConsumableResponse = {
  money: {
    balance: number;
    hold: number;
    available: number;
  };
  storage: {
    total: number;
    used: number;
    available: number;
  };
};

export type UserResponse = {
  id: string;
  username: string;
  name: string;
  email: string;
  language: Language;
  registered: boolean;
  profileMediaId: string | null;
};

export type PublicUserResponse = {
  id: string;
  username: string;
  name: string;
  profileMediaId: string | null;
  avatarUrl: string | null;
};

export type AccountResponse = UserResponse & {
  consumables: ConsumableResponse;
  storagePrice: {
    perMb: number;
  };
};

export type StoragePurchaseRequest = {
  storage: number;
};

export type StoragePurchaseResponse = {
  purchase: {
    storage: number;
    cost: number;
  };
  consumables: ConsumableResponse;
};

export type UsernameAvailabilityResponse = {
  available: boolean;
};

export type SetUsernameRequest = {
  username: string;
};

export type SetNameRequest = {
  name: string | null;
};

export type SetLanguageRequest = {
  language: Language;
};
