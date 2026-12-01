import { create } from 'zustand';
import type { InvoiceInfo, Order, OrderStatus, TravelerProfile, UserInfo } from '@/types';
import * as api from '@/services/api';
import type { CreateOrderPayload } from '@/services/api';

interface AppState {
  user: UserInfo;
  favorites: number[];
  orders: Order[];
  contacts: TravelerProfile[];
  contractSigned: string[];
  invoices: InvoiceInfo[];
  bootstrapped: boolean;
  bootstrap: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  login: (nickname?: string, phone?: string) => Promise<void>;
  logout: () => void;
  updateProfile: (payload: { nickname?: string; avatar?: string }) => Promise<void>;
  toggleFavorite: (routeId: number) => Promise<boolean>;
  addContact: (input: Omit<TravelerProfile, 'id'>) => Promise<TravelerProfile>;
  updateContact: (id: string, input: Omit<TravelerProfile, 'id'>) => Promise<void>;
  removeContact: (id: string) => Promise<void>;
  signContract: (orderId: string) => Promise<void>;
  applyInvoice: (input: {
    orderId: string;
    titleType: 'personal' | 'company';
    title: string;
    taxNo?: string;
  }) => Promise<void>;
  createOrder: (input: CreateOrderPayload) => Promise<Order>;
  payOrder: (orderId: string) => Promise<void>;
  cancelOrder: (orderId: string) => Promise<void>;
  requestRefund: (orderId: string) => Promise<void>;
  enableNotice: (orderId: string) => Promise<void>;
  expireOrders: () => void;
}

const couponAvailableIn = (orders: Order[], excludeId?: string) =>
  !orders.some(
    order => order.couponAmount > 0 && order.status !== 'cancelled' && order.id !== excludeId
  );

const emptyState = {
  user: { loggedIn: false, nickname: '', phone: '', avatar: '' },
  favorites: [] as number[],
  orders: [] as Order[],
  contacts: [] as TravelerProfile[],
  contractSigned: [] as string[],
  invoices: [] as InvoiceInfo[],
  bootstrapped: false
};

export const useAppStore = create<AppState>()((set, get) => ({
  ...emptyState,

  bootstrap: async () => {
    if (!api.hasToken()) {
      set({ bootstrapped: true });
      return;
    }
    try {
      const [user, favorites, orders, contacts, contractSigned, invoices] = await Promise.all([
        api.fetchMe(),
        api.fetchFavorites(),
        api.fetchOrders(),
        api.fetchTravelers(),
        api.fetchContracts(),
        api.fetchInvoices()
      ]);
      set({ user, favorites, orders, contacts, contractSigned, invoices, bootstrapped: true });
    } catch (error) {
      console.info('[Store] 初始化失败', error);
      set({ bootstrapped: true });
    }
  },

  refreshOrders: async () => {
    if (!api.hasToken()) return;
    try {
      const orders = await api.fetchOrders();
      set({ orders });
    } catch (error) {
      console.info('[Store] 刷新订单失败', error);
    }
  },

  login: async (nickname, phone) => {
    const user = await api.login(nickname, phone);
    set({ user });
    await get().bootstrap();
  },

  logout: () => {
    api.clearToken();
    set({ ...emptyState, bootstrapped: true });
  },

  updateProfile: async payload => {
    const user = await api.updateProfile(payload);
    set({ user });
  },

  toggleFavorite: async routeId => {
    const result = await api.toggleFavorite(routeId);
    set({ favorites: result.routeIds });
    return result.favorited;
  },

  addContact: async input => {
    const contact = await api.addTraveler(input);
    set(state => ({ contacts: [contact, ...state.contacts] }));
    return contact;
  },

  updateContact: async (id, input) => {
    const updated = await api.updateTraveler(id, input);
    set(state => ({
      contacts: state.contacts.map(contact => (contact.id === id ? updated : contact))
    }));
  },

  removeContact: async id => {
    await api.removeTraveler(id);
    set(state => ({ contacts: state.contacts.filter(contact => contact.id !== id) }));
  },

  signContract: async orderId => {
    await api.signContract(orderId);
    set(state => ({
      contractSigned: state.contractSigned.includes(orderId)
        ? state.contractSigned
        : [...state.contractSigned, orderId]
    }));
  },

  applyInvoice: async input => {
    await api.applyInvoice(input);
    const invoices = await api.fetchInvoices();
    set({ invoices });
  },

  createOrder: async input => {
    const order = await api.createOrder(input);
    set(state => ({
      orders: [order, ...state.orders.filter(item => item.id !== order.id)]
    }));
    return order;
  },

  payOrder: async orderId => {
    const order = await api.payOrder(orderId);
    set(state => ({ orders: state.orders.map(item => (item.id === orderId ? order : item)) }));
  },

  cancelOrder: async orderId => {
    const order = await api.cancelOrder(orderId);
    set(state => ({ orders: state.orders.map(item => (item.id === orderId ? order : item)) }));
  },

  requestRefund: async orderId => {
    const order = await api.refundOrder(orderId);
    set(state => ({ orders: state.orders.map(item => (item.id === orderId ? order : item)) }));
  },

  enableNotice: async orderId => {
    const order = await api.enableNotice(orderId);
    set(state => ({ orders: state.orders.map(item => (item.id === orderId ? order : item)) }));
  },

  expireOrders: () => {
    const now = Date.now();
    if (!get().orders.some(order => order.status === 'pending' && order.expireAt <= now)) return;
    set(state => ({
      orders: state.orders.map(order =>
        order.status === 'pending' && order.expireAt <= now
          ? { ...order, status: 'cancelled' as OrderStatus }
          : order
      )
    }));
  }
}));

export const isCouponAvailable = (orders: Order[]) => couponAvailableIn(orders);
