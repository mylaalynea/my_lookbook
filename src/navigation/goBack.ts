import { router } from 'expo-router';

/** Goes back, or to the ask screen when there is nothing to go back to, as after a reload. */
export function goBack(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
