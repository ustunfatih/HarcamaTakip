/**
 * Subscription state management
 * Stores user-defined states for subscriptions (cancelled, reminders, notes)
 */

export interface SubscriptionState {
  id: string; // matches subscription.id
  merchant: string;
  markedAsCancelled: boolean;
  cancelledDate?: string;
  reminderEnabled: boolean;
  reminderDaysBefore: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'harcama-takip-subscriptions';

/**
 * Load all subscription states from localStorage
 */
export function loadSubscriptionStates(): SubscriptionState[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data);
  } catch (error) {
    console.error('Error loading subscription states:', error);
    return [];
  }
}

/**
 * Save subscription states to localStorage
 */
function saveSubscriptionStates(states: SubscriptionState[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(states));
  } catch (error) {
    console.error('Error saving subscription states:', error);
  }
}

/**
 * Get state for a specific subscription
 */
export function getSubscriptionState(subscriptionId: string): SubscriptionState | null {
  const states = loadSubscriptionStates();
  return states.find(s => s.id === subscriptionId) || null;
}

/**
 * Mark subscription as cancelled
 */
export function markSubscriptionCancelled(
  subscriptionId: string,
  merchant: string,
  cancelled: boolean
): SubscriptionState {
  const states = loadSubscriptionStates();
  const existingIndex = states.findIndex(s => s.id === subscriptionId);

  const now = new Date().toISOString();
  const state: SubscriptionState = existingIndex >= 0
    ? {
        ...states[existingIndex],
        markedAsCancelled: cancelled,
        cancelledDate: cancelled ? now : undefined,
        updatedAt: now
      }
    : {
        id: subscriptionId,
        merchant,
        markedAsCancelled: cancelled,
        cancelledDate: cancelled ? now : undefined,
        reminderEnabled: false,
        reminderDaysBefore: 3,
        createdAt: now,
        updatedAt: now
      };

  if (existingIndex >= 0) {
    states[existingIndex] = state;
  } else {
    states.push(state);
  }

  saveSubscriptionStates(states);
  return state;
}

/**
 * Toggle reminder for subscription
 */
export function toggleSubscriptionReminder(
  subscriptionId: string,
  merchant: string,
  enabled: boolean,
  daysBefore: number = 3
): SubscriptionState {
  const states = loadSubscriptionStates();
  const existingIndex = states.findIndex(s => s.id === subscriptionId);

  const now = new Date().toISOString();
  const state: SubscriptionState = existingIndex >= 0
    ? {
        ...states[existingIndex],
        reminderEnabled: enabled,
        reminderDaysBefore: daysBefore,
        updatedAt: now
      }
    : {
        id: subscriptionId,
        merchant,
        markedAsCancelled: false,
        reminderEnabled: enabled,
        reminderDaysBefore: daysBefore,
        createdAt: now,
        updatedAt: now
      };

  if (existingIndex >= 0) {
    states[existingIndex] = state;
  } else {
    states.push(state);
  }

  saveSubscriptionStates(states);
  return state;
}

/**
 * Add or update notes for subscription
 */
export function updateSubscriptionNotes(
  subscriptionId: string,
  merchant: string,
  notes: string
): SubscriptionState {
  const states = loadSubscriptionStates();
  const existingIndex = states.findIndex(s => s.id === subscriptionId);

  const now = new Date().toISOString();
  const state: SubscriptionState = existingIndex >= 0
    ? {
        ...states[existingIndex],
        notes,
        updatedAt: now
      }
    : {
        id: subscriptionId,
        merchant,
        markedAsCancelled: false,
        reminderEnabled: false,
        reminderDaysBefore: 3,
        notes,
        createdAt: now,
        updatedAt: now
      };

  if (existingIndex >= 0) {
    states[existingIndex] = state;
  } else {
    states.push(state);
  }

  saveSubscriptionStates(states);
  return state;
}

/**
 * Delete subscription state
 */
export function deleteSubscriptionState(subscriptionId: string): void {
  const states = loadSubscriptionStates();
  const filtered = states.filter(s => s.id !== subscriptionId);
  saveSubscriptionStates(filtered);
}

/**
 * Get subscriptions with reminders enabled that are due
 */
export function getUpcomingReminders(): Array<{
  state: SubscriptionState;
  daysUntil: number;
}> {
  const states = loadSubscriptionStates();
  return states
    .filter(s => s.reminderEnabled && !s.markedAsCancelled)
    .map(state => ({
      state,
      daysUntil: 0 // This would need to be calculated based on subscription data
    }));
}
