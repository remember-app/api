export type MoneyConsumable = {
  balance: number;
  hold: number;
  available: number;
};

export type StorageConsumable = {
  total: number;
  used: number;
  available: number;
};

export type Consumable = {
  money: MoneyConsumable;
  storage: StorageConsumable;
};
