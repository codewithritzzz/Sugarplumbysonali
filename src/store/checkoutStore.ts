import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const emptyDraft = { name: '', email: '', phone: '', address: '', pin: '', type: 'delivery', date: '', slot: '', instructions: '', coupon: '', accepted: false, requestId: '' };
export const useCheckoutStore = create<typeof emptyDraft & { set: (patch: Partial<typeof emptyDraft>) => void }>()(
  persist((set) => ({ ...emptyDraft, set: (patch) => set(patch) }), { name: 'sugarplum-checkout-v2', storage: createJSONStorage(() => sessionStorage) }),
);
