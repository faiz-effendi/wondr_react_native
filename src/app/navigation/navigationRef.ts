import { createNavigationContainerRef, StackActions } from '@react-navigation/native';
import type { RootStackParamList, RouteName } from './routes';

/**
 * Navigation goes through this ref, not through a screen's `navigation` prop: a callback can still run after its screen
 * has left the stack (a call that is reset, a session that expires), and the helpers below then do nothing harmful.
 */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function currentRoute(): RouteName | undefined {
  return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined;
}

/** Replaces the whole history. The last name is the visible screen. */
export function resetTo(...names: ('login' | 'signIn' | 'home')[]): void {
  navigationRef.resetRoot({ index: names.length - 1, routes: names.map(name => ({ name })) });
}

/** Leaves `name`. Does nothing when it is no longer the visible screen, so a double tap goes back once. */
export function backFrom(name: RouteName): void {
  if (currentRoute() === name && navigationRef.canGoBack()) navigationRef.goBack();
}

/** Back to Bantuan, wherever it is in the history. Without one, Bantuan takes the place of the visible screen. */
export function returnToSupport(): void {
  navigationRef.dispatch(StackActions.popTo('support'));
}

/** Swaps `from` for another screen, so back skips it. Does nothing when `from` is no longer the visible screen. */
export function replaceFrom<Name extends RouteName>(from: RouteName, name: Name, params: RootStackParamList[Name]): void {
  if (currentRoute() === from) navigationRef.dispatch(StackActions.replace(name, params));
}

/** Opens a report from any screen. A finished call leaves the history, and a report screen already in it is used again. */
export function openReport(name: 'reportLookup' | 'reportHistory', ticketNumber: string): void {
  const from = currentRoute();
  if (from === 'call' || from === 'callWaiting') replaceFrom(from, name, { ticketNumber });
  else navigationRef.navigate(name, { ticketNumber }, { pop: true });
}
